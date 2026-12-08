const MediaUpload = {
    cloudName: "de3n9pg8x",
    uploadPreset: "vikingdevBdd",
    // El servidor rechaza archivos raw de más de 10 MiB
    // ("File size too large. Got 13000000. Maximum is 10485760."). Se comprueba
    // antes de subir nada para no dejar archivos sueltos si uno es demasiado
    // grande. Subir este valor si se pasa a un plan de pago.
    maxRawBytes: 10 * 1024 * 1024,

    // Optimización de imágenes antes de subirlas. Las fotos de celular suelen
    // llegar a 12 MP y varios MB; para mostrarlas en la app sobra con 1600 px.
    // Así se reduce el peso subido, el almacenamiento y el ancho de banda.
    imageMaxDimension: 1600,
    imageQuality: 0.82,
    imageMinBytes: 120 * 1024,

    // URLs que se borrarán del CDN cuando el formulario se guarde. Sirve para
    // no destruir una imagen que el usuario quitó y luego canceló el cambio.
    pendingDeletions: new Map(),

    async optimizeImageFile(file, options = {}) {
        if (!file || !file.type || !file.type.startsWith('image/')) return file;
        // GIF/SVG se dejan intactos: rasterizarlos perdería animación/vectores.
        if (/^image\/(gif|svg\+xml)$/i.test(file.type)) return file;

        const maxDim = Math.max(320, parseInt(options.maxDimension, 10) || this.imageMaxDimension);
        const quality = Math.min(0.95, Math.max(0.4, parseFloat(options.quality) || this.imageQuality));
        const minBytes = options.minBytes != null ? options.minBytes : this.imageMinBytes;
        if (file.size <= minBytes && !options.force) return file;

        let source = null;
        try {
            if (typeof createImageBitmap === 'function') {
                source = await createImageBitmap(file, { imageOrientation: 'from-image' });
            }
        } catch (e) {
            source = null;
        }
        if (!source) {
            try {
                source = await this._loadImageElement(file);
            } catch (e) {
                return file;
            }
        }

        const width = source.width || source.naturalWidth || 0;
        const height = source.height || source.naturalHeight || 0;
        if (!width || !height) {
            if (source.close) source.close();
            return file;
        }

        const scale = Math.min(1, maxDim / Math.max(width, height));

        const targetW = Math.max(1, Math.round(width * scale));
        const targetH = Math.max(1, Math.round(height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            if (source.close) source.close();
            return file;
        }
        const encode = (type, q) => new Promise(resolve => canvas.toBlob(resolve, type, q));
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // PNG suele pesar mucho aunque se redimensione. Se prueba WebP con
        // transparencia y se queda el más ligero de los dos. JPEG/WebP de
        // origen se re-codifican en su formato (JPEG no admite alpha).
        let blob = null;
        let outType = 'image/jpeg';
        if (/^image\/png$/i.test(file.type)) {
            ctx.drawImage(source, 0, 0, targetW, targetH);
            if (options.preferPng) {
                blob = await encode('image/png');
                outType = 'image/png';
            } else {
                const [pngBlob, webpBlob] = await Promise.all([
                    encode('image/png'),
                    encode('image/webp', 0.9)
                ]);
                const webpOk = webpBlob && webpBlob.type === 'image/webp';
                if (webpOk && (!pngBlob || webpBlob.size < pngBlob.size)) {
                    blob = webpBlob;
                    outType = 'image/webp';
                } else {
                    blob = pngBlob;
                    outType = 'image/png';
                }
            }
        } else {
            outType = /^image\/webp$/i.test(file.type) ? 'image/webp' : 'image/jpeg';
            if (outType === 'image/jpeg') {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, targetW, targetH);
            }
            ctx.drawImage(source, 0, 0, targetW, targetH);
            blob = await encode(outType, quality);
            if (blob && blob.type !== outType) {
                outType = 'image/jpeg';
                blob = await encode('image/jpeg', quality);
            }
        }
        if (source.close) source.close();
        if (!blob) return file;
        // Si no se gana peso, se conserva el original.
        if (blob.size >= file.size * 0.95) return file;

        const base = (file.name || 'imagen').replace(/\.[^.]+$/, '') || 'imagen';
        const ext = outType === 'image/png' ? 'png' : outType === 'image/webp' ? 'webp' : 'jpg';
        return new File([blob], `${base}.${ext}`, { type: outType, lastModified: Date.now() });
    },

    _loadImageElement(file) {
        return new Promise((resolve, reject) => {
            const objectUrl = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => {
                URL.revokeObjectURL(objectUrl);
                resolve(img);
            };
            img.onerror = () => {
                URL.revokeObjectURL(objectUrl);
                reject(new Error('No se pudo decodificar la imagen'));
            };
            img.src = objectUrl;
        });
    },

    async uploadImage(file, options = {}) {
        const url = `https://api.cloudinary.com/v1_1/${this.cloudName}/image/upload`;
        let uploadFile = file;
        try {
            uploadFile = await this.optimizeImageFile(file, options);
        } catch (e) {
            console.warn('No se pudo optimizar la imagen; se sube el original:', e);
            uploadFile = file;
        }

        const formData = new FormData();
        formData.append('file', uploadFile, uploadFile.name || file.name || 'imagen');
        formData.append('upload_preset', this.uploadPreset);

        try {
            const response = await fetch(url, {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Error al subir la imagen');
            }

            const data = await response.json();
            if (data.delete_token && data.secure_url) {
                try {
                    const savedTokens = JSON.parse(localStorage.getItem('cloudinary_delete_tokens') || '{}');
                    savedTokens[data.secure_url] = { token: data.delete_token, at: Date.now() };
                    this._pruneDeleteTokens(savedTokens);
                    localStorage.setItem('cloudinary_delete_tokens', JSON.stringify(savedTokens));
                } catch (e) {
                    console.error('Error saving delete token to localStorage:', e);
                }
            }
            return data.secure_url;
        } catch (error) {
            console.error('Upload Error:', error);
            throw error;
        }
    },

    async uploadRaw(file, publicId) {
        const url = `https://api.cloudinary.com/v1_1/${this.cloudName}/raw/upload`;
        const formData = new FormData();
        formData.append('file', file);
        formData.append('upload_preset', this.uploadPreset);
        if (publicId) formData.append('public_id', publicId);

        const response = await fetch(url, { method: 'POST', body: formData });
        if (!response.ok) {
            let message = 'Error al subir el archivo';
            try {
                const error = await response.json();
                message = error?.error?.message || message;
            } catch (e) {}
            throw new Error(message);
        }
        return response.json();
    },

    // Sube un modelo 3D completo (raw) y devuelve la URL del
    // .gltf/.glb principal. El servidor rechaza la extensión .bin, así que los
    // buffers se suben como .glbin y se reescribe la referencia dentro del
    // .gltf. Todo va a una carpeta única para que las rutas relativas sigan
    // funcionando y la URL sea inmutable (se sirve con max-age=30d).
    async uploadModelFiles(files, options = {}) {
        let list = Array.from(files || []);
        let previewFile = null;

        // El modelo se comprime antes de subir: menos peso en Storage, una sola
        // petición y visores que cargan mucho antes.
        if (window.ModelOptimizer && window.ModelOptimizer.isAvailable()) {
            const optimized = await window.ModelOptimizer.optimize(
                list,
                options.onProgress || (() => {}),
                { requestPreview: !!options.requestPreview, nameHint: options.nameHint || '' }
            );
            list = optimized.files;
            previewFile = optimized.preview;
            if (typeof options.onStats === 'function') options.onStats(optimized.stats, optimized.skipped);
        }

        const main = list.find(f => /\.(gltf|glb)$/i.test(f.name || ''));
        if (!main) throw new Error('Falta el archivo principal .gltf o .glb');

        const tooBig = list.find(f => (f.size || 0) > this.maxRawBytes);
        if (tooBig) {
            const mb = ((tooBig.size || 0) / 1048576).toFixed(1);
            throw new Error(`"${tooBig.name}" pesa ${mb} MB y el servidor acepta hasta ${(this.maxRawBytes / 1048576).toFixed(0)} MB`);
        }

        const folder = `spirits/models/${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        const renamed = new Map();
        const uploaded = [];

        for (const file of list) {
            if (file === main) continue;
            let name = file.name;
            let body = file;
            if (/\.bin$/i.test(name)) {
                name = name.replace(/\.bin$/i, '.glbin');
                body = new File([file], name, { type: 'application/octet-stream' });
                renamed.set(file.name, name);
                try { renamed.set(decodeURIComponent(file.name), name); } catch (e) {}
            }
            const data = await this.uploadRaw(body, `${folder}/${name}`);
            uploaded.push({ original: file.name, name, url: data.secure_url });
        }

        let mainBody = main;
        if (/\.gltf$/i.test(main.name) && renamed.size > 0) {
            const json = JSON.parse(await main.text());
            (json.buffers || []).forEach(buffer => {
                if (!buffer.uri || buffer.uri.startsWith('data:')) return;
                if (renamed.has(buffer.uri)) {
                    buffer.uri = renamed.get(buffer.uri);
                    return;
                }
                const base = decodeURIComponent(buffer.uri.split('/').pop());
                if (renamed.has(base)) buffer.uri = buffer.uri.replace(base, renamed.get(base));
            });
            mainBody = new File([JSON.stringify(json)], main.name, { type: 'model/gltf+json' });
        }

        const data = await this.uploadRaw(mainBody, `${folder}/${main.name}`);
        return { url: data.secure_url, folder, files: uploaded, preview: previewFile };
    },

    // --- BORRADO DE IMÁGENES EN EL CDN ---
    // Los delete_token de Cloudinary solo valen 10 minutos, así que no sirven
    // para borrar lo que el usuario elimina días después. La vía principal es
    // la Edge Function, que firma el destroy en el servidor y comprueba que el
    // registro sea del usuario. El token queda como atajo para subidas recién
    // hechas y como respaldo si la función no está desplegada.

    isCloudinaryImage(url) {
        return typeof url === 'string' && /res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(url);
    },

    parseCloudinaryUrl(raw) {
        if (!raw || typeof raw !== 'string') return null;
        let parsed;
        try {
            parsed = new URL(raw.trim());
        } catch (e) {
            return null;
        }
        if (parsed.hostname !== 'res.cloudinary.com') return null;
        const parts = parsed.pathname.split('/').filter(Boolean);
        if (parts[0] !== this.cloudName) return null;
        const resourceType = parts[1];
        if (!['image', 'video', 'raw'].includes(resourceType)) return null;
        if (parts[2] !== 'upload') return null;
        const rest = parts.slice(3);
        const versionIdx = rest.findIndex(part => /^v\d+$/.test(part));
        if (versionIdx < 0) return null;
        const tail = rest.slice(versionIdx + 1);
        if (!tail.length) return null;
        let publicId = tail.join('/');
        const last = tail[tail.length - 1];
        const dot = last.lastIndexOf('.');
        if (dot > 0) publicId = publicId.slice(0, publicId.length - (last.length - dot));
        if (!publicId) return null;
        return { resourceType, publicId };
    },

    _normalizeUrls(value) {
        const out = [];
        const push = raw => {
            const clean = String(raw || '').trim().replace(/^["']|["']$/g, '');
            if (this.isCloudinaryImage(clean) && !out.includes(clean)) out.push(clean);
        };
        const walk = item => {
            if (!item) return;
            if (Array.isArray(item)) {
                item.forEach(walk);
                return;
            }
            if (typeof item === 'object') {
                Object.values(item).forEach(walk);
                return;
            }
            if (typeof item !== 'string') return;
            // Un valor con comillas, llaves, espacios o `;` es un JSON/lista
            // (p. ej. las caras de una moneda), no una URL suelta.
            if (/^https?:\/\/\S+$/i.test(item) && this.isCloudinaryImage(item)) {
                push(item);
                return;
            }
            if (!item.includes('res.cloudinary.com')) return;
            item.split(/[;\s,"']+/).forEach(push);
        };
        walk(value);
        return out;
    },

    _pruneDeleteTokens(savedTokens) {
        const maxAge = 24 * 60 * 60 * 1000;
        const now = Date.now();
        Object.keys(savedTokens).forEach(url => {
            const entry = savedTokens[url];
            const at = entry && typeof entry === 'object' ? entry.at : 0;
            if (!at || now - at > maxAge) delete savedTokens[url];
        });
    },

    async _deleteByToken(url) {
        let savedTokens;
        try {
            savedTokens = JSON.parse(localStorage.getItem('cloudinary_delete_tokens') || '{}');
        } catch (e) {
            return false;
        }
        const entry = savedTokens[url];
        const token = entry && typeof entry === 'object' ? entry.token : entry;
        if (!token) return false;

        try {
            const response = await fetch(`https://api.cloudinary.com/v1_1/${this.cloudName}/delete_by_token`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token })
            });
            let payload = {};
            try { payload = await response.json(); } catch (e) {}
            const done = response.ok && (payload.result === 'ok' || payload.result === 'not found');
            // Token caducado o ya usado: no sirve para nada, se descarta.
            delete savedTokens[url];
            localStorage.setItem('cloudinary_delete_tokens', JSON.stringify(savedTokens));
            return done;
        } catch (e) {
            return false;
        }
    },

    async _deleteViaFunction(items) {
        const sb = window._supabase;
        if (!sb || !sb.auth || !items.length) return false;
        let session = null;
        try {
            const result = await sb.auth.getSession();
            session = result && result.data ? result.data.session : null;
        } catch (e) {}
        const accessToken = session && session.access_token;
        if (!accessToken) return false;

        const base = sb.supabaseUrl ||
            (typeof SUPABASE_URL !== 'undefined' ? SUPABASE_URL : '');
        if (!base) return false;
        const apiKey = sb.supabaseKey ||
            (typeof SUPABASE_KEY !== 'undefined' ? SUPABASE_KEY : '');

        try {
            const response = await fetch(`${base}/functions/v1/delete-cloudinary-asset`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': apiKey,
                    'Authorization': `Bearer ${accessToken}`
                },
                body: JSON.stringify({ items })
            });
            return response.ok;
        } catch (e) {
            return false;
        }
    },

    async deleteImage(url, options = {}) {
        const urls = this._normalizeUrls(url);
        if (!urls.length) return false;
        return this.deleteImages(urls, options);
    },

    // Borra varias URLs. `options.table` + `options.id` identifican el registro
    // del que se quitan: la función comprueba la propiedad con ellos.
    async deleteImages(list, options = {}) {
        const urls = this._normalizeUrls(list);
        if (!urls.length) return false;

        const remaining = [];
        for (const url of urls) {
            const deleted = await this._deleteByToken(url);
            if (!deleted) remaining.push(url);
        }
        if (!remaining.length) return true;

        const items = remaining.map(url => ({
            url,
            table: options.table || null,
            id: options.id != null ? options.id : null
        }));

        let allOk = true;
        for (let i = 0; i < items.length; i += 30) {
            const chunk = items.slice(i, i + 30);
            const ok = await this._deleteViaFunction(chunk);
            if (!ok) allOk = false;
        }
        return allOk;
    },

    // Marca una imagen para borrarla cuando el formulario se guarde. Si el
    // usuario cancela, `discardPending()` la deja intacta.
    trackPending(url, options = {}) {
        this._normalizeUrls(url).forEach(item => {
            this.pendingDeletions.set(item, {
                table: options.table || null,
                id: options.id != null ? options.id : null
            });
        });
    },

    async commitPending() {
        if (!this.pendingDeletions.size) return;
        const groups = new Map();
        this.pendingDeletions.forEach((context, url) => {
            const key = `${context.table || ''}|${context.id != null ? context.id : ''}`;
            if (!groups.has(key)) groups.set(key, { context, urls: [] });
            groups.get(key).urls.push(url);
        });
        this.pendingDeletions.clear();
        for (const { context, urls } of groups.values()) {
            await this.deleteImages(urls, context);
        }
    },

    discardPending() {
        this.pendingDeletions.clear();
    }
};

// Expose on window too: `const` creates a lexical global, not a window property,
// so `window.MediaUpload` was undefined in code that guards on it.
window.MediaUpload = MediaUpload;

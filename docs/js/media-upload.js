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
                    savedTokens[data.secure_url] = data.delete_token;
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

    async deleteImage(secureUrl) {
        if (!secureUrl || typeof secureUrl !== 'string' || !secureUrl.includes('cloudinary.com')) return;

        try {
            const savedTokens = JSON.parse(localStorage.getItem('cloudinary_delete_tokens') || '{}');
            const token = savedTokens[secureUrl];
            if (!token) return;

            const deleteUrl = `https://api.cloudinary.com/v1_1/${this.cloudName}/delete_by_token`;
            const response = await fetch(deleteUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ token })
            });

            if (response.ok) {
                delete savedTokens[secureUrl];
                localStorage.setItem('cloudinary_delete_tokens', JSON.stringify(savedTokens));
                console.log('Image deleted successfully using delete token');
            } else {
                console.warn('Could not delete image (token might have expired):', await response.text());
            }
        } catch (error) {
            console.error('Error in deleteImage:', error);
        }
    }
};

// Expose on window too: `const` creates a lexical global, not a window property,
// so `window.MediaUpload` was undefined in code that guards on it.
window.MediaUpload = MediaUpload;

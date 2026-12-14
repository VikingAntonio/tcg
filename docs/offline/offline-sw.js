// Service Worker del modo sin conexión.
//
// Se registra solo para /offline/, así que no interfiere con el sw.js del
// sitio principal. Sirve dos cosas:
//   - el "caparazón" de la app (HTML, CSS, JS, fuentes) desde Cache Storage;
//   - las imágenes de las cartas, guardadas por la sincronización.
importScripts('/offline/js/offline-version.js');
const META_CACHE = 'viking-offline-meta';
const SHELL_CACHE = 'viking-offline-shell-v1';
const IMAGE_CACHE = 'viking-offline-images-v1';
const CACHE_PREFIX = 'viking-offline-';

// Reverso genérico: si una imagen no está en la copia (o su origen la borró),
// se muestra un dorso de carta en vez de un recuadro roto.
const PLACEHOLDER = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420" viewBox="0 0 300 420">
<defs>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#1b2745"/><stop offset="1" stop-color="#080e1a"/>
</linearGradient>
<pattern id="p" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
<path d="M0 8h16" stroke="#16213e" stroke-width="2"/>
</pattern>
</defs>
<rect width="300" height="420" rx="14" fill="url(#g)" stroke="#2a3b61" stroke-width="3"/>
<rect x="10" y="10" width="280" height="400" rx="10" fill="url(#p)" opacity=".55"/>
<rect x="22" y="22" width="256" height="376" rx="8" fill="none" stroke="#39507f" stroke-width="2"/>
<circle cx="150" cy="210" r="62" fill="none" stroke="#39507f" stroke-width="2"/>
<circle cx="150" cy="210" r="40" fill="#0e1830" stroke="#4a6499" stroke-width="2"/>
<circle cx="150" cy="210" r="12" fill="#39507f" opacity=".8"/>
</svg>`;

function placeholderResponse() {
    return new Response(PLACEHOLDER, {
        status: 200,
        headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store' }
    });
}

// Debe coincidir con imageTarget() de offline-sync.js.
function imageCandidates(rawUrl) {
    const candidates = [rawUrl];
    try {
        const parsed = new URL(rawUrl);
        const host = parsed.hostname.toLowerCase();

        if (host === 'images.ygoprodeck.com') {
            const m = parsed.pathname.match(/\/images\/(cards(?:_small|_cropped)?)\/([^/]+)$/);
            if (m) {
                const file = m[2];
                candidates.unshift(
                    `https://images.ygoprodeck.com/images/cards/${file}`,
                    `https://images.ygoprodeck.com/images/cards_small/${file}`,
                    `https://images.ygoprodeck.com/images/cards_cropped/${file}`
                );
            }
        }

        if (host === 'assets.tcgdex.net') {
            const m = parsed.pathname.match(/^(.*\/)(high|low)\.(webp|png|jpg)$/);
            if (m) {
                candidates.unshift(
                    `${parsed.origin}${m[1]}low.${m[3]}`,
                    `${parsed.origin}${m[1]}high.${m[3]}`
                );
            }
        }

        if (host === 'res.cloudinary.com' && parsed.pathname.includes('/image/upload/')) {
            const uploadIdx = parsed.pathname.indexOf('/image/upload/');
            const cloudPath = parsed.pathname.slice(0, uploadIdx);
            const rest = parsed.pathname.slice(uploadIdx + '/image/upload/'.length);
            const segments = rest.split('/');
            const first = segments[0] || '';
            const isTransform = segments.length > 1 && (/^[a-z]{1,3}_/i.test(first) || first.includes(','));
            const publicId = (isTransform ? segments.slice(1).join('/') : rest).replace(/^v\d+\//, '');
            candidates.push(`${parsed.origin}${cloudPath}/image/upload/${publicId}`);
        }
    } catch (e) { /* URL inválida */ }
    return candidates;
}

const SHELL_PREFIXES = ['/offline/', '/js/', '/css/', '/img/', '/images/'];
const SHELL_FILES = ['/favi.png'];

function isShellRequest(url) {
    if (url.origin !== self.location.origin) return false;
    return SHELL_FILES.includes(url.pathname) || SHELL_PREFIXES.some(p => url.pathname.startsWith(p));
}

function isImageRequest(request, url) {
    // El modelo y sus buffers no son imágenes aunque vengan del CDN de imágenes.
    if (MODEL_EXT.test(url.pathname)) return false;
    if (request.destination === 'image') return true;
    if (/\.(jpe?g|png|webp|gif|avif|bmp|svg)(\?|$)/i.test(url.pathname)) return true;
    return ['images.ygoprodeck.com', 'assets.tcgdex.net', 'res.cloudinary.com', 'images.tcgplayer.com']
        .includes(url.hostname.toLowerCase());
}

// Las imágenes viven en IndexedDB (ver js/offline-db.js): el Service Worker del
// sitio borra las cachés que no conoce y se llevaría por delante la copia.
const MEDIA_DB = 'viking-offline';
const MEDIA_STORE = 'images';
const MODEL_STORE = 'models';

function readStoredBlob(storeName, key) {
    return new Promise(resolve => {
        let request;
        try {
            request = indexedDB.open(MEDIA_DB, 3);
        } catch (e) {
            resolve(null);
            return;
        }
        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
            if (!db.objectStoreNames.contains('tables')) db.createObjectStore('tables');
            if (!db.objectStoreNames.contains(MEDIA_STORE)) db.createObjectStore(MEDIA_STORE);
            if (!db.objectStoreNames.contains(MODEL_STORE)) db.createObjectStore(MODEL_STORE);
        };
        request.onerror = () => resolve(null);
        request.onsuccess = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(storeName)) {
                resolve(null);
                return;
            }
            let get;
            try {
                get = db.transaction(storeName, 'readonly').objectStore(storeName).get(key);
            } catch (e) {
                resolve(null);
                return;
            }
            get.onsuccess = () => resolve(get.result || null);
            get.onerror = () => resolve(null);
        };
    });
}

function readImageBlob(key) {
    return readStoredBlob(MEDIA_STORE, key);
}

function readModelBlob(key) {
    return readStoredBlob(MODEL_STORE, key);
}

// Modelo 3D del asistente y sus archivos: .glb/.gltf, buffers y texturas de un
// .gltf antiguo. Se sirven por URL exacta (la que pide el visor).
const MODEL_EXT = /\.(glb|gltf|glbin|bin|ktx2|basis|drc|hdr)(\?|$)/i;

function isModelRequest(url) {
    if (MODEL_EXT.test(url.pathname)) return true;
    const host = url.hostname.toLowerCase();
    if (host === 'res.cloudinary.com' && url.pathname.includes('/raw/upload/')) return true;
    return url.pathname.includes('/storage/v1/object/public/spirits/');
}

async function modelResponse(event, url) {
    const blob = await readModelBlob(url.href);
    if (blob) {
        return new Response(blob, {
            headers: {
                'Content-Type': blob.type || 'application/octet-stream',
                'Cache-Control': 'no-store'
            }
        });
    }
    if (!self.navigator.onLine) return new Response('', { status: 404 });
    try {
        return await fetch(event.request);
    } catch (e) {
        return new Response('', { status: 404 });
    }
}

async function matchImage(cache, rawUrl) {
    for (const key of imageCandidates(rawUrl)) {
        const hit = await cache.match(key);
        if (hit) return hit;
        const blob = await readImageBlob(key);
        if (blob) {
            return new Response(blob, {
                headers: {
                    'Content-Type': blob.type || 'image/webp',
                    'Cache-Control': 'no-store',
                    'Access-Control-Allow-Origin': '*'
                }
            });
        }
    }
    return null;
}

async function imageResponse(event, url) {
    const cache = await caches.open(IMAGE_CACHE);
    const cached = await matchImage(cache, event.request.url);
    if (cached) return cached;
    if (!self.navigator.onLine) return placeholderResponse();
    try {
        return await fetch(event.request);
    } catch (e) {
        return placeholderResponse();
    }
}

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(SHELL_CACHE);
        const core = ['/offline/', '/offline/index.html', '/offline/offline.css'];
        await Promise.all(core.map(async url => {
            try {
                const res = await fetch(url, { cache: 'no-cache' });
                if (res.ok) await cache.put(url, res);
            } catch (e) { /* se reintenta al sincronizar */ }
        }));
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names
            .filter(name => name.startsWith(CACHE_PREFIX) && name !== SHELL_CACHE && name !== IMAGE_CACHE && name !== META_CACHE)
            .map(name => caches.delete(name)));

        // No se borra el caparazón al cambiar de versión: si el usuario abre
        // la app sin internet antes de que termine la actualización, la copia
        // anterior sigue sirviendo. `precacheShell()` sobrescribe los archivos
        // y solo entonces registra la versión nueva.
        await self.clients.claim();
    })());
});

self.addEventListener('message', event => {
    if (!event.data) return;
    if (event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
        return;
    }
    if (event.data.type === 'PURGE_SHELL') {
        // Se conserva el caparazón anterior. Las descargas de precacheShell()
        // usan cache:'reload', así que no necesitan que se borre la caché.
        const port = event.ports && event.ports[0];
        if (port) port.postMessage('ok');
    }
});

self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET') return;

    let url;
    try { url = new URL(request.url); } catch (e) { return; }

    if (url.origin === self.location.origin && url.pathname.startsWith('/rest/v1')) return;

    // Las imágenes del propio sitio (reversos de carta, máscaras) viven en el
    // caparazón; solo las de fuera se buscan en la caché de imágenes.
    if (isImageRequest(request, url) && url.origin !== self.location.origin) {
        // respondWith debe llamarse en el mismo tick del evento.
        event.respondWith(imageResponse(event, url));
        return;
    }

    // Modelo 3D del asistente (.glb/.gltf, buffers y texturas de un .gltf).
    // Va después de las imágenes: las texturas de un .gltf son <img> y se
    // sirven desde el almacén de imágenes.
    if (url.origin !== self.location.origin && isModelRequest(url)) {
        event.respondWith(modelResponse(event, url));
        return;
    }

    if (request.mode === 'navigate') {
        event.respondWith((async () => {
            const cache = await caches.open(SHELL_CACHE);
            const cached = await cache.match(request, { ignoreSearch: true });
            if (cached) return cached;
            try {
                const response = await fetch(request);
                if (response.ok && url.origin === self.location.origin) cache.put(request, response.clone()).catch(() => {});
                return response;
            } catch (e) {
                const fallback = await cache.match('/offline/index.html');
                if (fallback) return fallback;
                return new Response('Sin conexión. Abre la app desde el acceso directo.', {
                    status: 503,
                    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
                });
            }
        })());
        return;
    }

    if (isShellRequest(url)) {
        // La sincronización pide los archivos con cache:'reload' para traer la
        // versión nueva; si se contestara desde aquí nunca se actualizaría.
        // Al recargar la página el navegador también marca los subrecursos
        // como `reload`; sin conexión eso no puede saltarse la caché o la app
        // abriría sin CSS/JS. Solo se busca red cuando hay conexión.
        const wantsFresh = self.navigator.onLine &&
            (request.cache === 'reload' || request.cache === 'no-store');
        event.respondWith((async () => {
            const cache = await caches.open(SHELL_CACHE);
            if (!wantsFresh) {
                const cached = await cache.match(request, { ignoreSearch: true });
                if (cached) return cached;
            }
            try {
                const response = await fetch(request);
                if (response.ok) cache.put(request, response.clone()).catch(() => {});
                return response;
            } catch (e) {
                return new Response('', { status: 504 });
            }
        })());
    }
});

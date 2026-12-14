/**
 * chess-piece-art.js — normaliza el tamaño visual de las piezas de ajedrez.
 *
 * Las imágenes subidas pueden traer distinto margen transparente o distinta
 * escala interna. Este módulo mide la caja real del dibujo (canal alfa) y
 * escala cada pieza a una altura objetivo según su tipo, centrando el dibujo
 * dentro de la casilla. Así el rey/dama siempre quedan por encima del peón
 * sin salirse del cuadro, sin importar cómo se subió la imagen.
 *
 * Uso:
 *   ChessPieceArt.apply(imgElement, 'K', urlOriginal, { scale: 1 });
 *
 * Si la imagen no permite leer píxeles (CORS), no se toca y se queda el
 * object-fit: contain normal del CSS.
 */
(function () {
    'use strict';

    // Altura objetivo del dibujo respecto al contenedor (la casilla o el
    // recuadro de la pieza). El peón es el más bajo; rey y dama los más altos.
    const TARGET = { K: 0.94, Q: 0.90, R: 0.82, B: 0.84, N: 0.84, P: 0.68 };
    const MAX_WIDTH = 0.94;
    const MAX_IMAGE_SCALE = 4.5;
    const ALPHA_MIN = 16;
    const METRICS_MAX_PX = 256;

    const metrics = new Map();
    const pending = new Map();
    const refs = new Map();

    function optimize(url, width) {
        if (!url) return url;
        if (url.indexOf('/image/upload/') === -1) return url;
        if (/\/image\/upload\/[^/]*(?:f_auto|q_auto|w_\d+)/.test(url)) return url;
        return url.replace('/image/upload/', '/image/upload/f_auto,q_auto,w_' + width + ',c_limit/');
    }

    function apply(img, type, url, options) {
        if (!img || !url) return;
        const scale = options && Number(options.scale) > 0 ? Number(options.scale) : 1;
        img.dataset.chessArtType = type;
        img.dataset.chessArtScale = String(scale);

        let set = refs.get(url);
        if (!set) {
            set = new Set();
            refs.set(url, set);
        }
        set.add(img);

        const cached = metrics.get(url);
        if (cached) {
            size(img, type, cached, scale);
            return;
        }

        load(url).then((m) => {
            if (!m) return;
            metrics.set(url, m);
            const nodes = refs.get(url);
            if (!nodes) return;
            nodes.forEach((el) => {
                if (!el.isConnected) {
                    nodes.delete(el);
                    return;
                }
                const elScale = Number(el.dataset.chessArtScale) || 1;
                size(el, el.dataset.chessArtType || type, m, elScale);
            });
        });
    }

    function size(img, type, m, scale) {
        const base = (TARGET[type] || 0.86) * scale;
        const aspect = m.cw / m.ch;
        let target = base;
        const maxWidth = MAX_WIDTH * scale;
        if (target * aspect > maxWidth) target = maxWidth / aspect;
        target = Math.max(target, 0.35 * scale);

        let imageHeight = target * (m.ih / m.ch);
        if (imageHeight > MAX_IMAGE_SCALE) imageHeight = MAX_IMAGE_SCALE;

        img.style.height = (imageHeight * 100).toFixed(2) + '%';
        img.style.width = 'auto';
        img.style.maxWidth = 'none';
        img.style.maxHeight = 'none';
        img.style.objectFit = 'contain';
        img.style.transformOrigin = 'center center';
        img.style.transform = 'translate(' +
            ((0.5 - m.cx) * 100).toFixed(2) + '%, ' +
            ((0.5 - m.cy) * 100).toFixed(2) + '%)';
    }

    function load(url) {
        if (pending.has(url)) return pending.get(url);
        const promise = new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.decoding = 'async';
            img.onload = () => resolve(measure(img));
            img.onerror = () => resolve(null);
            img.src = optimize(url, 200);
        });
        pending.set(url, promise);
        return promise;
    }

    function measure(img) {
        try {
            const iw = img.naturalWidth;
            const ih = img.naturalHeight;
            if (!iw || !ih) return null;

            const scale = Math.min(1, METRICS_MAX_PX / Math.max(iw, ih));
            const w = Math.max(1, Math.round(iw * scale));
            const h = Math.max(1, Math.round(ih * scale));
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (!ctx) return null;
            ctx.clearRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);

            const data = ctx.getImageData(0, 0, w, h).data;
            let minX = w;
            let minY = h;
            let maxX = -1;
            let maxY = -1;
            for (let y = 0; y < h; y++) {
                const row = y * w * 4;
                for (let x = 0; x < w; x++) {
                    if (data[row + x * 4 + 3] > ALPHA_MIN) {
                        if (x < minX) minX = x;
                        if (x > maxX) maxX = x;
                        if (y < minY) minY = y;
                        if (y > maxY) maxY = y;
                    }
                }
            }
            if (maxX < minX || maxY < minY) return null;

            return {
                iw: iw,
                ih: ih,
                cw: (maxX - minX + 1) / w * iw,
                ch: (maxY - minY + 1) / h * ih,
                cx: (minX + maxX + 1) / (2 * w),
                cy: (minY + maxY + 1) / (2 * h)
            };
        } catch (err) {
            return null;
        }
    }

    window.ChessPieceArt = { apply: apply };
})();

// Interfaz del modo sin conexión: registro del Service Worker, panel de
// descarga/actualización y ajustes de la vista (sin carrito ni tienda).
(function () {
    const LS_STORE = 'tcg_offline_store';
    const LS_LAST_AUTO = 'tcg_offline_last_auto';
    const AUTO_SYNC_MS = 6 * 60 * 60 * 1000;

    const state = {
        syncing: false,
        repairingShell: false,
        abort: null,
        status: null,
        badgeTimer: null
    };

    function qs(sel) { return document.querySelector(sel); }

    function getStoreIdentifier() {
        const params = new URLSearchParams(location.search);
        return params.get('store') || params.get('id') || params.get('user') ||
            localStorage.getItem(LS_STORE) || '';
    }

    function saveStoreIdentifier(value) {
        if (!value) return;
        try { localStorage.setItem(LS_STORE, value); } catch (e) { /* ignore */ }
    }

    function formatDate(iso) {
        if (!iso) return 'nunca';
        try {
            return new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
        } catch (e) { return iso; }
    }

    function formatBytes(bytes) {
        if (!bytes && bytes !== 0) return '—';
        const units = ['B', 'KB', 'MB', 'GB'];
        let value = bytes;
        let unit = 0;
        while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit++; }
        return `${value.toFixed(value >= 10 || unit === 0 ? 0 : 1)} ${units[unit]}`;
    }

    // --------------------------------------------------------------- panel
    function buildPanel() {
        if (qs('#offline-panel')) return;

        const fab = document.createElement('button');
        fab.id = 'offline-fab';
        fab.type = 'button';
        fab.title = 'Copia sin conexión';
        fab.innerHTML = '<i class="fas fa-download"></i><span id="offline-fab-label">Descargar</span><span id="offline-fab-dot"></span>';
        document.body.appendChild(fab);

        const overlay = document.createElement('div');
        overlay.id = 'offline-panel';
        overlay.className = 'offline-overlay';
        overlay.innerHTML = `
            <div class="offline-card" role="dialog" aria-modal="true" aria-labelledby="offline-title">
                <button type="button" class="offline-close" id="offline-close" aria-label="Cerrar">&times;</button>
                <h2 id="offline-title"><i class="fas fa-wifi"></i> Offline</h2>
                <p class="offline-lead">Se descargarán tus decks, binders, álbumes, Wanted e inversiones con sus imágenes para abrirlos sin conexión.</p>

                <label class="offline-field" id="offline-store-field" hidden>
                    <span>Tienda o usuario</span>
                    <input type="text" id="offline-store-input" placeholder="ej. toonShop" autocomplete="off" spellcheck="false">
                </label>

                <div class="offline-progress" id="offline-progress" hidden>
                    <div class="offline-progress-track"><div class="offline-progress-bar" id="offline-progress-bar"></div></div>
                    <div class="offline-progress-text" id="offline-progress-text">Preparando…</div>
                </div>

                <div class="offline-status" id="offline-status"></div>

                <div class="offline-actions">
                    <button type="button" class="offline-btn primary" id="offline-sync-btn">
                        <i class="fas fa-cloud-download-alt"></i> <span id="offline-sync-label">Descargar</span>
                    </button>
                    <button type="button" class="offline-btn" id="offline-install-btn" title="Instalar en el dispositivo" hidden>
                        <i class="fas fa-download"></i> <span>Instalar</span>
                    </button>
                    <button type="button" class="offline-btn" id="offline-clear-btn" title="Borrar la copia">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        qs('#offline-fab').addEventListener('click', () => openPanel());
        qs('#offline-close').addEventListener('click', () => closePanel());
        overlay.addEventListener('click', e => { if (e.target === overlay) closePanel(); });

        qs('#offline-sync-btn').addEventListener('click', () => startSync({ interactive: true }));
        qs('#offline-install-btn').addEventListener('click', promptInstall);
        showInstallButton();
        qs('#offline-clear-btn').addEventListener('click', clearData);

        const input = qs('#offline-store-input');
        input.value = getStoreIdentifier();
        input.addEventListener('change', () => saveStoreIdentifier(input.value.trim()));
        syncStoreField();
    }

    // Se quita ?autostart de la URL: al recargar no vuelve a descargar.
    function stripAutostartParam() {
        try {
            const url = new URL(location.href);
            if (!url.searchParams.has('autostart') && !url.searchParams.has('sync')) return;
            url.searchParams.delete('autostart');
            url.searchParams.delete('sync');
            history.replaceState(null, '', url.pathname + url.search + url.hash);
        } catch (e) { /* sin soporte */ }
    }

    // El usuario ya viene definido (panel o copia anterior): sin campos.
    function syncStoreField() {
        const box = qs('#offline-store-field');
        const input = qs('#offline-store-input');
        if (!box) return;
        const known = !!(input && input.value.trim()) || !!getStoreIdentifier();
        box.hidden = known;
    }

    function openPanel() {
        buildPanel();
        const overlay = qs('#offline-panel');
        overlay.classList.add('active');
        renderStatus();
    }

    function closePanel() {
        const overlay = qs('#offline-panel');
        if (overlay) overlay.classList.remove('active');
    }

    async function renderStatus() {
        const box = qs('#offline-status');
        if (!box) return;
        const status = await OfflineSync.getStatus();
        state.status = status;
        const meta = status.meta;

        if (!meta || meta.complete === false) {
            box.innerHTML = `
                <div class="offline-status-row"><span>Estado</span><strong>Sin copia descargada</strong></div>
                <div class="offline-status-note">${navigator.onLine
                    ? 'Pulsa «Descargar» para tenerlo disponible sin conexión.'
                    : 'Conéctate a internet para poder descargar la copia.'}</div>`;
        } else {
            const c = meta.counts || {};
            const usage = status.estimate && status.estimate.usage ? formatBytes(status.estimate.usage) : '—';
            box.innerHTML = `
                <div class="offline-status-row"><span>Tienda</span><strong>${escapeHtml(meta.storeName || meta.storeIdentifier || '—')}</strong></div>
                <div class="offline-status-row"><span>Última actualización</span><strong>${formatDate(meta.syncedAt)}</strong></div>
                <div class="offline-status-row"><span>Decks / cartas</span><strong>${c.decks || 0} / ${c.deckCards || 0}</strong></div>
                <div class="offline-status-row"><span>Binders / cartas</span><strong>${c.binders || 0} / ${c.binderCards || 0}</strong></div>
                <div class="offline-status-row"><span>Colecciones / cartas</span><strong>${c.investmentCategories || 0} / ${c.investmentCards || 0}</strong></div>
                <div class="offline-status-row"><span>Álbumes / cartas</span><strong>${c.albums || 0} / ${c.albumCards || 0}</strong></div>
                <div class="offline-status-row"><span>Wanted</span><strong>${c.wishlist || 0}</strong></div>
                <div class="offline-status-row"><span>Imágenes guardadas</span><strong>${status.imageCount}</strong></div>
                ${status.meta && status.meta.images && status.meta.images.recovered ? `<div class="offline-status-row"><span>Recuperadas de la base externa</span><strong>${status.meta.images.recovered}</strong></div>` : ''}
                ${status.meta && status.meta.images && status.meta.images.failed ? `<div class="offline-status-row"><span>Sin imagen disponible</span><strong>${status.meta.images.failed}</strong></div>` : ''}
                <div class="offline-status-row"><span>Espacio usado</span><strong>${usage}</strong></div>
                ${meta.images && meta.images.failed ? `<div class="offline-status-note">${meta.images.failed === 1 ? '1 imagen no está disponible en su origen' : `${meta.images.failed} imágenes no están disponibles en su origen`}; el resto está completo.</div>` : ''}
            `;
        }
        updateFab(meta);
    }

    function updateFab(meta) {
        const dot = qs('#offline-fab-dot');
        if (!dot) return;
        dot.className = meta ? 'is-ok' : 'is-empty';
        dot.title = meta ? `Copia del ${formatDate(meta.syncedAt)}` : 'Sin copia';
        const label = qs('#offline-fab-label');
        if (label) label.textContent = 'Offline';
        const syncLabel = qs('#offline-sync-label');
        if (syncLabel) syncLabel.textContent = meta ? 'Actualizar' : 'Descargar';
    }

    function escapeHtml(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[ch]));
    }

    // -------------------------------------------------------------- sync
    function setProgress(percent, text) {
        const box = qs('#offline-progress');
        const bar = qs('#offline-progress-bar');
        const label = qs('#offline-progress-text');
        if (!box) return;
        box.hidden = false;
        if (bar) bar.style.width = `${Math.max(0, Math.min(100, percent))}%`;
        if (label) label.textContent = text;
    }

    function handleProgress(info) {
        if (!info) return;
        if (info.phase === 'store' || info.phase === 'data') {
            setProgress(12, info.message || 'Descargando datos…');
        } else if (info.phase === 'images') {
            const pct = info.total ? 15 + (info.done / info.total) * 70 : 30;
            const label = info.message || `Imágenes ${info.done} / ${info.total}${info.failed ? ` · ${info.failed} con error` : ''}`;
            setProgress(pct, label);
        } else if (info.phase === 'shell') {
            const pct = 85 + (info.total ? (info.done / info.total) * 14 : 0);
            setProgress(pct, `Preparando la app ${info.done} / ${info.total}`);
        } else if (info.phase === 'done') {
            setProgress(100, info.message || 'Listo');
        }
    }

    async function startSync(options) {
        const opts = options || {};
        if (state.syncing) return;
        if (!navigator.onLine) {
            if (opts.interactive) alert('Necesitas internet para descargar o actualizar la copia.');
            return;
        }

        buildPanel();
        const input = qs('#offline-store-input');
        const identifier = (input && input.value.trim()) || getStoreIdentifier();
        if (!identifier) {
            openPanel();
            if (input) input.focus();
            return;
        }
        saveStoreIdentifier(identifier);

        const quality = 'optimized';
        const syncBtn = qs('#offline-sync-btn');

        state.syncing = true;
        state.abort = new AbortController();
        if (syncBtn) { syncBtn.disabled = true; syncBtn.classList.add('loading'); }
        const statusBox = qs('#offline-status');
        if (statusBox) statusBox.hidden = true;
        const syncLabel = qs('#offline-sync-label');
        if (syncLabel) syncLabel.textContent = 'Descargando…';
        setProgress(2, 'Iniciando…');

        try {
            if (navigator.storage && navigator.storage.persist) {
                try { await navigator.storage.persist(); } catch (e) { /* opcional */ }
            }

            const result = await OfflineSync.run({
                store: identifier,
                quality,
                forceImages: false,
                onProgress: handleProgress,
                signal: state.abort.signal
            });

            setProgress(100, 'Copia sin conexión lista');
            if (opts.interactive) {
                setTimeout(() => {
                    if (window.Swal) {
                        Swal.fire({
                            icon: 'success',
                            title: 'Listo',
                            html: `<div style="text-align:left;font-size:.9rem">
                                <div>Decks: <b>${result.counts.decks}</b> (${result.counts.deckCards} cartas)</div>
                                <div>Binders: <b>${result.counts.binders}</b> (${result.counts.binderCards} cartas)</div>
                                <div>Colecciones: <b>${result.counts.investmentCategories}</b> (${result.counts.investmentCards} cartas)</div>
                                <div>Álbumes: <b>${result.counts.albums}</b> (${result.counts.albumCards} cartas)</div>
                                <div>Wanted: <b>${result.counts.wishlist}</b></div>
                                <div>Imágenes: <b>${result.images.total - result.images.failed}</b> de ${result.images.total}${result.images.recovered ? ` (${result.images.recovered} recuperadas)` : ''}</div>
                                <div style="margin-top:8px">Ya está disponible sin conexión.</div>
                            </div>`,
                            confirmButtonText: 'Entendido'
                        }).then(() => closePanel());
                    } else {
                        closePanel();
                    }
                }, 350);
            }
        } catch (err) {
            console.error('Error en la sincronización offline:', err);
            setProgress(0, 'Error: ' + (err && err.message ? err.message : 'no se pudo descargar'));
            if (opts.interactive) {
                if (window.Swal) {
                    Swal.fire({ icon: 'error', title: 'No se pudo descargar', text: (err && err.message) || 'Revisa tu conexión.' });
                } else {
                    alert('No se pudo descargar: ' + ((err && err.message) || ''));
                }
            }
        } finally {
            state.syncing = false;
            state.abort = null;
            if (syncBtn) { syncBtn.disabled = false; syncBtn.classList.remove('loading'); }
            if (statusBox) statusBox.hidden = false;
            renderStatus();
        }
    }

    async function clearData() {
        const confirmed = window.Swal
            ? (await Swal.fire({
                icon: 'warning',
                title: '¿Borrar la copia sin conexión?',
                text: 'Se eliminarán los datos y las imágenes descargadas.',
                showCancelButton: true,
                confirmButtonText: 'Sí, borrar',
                cancelButtonText: 'Cancelar'
            })).isConfirmed
            : confirm('¿Borrar la copia sin conexión?');

        if (!confirmed) return;
        await OfflineSync.clear();
        await renderStatus();
        if (window.Swal) Swal.fire({ icon: 'success', title: 'Copia borrada', timer: 1200, showConfirmButton: false });
    }

    // El tablero móvil y el de escritorio no se pueden alternar sin conexión:
    // se elige por pantalla táctil y tamaño, que no dependen de la red.
    function isMobileDevice() {
        const ua = navigator.userAgent || '';
        const touch = (navigator.maxTouchPoints || 0) > 1 || 'ontouchstart' in window;
        const small = Math.min(window.innerWidth, window.innerHeight) <= 768;
        return /Android|iPhone|iPad|iPod|Mobile|Tablet|Silk|Kindle/i.test(ua) || (touch && small);
    }

    // -------------------------------------------------------------- vista
    function tweakHomeMenu() {
        const grid = qs('#home-view .home-menu-grid');
        if (!grid) return;

        const allowed = ['binders', 'decks', 'wishlist', 'investments'];
        Array.from(grid.querySelectorAll('.home-menu-item')).forEach(item => {
            if (!allowed.includes(item.dataset.view)) item.remove();
        });

        if (!qs('#offline-albums-tile')) {
            const albums = document.createElement('div');
            albums.className = 'home-menu-item tile-yellow tile-wide';
            albums.id = 'offline-albums-tile';
            albums.innerHTML = '<span>Álbumes</span>';
            albums.addEventListener('click', async () => {
                if (!window.currentStoreId) {
                    try {
                        const user = await resolveUser(getStoreIdentifier());
                        if (user) window.currentStoreId = user.id;
                    } catch (e) { /* sin datos locales */ }
                }
                switchView('albums');
            });
            grid.insertBefore(albums, qs('#offline-duel-tile') || null);
        }

        if (!qs('#offline-duel-tile')) {
            const duel = document.createElement('div');
            duel.className = 'home-menu-item tile-cyan';
            duel.id = 'offline-duel-tile';
            duel.innerHTML = '<span>Jugar</span>';
            duel.addEventListener('click', () => {
                location.href = isMobileDevice() ? '/offline/configDuelMobile.html' : '/offline/configDuel.html';
            });
            grid.appendChild(duel);
        }

        ensureInstallTile(grid);

        if (!qs('#offline-magic-tile')) {
            const magic = document.createElement('div');
            magic.className = 'home-menu-item tile-purple';
            magic.id = 'offline-magic-tile';
            magic.innerHTML = '<span>Libre</span>';
            magic.addEventListener('click', () => { location.href = '/offline/configMagic.html'; });
            grid.appendChild(magic);
        }
    }

    // ------------------------------------------------------- instalación
    function isStandalone() {
        return window.matchMedia('(display-mode: standalone)').matches ||
            window.navigator.standalone === true;
    }

    function ensureInstallTile(grid) {
        const existing = qs('#offline-install-tile');
        if (isStandalone()) { if (existing) existing.remove(); return; }
        if (existing) return;
        const tile = document.createElement('div');
        tile.className = 'home-menu-item tile-green tile-wide';
        tile.id = 'offline-install-tile';
        tile.innerHTML = '<span>Instalar app</span>';
        tile.addEventListener('click', () => {
            if (installPrompt) promptInstall();
            else showInstallHelp();
        });
        grid.insertBefore(tile, grid.firstChild);
    }

    // Sin aviso del navegador (o ya instalada a mano) se explica el camino
    // corto del propio navegador.
    function showInstallHelp() {
        const html = `<div style="text-align:left;font-size:.9rem;line-height:1.5">
            <p style="margin:0 0 10px">Se instala desde el navegador, sin tiendas ni archivos:</p>
            <ol style="margin:0;padding-left:18px">
                <li>Abre el menú del navegador (los tres puntos o el botón Compartir).</li>
                <li>Elige «Instalar aplicación» o «Añadir a pantalla de inicio».</li>
                <li>Confirma. Queda un icono como cualquier otra app.</li>
            </ol>
        </div>`;
        if (window.Swal) Swal.fire({ icon: 'info', title: 'Instalar la app', html, confirmButtonText: 'Entendido' });
        else alert('Menú del navegador → Instalar aplicación / Añadir a pantalla de inicio.');
    }

    function updateConnectionBadge() {
        let badge = qs('#offline-connection-badge');
        if (!navigator.onLine) {
            if (!badge) {
                badge = document.createElement('div');
                badge.id = 'offline-connection-badge';
                badge.innerHTML = '<i class="fas fa-plane"></i> Sin conexión';
                document.body.appendChild(badge);
            }
            badge.style.display = '';
            badge.classList.remove('is-hidden');
            clearTimeout(state.badgeTimer);
            state.badgeTimer = setTimeout(() => badge.classList.add('is-hidden'), 6000);
        } else if (badge) {
            badge.style.display = 'none';
        }
    }

    // Instalación como app: el navegador avisa cuando se puede (Chrome). Si no
    // aparece el botón, se instala desde el menú del navegador.
    let installPrompt = null;

    function showInstallButton() {
        const btn = qs('#offline-install-btn');
        if (btn) btn.hidden = !installPrompt || isStandalone();
        const grid = qs('#home-view .home-menu-grid');
        if (grid) ensureInstallTile(grid);
    }

    async function promptInstall() {
        if (!installPrompt) { showInstallHelp(); return; }
        try {
            installPrompt.prompt();
            await installPrompt.userChoice;
        } catch (e) {
            // El navegador puede rechazar el aviso si ya se usó: se explica.
            showInstallHelp();
        }
        installPrompt = null;
        showInstallButton();
    }

    window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault();
        installPrompt = event;
        showInstallButton();
    });

    window.addEventListener('appinstalled', () => {
        installPrompt = null;
        showInstallButton();
    });

    function registerServiceWorker() {
        if (!('serviceWorker' in navigator)) return;
        const hadController = !!navigator.serviceWorker.controller;

        navigator.serviceWorker.register('/offline/offline-sw.js', { scope: '/offline/' })
            .then(reg => {
                if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
            })
            .catch(err => console.warn('Service Worker offline no registrado:', err && err.message));

        // Cuando el SW se actualiza y borra el caparazón viejo, se recarga una
        // sola vez para tomar los archivos nuevos.
        navigator.serviceWorker.addEventListener('controllerchange', () => {
            if (!hadController) return;
            // No cortar una sincronización a medias: el caparazón se
            // refresca solo en la próxima carga.
            if (state.repairingShell || state.syncing) return;
            if (sessionStorage.getItem('offline_sw_reloaded')) return;
            sessionStorage.setItem('offline_sw_reloaded', '1');
            location.reload();
        });
    }

    // En los configuradores de duelo, si el enlace trae ?deckId= se elige ese
    // deck automáticamente (la app solo lo agrega a la lista).
    async function preselectDeckFromUrl() {
        const params = new URLSearchParams(location.search);
        const deckId = params.get('deckId') || params.get('deck1');
        if (!deckId) return;
        if (!/configDuel/i.test(location.pathname)) return;

        for (let attempt = 0; attempt < 24; attempt++) {
            let applied = false;
            ['#practice-deck1', '#practice-deck2', '#host-deck'].forEach(selector => {
                const select = document.querySelector(selector);
                if (!select || !select.options.length) return;
                const option = Array.from(select.options).find(o => String(o.value) === String(deckId));
                if (!option) return;
                select.value = option.value;
                select.dispatchEvent(new Event('change', { bubbles: true }));
                const label = document.getElementById(selector.slice(1).replace(/^/, 'label-'));
                if (label) label.textContent = option.textContent;
                applied = true;
            });
            if (applied) return;
            await new Promise(resolve => setTimeout(resolve, 250));
        }
    }

    // Si el Service Worker borró el caparazón (versión nueva), se vuelve a
    // llenar en segundo plano sin volver a bajar imágenes.
    function purgeShellCache() {
        return new Promise(resolve => {
            const controller = navigator.serviceWorker && navigator.serviceWorker.controller;
            if (!controller) { resolve(); return; }
            try {
                const channel = new MessageChannel();
                channel.port1.onmessage = () => resolve();
                controller.postMessage({ type: 'PURGE_SHELL' }, [channel.port2]);
                setTimeout(resolve, 2000);
            } catch (e) { resolve(); }
        });
    }

    // El propio Service Worker puede contestar con archivos viejos si aún
    // corre una versión anterior; en ese caso hay que vaciar la caché.
    async function shellServingStaleFiles() {
        try {
            const res = await fetch('/offline/js/offline-version.js', { cache: 'reload' });
            const text = await res.text();
            const match = text.match(/OFFLINE_SHELL_VERSION\s*=\s*['"]([^'"]+)/);
            return !!match && match[1] !== self.OFFLINE_SHELL_VERSION;
        } catch (e) {
            return false;
        }
    }

    async function ensureShell() {
        if (!navigator.onLine || state.repairingShell) return;
        try {
            const status = await OfflineSync.getStatus();
            if (status.shell && status.shell.version === status.shellVersion) return;
            state.repairingShell = true;
            // Sin purga: precacheShell sobrescribe cada archivo, así que una
            // sincronización interrumpida deja la copia anterior intacta.
            if (await shellServingStaleFiles()) await purgeShellCache();
            // Solo archivos de la app: los datos se descargan cuando el usuario
            // pulsa «Descargar».
            await OfflineSync.precacheShell(() => {});
        } catch (e) {
            console.warn('No se pudo refrescar el caparazón:', e && e.message);
        } finally {
            state.repairingShell = false;
        }
    }

    function maybeAutoSync(onReconnect) {
        if (!navigator.onLine) return;
        const last = parseInt(localStorage.getItem(LS_LAST_AUTO) || '0', 10);
        const wait = onReconnect ? 60 * 1000 : AUTO_SYNC_MS;
        if (Date.now() - last < wait) return;

        OfflineSync.getStatus().then(status => {
            const meta = status.meta;
            if (!meta) return;
            const age = Date.now() - new Date(meta.syncedAt).getTime();
            if (age < (onReconnect ? 60 * 1000 : AUTO_SYNC_MS)) return;
            localStorage.setItem(LS_LAST_AUTO, String(Date.now()));
            // Silencioso: sin panel ni avisos; si falla, la copia anterior sigue.
            startSync({ interactive: false });
        });
    }

    // En los tableros de juego el botón estorba: se oculta y se actualiza
    // desde el menú.
    const GAME_BOARD = /(duel|duelmobile|magic|magicMobile)\.html$/.test(location.pathname);

    function init() {
        document.body.classList.add('offline-app');
        if (GAME_BOARD) document.body.classList.add('offline-hide-fab');
        buildPanel();
        tweakHomeMenu();
        updateConnectionBadge();
        registerServiceWorker();
        renderStatus();

        // Al recuperar la conexión se pone al día sola.
        window.addEventListener('online', () => { updateConnectionBadge(); maybeAutoSync(true); });
        window.addEventListener('offline', updateConnectionBadge);

        // Sin copia y sin tienda configurada: abrir el panel para guiar.
        preselectDeckFromUrl();

        // El caparazón se refresca siempre (haya o no datos); los datos se
        // piden desde el panel cuando todavía no hay copia.
        ensureShell();
        setTimeout(ensureShell, 5000);

        // La tienda del enlace se guarda para que la app instalada la recuerde
        // (su dirección de inicio no lleva parámetros).
        const params = new URLSearchParams(location.search);
        const storeParam = (params.get('store') || '').trim();
        if (storeParam) saveStoreIdentifier(storeParam);
        stripAutostartParam();

        // Nunca se descarga solo: se abre el panel y el usuario pulsa
        // «Descargar». Si ya hay copia, solo se comprueba si toca actualizar.
        OfflineSync.getStatus().then(status => {
            if (!status.meta || status.meta.complete === false) {
                syncStoreField();
                openPanel();
            } else {
                maybeAutoSync();
            }
        });
    }

    window.OfflineApp = {
        openPanel,
        closePanel,
        startSync,
        renderStatus,
        getStoreIdentifier,
        saveStoreIdentifier
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

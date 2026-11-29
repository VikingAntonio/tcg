// Interfaz del modo sin conexión: registro del Service Worker, panel de
// descarga/actualización y ajustes de la vista (sin carrito ni tienda).
(function () {
    const LS_STORE = 'tcg_offline_store';
    const LS_SKIP_INSTALL = 'tcg_offline_skip_install';

    const state = {
        syncing: false,
        repairingShell: false,
        abort: null,
        status: null,
        badgeTimer: null,
        installDismissed: false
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
                <p class="offline-lead" id="offline-lead">Primero se instala la app y después se descargan los datos.</p>

                <ol class="offline-steps" id="offline-steps">
                    <li id="offline-step-install"><span>1</span> Instalar la app</li>
                    <li id="offline-step-download"><span>2</span> Descargar los datos</li>
                    <li id="offline-step-ready"><span>3</span> Lista sin conexión</li>
                </ol>

                <label class="offline-field" id="offline-store-field" hidden>
                    <span>Tienda o usuario</span>
                    <input type="text" id="offline-store-input" placeholder="ej. toonShop" autocomplete="off" spellcheck="false">
                </label>

                <div class="offline-progress" id="offline-progress" hidden>
                    <div class="offline-progress-track"><div class="offline-progress-bar" id="offline-progress-bar"></div></div>
                    <div class="offline-progress-text" id="offline-progress-text">Preparando…</div>
                </div>

                <div class="offline-status" id="offline-status"></div>

                <div class="offline-actions" id="offline-actions">
                    <button type="button" class="offline-btn primary" id="offline-install-btn" hidden>
                        <i class="fas fa-download"></i> <span>Instalar app</span>
                    </button>
                    <button type="button" class="offline-btn primary" id="offline-sync-btn" hidden>
                        <i class="fas fa-cloud-download-alt"></i> <span id="offline-sync-label">Descargar</span>
                    </button>
                    <button type="button" class="offline-btn ghost" id="offline-update-btn" hidden>
                        <i class="fas fa-rotate"></i> <span>Actualizar ahora</span>
                    </button>
                </div>
                <button type="button" class="offline-link" id="offline-skip-install" hidden>Continuar sin instalar</button>
                <button type="button" class="offline-link" id="offline-install-link" hidden>Instalar en este dispositivo</button>
            </div>
        `;
        document.body.appendChild(overlay);

        qs('#offline-fab').addEventListener('click', () => openPanel());
        qs('#offline-close').addEventListener('click', () => closePanel());
        overlay.addEventListener('click', e => { if (e.target === overlay) closePanel(); });

        qs('#offline-sync-btn').addEventListener('click', () => startSync({ interactive: true }));
        qs('#offline-update-btn').addEventListener('click', () => startSync({ interactive: true }));
        qs('#offline-install-btn').addEventListener('click', promptInstall);
        qs('#offline-install-link').addEventListener('click', promptInstall);
        qs('#offline-skip-install').addEventListener('click', () => {
            state.installDismissed = true;
            try { localStorage.setItem(LS_SKIP_INSTALL, '1'); } catch (e) { /* ignore */ }
            applyPanelState();
        });
        showInstallButton();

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
                    ? 'Sin datos descargados todavía.'
                    : 'Sin conexión: para descargar la copia hace falta internet.'}</div>`;
        } else {
            const c = meta.counts || {};
            const usage = status.estimate && status.estimate.usage ? formatBytes(status.estimate.usage) : '';
            const sincronizando = state.syncing;
            const detalle = [
                `${c.decks || 0} decks`,
                `${c.deckCards || 0} cartas`,
                `${status.imageCount} imágenes`,
                usage ? `${usage} usados` : ''
            ].filter(Boolean).join(' · ');
            box.innerHTML = `
                <div class="offline-status-row"><span>Estado</span><strong>${sincronizando ? 'Actualizando…' : 'Al día'}</strong></div>
                <div class="offline-status-row"><span>Última actualización</span><strong>${formatDate(meta.syncedAt)}</strong></div>
                <div class="offline-status-note">${escapeHtml(detalle)}</div>
                ${meta.images && meta.images.failed ? `<div class="offline-status-note">${meta.images.failed === 1 ? '1 imagen no está disponible en su origen' : `${meta.images.failed} imágenes no están disponibles en su origen`}; el resto está completo.</div>` : ''}
            `;
        }
        const progress = qs('#offline-progress');
        if (progress && !state.syncing) progress.hidden = true;
        updateFab(meta);
        applyPanelState();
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

        const installTile = qs('#offline-install-tile');
        if (installTile) installTile.remove();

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


    // Sin aviso del navegador (o ya instalada a mano) se explica el camino
    // corto del propio navegador.
    function showInstallHelp() {
        const bloque = (icono, titulo, pasos) => `
            <div style="display:flex;gap:10px;align-items:flex-start;text-align:left;padding:10px 12px;margin-bottom:8px;border-radius:10px;background:#0b1220;border:1px solid rgba(255,255,255,.12)">
                <i class="fas ${icono}" style="color:#00d2ff;font-size:1rem;margin-top:2px"></i>
                <div>
                    <div style="font-weight:800;font-size:.8rem;color:#7dd3fc;margin-bottom:2px">${titulo}</div>
                    <div style="font-size:.8rem;color:#e2e8f0;line-height:1.4">${pasos}</div>
                </div>
            </div>`;
        const html = `<div style="font-size:.85rem">
            <p style="margin:0 0 10px;text-align:left;color:#cbd5e1">Se instala desde el navegador, sin tiendas ni archivos. Busca la opción en su menú:</p>
            ${bloque('fa-mobile-alt', 'Android · Chrome / Edge', 'Menú <b>⋮</b> arriba a la derecha → <b>Instalar aplicación</b> o <b>Añadir a pantalla de inicio</b>.')}
            ${bloque('fa-tablet-alt', 'iPhone / iPad · Safari', 'Botón <b>Compartir</b> (cuadrado con flecha) → <b>Añadir a pantalla de inicio</b>.')}
            ${bloque('fa-desktop', 'PC / Mac · Chrome / Edge', 'Icono de instalar en la barra de direcciones, o menú <b>⋮</b> → <b>Instalar aplicación</b>.')}
            <p style="margin:8px 0 0;text-align:left;color:#94a3b8;font-size:.78rem">Al confirmar queda un icono como cualquier app y se abre sin internet.</p>
        </div>`;
        if (window.Swal) {
            Swal.fire({
                icon: 'info',
                title: 'Instalar la app',
                html,
                confirmButtonText: 'Entendido',
                width: 420,
                background: '#0f172a',
                color: '#e5e7eb',
                confirmButtonColor: '#00a3c4'
            });
        } else {
            alert('Menú del navegador → Instalar aplicación / Añadir a pantalla de inicio.');
        }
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

    // El panel es un flujo de dos pasos: 1 instalar, 2 descargar. Cuando ya hay
    // copia solo queda el estado y, si hiciera falta, actualizar a mano.
    function applyPanelState() {
        const meta = state.status && state.status.meta;
        const ready = !!meta && meta.complete !== false;
        const installed = isStandalone() || state.installDismissed;
        // Aunque el navegador no ofrezca el aviso (Safari), se guía igual.
        const canInstall = !isStandalone();

        const installBtn = qs('#offline-install-btn');
        const syncBtn = qs('#offline-sync-btn');
        const updateBtn = qs('#offline-update-btn');
        const skip = qs('#offline-skip-install');
        const lead = qs('#offline-lead');

        const installLink = qs('#offline-install-link');
        const step1 = !ready && !installed && canInstall;
        if (installBtn) installBtn.hidden = !step1;
        if (syncBtn) syncBtn.hidden = ready || step1;
        if (updateBtn) updateBtn.hidden = !ready;
        if (skip) skip.hidden = !step1;
        if (installLink) installLink.hidden = isStandalone() || step1;

        if (lead) {
            if (ready) lead.textContent = 'Lista para usarla sin internet. Pulsa «Actualizar ahora» cuando quieras traer cambios nuevos.';
            else if (!installed && canInstall) lead.textContent = 'Paso 1: instala la app. En el paso 2 te pido descargar los datos.';
            else lead.textContent = 'Paso 2: descarga los datos para poder abrirla sin conexión.';
        }

        const stepInstall = qs('#offline-step-install');
        const stepDownload = qs('#offline-step-download');
        const stepReady = qs('#offline-step-ready');
        const mark = (el, cls) => { if (el) { el.classList.remove('done', 'now'); if (cls) el.classList.add(cls); } };
        if (ready) { mark(stepInstall, 'done'); mark(stepDownload, 'done'); mark(stepReady, 'now'); }
        else if (!installed && canInstall) { mark(stepInstall, 'now'); mark(stepDownload, null); mark(stepReady, null); }
        else { mark(stepInstall, 'done'); mark(stepDownload, 'now'); mark(stepReady, null); }

    }

    function showInstallButton() {
        applyPanelState();
    }

    async function promptInstall() {
        if (!installPrompt) { showInstallHelp(); return; }
        const prompt = installPrompt;
        installPrompt = null;
        let choice = null;
        try {
            prompt.prompt();
            // Si el navegador no muestra su aviso, esto no resuelve nunca: se
            // corta a los 8 s y se explican los pasos a mano.
            choice = await Promise.race([
                prompt.userChoice,
                new Promise(resolve => setTimeout(() => resolve(null), 8000))
            ]);
        } catch (e) {
            choice = null;
        }
        // Si no se completó (sin aviso, cerrado o sin respuesta), se muestran
        // los pasos a mano: nunca queda el usuario sin saber cómo instalarla.
        if (!choice || choice.outcome !== 'accepted') showInstallHelp();
        state.installDismissed = false;
        applyPanelState();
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


    // En los tableros de juego el botón estorba: se oculta y se actualiza
    // desde el menú.
    const GAME_BOARD = /(duel|duelmobile|magic|magicMobile)\.html$/.test(location.pathname);

    function init() {
        document.body.classList.add('offline-app');
        try { state.installDismissed = localStorage.getItem(LS_SKIP_INSTALL) === '1'; } catch (e) { /* ignore */ }
        if (GAME_BOARD) document.body.classList.add('offline-hide-fab');
        buildPanel();
        tweakHomeMenu();
        updateConnectionBadge();
        registerServiceWorker();
        renderStatus();

        window.addEventListener('online', updateConnectionBadge);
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

        // Nada se descarga ni se actualiza solo: al abrir solo se muestra el
        // estado, y el usuario decide con «Descargar» o «Actualizar ahora».
        OfflineSync.getStatus().then(status => {
            if (!status.meta || status.meta.complete === false) {
                syncStoreField();
                openPanel();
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

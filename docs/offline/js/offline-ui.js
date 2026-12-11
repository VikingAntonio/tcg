// Interfaz del modo sin conexión: registro del Service Worker, panel de
// descarga/actualización y ajustes de la vista (sin carrito ni tienda).
(function () {
    const LS_STORE = 'tcg_offline_store';
    const LS_SKIP_INSTALL = 'tcg_offline_skip_install';
    const LS_GATE_SEEN = 'tcg_offline_gate_seen';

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

    // Si se borraron los datos, la tienda del enlace se perdió: se usa la
    // sesión del panel para no quedarse sin poder descargar.
    function sessionStoreId() {
        try {
            const session = JSON.parse(localStorage.getItem('tcg_session') || 'null');
            return (session && (session.id || session.user_id)) || '';
        } catch (e) { return ''; }
    }

    function saveStoreIdentifier(value) {
        if (!value) return;
        try { localStorage.setItem(LS_STORE, value); } catch (e) { /* ignore */ }
    }


    // --------------------------------------------------------------- panel
    // El panel es SOLO la animación de descarga: ni pasos, ni estado, ni
    // botones extra. Se abre al actualizar y se cierra al terminar.
    function buildPanel() {
        if (qs('#offline-panel')) return;

        const fab = document.createElement('button');
        fab.id = 'offline-fab';
        fab.type = 'button';
        fab.title = 'Actualizar la copia sin conexión';
        fab.innerHTML = '<i class="fas fa-rotate"></i><span id="offline-fab-label">Actualizar</span><span id="offline-fab-dot"></span>';
        document.body.appendChild(fab);

        const overlay = document.createElement('div');
        overlay.id = 'offline-panel';
        overlay.className = 'offline-overlay';
        overlay.innerHTML = `
            <div class="offline-card offline-card-progress" role="dialog" aria-modal="true" aria-labelledby="offline-title">
                <button type="button" class="offline-close" id="offline-close" aria-label="Cerrar">&times;</button>
                <h2 id="offline-title"><i class="fas fa-cloud-arrow-down"></i> <span id="offline-title-text">Actualizando</span></h2>
                <div class="offline-progress" id="offline-progress">
                    <div class="offline-progress-track"><div class="offline-progress-bar" id="offline-progress-bar"></div></div>
                    <div class="offline-progress-text" id="offline-progress-text">Preparando…</div>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        qs('#offline-fab').addEventListener('click', () => startSync({ interactive: true }));
        qs('#offline-close').addEventListener('click', () => closePanel());
        overlay.addEventListener('click', e => { if (e.target === overlay) closePanel(); });

        // Botón rápido de instalar dentro del modo offline: hace lo mismo que
        // el aviso del navegador, sin tener que buscar el menú.
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.id = 'offline-install-chip';
        chip.innerHTML = '<i class="fas fa-download"></i> <span>Instalar app</span>';
        chip.addEventListener('click', () => requestInstall());
        document.body.appendChild(chip);
    }

    function isInstalled() {
        return isStandalone();
    }

    function toast(message) {
        if (!window.Swal) return;
        Swal.fire({
            icon: 'info',
            title: message,
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2600,
            timerProgressBar: true,
            background: '#0f172a',
            color: '#e5e7eb'
        });
    }

    // Un solo camino: si el navegador ofrece su aviso se usa; sino se muestran
    // los pasos. Si ya está instalada, se dice.
    async function requestInstall() {
        if (isInstalled()) { toast('La app ya está instalada'); return; }
        if (installPrompt) {
            // Si el aviso del navegador no se completa, se muestran los pasos.
            const outcome = await fireInstallPrompt();
            if (outcome !== 'accepted') showInstallHelp();
            return;
        }
        showInstallHelp();
    }

    function updateInstallChip() {
        const chip = qs('#offline-install-chip');
        if (!chip) return;
        // Solo en la web y con internet: dentro de la app instalada no molesta.
        chip.hidden = isInstalled() || !navigator.onLine;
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

    function openPanel() {
        buildPanel();
        const overlay = qs('#offline-panel');
        if (overlay) overlay.classList.add('active');
    }

    function closePanel() {
        const overlay = qs('#offline-panel');
        if (overlay) overlay.classList.remove('active');
    }

    function setTitle(text) {
        const el = qs('#offline-title-text');
        if (el) el.textContent = text;
    }

    // Solo el punto del botón: verde con copia, gris sin copia.
    function updateFab(meta) {
        const dot = qs('#offline-fab-dot');
        if (!dot) return;
        dot.className = meta ? 'is-ok' : 'is-empty';
        dot.title = meta ? 'Copia lista' : 'Sin copia';
    }

    async function renderStatus() {
        const status = await OfflineSync.getStatus();
        state.status = status;
        updateFab(status.meta);
        return status;
    }

    // -------------------------------------------------------------- sync
    function setProgress(percent, text) {
        const bar = qs('#offline-progress-bar');
        const label = qs('#offline-progress-text');
        if (bar) bar.style.width = `${Math.max(0, Math.min(100, percent))}%`;
        if (label) label.textContent = text;
    }

    function handleProgress(info) {
        if (!info) return;
        if (info.phase === 'store' || info.phase === 'data') {
            setProgress(12, info.message || 'Descargando datos…');
        } else if (info.phase === 'images') {
            const pct = info.total ? 15 + (info.done / info.total) * 70 : 30;
            setProgress(pct, `Imágenes ${info.done} / ${info.total}`);
        } else if (info.phase === 'assistant') {
            const pct = 70 + (info.total ? (info.done / info.total) * 12 : 0);
            setProgress(pct, info.total > 1 ? `Asistente ${info.done} / ${info.total}` : 'Preparando el asistente…');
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

        buildPanel();
        const identifier = getStoreIdentifier() ||
            (state.status && state.status.meta && state.status.meta.store) ||
            sessionStoreId() || '';
        if (!identifier) return;

        const openedAt = Date.now();
        // Cuando ya está todo bajado la sincronización dura un instante: se
        // deja la animación un momento visible para que se entienda que algo
        // pasó (nunca menos de 1,2 s).
        const minVisible = () => Math.max(800, 1200 - (Date.now() - openedAt));

        openPanel();
        const meta = state.status && state.status.meta;
        const hasCopy = !!(meta && meta.complete !== false);
        setTitle(hasCopy ? 'Actualizando' : 'Descargando');

        if (!navigator.onLine) {
            // Sin conexión no hay nada que descargar: se avisa dentro de la
            // animación y se cierra. Nunca un alert.
            setProgress(0, 'Sin conexión');
            setTimeout(() => closePanel(), 2200);
            return;
        }

        saveStoreIdentifier(identifier);
        state.syncing = true;
        state.abort = new AbortController();
        setProgress(2, 'Iniciando…');

        try {
            if (navigator.storage && navigator.storage.persist) {
                try { await navigator.storage.persist(); } catch (e) { /* opcional */ }
            }

            await OfflineSync.run({
                store: identifier,
                quality: 'optimized',
                forceImages: false,
                onProgress: handleProgress,
                signal: state.abort.signal
            });

            // Los datos ya están frescos en IndexedDB: repintar el inicio
            // para que los stickers/fondos recién configurados se vean sin
            // tener que cerrar y abrir la app.
            await applyOfflineCustomizations();

            setProgress(100, 'Listo');
            setTimeout(() => closePanel(), minVisible());
        } catch (err) {
            // Silencioso: la copia anterior sigue sirviendo. Sin Swal ni alert.
            console.warn('Sincronización offline incompleta:', err && err.message);
            setProgress(0, navigator.onLine ? 'No se pudo completar' : 'Sin conexión');
            setTimeout(() => closePanel(), Math.max(2200, minVisible()));
        } finally {
            state.syncing = false;
            state.abort = null;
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

        // Solo los slots que también existen en el link público, para que la
        // personalización de la tienda se aplique aquí igual que online.
        const allowed = ['binders', 'decks', 'wishlist', 'investments'];
        Array.from(grid.querySelectorAll('.home-menu-item')).forEach(item => {
            if (!allowed.includes(item.dataset.view)) item.remove();
        });

        ['#offline-duel-tile', '#offline-magic-tile', '#offline-install-tile'].forEach(sel => {
            const el = qs(sel);
            if (el) el.remove();
        });
    }

    // Jugar y Libre no son slots personalizables, así que no van en el inicio:
    // se ofrecen como opciones del asistente (Jugar ya viene en su menú).
    function injectAssistantGameOptions() {
        const apply = () => {
            const menu = qs('#michatbot-menu');
            if (!menu) return false;

            if (!qs('#michatbot-opt-play-magic')) {
                const item = document.createElement('div');
                item.className = 'michatbot-menu-item';
                item.id = 'michatbot-opt-play-magic';
                item.innerHTML = '<i class="fas fa-wand-sparkles"></i> Libre';
                const anchor = qs('#michatbot-opt-play-duel');
                if (anchor && anchor.parentNode === menu) anchor.after(item);
                else menu.insertBefore(item, menu.firstChild);
            }

            if (!qs('#michatbot-opt-play-chess')) {
                const item = document.createElement('div');
                item.className = 'michatbot-menu-item';
                item.id = 'michatbot-opt-play-chess';
                item.innerHTML = '<i class="fas fa-chess"></i> Ajedrez';
                const anchor = qs('#michatbot-opt-play-magic') || qs('#michatbot-opt-play-duel');
                if (anchor && anchor.parentNode === menu) anchor.after(item);
                else menu.insertBefore(item, menu.firstChild);
            }
            return true;
        };

        if (!apply()) {
            let tries = 0;
            const timer = setInterval(() => {
                if (apply() || ++tries > 60) clearInterval(timer);
            }, 250);
        }

        // Se atiende en captura para no depender de que el asistente haya
        // enlazado sus opciones (initMichatbot sale antes sin modelo) y para
        // que el handler propio de Jugar no navegue dos veces.
        document.addEventListener('click', e => {
            const item = e.target.closest && e.target.closest('#michatbot-opt-play-duel, #michatbot-opt-play-magic, #michatbot-opt-play-chess');
            if (!item) return;
            e.preventDefault();
            e.stopPropagation();
            const menu = qs('#michatbot-menu');
            if (window.jQuery && menu) window.jQuery(menu).fadeOut(250);
            else if (menu) menu.style.display = 'none';
            if (item.id === 'michatbot-opt-play-magic') {
                location.href = '/offline/configMagic.html';
            } else if (item.id === 'michatbot-opt-play-chess') {
                location.href = '/offline/configAjedrez.html?from=offline';
            } else {
                location.href = isMobileDevice() ? '/offline/configDuelMobile.html' : '/offline/configDuel.html';
            }
        }, true);
    }

    // La copia sin conexión ya trae `store_customizations` y sus imágenes.
    // Se lee siempre de IndexedDB (la copia más reciente) y se repinta, incluso
    // si ya había capas: así una actualización se ve al instante y un
    // `localStorage` viejo no tapa los stickers/fondos nuevos.
    async function applyOfflineCustomizations() {
        try {
            const grid = qs('#home-view .home-menu-grid');
            if (!grid || typeof window.renderStoreCustomizationsOnPublic !== 'function') return;
            const users = await OfflineDB.getTable('usuarios');
            const store = (users || [])[0];
            if (!store || !store.id) return;

            let data = null;
            const rows = await OfflineDB.getTable('store_customizations');
            data = (rows || []).find(row => String(row.user_id) === String(store.id)) || null;
            if (!data) {
                try {
                    const cached = localStorage.getItem(`tcg_customization_${store.id}`);
                    if (cached) data = JSON.parse(cached);
                } catch (e) { /* caché ilegible */ }
            }
            if (!data) return;
            window.renderStoreCustomizationsOnPublic(data);
        } catch (e) {
            console.warn('No se pudieron aplicar las personalizaciones sin conexión:', e && e.message);
        }
    }

    // ------------------------------------------------------- instalación
    // Algunos navegadores abren el acceso directo como pestaña (sin
    // display-mode), así que también se marcan otras pistas.
    function isStandalone() {
        try {
            if (window.navigator.standalone === true) return true;
            if (document.referrer && document.referrer.startsWith('android-app://')) return true;
            return ['standalone', 'minimal-ui', 'fullscreen', 'window-controls-overlay']
                .some(mode => window.matchMedia(`(display-mode: ${mode})`).matches);
        } catch (e) {
            return false;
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

    // Guía de instalación: se muestra al entrar desde el slot de Offline si
    // la app no está instalada, antes de descargar nada.
    function installGuideHtml() {
        const bloque = (icono, titulo, pasos) => `
            <div style="display:flex;gap:10px;align-items:flex-start;text-align:left;padding:10px 12px;margin-bottom:8px;border-radius:10px;background:#0b1220;border:1px solid rgba(255,255,255,.12)">
                <i class="fas ${icono}" style="color:#00d2ff;font-size:1rem;margin-top:2px"></i>
                <div>
                    <div style="font-weight:800;font-size:.8rem;color:#7dd3fc;margin-bottom:2px">${titulo}</div>
                    <div style="font-size:.8rem;color:#e2e8f0;line-height:1.4">${pasos}</div>
                </div>
            </div>`;
        return `<div style="font-size:.85rem">
            <p style="margin:0 0 10px;text-align:left;color:#cbd5e1">Para usarla sin internet, sigue estos pasos:</p>
            ${bloque('fa-mobile-alt', 'Android · Chrome / Edge', 'Menú <b>⋮</b> arriba a la derecha → <b>Instalar aplicación</b> o <b>Añadir a pantalla de inicio</b>.')}
            ${bloque('fa-tablet-alt', 'iPhone / iPad · Safari', 'Botón <b>Compartir</b> (cuadrado con flecha) → <b>Añadir a pantalla de inicio</b>.')}
            ${bloque('fa-desktop', 'PC / Mac · Chrome / Edge', 'Icono de instalar en la barra de direcciones, o menú <b>⋮</b> → <b>Instalar aplicación</b>.')}
            <p style="margin:8px 0 0;text-align:left;color:#94a3b8;font-size:.78rem">Al terminar queda un icono como cualquier app y se abre sin internet.</p>
        </div>`;
    }

    function showInstallHelp() {
        if (!window.Swal) return;
        Swal.fire({
            icon: 'info',
            title: 'Instalar la app',
            html: installGuideHtml(),
            confirmButtonText: 'Entendido',
            width: 420,
            background: '#0f172a',
            color: '#e5e7eb',
            confirmButtonColor: '#00a3c4'
        });
    }

    // Aviso nativo del navegador. Si no se completa, no se insiste: la guía
    // ya se mostró antes.
    async function fireInstallPrompt() {
        if (!installPrompt) return null;
        const prompt = installPrompt;
        installPrompt = null;
        try {
            prompt.prompt();
            const choice = await Promise.race([
                prompt.userChoice,
                new Promise(resolve => setTimeout(() => resolve(null), 8000))
            ]);
            return choice && choice.outcome;
        } catch (e) { return null; }
    }

    function isEntryPage() {
        return /\/offline\/(index\.html)?$/.test(location.pathname);
    }

    function gateAlreadyShown() {
        try { return localStorage.getItem(LS_GATE_SEEN) === '1'; } catch (e) { return false; }
    }

    function markGateShown() {
        try { localStorage.setItem(LS_GATE_SEEN, '1'); } catch (e) { /* ignore */ }
    }

    // Los pasos de instalación salen UNA vez. Ya instalada (o ya vista la
    // guía) no vuelven a aparecer al recargar.
    async function ensureInstalledGate() {
        if (isStandalone() || state.installDismissed || !isEntryPage()) return;
        if (!navigator.onLine || gateAlreadyShown()) return;
        markGateShown();
        if (!window.Swal) return;
        const res = await Swal.fire({
            title: 'Instala la app',
            html: installGuideHtml(),
            width: 420,
            background: '#0f172a',
            color: '#e5e7eb',
            confirmButtonColor: '#00a3c4',
            confirmButtonText: 'Instalar ahora',
            cancelButtonText: 'Continuar sin instalar',
            showCancelButton: true,
            allowOutsideClick: false
        });
        if (res.isConfirmed) {
            if (installPrompt) await fireInstallPrompt();
            else toast('Si no sale el aviso del navegador, usa los pasos de arriba');
        } else if (res.dismiss === Swal.DismissReason.cancel) {
            state.installDismissed = true;
            try { localStorage.setItem(LS_SKIP_INSTALL, '1'); } catch (e) { /* ignore */ }
        }
    }

    window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault();
        installPrompt = event;
    });

    window.addEventListener('appinstalled', () => {
        installPrompt = null;
        markGateShown();
        updateInstallChip();
        toast('App instalada');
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

    // Se vuelve a llenar el caparazón en segundo plano sin borrar el anterior:
    // si la actualización se corta, la copia vieja sigue funcionando sin
    // conexión. precacheShell() pide los archivos con cache:'reload'.
    async function ensureShell() {
        if (!navigator.onLine || state.repairingShell) return;
        try {
            const status = await OfflineSync.getStatus();
            if (status.shell && status.shell.version === status.shellVersion) return;
            state.repairingShell = true;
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
    const GAME_BOARD = /(duel|duelmobile|magic|magicMobile|ajedrez)\.html$/.test(location.pathname);

    // La copia offline no escribe en el servidor. Cualquier aviso de "no se
    // pudo guardar" es ruido: el dato y la imagen ya se ven bien en local.
    // Se silencia siempre en modo offline (no solo sin red), porque el cliente
    // local también devuelve error de escritura con internet disponible.
    function silenceWriteErrors() {
        if (!window.Swal || window.__offlineSwalPatched) return;
        window.__offlineSwalPatched = true;
        const original = window.Swal.fire.bind(window.Swal);
        window.Swal.fire = function (...args) {
            const opts = args[0];
            const silenciar = (window.OFFLINE_MODE || !navigator.onLine) &&
                opts && typeof opts === 'object' && opts.toast && opts.icon === 'error';
            if (silenciar) return Promise.resolve({ isDismissed: true, isConfirmed: false, dismiss: 'esc' });
            return original(...args);
        };
    }

    // El asistente 3D solo se mantiene en el inicio. Al abrir binders, decks o
    // inversiones se libera su contexto WebGL (es el recurso más frágil en
    // móvil) y se reconstruye al volver, sin descargar nada: el modelo sale
    // de IndexedDB.
    function bindAssistantToHomeView() {
        if (window.__offlineAssistantViewBound || typeof window.switchView !== 'function') return;
        window.__offlineAssistantViewBound = true;
        const originalSwitchView = window.switchView;
        let releasedForView = false;
        window.switchView = function (view, skipPush) {
            if (view && view !== 'home') {
                try {
                    if (window.MichatbotMobile3D) window.MichatbotMobile3D.release();
                } catch (e) { /* ignore */ }
                releasedForView = true;
            }
            const result = originalSwitchView.apply(this, arguments);
            if (view === 'home' && releasedForView) {
                releasedForView = false;
                setTimeout(() => {
                    try {
                        if (typeof window.initMichatbot === 'function') window.initMichatbot(true);
                    } catch (e) { /* ignore */ }
                }, 120);
            }
            return result;
        };
    }

    function init() {
        document.body.classList.add('offline-app');
        silenceWriteErrors();
        // Sin red el asistente no puede hablar con la IA: se deja el modelo 3D
        // (girar, tamaño, detalle) y se apagan los avisos proactivos.
        if (window.ProactiveAssistant) window.ProactiveAssistant.trigger = function () {};
        try { state.installDismissed = localStorage.getItem(LS_SKIP_INSTALL) === '1'; } catch (e) { /* ignore */ }
        if (GAME_BOARD) document.body.classList.add('offline-hide-fab');
        buildPanel();
        updateInstallChip();
        tweakHomeMenu();
        injectAssistantGameOptions();
        void applyOfflineCustomizations();
        updateConnectionBadge();
        registerServiceWorker();
        renderStatus();

        window.addEventListener('online', () => { updateConnectionBadge(); updateInstallChip(); ensureShell(); });
        window.addEventListener('offline', () => { updateConnectionBadge(); updateInstallChip(); });
        window.addEventListener('pageshow', () => { void applyOfflineCustomizations(); });

        preselectDeckFromUrl();
        bindAssistantToHomeView();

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

        // Al entrar desde el slot de Offline: si la app no está instalada se
        // guía a instalarla; después, si no hay copia, se descarga sola (solo
        // se ve la animación). Con copia hecha no se descarga nada.
        (async () => {
            await ensureInstalledGate();
            const status = await renderStatus();
            const ready = status.meta && status.meta.complete !== false;
            if (!ready && isEntryPage() && navigator.onLine) {
                startSync({ interactive: false });
            }
        })();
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

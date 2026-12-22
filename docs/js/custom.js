/**
 * custom.js — VikingTCG Store Customization & Visual Grid Editor (Fase 1)
 * Reflects identical look and feel of admin.html and public.html.
 * Sizing adjusted purely via border dots / 8 resize handles with real-time responsive grid preview.
 * Clean single-row unit customization bar with swatches without hex inputs.
 * Text protected zone tight (minimal 1px) and text at highest z-index.
 * In-slot sticker manipulation (drag, corner scale handle, rotate handle, delete).
 * Slots stripped of icons; strictly clean text.
 */

// All real platform slots definitions with exact native classes from admin.html (Icons removed)
const ADMIN_SLOTS = [
    { id: 'btn-custom-tile', title: 'Personalizar', defaultClass: 'tile-cyan', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'btn-home', title: 'Home', defaultClass: 'tile-blue tile-large', defaultPcSpan: { col: 2, row: 2 }, defaultMobileSpan: { col: 2, row: 1 } },
    { id: 'btn-perfil', title: 'Mi Perfil', defaultClass: 'tile-cyan', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'btn-scanner', title: 'Scanner', defaultClass: 'tile-orange', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'btn-show-expansiones', title: 'Expansiones', defaultClass: 'tile-orange', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'btn-show-decks', title: 'Mis Decks', defaultClass: 'tile-green tile-wide', defaultPcSpan: { col: 2, row: 1 }, defaultMobileSpan: { col: 2, row: 1 } },
    { id: 'btn-show-binders', title: 'Mis Binders', defaultClass: 'tile-purple tile-wide', defaultPcSpan: { col: 2, row: 1 }, defaultMobileSpan: { col: 2, row: 1 } },
    { id: 'btn-show-spirits', title: 'Asistente', defaultClass: 'tile-yellow tile-tall', defaultPcSpan: { col: 1, row: 2 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'btn-users-panel', title: 'Usuarios', defaultClass: 'tile-pink', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'btn-wishlist', title: 'Wanted', defaultClass: 'tile-blue', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'btn-sealed', title: 'Producto Sellado', defaultClass: 'tile-cyan tile-wide', defaultPcSpan: { col: 2, row: 1 }, defaultMobileSpan: { col: 2, row: 1 } },
    { id: 'btn-tracking', title: 'Tracking', defaultClass: 'tile-blue', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'btn-preventas', title: 'Preventas', defaultClass: 'tile-yellow tile-wide', defaultPcSpan: { col: 2, row: 1 }, defaultMobileSpan: { col: 2, row: 1 } },
    { id: 'btn-clientes', title: 'Clientes', defaultClass: 'tile-green', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'btn-claims', title: 'Claims', defaultClass: 'tile-orange', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'btn-admin-claims', title: 'Gestión Claims', defaultClass: 'tile-pink', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'btn-subastas', title: 'Subastas', defaultClass: 'tile-purple', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'btn-eventos', title: 'Eventos', defaultClass: 'tile-cyan', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'btn-show-investments', title: 'Inversiones', defaultClass: 'tile-green', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'btn-accesorios', title: 'Accesorios', defaultClass: 'tile-cyan', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'btn-chatbot-config', title: 'Chatbot', defaultClass: 'tile-purple tile-wide', defaultPcSpan: { col: 2, row: 1 }, defaultMobileSpan: { col: 2, row: 1 } },
    { id: 'btn-widgets', title: 'Widgets', defaultClass: 'tile-blue', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'btn-packages', title: 'Packages', defaultClass: 'tile-orange', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'btn-logout-tile', title: 'Salir', defaultClass: 'tile-pink', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } }
];

const PUBLIC_SLOTS = [
    { id: 'public-binders', title: 'Binders', defaultClass: 'tile-purple tile-wide', defaultPcSpan: { col: 2, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'public-decks', title: 'Decks', defaultClass: 'tile-blue tile-wide', defaultPcSpan: { col: 2, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'public-auctions', title: 'Subastas', defaultClass: 'tile-pink', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'public-sealed', title: 'Productos', defaultClass: 'tile-green', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'public-preorders', title: 'Preventas', defaultClass: 'tile-yellow tile-wide', defaultPcSpan: { col: 2, row: 1 }, defaultMobileSpan: { col: 2, row: 1 } },
    { id: 'public-wishlist', title: 'Wanted', defaultClass: 'tile-pink', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'public-investments', title: 'Inversiones', defaultClass: 'tile-orange', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'public-claims', title: 'Claims', defaultClass: 'tile-cyan', defaultPcSpan: { col: 1, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } },
    { id: 'public-events', title: 'Eventos y Noticias', defaultClass: 'tile-cyan tile-wide', defaultPcSpan: { col: 2, row: 1 }, defaultMobileSpan: { col: 1, row: 1 } }
];

window.CustomStoreState = {
    currentUser: null,
    currentDevice: 'pc', // 'pc' or 'mobile'
    currentTargetView: 'admin', // 'admin' or 'public'
    selectedSlotId: null,
    activeStickerIdx: null,
    availableStickers: [], // Stickers catalog from admin (packages.html)
    availableBackgrounds: [], // Slot backgrounds catalog from admin (packages.html)

    // Global Visual Settings (Only 4 Properties: Fondo, Borde, Letra, Tipografía)
    globalStyles: {
        bg_color: '',
        border_color: '',
        text_color: '',
        font_family: "'Montserrat', sans-serif"
    },

    // Individual Slot Customizations: { [slotId]: { bg_color, border_color, text_color, font_family, stickers: [] } }
    slotsConfig: {},

    // Grid Layouts: { [view]: { order: [slotIds...], spans: { [slotId]: { col: number, row: number } } } }
    gridPc: {
        admin: { order: [], spans: {} },
        public: { order: [], spans: {} }
    },
    gridMobile: {
        admin: { order: [], spans: {} },
        public: { order: [], spans: {} }
    }
};

function customIsMobile() {
    return window.CustomStoreState.currentDevice === 'mobile';
}

function getSlotBackgroundForView(slotConfig) {
    return window.slotBackgroundForDevice
        ? window.slotBackgroundForDevice(slotConfig, customIsMobile())
        : (slotConfig && slotConfig.background) || null;
}

function getSlotStickersForView(slotConfig) {
    return window.slotStickersForDevice
        ? window.slotStickersForDevice(slotConfig, customIsMobile())
        : ((slotConfig && slotConfig.stickers) || []);
}

function setStickerLayoutForView(slotConfig, idx, patch) {
    if (!slotConfig || !slotConfig.stickers || !slotConfig.stickers[idx]) return;
    const stk = slotConfig.stickers[idx];
    if (customIsMobile()) {
        const id = window.ensureStickerId ? window.ensureStickerId(stk, idx) : (stk.id || String(idx));
        slotConfig.stickerLayoutsMobile = slotConfig.stickerLayoutsMobile || {};
        slotConfig.stickerLayoutsMobile[id] = Object.assign({}, slotConfig.stickerLayoutsMobile[id] || {}, patch);
    } else {
        Object.assign(stk, patch);
    }
}

function setBackgroundFieldForView(slotConfig, key, value) {
    if (!slotConfig || !slotConfig.background) return;
    if (customIsMobile()) {
        slotConfig.backgroundMobile = Object.assign({}, slotConfig.backgroundMobile || {}, { [key]: value });
    } else {
        slotConfig.background[key] = value;
    }
}

function removeBackgroundForView(slotConfig) {
    if (!slotConfig) return;
    if (customIsMobile()) {
        slotConfig.backgroundMobile = Object.assign({}, slotConfig.backgroundMobile || {}, { hidden: true });
    } else {
        delete slotConfig.background;
        delete slotConfig.backgroundMobile;
    }
}

function resetBackgroundLayoutForView(slotConfig) {
    if (!slotConfig || !slotConfig.background) return;
    if (customIsMobile()) {
        slotConfig.backgroundMobile = Object.assign({}, slotConfig.backgroundMobile || {}, { hidden: false, zoom: 1, x: 50, y: 50 });
    } else {
        slotConfig.background.zoom = 1;
        slotConfig.background.x = 50;
        slotConfig.background.y = 50;
    }
}

$(document).ready(async function() {
    // Auto-detect mobile devices
    if (window.innerWidth <= 768) {
        window.CustomStoreState.currentDevice = 'mobile';
        $('.segmented-group button[data-device]').removeClass('active');
        $('#btn-device-mobile').addClass('active');
        $('#custom-viewport-frame').removeClass('mode-pc').addClass('mode-mobile');
    }

    initThemeManager();
    await initSession();
    await checkStickerPaymentCallback();
    await loadAvailableStickers();
    await loadAvailableBackgrounds();
    bindEvents();
    await loadCustomizations();
    renderGrid();
});

// 1. Theme Switcher Manager matching platform standard
function initThemeManager() {
    const savedTheme = localStorage.getItem('tcg_theme') || localStorage.getItem('site_theme') || 'theme-dark';
    $('body').removeClass('theme-light theme-medium theme-dark theme-purple').addClass(savedTheme);
    $('.theme-btn-small').removeClass('active');
    $(`.theme-btn-small[data-theme="${savedTheme}"]`).addClass('active');

    $('.theme-btn-small').on('click', function() {
        const theme = $(this).data('theme');
        $('body').removeClass('theme-light theme-medium theme-dark theme-purple').addClass(theme);
        $('.theme-btn-small').removeClass('active');
        $(`.theme-btn-small[data-theme="${theme}"]`).addClass('active');
        localStorage.setItem('tcg_theme', theme);
        localStorage.setItem('site_theme', theme);
    });

    $('#avatar-btn').on('click', function(e) {
        e.stopPropagation();
        $('#user-dropdown').toggleClass('active');
    });

    $(document).on('click', function(e) {
        if (!$(e.target).closest('.user-menu-container').length) {
            $('#user-dropdown').removeClass('active');
        }
    });

    // Minimize sidebar button
    $('#btn-toggle-sidebar').on('click', function() {
        const $body = $('#sidebar-controls-body');
        if ($body.is(':visible')) {
            $body.slideUp(200);
            $(this).text('Expandir');
        } else {
            $body.slideDown(200);
            $(this).text('Minimizar');
        }
    });
}

// 2. Session Initialization
async function initSession() {
    try {
        if (typeof _supabase !== 'undefined' && _supabase.auth) {
            const { data: { session } } = await _supabase.auth.getSession();
            if (session && session.user) {
                const { data: userProfile } = await _supabase
                    .from('usuarios')
                    .select('*')
                    .eq('id', session.user.id)
                    .maybeSingle();
                window.CustomStoreState.currentUser = userProfile || { id: session.user.id, username: session.user.email };
                if (window.CustomStoreState.currentUser.username) {
                    $('#dropdown-user-name').text(window.CustomStoreState.currentUser.username);
                }
                return;
            }
        }
    } catch (e) {
        console.warn('Auth session check failed, using fallback:', e);
    }

    const savedSession = localStorage.getItem('tcg_session');
    if (savedSession) {
        try {
            window.CustomStoreState.currentUser = JSON.parse(savedSession);
            if (window.CustomStoreState.currentUser.username) {
                $('#dropdown-user-name').text(window.CustomStoreState.currentUser.username);
            }
        } catch (e) {
            console.error('Error parsing tcg_session', e);
        }
    }

    if (!window.CustomStoreState.currentUser) {
        window.CustomStoreState.currentUser = { id: '00000000-0000-0000-0000-000000000000', username: 'Demo' };
    }
}

// 3. Load Customizations from Supabase
async function loadCustomizations() {
    const state = window.CustomStoreState;
    if (!state.currentUser || !state.currentUser.id || state.currentUser.id === '00000000-0000-0000-0000-000000000000') {
        populateDefaultGridStructure();
        applyGlobalStylesToInputs();
        return;
    }

    try {
        const { data, error } = await _supabase
            .from('store_customizations')
            .select('*')
            .eq('user_id', state.currentUser.id)
            .maybeSingle();

        if (error) {
            console.warn('Notice loading store_customizations:', error.message);
        }

        if (data) {
            if (data.global_styles) {
                state.globalStyles = { ...state.globalStyles, ...data.global_styles };
            }
            if (data.slots_config) state.slotsConfig = data.slots_config;
            if (data.grid_pc && Object.keys(data.grid_pc).length > 0) state.gridPc = data.grid_pc;
            if (data.grid_mobile && Object.keys(data.grid_mobile).length > 0) state.gridMobile = data.grid_mobile;
        }
    } catch (e) {
        console.warn('Error fetching store_customizations:', e);
    }

    renderStickersPicker();
    renderBackgroundsPicker();
    populateDefaultGridStructure();
    applyGlobalStylesToInputs();
}

// Dynamically compute user-allowed slots matching exact admin.html / admin.js permissions
function getUserAllowedSlots(target) {
    const state = window.CustomStoreState;
    const user = state.currentUser || {};
    const baseSlots = target === 'admin' ? ADMIN_SLOTS : PUBLIC_SLOTS;

    if (target === 'public') {
        return [...baseSlots];
    }

    // Target is 'admin': Filter by role and permissions matching admin.html / admin.js exactly!
    const isAdmin = (user.role === 'admin' || user.role === 'superadmin');
    const isStore = (user.is_store || user.role === 'admin' || user.role === 'admin_store' || user.role === 'tienda');
    const hasTracking = Boolean(user.has_tracking);
    const hasClients = Boolean(user.has_clients);
    const hasAuctions = Boolean(user.has_auctions);
    const hasEvents = (user.has_events !== false);

    return baseSlots.filter(s => {
        // Admin-only slots: packages, usuarios, bdd
        if (s.id === 'btn-users-panel' || s.id === 'btn-packages') {
            return isAdmin;
        }
        // Permission slots
        if (s.id === 'btn-tracking') return hasTracking;
        if (s.id === 'btn-clientes') return hasClients;
        if (s.id === 'btn-subastas') return hasAuctions;
        if (s.id === 'btn-claims') return isStore;
        if (s.id === 'btn-eventos') return hasEvents;

        // Standard slots accessible to any authenticated user
        return true;
    });
}

// Canonical relative ordering merge:
// Merges savedOrder with allowedSlots so newly added slots (e.g. btn-accesorios)
// automatically preserve their intended relative position instead of being pushed to the end.
function mergeSlotOrder(savedOrder, allowedSlots) {
    const allowedIds = new Set(allowedSlots.map(s => s.id));
    const result = (Array.isArray(savedOrder) ? savedOrder : [])
        .filter(id => allowedIds.has(id));

    allowedSlots.forEach((slot, index) => {
        if (!result.includes(slot.id)) {
            let insertIndex = -1;
            // Look for closest preceding slot already in result
            for (let i = index - 1; i >= 0; i--) {
                const prevId = allowedSlots[i].id;
                const pos = result.indexOf(prevId);
                if (pos !== -1) {
                    insertIndex = pos + 1;
                    break;
                }
            }
            // If none precedes it, look for closest succeeding slot
            if (insertIndex === -1) {
                for (let i = index + 1; i < allowedSlots.length; i++) {
                    const nextId = allowedSlots[i].id;
                    const pos = result.indexOf(nextId);
                    if (pos !== -1) {
                        insertIndex = pos;
                        break;
                    }
                }
            }
            if (insertIndex !== -1) {
                result.splice(insertIndex, 0, slot.id);
            } else {
                result.push(slot.id);
            }
        }
    });

    return result;
}

function populateDefaultGridStructure() {
    const state = window.CustomStoreState;

    ['admin', 'public'].forEach(target => {
        const slots = getUserAllowedSlots(target);

        // PC Grid Defaults
        if (!state.gridPc[target]) state.gridPc[target] = { order: [], spans: {} };
        if (!state.gridPc[target].spans) state.gridPc[target].spans = {};
        if (!state.gridPc[target].cols) state.gridPc[target].cols = window.tcgGridLimits(false).defaultCols;
        state.gridPc[target].order = mergeSlotOrder(state.gridPc[target].order, slots);
        slots.forEach(s => {
            if (!state.gridPc[target].spans[s.id]) {
                state.gridPc[target].spans[s.id] = { ...s.defaultPcSpan };
            }
        });

        // Mobile Grid Defaults
        if (!state.gridMobile[target]) state.gridMobile[target] = { order: [], spans: {} };
        if (!state.gridMobile[target].spans) state.gridMobile[target].spans = {};
        if (!state.gridMobile[target].cols) state.gridMobile[target].cols = window.tcgGridLimits(true).defaultCols;
        state.gridMobile[target].order = mergeSlotOrder(state.gridMobile[target].order, slots);
        slots.forEach(s => {
            if (!state.gridMobile[target].spans[s.id]) {
                state.gridMobile[target].spans[s.id] = { ...s.defaultMobileSpan };
            }
        });
    });
}

// Devuelve el grid del dispositivo/vista activos.
function currentGridData() {
    const state = window.CustomStoreState;
    const isMobile = state.currentDevice === 'mobile';
    const target = state.currentTargetView;
    return isMobile ? state.gridMobile[target] : state.gridPc[target];
}

// Ids de los slots visibles en el orden actual del DOM.
function currentGridSlotIds() {
    return $('#custom-grid-container').children('.tile').map(function() {
        return $(this).data('slot-id');
    }).get().filter(Boolean);
}

// Aplica un layout ya resuelto a los tiles existentes (sin re-renderizar el
// HTML). Al no vaciar el contenedor, la página no salta ni pierde el scroll.
function applyLayoutToDom(layout) {
    if (!layout) return;
    const $grid = $('#custom-grid-container');
    if (!$grid.length) return;
    // Mantener el scroll estable: al cambiar tamaños, el navegador puede
    // "anclar" el contenido y desplazar la página. El editor no debe moverse.
    const sx = window.scrollX || window.pageXOffset || 0;
    const sy = window.scrollY || window.pageYOffset || 0;
    window.applyCustomGridContainer($grid[0], layout.cols);
    Object.keys(layout.positions || {}).forEach(slotId => {
        const $tile = $grid.children(`[data-slot-id="${slotId}"]`);
        if ($tile.length) window.applyCustomGridPlacement($tile[0], layout.positions[slotId]);
    });
    if (activeTextPanel) {
        const owner = $(activeTextPanel).data('ownerTile');
        if (owner && document.body.contains(owner)) positionTextPanel($(activeTextPanel), $(owner));
    }
    void $grid[0].offsetHeight;
    if ((window.scrollX || 0) !== sx || (window.scrollY || 0) !== sy) {
        window.scrollTo(sx, sy);
    }
    // El slot cambio de tamano: reajustar su texto (sin volver a renderizar).
    if (typeof scheduleSlotLabelFit === 'function') scheduleSlotLabelFit();
}

// Recalcula posiciones con el estado actual y las aplica al DOM.
function applyCurrentGridLayout(opts) {
    const state = window.CustomStoreState;
    const isMobile = state.currentDevice === 'mobile';
    const gridData = currentGridData();
    const ids = currentGridSlotIds();
    const layout = window.resolveCustomGridLayout(gridData, ids, isMobile, opts || {});
    applyLayoutToDom(layout);
    return layout;
}

// Al agrandar un slot sin re-renderizar, el fondo debe pedirse al nuevo ancho
// para no quedar pixelado.
function refreshSlotBackgroundWidth(slotId) {
    const state = window.CustomStoreState;
    const sc = state.slotsConfig[slotId];
    const bg = getSlotBackgroundForView(sc);
    const $tile = $(`#custom-grid-container .tile[data-slot-id="${slotId}"]`);
    if (!bg || !bg.url || !$tile.length) return;
    const gridData = currentGridData();
    const span = (gridData.spans && gridData.spans[slotId]) || { col: 1 };
    const src = (window.optBg || window.optImg)(bg.url, window.slotBgWidth ? window.slotBgWidth(span.col) : 800);
    $tile.find('.slot-bg-img, .slot-bg-blur').attr('src', src);
}

function updateGridColsControl() {
    const state = window.CustomStoreState;
    const isMobile = state.currentDevice === 'mobile';
    const gridData = currentGridData();
    const cols = window.tcgGridColumns(gridData, isMobile);
    const limits = window.tcgGridLimits(isMobile);
    $('.js-grid-cols-value').text(cols);
    $('.js-grid-cols-minus').prop('disabled', cols <= limits.minCols);
    $('.js-grid-cols-plus').prop('disabled', cols >= limits.maxCols);
}

// Cambiar el número de columnas permite slots más anchos que el ancho
// anterior. No se re-renderiza el grid: solo se recolocan los tiles.
function setGridColumns(next) {
    const state = window.CustomStoreState;
    const isMobile = state.currentDevice === 'mobile';
    const gridData = currentGridData();
    const limits = window.tcgGridLimits(isMobile);
    const current = window.tcgGridColumns(gridData, isMobile);
    const cols = Math.max(limits.minCols, Math.min(limits.maxCols, parseInt(next, 10) || limits.defaultCols));
    if (cols === current) return;
    gridData.cols = cols;
    applyCurrentGridLayout();
    persistCustomizationCache();
    updateGridColsControl();
    if (state.selectedSlotId) syncSlotSpanControls(state.selectedSlotId);
}


// 4. Render Grid exactly as in admin.html / public.html
let slotPreviewSlotId = null;
let activeTextPanel = null;

function renderGrid() {
    closeTextPanel(true);
    const state = window.CustomStoreState;
    const isMobile = state.currentDevice === 'mobile';
    const target = state.currentTargetView;
    const gridData = isMobile ? state.gridMobile[target] : state.gridPc[target];
    const availableSlots = getUserAllowedSlots(target);
    const slotMap = new Map(availableSlots.map(s => [s.id, s]));

    const $grid = $('#custom-grid-container');
    if (!$grid.length) return;
    if (window.__slotBgObserver) window.__slotBgObserver.disconnect();

    // Guardar el scroll antes de reconstruir: el grid se vacía y el documento
    // encoge un instante; sin esto el navegador puede saltar al inicio.
    const scrollX = window.scrollX || window.pageXOffset || 0;
    const scrollY = window.scrollY || window.pageYOffset || 0;

    $grid.empty();

    const renderedOrder = mergeSlotOrder(gridData.order, availableSlots);
    gridData.order = renderedOrder;

    const layout = window.resolveCustomGridLayout(gridData, renderedOrder, isMobile);
    window.applyCustomGridContainer($grid[0], layout.cols);
    const maxCols = layout.cols;

    renderedOrder.forEach(slotId => {
        const slotMeta = slotMap.get(slotId);
        if (!slotMeta) return;

        const pos = layout.positions[slotId] || { x: 0, y: 0, col: 1, row: 1 };
        const safeColSpan = pos.col;
        const safeRowSpan = pos.row;

        // 4 properties: Individual or Global
        const slotConfig = state.slotsConfig[slotId] || {};
        const bg = slotConfig.bg_color || state.globalStyles.bg_color || '';
        const borderCol = slotConfig.border_color || state.globalStyles.border_color || '';
        const textCol = slotConfig.text_color || state.globalStyles.text_color || '';
        const fontFamily = (slotConfig.font_family && slotConfig.font_family !== 'inherit')
            ? slotConfig.font_family
            : (state.globalStyles.font_family || "'Montserrat', sans-serif");

        const slotBg = getSlotBackgroundForView(slotConfig);
        const customTitle = String(slotConfig.custom_title || '').trim();
        const slotTitle = customTitle || slotMeta.title;
        const textBorder = slotConfig.text_border_color || '';
        const textBorderWidth = slotConfig.text_border_width !== undefined ? Number(slotConfig.text_border_width) : 1.5;
        const fontSize = slotConfig.font_size
            ? (typeof slotConfig.font_size === 'number' ? `${slotConfig.font_size}px` : slotConfig.font_size)
            : '';
        const hasOutline = Boolean(textBorder) && textBorderWidth > 0;
        const textStrike = !!slotConfig.text_strike;
        const textSizeValue = slotConfig.font_size ? Math.round(parseFloat(slotConfig.font_size)) : 17;
        const labelStyles = [
            textCol ? `color: ${textCol} !important;` : '',
            hasOutline ? ` -webkit-text-stroke: ${textBorderWidth}px ${textBorder}; paint-order: stroke fill;` : '',
            fontSize ? ` font-size: ${fontSize};` : '',
            textStrike ? ' text-decoration: line-through;' : ''
        ].join('');

        const isSelected = state.selectedSlotId === slotId;

        let customInlineStyles = `
            grid-column: ${pos.x + 1} / span ${safeColSpan} !important;
            grid-row: ${pos.y + 1} / span ${safeRowSpan} !important;
        `;
        if (bg) customInlineStyles += ` background-color: ${bg} !important;`;
        if (borderCol) customInlineStyles += ` border-color: ${borderCol} !important;`;
        if (textCol) customInlineStyles += ` color: ${textCol} !important;`;
        if (fontFamily) customInlineStyles += ` font-family: ${fontFamily} !important;`;

        // Render matching exact tile markup from admin.html without icons
        const $slot = $(`
            <div class="tile ${slotMeta.defaultClass || ''} ${isSelected ? 'slot-selected' : ''} ${slotBg ? 'has-slot-bg' : ''}"
                 id="${slotId}"
                 data-slot-id="${slotId}"
                 draggable="true"
                 style="${customInlineStyles}">

                <!-- Floating 'Personalizar' button -->
                <button class="btn-floating-customize" type="button">Personalizar</button>

                <!-- Background image layer (behind stickers and text) -->
                <div class="slot-bg-layer"></div>
                ${slotBg ? `
                    <button class="slot-bg-handle slot-bg-handle-n" data-dir="n" type="button" title="Tamaño del fondo" aria-label="Tamaño del fondo"></button>
                    <button class="slot-bg-handle slot-bg-handle-e" data-dir="e" type="button" title="Tamaño del fondo" aria-label="Tamaño del fondo"></button>
                    <button class="slot-bg-handle slot-bg-handle-s" data-dir="s" type="button" title="Tamaño del fondo" aria-label="Tamaño del fondo"></button>
                    <button class="slot-bg-handle slot-bg-handle-w" data-dir="w" type="button" title="Tamaño del fondo" aria-label="Tamaño del fondo"></button>
                    <button class="slot-bg-tool slot-bg-reset" type="button" title="Restablecer tamaño del slot y del fondo" aria-label="Restablecer tamaño"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 2.6-6.4"/><path d="M3 4v5h5"/></svg></button>
                    <button class="slot-bg-tool slot-bg-remove" type="button" title="Quitar fondo" aria-label="Quitar fondo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
                ` : ''}

                <button type="button" class="slot-text-toggle" draggable="false" title="Editar texto" aria-label="Editar texto"><span>Aa</span></button>
                <div class="slot-text-panel" data-slot-id="${slotId}" draggable="false">
                    <div class="slot-text-panel-head">
                        <span class="slot-text-panel-title">Texto</span>
                        <button type="button" class="slot-text-panel-close" title="Cerrar" aria-label="Cerrar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
                    </div>
                    <div class="slot-text-panel-row">
                        <input type="text" class="slot-text-input" draggable="false" maxlength="48" placeholder="Texto del slot..." value="${escapeHtml(slotTitle)}">
                    </div>
                    <div class="slot-text-panel-row slot-text-colors">
                        <label class="slot-text-swatch" title="Color del texto">
                            <input type="color" class="slot-text-color" draggable="false" value="${textCol || state.globalStyles.text_color || '#f5f6fa'}">
                            <span>Color</span>
                        </label>
                        <label class="slot-text-swatch" title="Color del borde">
                            <input type="color" class="slot-text-border" draggable="false" value="${textBorder || '#000000'}">
                            <span>Borde</span>
                        </label>
                    </div>
                    <div class="slot-text-panel-row">
                        <span class="slot-text-panel-label">Grosor</span>
                        <input type="range" class="slot-text-border-width" draggable="false" min="0" max="6" step="0.5" value="${textBorderWidth}">
                        <span class="slot-text-border-width-val">${textBorderWidth}px</span>
                    </div>
                    <div class="slot-text-panel-row">
                        <span class="slot-text-panel-label">Tamaño</span>
                        <input type="range" class="slot-text-size" draggable="false" min="9" max="48" step="1" value="${textSizeValue}">
                        <span class="slot-text-size-val">${textSizeValue}px</span>
                    </div>
                    <div class="slot-text-panel-row slot-panel-size-row">
                        <span class="slot-text-panel-label">Ancho</span>
                        <input type="range" class="slot-span-col" draggable="false" min="1" max="${maxCols}" step="1" value="${safeColSpan}">
                        <span class="slot-span-col-val">${safeColSpan}</span>
                    </div>
                    <div class="slot-text-panel-row slot-panel-size-row">
                        <span class="slot-text-panel-label">Alto</span>
                        <input type="range" class="slot-span-row" draggable="false" min="1" max="100" step="1" value="${safeRowSpan}">
                        <span class="slot-span-row-val">${safeRowSpan}</span>
                    </div>
                    <div class="slot-text-panel-row slot-panel-size-visual-row">
                        <span class="slot-text-panel-label">Slot</span>
                        <span class="slot-panel-size-visual"><span class="slot-panel-size-box"></span></span>
                    </div>
                    <div class="slot-text-panel-row slot-panel-sticker-row" style="display:none;">
                        <span class="slot-text-panel-label">Sticker</span>
                        <input type="range" class="slot-sticker-size" draggable="false" min="16" max="900" step="1" value="40" title="Tamaño del sticker (hasta el tamaño del slot)">
                        <span class="slot-sticker-size-val">40px</span>
                    </div>
                    <div class="slot-text-panel-row slot-text-actions">
                        <button type="button" class="slot-text-style-btn ${textStrike ? 'active' : ''}" data-style="strike" title="Tachar texto" aria-label="Tachar texto"><span class="slot-strike-sample">S</span></button>
                    </div>
                </div>

                <!-- Stickers Layer (Behind text, z-index: 10) -->
                <div class="slot-stickers-layer" id="stickers-layer-${slotId}"></div>

                <!-- Slot Content with Tight Protected Text Zone -->
                <div class="slot-content-wrapper">
                    <span class="slot-title-text ${hasOutline ? 'has-text-outline' : ''}" style="${labelStyles}">${escapeHtml(slotTitle)}</span>
                    <div class="slot-protected-zone">
                        <span class="slot-protected-zone-tag">Zona Protegida</span>
                    </div>
                </div>

                <!-- 8 Sizing Handles on Borders (4 corners + 4 midpoints) -->
                <div class="slot-resize-dot dot-n" data-handle="n" title="Ajustar alto"></div>
                <div class="slot-resize-dot dot-s" data-handle="s" title="Ajustar alto"></div>
                <div class="slot-resize-dot dot-w" data-handle="w" title="Ajustar ancho"></div>
                <div class="slot-resize-dot dot-e" data-handle="e" title="Ajustar ancho"></div>
                <div class="slot-resize-dot dot-nw" data-handle="nw" title="Ajustar tamaño"></div>
                <div class="slot-resize-dot dot-ne" data-handle="ne" title="Ajustar tamaño"></div>
                <div class="slot-resize-dot dot-sw" data-handle="sw" title="Ajustar tamaño"></div>
                <div class="slot-resize-dot dot-se" data-handle="se" title="Ajustar tamaño"></div>
            </div>
        `);

        if (slotBg) {
            const bgWidth = window.slotBgWidth ? window.slotBgWidth(safeColSpan) : 800;
            renderSlotBackground($slot.find('.slot-bg-layer'), slotBg, slotId, bgWidth);
        }
        renderSlotStickers($slot.find('.slot-stickers-layer'), getSlotStickersForView(slotConfig), slotId);
        bindInlineTextTools($slot, slotId);
        $grid.append($slot);

        // El texto se ajusta al ancho real del slot: lo que se ve al editar es
        // exactamente lo que se publica (nunca se recorta una letra).
        if (window.fitSlotLabelText) {
            window.fitSlotLabelText($slot.find('.slot-title-text')[0], $slot[0], {
                fontSize: window.slotFontSizePx ? window.slotFontSizePx(slotConfig.font_size) : 0,
                useDataset: false
            });
        }
    });

    bindSlotInteractions();
    scheduleAutoFitMissingSpans();
    updateGridColsControl();

    if (slotPreviewSlotId && $('#unit-custom-modal-backdrop').hasClass('active')) {
        renderSlotEditorPreview(slotPreviewSlotId);
    }

    // Restaurar el scroll tras reconstruir (ver comentario al inicio).
    if (scrollY > 0 || scrollX > 0) {
        void $grid[0].offsetHeight;
        window.scrollTo(scrollX, scrollY);
    }

    // Al cambiar el ancho de la ventana los slots cambian de tamano: volver a
    // ajustar el texto para que siga sin recortarse.
    if (!window.__editorSlotLabelResizeBound) {
        window.__editorSlotLabelResizeBound = true;
        let resizeTimer = null;
        window.addEventListener('resize', () => {
            if (resizeTimer) clearTimeout(resizeTimer);
            resizeTimer = setTimeout(scheduleSlotLabelFit, 120);
        });
    }
    if (window.refitSlotLabelsWhenFontsReady) {
        window.refitSlotLabelsWhenFontsReady(() => $('#custom-grid-container')[0]);
    }
}

// Reajusta el texto de los slots sin re-renderizar el grid (redimensionar a
// mano o cambiar el numero de columnas). Se agrupa en un frame.
let slotLabelFitFrame = null;
function scheduleSlotLabelFit() {
    if (slotLabelFitFrame) return;
    slotLabelFitFrame = requestAnimationFrame(() => {
        slotLabelFitFrame = null;
        if (!window.fitSlotLabelsIn) return;
        window.fitSlotLabelsIn($('#custom-grid-container')[0]);
        const $preview = $('#slot-preview');
        if ($preview.length && $preview.find('.tile').length) {
            window.fitSlotLabelsIn($preview[0]);
        }
    });
}

function clearSlotEditorPreview() {
    closeTextPanel(true);
    slotPreviewSlotId = null;
    $('#slot-preview').empty();
}

function fitPreviewTile($clone, aspect, sourceWidth) {
    const $preview = $('#slot-preview');
    const stageW = $preview.width() || (window.innerWidth * 0.6);
    const stageH = $preview.height() || (window.innerHeight * 0.55);
    const availW = Math.max(160, stageW - 8);
    const availH = Math.max(160, stageH - 8);
    let w = availW;
    let h = w / Math.max(0.05, aspect || 1);
    if (h > availH) {
        h = availH;
        w = h * Math.max(0.05, aspect || 1);
    }
    w = Math.max(120, Math.min(w, availW));
    h = Math.max(120, Math.min(h, availH));
    $clone.css({ width: `${w}px`, height: `${h}px` });
    const previewScale = w / Math.max(1, sourceWidth);
    $clone.data('previewScale', previewScale);
    return { w, h, previewScale };
}

function renderSlotEditorPreview(slotId) {
    closeTextPanel(true);
    const state = window.CustomStoreState;
    const $preview = $('#slot-preview');
    if (!$preview.length) return;
    const $source = $(`#custom-grid-container .tile[data-slot-id="${slotId}"]`);
    if (!$source.length) {
        $preview.empty();
        return;
    }

    slotPreviewSlotId = slotId;

    const sourceRect = $source[0].getBoundingClientRect();
    const aspect = sourceRect.width && sourceRect.height ? sourceRect.width / sourceRect.height : 1;

    const $clone = $source.clone(false, false);
    $clone.removeClass('is-dragging drag-over');
    $clone.addClass('slot-selected slot-preview-tile');
    $clone.attr('draggable', 'false');
    if ($clone[0].id) $clone[0].removeAttribute('id');
    $clone.find('[id]').each(function() { this.removeAttribute('id'); });
    $clone.find('.slot-resize-dot, .btn-floating-customize').remove();
    $clone.find('.slot-text-panel').removeClass('open');
    $clone[0].style.removeProperty('grid-column');
    $clone[0].style.removeProperty('grid-row');
    const fit = fitPreviewTile($clone, aspect, sourceRect.width);
    const previewScale = fit.previewScale;

    $preview.empty().append($clone);

    const sc = state.slotsConfig[slotId] || {};

    const $bgLayer = $clone.find('.slot-bg-layer');
    if ($bgLayer.length) {
        $bgLayer.empty();
        const previewBg = getSlotBackgroundForView(sc);
        if (previewBg && previewBg.url) {
            renderSlotBackground($bgLayer, previewBg, slotId, window.slotBgWidth ? window.slotBgWidth(0, { preview: true }) : 1200);
        }
    }

    const $stkLayer = $clone.find('.slot-stickers-layer');
    if ($stkLayer.length) {
        renderSlotStickers($stkLayer, getSlotStickersForView(sc), slotId, previewScale);
    }

    applyTextStylesToTile($clone, sc, state, previewScale);
    bindInlineTextTools($clone, slotId);

    $clone.find('.slot-bg-remove').off('click.preview').on('click.preview', function(e) {
        e.preventDefault();
        e.stopPropagation();
        removeBackgroundForView(state.slotsConfig[slotId]);
        renderBackgroundsPicker();
        renderGrid();
    });

    $clone.find('.slot-bg-reset').off('click.preview').on('click.preview', async function(e) {
        e.preventDefault();
        e.stopPropagation();
        const sc = state.slotsConfig[slotId];
        const bg = sc && sc.background;
        if (!bg) return;
        resetBackgroundLayoutForView(sc);
        await autoFitSlotSpanToImage(slotId, bg.url, { force: true });
        renderGrid();
    });

    $clone.off('click.preview').on('click.preview', function(e) {
        if ($(e.target).closest('.slot-text-panel, .slot-text-toggle, .slot-bg-layer, .slot-bg-tool, .slot-bg-handle, .sticker-item').length) return;
        state.selectedSlotId = slotId;
    });
}

// 4.5 Render the slot background.
// Por defecto se ve el diseno completo (contain). Si el slot y la imagen tienen
// orientaciones opuestas, la imagen llena el slot y se arrastra para encuadrar.
function clampPct(value) {
    return Math.max(0, Math.min(100, Math.round(value)));
}

function applyEditorSlotBgGeometry($layer, $img, bg) {
    if (!$layer || !$layer.length || !$img || !$img.length) return;
    window.applySlotBgGeometry($layer[0], $img[0], bg);
    ensureSlotBgBlur($layer, $img, bg);
}

function observeEditorSlotBgLayer($layer, slotId) {
    if (!$layer || !$layer.length) return;
    window.observeSlotBgLayer($layer[0], () => {
        const sc = window.CustomStoreState.slotsConfig[slotId];
        return getSlotBackgroundForView(sc) || null;
    });
}

function applySlotTitleText(slotId, value) {
    const state = window.CustomStoreState;
    const target = state.currentTargetView;
    const meta = getUserAllowedSlots(target).find(s => s.id === slotId);
    const fallback = meta ? meta.title : '';
    const title = String(value || '').trim() || fallback;
    const $gridLabel = $(`#custom-grid-container .tile[data-slot-id="${slotId}"] .slot-title-text`).first();
    if ($gridLabel.length) $gridLabel.text(title);
    const $previewLabel = $(`#slot-preview .tile[data-slot-id="${slotId}"] .slot-title-text`).first();
    if ($previewLabel.length) $previewLabel.text(title);
}

// Aplica color, borde, tamano y tachado a un tile concreto. `scale` permite
// previsualizar el texto al tamano del editor grande sin cambiar el valor guardado.
function applyTextStylesToTile($tile, sc, state, scale = 1) {
    const $label = $tile.find('.slot-title-text').first();
    if (!$label.length) return;

    const textCol = sc.text_color || state.globalStyles.text_color || '';
    const textBorder = sc.text_border_color || '';
    const width = sc.text_border_width !== undefined ? Number(sc.text_border_width) : 1.5;
    const fontSizeBase = sc.font_size ? parseFloat(sc.font_size) : 0;
    const fontSize = fontSizeBase
        ? `${fontSizeBase * scale}px`
        : (scale !== 1 ? `${17 * scale}px` : '');
    const strokeWidth = width * scale;

    if (textCol) {
        $label[0].style.setProperty('color', textCol, 'important');
        $tile[0].style.setProperty('color', textCol, 'important');
    } else {
        $label[0].style.removeProperty('color');
        $tile[0].style.removeProperty('color');
    }

    if (textBorder && width > 0) {
        $label.addClass('has-text-outline');
        $label[0].style.setProperty('-webkit-text-stroke', `${strokeWidth}px ${textBorder}`);
        $label[0].style.setProperty('paint-order', 'stroke fill');
    } else {
        $label.removeClass('has-text-outline');
        $label[0].style.removeProperty('-webkit-text-stroke');
        $label[0].style.removeProperty('paint-order');
    }

    if (fontSize) $label[0].style.setProperty('font-size', fontSize);
    else $label[0].style.removeProperty('font-size');

    $label[0].style.setProperty('text-decoration', sc.text_strike ? 'line-through' : 'none');

    // Mismo ajuste que en el link publico: el tamano elegido es el maximo y
    // solo se reduce si el texto no cabe en el slot.
    if (window.fitSlotLabelText) {
        const basePx = window.slotFontSizePx ? window.slotFontSizePx(sc.font_size) : 0;
        // 17.6px = 1.1rem, el tamano base de `.slot-title-text`. No se lee del
        // propio tile para no reescalar dos veces el clon del preview.
        const baseForTile = basePx || 17.6;
        window.fitSlotLabelText($label[0], $tile[0], {
            fontSize: baseForTile * scale,
            useDataset: false
        });
    }

    $tile.find('.slot-text-color').val(textCol || '#f5f6fa');
    $tile.find('.slot-text-border').val(textBorder || '#000000');
    $tile.find('.slot-text-border-width').val(width);
    $tile.find('.slot-text-border-width-val').text(`${width}px`);
    $tile.find('.slot-text-size').val(fontSizeBase || 17);
    $tile.find('.slot-text-size-val').text(`${Math.round(fontSizeBase || 17)}px`);
    $tile.find('.slot-text-style-btn[data-style="strike"]').toggleClass('active', !!sc.text_strike);
}

function applySlotTextStylesLive(slotId, $explicitTile) {
    const state = window.CustomStoreState;
    const sc = state.slotsConfig[slotId] || {};
    const tiles = [];

    const $gridTile = $(`#custom-grid-container .tile[data-slot-id="${slotId}"]`);
    if ($gridTile.length) tiles.push({ $tile: $gridTile, scale: 1 });

    const $preview = $(`#slot-preview .tile[data-slot-id="${slotId}"]`);
    if ($preview.length && !tiles.some(t => t.$tile[0] === $preview[0])) {
        tiles.push({ $tile: $preview, scale: Number($preview.data('previewScale')) || 1 });
    }

    if ($explicitTile && $explicitTile.length && !tiles.some(t => t.$tile[0] === $explicitTile[0])) {
        tiles.push({ $tile: $explicitTile, scale: Number($explicitTile.data('previewScale')) || 1 });
    }

    tiles.forEach(({ $tile, scale }) => applyTextStylesToTile($tile, sc, state, scale));

}

function lockSlotTileWhileEditing($tile) {
    window.__slotToolActive = true;
    $tile.attr('draggable', 'false');
    const unlock = () => {
        $(document).off('.slotToolUnlock');
        setTimeout(() => {
            window.__slotToolActive = false;
            if ($tile.hasClass('tile')) $tile.attr('draggable', 'true');
        }, 60);
    };
    $(document).off('.slotToolUnlock').on('mouseup.slotToolUnlock touchend.slotToolUnlock pointerup.slotToolUnlock touchcancel.slotToolUnlock', unlock);
}

function closeTextPanel(discard = false) {
    if (!activeTextPanel) return;
    const panel = activeTextPanel;
    const $panel = $(panel);
    clearTimeout(panel._hideTimer);
    $panel.removeClass('open');
    const owner = $panel.data('ownerTile');
    if (!discard && owner && document.body.contains(owner)) {
        $(owner).append($panel);
    } else {
        $panel.remove();
    }
    activeTextPanel = null;
}

function positionTextPanel($panel, $tile) {
    const panel = $panel[0];
    const tile = $tile[0].getBoundingClientRect();
    const pw = panel.offsetWidth;
    const ph = panel.offsetHeight;
    const margin = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const fits = (left, top) => left >= margin && top >= margin && left + pw <= vw - margin && top + ph <= vh - margin;
    const noOverlap = (left, top) => left + pw <= tile.left || left >= tile.right || top + ph <= tile.top || top >= tile.bottom;
    const candidates = [
        { left: tile.right + margin, top: tile.top },
        { left: tile.left - pw - margin, top: tile.top },
        { left: tile.left, top: tile.bottom + margin },
        { left: tile.left, top: tile.top - ph - margin }
    ];
    let pos = candidates.find(c => fits(c.left, c.top) && noOverlap(c.left, c.top));
    if (!pos) {
        const below = { left: Math.max(margin, Math.min(tile.left, vw - pw - margin)), top: tile.bottom + margin };
        const above = { left: Math.max(margin, Math.min(tile.left, vw - pw - margin)), top: tile.top - ph - margin };
        if (fits(below.left, below.top)) pos = below;
        else if (fits(above.left, above.top)) pos = above;
        else pos = { left: margin, top: Math.max(margin, vh - ph - margin) };
    }
    $panel.css({ left: `${Math.round(pos.left)}px`, top: `${Math.round(pos.top)}px` });
}

function syncSlotSpanControls(slotId) {
    const state = window.CustomStoreState;
    const isMobile = state.currentDevice === 'mobile';
    const gridData = isMobile ? state.gridMobile[state.currentTargetView] : state.gridPc[state.currentTargetView];
    const span = (gridData.spans && gridData.spans[slotId]) || { col: 1, row: 1 };
    const cols = window.tcgGridColumns(gridData, isMobile);
    const $panel = $('body > .slot-text-panel');
    if (!$panel.length) return;
    const col = Math.max(1, Math.min(cols, Number(span.col) || 1));
    const row = Math.max(1, Math.min(100, Number(span.row) || 1));
    $panel.find('.slot-span-col').attr('max', cols).val(col);
    $panel.find('.slot-span-row').attr('max', 100).val(row);
    $panel.find('.slot-span-col-val').text(col);
    $panel.find('.slot-span-row-val').text(row);
    const box = $panel.find('.slot-panel-size-box')[0];
    if (box) {
        const maxW = 64, maxH = 54;
        let w = maxW;
        let h = w * (row / col);
        if (h > maxH) {
            h = maxH;
            w = h * (col / row);
        }
        w = Math.max(6, w);
        h = Math.max(4, h);
        box.style.width = `${Math.round(w)}px`;
        box.style.height = `${Math.round(h)}px`;
    }
}

// Tamaño máximo de un sticker: el lado mayor del slot en coordenadas base del
// grid. Así puede llenar el ancho o el alto del slot (lo que el usuario pida)
// sin permitir valores absurdos. Se limita a 900 px porque el sticker se pide
// a 900 px como máximo; más grande solo se vería borroso y pesaría de más.
function stickerMaxSize(slotId) {
    const state = window.CustomStoreState;
    const isMobile = state.currentDevice === 'mobile';
    const gridScale = isMobile ? 0.75 : 1;
    const $tile = $(`#custom-grid-container .tile[data-slot-id="${slotId}"]`);
    let w = $tile.outerWidth() || 0;
    let h = $tile.outerHeight() || 0;

    // Durante renderGrid el tile todavía no está en el DOM. Se calcula con el
    // ancho del grid y el span guardado para no encoger el sticker a 150 px.
    if (!w || !h) {
        const target = state.currentTargetView;
        const gridData = isMobile ? state.gridMobile[target] : state.gridPc[target];
        const span = (gridData && gridData.spans && gridData.spans[slotId]) || { col: 1, row: 1 };
        const cols = window.tcgGridColumns(gridData, isMobile);
        const gap = isMobile ? 12 : 20;
        const pad = isMobile ? 10 : 20;
        const contentW = Math.max(0, ($('#custom-grid-container')[0]?.clientWidth || 0) - pad * 2);
        const cellW = contentW > 0 ? (contentW - gap * (cols - 1)) / cols : 0;
        const rowH = isMobile ? 120 : 140;
        w = cellW > 0 ? cellW * span.col + gap * (span.col - 1) : 0;
        h = rowH * span.row + gap * (span.row - 1);
    }

    if (!w && !h) return 150;
    return Math.max(150, Math.min(900, Math.round(Math.max(w, h) / gridScale)));
}

function syncStickerSizeControl(slotId) {
    const state = window.CustomStoreState;
    const sc = state.slotsConfig[slotId] || {};
    const idx = state.activeStickerIdx;
    const stickers = getSlotStickersForView(sc);
    const stk = (idx !== null && idx !== undefined) ? stickers[idx] : null;
    const $panel = $('body > .slot-text-panel');
    if (!$panel.length) return;
    const $row = $panel.find('.slot-panel-sticker-row');
    if (!stk) {
        $row.css('display', 'none');
        return;
    }
    $row.css('display', 'flex');
    const maxSize = stickerMaxSize(slotId);
    const size = Math.max(16, Math.min(maxSize, Number(stk.size) || 40));
    if (Number(stk.size) > maxSize) setStickerLayoutForView(sc, idx, { size });
    $panel.find('.slot-sticker-size').attr('max', maxSize).val(size);
    $panel.find('.slot-sticker-size-val').text(`${size}px`);
}

function applyStickerSizeLive(slotId, idx, baseSize) {
    const state = window.CustomStoreState;
    const sc = state.slotsConfig[slotId];
    if (!sc || !sc.stickers || !sc.stickers[idx]) return;
    const maxSize = stickerMaxSize(slotId);
    const size = Math.max(16, Math.min(maxSize, Math.round(Number(baseSize) || 40)));
    setStickerLayoutForView(sc, idx, { size });
    const isMobile = state.currentDevice === 'mobile';
    const gridScale = isMobile ? 0.75 : 1;
    const stickerUrl = sc.stickers[idx].url || '';
    const gridRendered = Math.round(size * gridScale);
    const gridSrc = stickerUrl ? window.optImg(stickerUrl, window.stickerImgWidth ? window.stickerImgWidth(gridRendered) : 300) : null;
    const $gridTile = $(`#custom-grid-container .tile[data-slot-id="${slotId}"]`);
    const $gridSticker = $gridTile.find(`.sticker-item[data-index="${idx}"]`);
    $gridSticker.css({
        width: `${gridRendered}px`,
        height: `${gridRendered}px`
    });
    const $gridImg = $gridSticker.find('img');
    if (gridSrc && $gridImg.attr('src') !== gridSrc) $gridImg.attr('src', gridSrc);
    const $previewTile = $(`#slot-preview .tile[data-slot-id="${slotId}"]`);
    if ($previewTile.length) {
        const previewScale = Number($previewTile.data('previewScale')) || 1;
        const rendered = Math.round(size * gridScale * previewScale);
        const previewSrc = stickerUrl ? window.optImg(stickerUrl, window.stickerImgWidth ? window.stickerImgWidth(rendered) : 300) : null;
        const $previewSticker = $previewTile.find(`.sticker-item[data-index="${idx}"]`);
        $previewSticker.css({
            width: `${rendered}px`,
            height: `${rendered}px`
        });
        const $previewImg = $previewSticker.find('img');
        if (previewSrc && $previewImg.attr('src') !== previewSrc) $previewImg.attr('src', previewSrc);
    }
    syncStickerSizeControl(slotId);
}

function updateSlotSpanLive(slotId, axis, value) {
    const state = window.CustomStoreState;
    const isMobile = state.currentDevice === 'mobile';
    const gridData = isMobile ? state.gridMobile[state.currentTargetView] : state.gridPc[state.currentTargetView];
    if (!gridData.spans) gridData.spans = {};
    if (!gridData.spans[slotId]) gridData.spans[slotId] = { col: 1, row: 1 };
    const span = gridData.spans[slotId];
    const cols = window.tcgGridColumns(gridData, isMobile);
    const max = axis === 'col' ? cols : 100;
    const next = Math.max(1, Math.min(max, parseInt(value, 10) || 1));
    if (Number(span[axis]) === next) {
        syncSlotSpanControls(slotId);
        return;
    }
    span[axis] = next;
    const bg = state.slotsConfig[slotId] && state.slotsConfig[slotId].background;
    if (bg) bg[isMobile ? 'autoSpanMobile' : 'autoSpanPc'] = true;

    // El slot editado conserva su posición; los demás se acomodan a su
    // alrededor sin que la página salte ni se re-renderice el HTML.
    const layout = window.resolveCustomGridLayout(gridData, currentGridSlotIds(), isMobile, { priorityId: slotId });
    applyLayoutToDom(layout);

    const $gridTile = $(`#custom-grid-container .tile[data-slot-id="${slotId}"]`);
    const $previewTile = $('#slot-preview .tile[data-slot-id="' + slotId + '"]');
    if ($previewTile.length && slotPreviewSlotId === slotId) {
        const gridRect = $gridTile.length ? $gridTile[0].getBoundingClientRect() : null;
        const aspect = gridRect && gridRect.height ? gridRect.width / gridRect.height : (span.col / span.row);
        const fit = fitPreviewTile($previewTile, aspect, gridRect ? gridRect.width : 1);
        const sc = state.slotsConfig[slotId] || {};
        const $bgLayer = $previewTile.find('.slot-bg-layer');
        if ($bgLayer.length) {
            $bgLayer.empty();
            const previewBg = getSlotBackgroundForView(sc);
            if (previewBg && previewBg.url) {
                renderSlotBackground($bgLayer, previewBg, slotId, window.slotBgWidth ? window.slotBgWidth(0, { preview: true }) : 1200);
            }
        }
        const $stkLayer = $previewTile.find('.slot-stickers-layer');
        if ($stkLayer.length) renderSlotStickers($stkLayer, getSlotStickersForView(sc), slotId, fit.previewScale);
        applyTextStylesToTile($previewTile, sc, state, fit.previewScale);
    }

    syncSlotSpanControls(slotId);
    if (activeTextPanel) {
        const owner = $(activeTextPanel).data('ownerTile');
        if (owner && document.body.contains(owner)) positionTextPanel($(activeTextPanel), $(owner));
    }
}

function scheduleTextPanelHide() {
    if (!activeTextPanel) return;
    const panel = activeTextPanel;
    clearTimeout(panel._hideTimer);
    panel._hideTimer = setTimeout(() => closeTextPanel(), 5000);
}

function openTextPanel($tile) {
    const panel = $tile.find('.slot-text-panel')[0];
    if (!panel) return;
    if (activeTextPanel && activeTextPanel !== panel) closeTextPanel();
    const $panel = $(panel);
    $panel.data('ownerTile', $tile[0]);
    if (panel.parentElement !== document.body) $('body').append($panel);
    $panel.addClass('open');
    activeTextPanel = panel;
    positionTextPanel($panel, $tile);
    const slotId = $tile.data('slot-id') || window.CustomStoreState.selectedSlotId;
    syncSlotSpanControls(slotId);
    syncStickerSizeControl(slotId);
    scheduleTextPanelHide();
}

function bindInlineTextTools($tile, slotId) {
    const $toggle = $tile.find('.slot-text-toggle');
    const $panel = $tile.find('.slot-text-panel');
    if (!$toggle.length || !$panel.length) return;

    const stopAndLock = function(e) {
        e.stopPropagation();
        if (e.type === 'dragstart') e.preventDefault();
        if (e.type === 'mousedown' || e.type === 'touchstart' || e.type === 'pointerdown') {
            lockSlotTileWhileEditing($tile);
            scheduleTextPanelHide();
        }
    };

    $toggle.off('.inlineText').on('click.inlineText', function(e) {
        e.preventDefault();
        e.stopPropagation();
        if (activeTextPanel === $panel[0]) {
            closeTextPanel();
            return;
        }
        openTextPanel($tile);
    });

    $panel.off('.inlineText').on('mousedown.inlineText click.inlineText pointerdown.inlineText touchstart.inlineText dragstart.inlineText', stopAndLock);

    $panel.find('input, button')
        .off('.inlineTextInput')
        .on('input.inlineTextInput change.inlineTextInput pointermove.inlineTextInput touchmove.inlineTextInput dragstart.inlineTextInput', function(e) {
            e.stopPropagation();
            if (e.type === 'dragstart') e.preventDefault();
            scheduleTextPanelHide();
        });

    $panel.find('.slot-text-panel-close').off('.inlineTextClose').on('click.inlineTextClose', function(e) {
        e.preventDefault();
        e.stopPropagation();
        closeTextPanel();
    });

    $panel.find('.slot-text-input')
        .off('.inlineText')
        .on('input.inlineText', function(e) {
            e.stopPropagation();
            const state = window.CustomStoreState;
            if (!state.slotsConfig[slotId]) state.slotsConfig[slotId] = {};
            const value = String($(this).val() || '').slice(0, 48);
            if (value.trim()) state.slotsConfig[slotId].custom_title = value;
            else delete state.slotsConfig[slotId].custom_title;
            applySlotTitleText(slotId, value);
            scheduleTextPanelHide();
        });

    $panel.find('.slot-text-color')
        .off('.inlineText')
        .on('input.inlineText change.inlineText', function(e) {
            e.stopPropagation();
            const state = window.CustomStoreState;
            if (!state.slotsConfig[slotId]) state.slotsConfig[slotId] = {};
            state.slotsConfig[slotId].text_color = $(this).val();
            applySlotTextStylesLive(slotId, $tile);
            scheduleTextPanelHide();
        });

    $panel.find('.slot-text-border')
        .off('.inlineText')
        .on('input.inlineText change.inlineText', function(e) {
            e.stopPropagation();
            const state = window.CustomStoreState;
            if (!state.slotsConfig[slotId]) state.slotsConfig[slotId] = {};
            const sc = state.slotsConfig[slotId];
            sc.text_border_color = $(this).val();
            if (!(Number(sc.text_border_width) > 0)) sc.text_border_width = 1.5;
            applySlotTextStylesLive(slotId, $tile);
            scheduleTextPanelHide();
        });

    $panel.find('.slot-text-border-width')
        .off('.inlineText')
        .on('input.inlineText change.inlineText', function(e) {
            e.stopPropagation();
            const state = window.CustomStoreState;
            if (!state.slotsConfig[slotId]) state.slotsConfig[slotId] = {};
            const sc = state.slotsConfig[slotId];
            const width = Math.max(0, Math.min(6, parseFloat($(this).val()) || 0));
            sc.text_border_width = width;
            if (width > 0 && !sc.text_border_color) sc.text_border_color = '#000000';
            applySlotTextStylesLive(slotId, $tile);
            scheduleTextPanelHide();
        });

    $panel.find('.slot-text-size')
        .off('.inlineText')
        .on('input.inlineText change.inlineText', function(e) {
            e.stopPropagation();
            const state = window.CustomStoreState;
            if (!state.slotsConfig[slotId]) state.slotsConfig[slotId] = {};
            const size = Math.max(9, Math.min(48, parseFloat($(this).val()) || 17));
            state.slotsConfig[slotId].font_size = `${size}px`;
            applySlotTextStylesLive(slotId, $tile);
            scheduleTextPanelHide();
        });

    $panel.find('.slot-span-col')
        .off('.inlineText')
        .on('input.inlineText change.inlineText', function(e) {
            e.stopPropagation();
            updateSlotSpanLive(slotId, 'col', $(this).val());
            if (e.type === 'change') { persistCustomizationCache(); refreshSlotBackgroundWidth(slotId); }
            scheduleTextPanelHide();
        });

    $panel.find('.slot-span-row')
        .off('.inlineText')
        .on('input.inlineText change.inlineText', function(e) {
            e.stopPropagation();
            updateSlotSpanLive(slotId, 'row', $(this).val());
            if (e.type === 'change') { persistCustomizationCache(); refreshSlotBackgroundWidth(slotId); }
            scheduleTextPanelHide();
        });

    $panel.find('.slot-sticker-size')
        .off('.inlineText')
        .on('input.inlineText change.inlineText', function(e) {
            e.stopPropagation();
            const state = window.CustomStoreState;
            applyStickerSizeLive(slotId, state.activeStickerIdx, $(this).val());
            scheduleTextPanelHide();
        });

    $panel.find('.slot-text-style-btn')
        .off('.inlineText')
        .on('click.inlineText', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const state = window.CustomStoreState;
            if (!state.slotsConfig[slotId]) state.slotsConfig[slotId] = {};
            const sc = state.slotsConfig[slotId];
            sc.text_strike = !sc.text_strike;
            applySlotTextStylesLive(slotId, $tile);
            scheduleTextPanelHide();
        });
}

function renderSlotBackground($layer, bg, slotId, width = 800) {
    if (!$layer || !$layer.length || !bg || !bg.url) return;

    const src = (window.optBg || window.optImg)(bg.url, width);
    // El relleno difuminado solo se ve cuando el zoom deja huecos alrededor de
    // la imagen. Con zoom >= 1 la imagen cubre el slot y ese relleno queda
    // oculto: no se crea para no duplicar la decodificacion de cada fondo.
    const needsBlur = (Number(bg.zoom) || 1) < 1;
    if (needsBlur) {
        $layer.append(
            $('<img class="slot-bg-blur" alt="" draggable="false" aria-hidden="true" loading="lazy" decoding="async">').attr('src', src)
        );
    }
    const $img = $('<img class="slot-bg-img" alt="" draggable="false" loading="lazy" decoding="async">')
        .attr('src', src);

    $layer.append($img);

    const apply = () => applyEditorSlotBgGeometry($layer, $img, bg);
    apply();
    if ($img[0].complete) {
        apply();
    } else {
        $img.on('load', apply);
    }

    observeEditorSlotBgLayer($layer, slotId);
    bindBackgroundPan($layer, $img, slotId);
    bindBackgroundResizeHandles($layer.closest('.tile'), slotId);
}

// Crea el relleno difuminado solo si el usuario baja el zoom por debajo de 1.
// Se reutiliza el mismo `src` que la imagen principal, asi que no hay una
// segunda descarga.
function ensureSlotBgBlur($layer, $img, bg) {
    if (!bg || (Number(bg.zoom) || 1) >= 1) return;
    if ($layer.children('.slot-bg-blur').length) return;
    const src = $img.attr('src');
    if (!src) return;
    $img.before(
        $('<img class="slot-bg-blur" alt="" draggable="false" aria-hidden="true" loading="lazy" decoding="async">').attr('src', src)
    );
}

// Arrastra el fondo dentro del slot seleccionado. Solo se mueve el eje que
// sobra (slot vertical + imagen horizontal, o al reves).
function bindBackgroundPan($layer, $img, slotId) {
    $layer.off('.bgpan');

    $layer.on('mousedown.bgpan touchstart.bgpan', function(e) {
        const state = window.CustomStoreState;
        if (state.selectedSlotId !== slotId) return;
        const sc = state.slotsConfig[slotId];
        if (!sc || !sc.background) return;
        if (e.type === 'mousedown' && e.which && e.which !== 1) return;

        const layerEl = $layer[0];
        const touch = e.originalEvent && e.originalEvent.touches ? e.originalEvent.touches[0] : null;
        if (e.type === 'touchstart' && !touch) return;

        const bg = getSlotBackgroundForView(sc);
        if (!bg) return;
        const g = window.computeSlotBgGeometry(layerEl, $img[0], bg);
        if (g.ox <= 0.5 && g.oy <= 0.5) return;

        e.preventDefault();
        e.stopPropagation();

        const startClientX = touch ? touch.clientX : e.clientX;
        const startClientY = touch ? touch.clientY : e.clientY;
        const startLeft = g.left;
        const startTop = g.top;

        $layer.addClass('dragging');

        function onMove(ev) {
            const point = ev.touches ? (ev.touches[0] || ev.changedTouches[0]) : ev;
            if (!point) return;
            const dx = point.clientX - startClientX;
            const dy = point.clientY - startClientY;

            if (g.ox > 0.5) {
                const left = Math.max(-g.ox, Math.min(0, startLeft + dx));
                const value = clampPct((-left / g.ox) * 100);
                setBackgroundFieldForView(sc, 'x', value);
                bg.x = value;
            }
            if (g.oy > 0.5) {
                const top = Math.max(-g.oy, Math.min(0, startTop + dy));
                const value = clampPct((-top / g.oy) * 100);
                setBackgroundFieldForView(sc, 'y', value);
                bg.y = value;
            }

            applyEditorSlotBgGeometry($layer, $img, bg);
        }

        function onUp() {
            $(document).off('.bgpanmove');
            $layer.removeClass('dragging');
        }

        $(document).on('mousemove.bgpanmove touchmove.bgpanmove', onMove);
        $(document).on('mouseup.bgpanmove touchend.bgpanmove touchcancel.bgpanmove', onUp);
    });
}

// Puntos azules sobre el fondo: agrandan o achican la imagen (zoom uniforme).
// Los puntos amarillos del borde siguen cambiando el tamaño del slot.
function bindBackgroundResizeHandles($tile, slotId) {
    if (!$tile || !$tile.length) return;
    $tile.find('.slot-bg-handle')
        .off('.bgresize')
        .on('mousedown.bgresize touchstart.bgresize', function(e) {
            const state = window.CustomStoreState;
            if (state.selectedSlotId !== slotId) return;
            const sc = state.slotsConfig[slotId];
            if (!sc || !sc.background) return;
            if (e.type === 'mousedown' && e.which && e.which !== 1) return;

            e.preventDefault();
            e.stopPropagation();

            const $layer = $tile.find('.slot-bg-layer');
            const $img = $tile.find('.slot-bg-img');
            if (!$layer.length || !$img.length) return;

            const bg = getSlotBackgroundForView(sc);
            if (!bg) return;

            const rect = $layer[0].getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const touch = e.originalEvent && e.originalEvent.touches ? e.originalEvent.touches[0] : null;
            const start = touch || e;
            const startDist = Math.max(12, Math.hypot(start.clientX - cx, start.clientY - cy));
            const startZoom = Math.max(0.2, Math.min(5, Number(bg.zoom) || 1));

            $layer.addClass('resizing');

            function onMove(ev) {
                const point = ev.touches ? (ev.touches[0] || ev.changedTouches[0]) : ev;
                if (!point) return;
                const dist = Math.hypot(point.clientX - cx, point.clientY - cy);
                const zoom = Math.max(0.2, Math.min(5, startZoom * (dist / startDist)));
                const value = Math.round(zoom * 100) / 100;
                setBackgroundFieldForView(sc, 'zoom', value);
                bg.zoom = value;
                applyEditorSlotBgGeometry($layer, $img, bg);
            }

            function onUp() {
                $(document).off('.bgresizemove');
                $layer.removeClass('resizing');
            }

            $(document).on('mousemove.bgresizemove touchmove.bgresizemove', onMove);
            $(document).on('mouseup.bgresizemove touchend.bgresizemove touchcancel.bgresizemove', onUp);
        });
}

// 5. Render Stickers in Slot with In-Slot Handles & Responsive Scaling
function renderSlotStickers($container, stickers, slotId, extraScale = 1) {
    $container.empty();
    if (!stickers || stickers.length === 0) return;

    const isSlotSelected = window.CustomStoreState.selectedSlotId === slotId;
    const isMobile = window.CustomStoreState.currentDevice === 'mobile';
    // In mobile preview, scale sticker dimensions by factor of 0.75 for proportionate harmony.
    // `extraScale` agranda el sticker en el editor grande sin cambiar su tamano guardado.
    const scaleFactor = (isMobile ? 0.75 : 1.0) * extraScale;
    const maxBaseSize = stickerMaxSize(slotId);

    stickers.forEach((stk, idx) => {
        const x = stk.x || 50;
        const y = stk.y || 50;
        const baseSize = Math.min(Number(stk.size) || 40, maxBaseSize);
        const renderedSize = Math.round(baseSize * scaleFactor);
        const rot = stk.rotation || 0;
        const isActiveStk = isSlotSelected && window.CustomStoreState.activeStickerIdx === idx;

        const $stkItem = $(`
            <div class="sticker-item ${isActiveStk ? 'active-sticker' : ''}" data-index="${idx}" style="
                left: ${x}%;
                top: ${y}%;
                width: ${renderedSize}px;
                height: ${renderedSize}px;
                transform: translate(-50%, -50%) rotate(${rot}deg);
            ">
                <img src="${window.optImg(stk.url, window.stickerImgWidth ? window.stickerImgWidth(renderedSize) : 300)}" alt="${stk.name || 'Sticker'}" loading="lazy" decoding="async">
                <div class="stk-btn-del" title="Eliminar">&times;</div>
                <div class="stk-handle stk-scale-handle" title="Cambiar tamaño"></div>
                <div class="stk-handle stk-rotate-handle" title="Girar"></div>
            </div>
        `);

        bindDirectStickerControls($stkItem, $container.closest('.tile'), slotId, idx, scaleFactor);
        $container.append($stkItem);
    });
}

// 6. Slot Interactions: Click to select & Real-Time Drag & Drop Reorder
let draggedSlotId = null;
let lastReorderTargetId = null;

function bindSlotInteractions() {
    const $container = $('#custom-grid-container');
    const $slots = $container.children('.tile');

    // Real-Time Drag-and-Drop:
    // Slots reorder dynamically in real time without empty spaces or holes, preserving rectangular grid
    $slots.off('dragstart dragend dragover dragleave drop').on('dragstart', function(e) {
        if (window.__slotToolActive) { e.preventDefault(); return false; }
        if ($(e.target).closest('.slot-resize-dot, .sticker-item, .btn-floating-customize, .slot-bg-layer, .slot-bg-tool, .slot-bg-handle, .slot-text-panel, .slot-text-toggle').length > 0) {
            e.preventDefault();
            return false;
        }
        draggedSlotId = $(this).data('slot-id');
        lastReorderTargetId = null;
        $(this).addClass('is-dragging');
        e.originalEvent.dataTransfer.effectAllowed = 'move';
        e.originalEvent.dataTransfer.setData('text/plain', draggedSlotId);
    });

    $slots.on('dragend', function() {
        $(this).removeClass('is-dragging');
        $('.custom-viewport-frame .tile').removeClass('drag-over is-dragging');
        // Si se soltó fuera de un slot, el drop no llegó: usar el último
        // objetivo resaltado. Si el drop ya se aplicó, draggedSlotId es null.
        if (draggedSlotId && lastReorderTargetId && lastReorderTargetId !== draggedSlotId) {
            applyGridReorder(draggedSlotId, lastReorderTargetId);
        }
        draggedSlotId = null;
        lastReorderTargetId = null;
    });

    $slots.on('dragover', function(e) {
        e.preventDefault();
        e.originalEvent.dataTransfer.dropEffect = 'move';
        const targetSlotId = $(this).data('slot-id');

        if (draggedSlotId && targetSlotId && targetSlotId !== draggedSlotId) {
            lastReorderTargetId = targetSlotId;
            $('.custom-viewport-frame .tile').removeClass('drag-over');
            $(this).addClass('drag-over');
        }
    });

    $slots.on('dragleave', function() {
        $(this).removeClass('drag-over');
    });

    $slots.on('drop', function(e) {
        e.preventDefault();
        const targetId = $(this).data('slot-id');
        $('.custom-viewport-frame .tile').removeClass('drag-over is-dragging');
        if (draggedSlotId && targetId && targetId !== draggedSlotId) {
            applyGridReorder(draggedSlotId, targetId);
        }
        draggedSlotId = null;
        lastReorderTargetId = null;
        // Evita que el click posterior al drop seleccione el slot.
        window.__suppressSlotClickUntil = Date.now() + 350;
    });

    $container.off('dragover').on('dragover', function(e) {
        e.preventDefault();
        e.originalEvent.dataTransfer.dropEffect = 'move';
    });

    // Clicking slot selects it (showing 8 dots + 'Personalizar' button)
    $slots.off('click').on('click', function(e) {
        if ($(e.target).closest('.slot-resize-dot, .sticker-item, .slot-bg-layer, .slot-bg-tool, .slot-bg-handle, .slot-text-panel, .slot-text-toggle').length > 0) return;
        // Ignore the synthetic click that mobile browsers fire right after a long-press drag.
        if (window.__suppressSlotClickUntil && Date.now() < window.__suppressSlotClickUntil) return;

        const slotId = $(this).data('slot-id');

        if ($(e.target).closest('.btn-floating-customize').length > 0) {
            e.stopPropagation();
            toggleUnitCustomBar(slotId);
            return;
        }

        window.CustomStoreState.selectedSlotId = slotId;
        window.CustomStoreState.activeStickerIdx = null;
        $('.custom-viewport-frame .tile').removeClass('slot-selected');
        $(this).addClass('slot-selected');
    });

    // Herramientas del fondo, sobre el propio slot (solo visibles al seleccionarlo)
    $container.find('.slot-bg-tool')
        .off('mousedown touchstart pointerdown')
        .on('mousedown touchstart pointerdown', function(e) {
            e.stopPropagation();
        });

    $container.find('.slot-bg-remove')
        .off('click')
        .on('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const slotId = $(this).closest('.tile').data('slot-id');
            const state = window.CustomStoreState;
            removeBackgroundForView(state.slotsConfig[slotId]);
            renderBackgroundsPicker();
            renderGrid();
        });

    // Restablece SOLO el slot seleccionado: vuelve a su tamano auto-ajustado y
    // la imagen a zoom 1, centrada.
    $container.find('.slot-bg-reset')
        .off('click')
        .on('click', async function(e) {
            e.preventDefault();
            e.stopPropagation();
            const slotId = $(this).closest('.tile').data('slot-id');
            const state = window.CustomStoreState;
            const sc = state.slotsConfig[slotId];
            const bg = sc && sc.background;
            if (!bg) return;
            resetBackgroundLayoutForView(sc);
            await autoFitSlotSpanToImage(slotId, bg.url, { force: true });
            renderGrid();
        });


    bindTouchLongPressReorder();
    bind8ResizeDots();
}

// Long-press (touch) drag reorder for mobile: press & hold a slot, then slide
// your finger across the grid to drop it wherever you want.
function bindTouchLongPressReorder() {
    const $container = $('#custom-grid-container');
    const $slots = $container.children('.tile');

    $slots.off('touchstart.customdrag');
    $slots.off('touchmove.customdrag');
    $slots.off('touchend.customdrag touchcancel.customdrag');

    let longPressTimer = null;
    let $dragEl = null;
    let dragId = null;
    let lastTargetId = null;
    let startX = 0, startY = 0;
    let activated = false;
    let lastHoverEl = null;
    const LONG_PRESS_MS = 220;
    const MOVE_TOLERANCE = 12;

    function cleanup() {
        if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; }
        if ($dragEl) {
            $dragEl.removeClass('is-dragging');
        }
        $('.custom-viewport-frame .tile').removeClass('drag-over');
        if (activated && dragId && lastTargetId && lastTargetId !== dragId) {
            applyGridReorder(dragId, lastTargetId);
            // Suppress the synthetic click that follows a drag so the slot is not selected.
            window.__suppressSlotClickUntil = Date.now() + 400;
        }
        $dragEl = null;
        dragId = null;
        lastTargetId = null;
        activated = false;
    }

    $slots.on('touchstart.customdrag', function(e) {
        if (window.__slotToolActive) return;
        if ($(e.target).closest('.slot-resize-dot, .sticker-item, .btn-floating-customize, .slot-bg-layer, .slot-bg-tool, .slot-bg-handle, .slot-text-panel, .slot-text-toggle').length > 0) return;
        if (e.originalEvent.touches.length !== 1) return;

        $dragEl = $(this);
        dragId = $dragEl.data('slot-id');
        lastTargetId = null;
        activated = false;

        const t = e.originalEvent.touches[0];
        startX = t.clientX;
        startY = t.clientY;

        longPressTimer = setTimeout(function() {
            activated = true;
            $dragEl.addClass('is-dragging');
            if (navigator.vibrate) navigator.vibrate(15);
        }, LONG_PRESS_MS);
    });

    $slots.on('touchmove.customdrag', function(e) {
        if (!$dragEl || e.originalEvent.touches.length !== 1) return;
        const t = e.originalEvent.touches[0];

        if (!activated) {
            // Cancel if the finger moved too much before the long press fired
            if (Math.abs(t.clientX - startX) > MOVE_TOLERANCE || Math.abs(t.clientY - startY) > MOVE_TOLERANCE) {
                cleanup();
            }
            return;
        }

        e.preventDefault();

        const hoverEl = document.elementFromPoint(t.clientX, t.clientY);
        const $target = hoverEl ? $(hoverEl).closest('.tile') : null;

        if ($target && $target.length && $target[0] !== $dragEl[0]) {
            $('.custom-viewport-frame .tile').removeClass('drag-over');
            $target.addClass('drag-over');
            const targetId = $target.data('slot-id');
            if (targetId && targetId !== dragId) lastTargetId = targetId;
        }
    });

    $slots.on('touchend.customdrag touchcancel.customdrag', function() {
        cleanup();
    });
}

// Reordena por orden de lectura y vuelve a empacar el grid. Se aplica al
// soltar (drop/touchend), no en cada hover, para que el arrastre sea estable.
function applyGridReorder(fromId, toId) {
    if (!fromId || !toId || fromId === toId) return;
    const state = window.CustomStoreState;
    const isMobile = state.currentDevice === 'mobile';
    const gridData = currentGridData();
    const $grid = $('#custom-grid-container');
    const ids = currentGridSlotIds();
    if (!ids.includes(fromId) || !ids.includes(toId)) return;

    let order = (Array.isArray(gridData.order) ? gridData.order : []).filter(id => ids.includes(id));
    ids.forEach(id => { if (!order.includes(id)) order.push(id); });

    const fromIdx = order.indexOf(fromId);
    const toIdx = order.indexOf(toId);
    if (fromIdx === -1 || toIdx === -1) return;
    order.splice(fromIdx, 1);
    const insertAt = fromIdx < toIdx ? toIdx - 1 : toIdx;
    order.splice(insertAt, 0, fromId);
    gridData.order = order;

    // Intercambio de posiciones: solo se mueven el slot arrastrado y el
    // destino. Antes se borraban TODAS las posiciones y se re-empacaba el grid
    // entero, asi que al mover un slot se movian tambien los demas.
    const spans = gridData.spans || (gridData.spans = {});
    const fromSpan = spans[fromId] || (spans[fromId] = { col: 1, row: 1 });
    const toSpan = spans[toId] || (spans[toId] = { col: 1, row: 1 });
    const hasXY = s => Number.isFinite(parseInt(s.x, 10)) && Number.isFinite(parseInt(s.y, 10));
    if (hasXY(fromSpan) && hasXY(toSpan)) {
        const fx = fromSpan.x;
        const fy = fromSpan.y;
        fromSpan.x = toSpan.x;
        fromSpan.y = toSpan.y;
        toSpan.x = fx;
        toSpan.y = fy;
    }

    const layout = window.resolveCustomGridLayout(gridData, order, isMobile);
    order.forEach(id => {
        const $el = $grid.children(`[data-slot-id="${id}"]`);
        if ($el.length) $grid.append($el);
    });
    applyLayoutToDom(layout);
    // Marca los dos slots que cambiaron de sitio para que el movimiento se vea.
    [fromId, toId].forEach(id => {
        const $el = $grid.children(`[data-slot-id="${id}"]`);
        if (!$el.length) return;
        $el.addClass('slot-just-moved');
        setTimeout(() => $el.removeClass('slot-just-moved'), 900);
    });
    persistCustomizationCache();
    if (state.selectedSlotId) syncSlotSpanControls(state.selectedSlotId);
    if (slotPreviewSlotId) renderSlotEditorPreview(slotPreviewSlotId);
}

function persistCustomizationCache() {
    const state = window.CustomStoreState;
    if (!state.currentUser || !state.currentUser.id || state.currentUser.id === '00000000-0000-0000-0000-000000000000') return;
    try {
        const payload = {
            user_id: state.currentUser.id,
            global_styles: state.globalStyles,
            slots_config: state.slotsConfig,
            grid_pc: state.gridPc,
            grid_mobile: state.gridMobile,
            updated_at: new Date().toISOString()
        };
        localStorage.setItem(`tcg_customization_${state.currentUser.id}`, JSON.stringify(payload));
    } catch (e) {
        console.warn('Error caching customization in localStorage:', e);
    }
}

function commitCurrentGridOrder() {
    const gridData = currentGridData();
    const order = currentGridSlotIds();
    if (order.length > 0) gridData.order = order;
    persistCustomizationCache();
}

// 7. Resize dots (8 handles)
// El slot que se arrastra conserva su esquina de anclaje: crece hacia el lado
// que se tira, los demás se acomodan y la página no se re-renderiza ni salta.
// Sin topes artificiales: el ancho llega hasta las columnas del grid (que el
// usuario puede aumentar) y el alto no tiene límite práctico.
function measureGridMetrics() {
    const grid = document.getElementById('custom-grid-container');
    const cs = grid ? getComputedStyle(grid) : null;
    const colWidths = cs ? (cs.gridTemplateColumns || '').split(' ').map(parseFloat).filter(v => v > 0) : [];
    const gapX = cs ? (parseFloat(cs.columnGap) || 0) : 0;
    const gapY = cs ? (parseFloat(cs.rowGap) || 0) : 0;
    let rowH = 0;
    // `grid-auto-rows` puede ser `140px` o `minmax(140px, auto)`.
    const autoRows = cs ? (cs.gridAutoRows || '') : '';
    const autoMatch = autoRows.match(/([\d.]+)px/);
    if (autoMatch) rowH = parseFloat(autoMatch[1]);
    if (!rowH) {
        const rowSizes = cs ? (cs.gridTemplateRows || '').split(' ').map(parseFloat).filter(v => v > 0) : [];
        if (rowSizes.length) rowH = Math.min(...rowSizes);
    }
    if (!rowH) {
        const $first = $('#custom-grid-container .tile').first();
        rowH = $first.length ? $first.outerHeight() : 140;
    }
    return { colW: colWidths[0] || 100, rowH, gapX, gapY };
}

let $resizeBadge = null;
function showResizeBadge(text, x, y) {
    if (!$resizeBadge) {
        $resizeBadge = $('<div class="slot-resize-badge" aria-hidden="true"></div>').appendTo('body');
    }
    $resizeBadge.text(text).css({ left: `${x + 16}px`, top: `${y + 16}px` }).addClass('active');
}
function hideResizeBadge() {
    if ($resizeBadge) $resizeBadge.removeClass('active');
}

function bind8ResizeDots() {
    $('.slot-resize-dot').off('.slotresize').on('pointerdown.slotresize', function(e) {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();

        const dotEl = this;
        const $dot = $(this);
        const handle = String($dot.data('handle') || '');
        const $slot = $dot.closest('.tile');
        const slotId = $slot.data('slot-id');
        if (!slotId) return;

        const state = window.CustomStoreState;
        const isMobile = state.currentDevice === 'mobile';
        const gridData = currentGridData();
        const ids = currentGridSlotIds();
        const cols = window.tcgGridColumns(gridData, isMobile);

        // Resolver una vez para conocer la posición real de partida.
        const initialLayout = window.resolveCustomGridLayout(gridData, ids, isMobile);
        const startPos = initialLayout.positions[slotId] || { x: 0, y: 0, col: 1, row: 1 };
        const initial = { ...startPos };
        const snapshot = JSON.parse(JSON.stringify(gridData.spans || {}));
        const metrics = measureGridMetrics();
        const stepX = Math.max(12, metrics.colW + metrics.gapX);
        const stepY = Math.max(12, metrics.rowH + metrics.gapY);
        const startX = e.clientX;
        const startY = e.clientY;
        let moved = false;
        let last = { ...initial };

        try { if (dotEl.setPointerCapture) dotEl.setPointerCapture(e.pointerId); } catch (_) {}
        const prevOverflowAnchor = document.documentElement.style.overflowAnchor;
        document.documentElement.style.overflowAnchor = 'none';
        $slot.addClass('slot-resizing');
        $('body').addClass('slot-resizing');
        showResizeBadge(`${initial.col} × ${initial.row}`, e.clientX, e.clientY);

        function computeTarget(ev) {
            const dx = ev.clientX - startX;
            const dy = ev.clientY - startY;
            let col = initial.col;
            let row = initial.row;
            let x = initial.x;
            let y = initial.y;

            if (handle.includes('e')) col = initial.col + Math.round(dx / stepX);
            if (handle.includes('w')) {
                col = initial.col - Math.round(dx / stepX);
                x = initial.x + initial.col - col;
            }
            if (handle.includes('s')) row = initial.row + Math.round(dy / stepY);
            if (handle.includes('n')) {
                row = initial.row - Math.round(dy / stepY);
                y = initial.y + initial.row - row;
            }

            col = Math.max(1, Math.min(cols, col));
            row = Math.max(1, Math.min(100, row));

            if (handle.includes('w')) {
                // El borde derecho queda fijo.
                if (x < 0) { col = Math.max(1, col + x); x = 0; }
                if (x + col > cols) col = Math.max(1, cols - x);
            } else {
                // Al crecer hacia la derecha el slot NO se mueve: si llega al
                // borde del grid se detiene ahí (para más ancho, sube columnas).
                col = Math.min(col, Math.max(1, cols - initial.x));
                x = initial.x;
            }
            if (handle.includes('n')) {
                if (y < 0) { row = Math.max(1, row + y); y = 0; }
            } else {
                y = Math.max(0, initial.y);
            }
            return { x, y, col, row };
        }

        function onMove(ev) {
            ev.preventDefault();
            const target = computeTarget(ev);
            if (target.col === last.col && target.row === last.row && target.x === last.x && target.y === last.y) return;
            moved = true;

            // Volver al estado inicial de los demás slots y aplicar solo el
            // tamaño nuevo al slot editado. Así el slot no se mueve solo.
            gridData.spans = JSON.parse(JSON.stringify(snapshot));
            gridData.spans[slotId] = { col: target.col, row: target.row, x: target.x, y: target.y };
            const layout = window.resolveCustomGridLayout(gridData, ids, isMobile, { priorityId: slotId });
            last = layout.positions[slotId] || target;
            applyLayoutToDom(layout);
            showResizeBadge(`${last.col} × ${last.row}`, ev.clientX, ev.clientY);
        }

        function finish(ev) {
            $(document).off('.slotresizeGesture');
            try {
                if (dotEl.releasePointerCapture && ev && ev.pointerId !== undefined) {
                    dotEl.releasePointerCapture(ev.pointerId);
                }
            } catch (_) {}
            $slot.removeClass('slot-resizing');
            $('body').removeClass('slot-resizing');
            hideResizeBadge();
            document.documentElement.style.overflowAnchor = prevOverflowAnchor;

            if (!moved) return;
            const bg = state.slotsConfig[slotId] && state.slotsConfig[slotId].background;
            if (bg) bg[isMobile ? 'autoSpanMobile' : 'autoSpanPc'] = true;
            persistCustomizationCache();
            refreshSlotBackgroundWidth(slotId);
            syncSlotSpanControls(slotId);
            if (slotPreviewSlotId === slotId && $('#unit-custom-modal-backdrop').hasClass('active')) {
                renderSlotEditorPreview(slotId);
            }
        }

        $(document)
            .on('pointermove.slotresizeGesture', onMove)
            .on('pointerup.slotresizeGesture pointercancel.slotresizeGesture', finish);
    });
}

// 8. Direct In-Slot Sticker Controls (Drag, Scale handle, Rotate handle, Delete)
function slotPointerPoint(ev) {
    const oe = ev.originalEvent || ev;
    const t = (oe.touches && oe.touches[0]) || (oe.changedTouches && oe.changedTouches[0]);
    if (t) return { x: t.clientX, y: t.clientY };
    return { x: ev.clientX || 0, y: ev.clientY || 0 };
}

function bindDirectStickerControls($stkItem, $slotEl, slotId, stickerIdx, scaleFactor = 1.0) {
    // Select active sticker on click
    $stkItem.on('click', function(e) {
        e.stopPropagation();
        window.CustomStoreState.selectedSlotId = slotId;
        window.CustomStoreState.activeStickerIdx = stickerIdx;
        $('.custom-viewport-frame .tile').removeClass('slot-selected');
        $slotEl.addClass('slot-selected');
        $('.sticker-item').removeClass('active-sticker');
        $stkItem.addClass('active-sticker');
        if (activeTextPanel) {
            const owner = $(activeTextPanel).data('ownerTile');
            const ownerSlot = owner ? $(owner).data('slot-id') : null;
            if (ownerSlot && String(ownerSlot) === String(slotId)) {
                syncStickerSizeControl(slotId);
                scheduleTextPanelHide();
            } else {
                closeTextPanel();
            }
        }
    });

    // Delete Button
    $stkItem.find('.stk-btn-del').on('click', function(e) {
        e.stopPropagation();
        const state = window.CustomStoreState;
        const sc = state.slotsConfig[slotId];
        if (sc && sc.stickers) {
            const removed = sc.stickers[stickerIdx];
            if (removed && removed.id && sc.stickerLayoutsMobile) delete sc.stickerLayoutsMobile[removed.id];
            sc.stickers.splice(stickerIdx, 1);
            window.CustomStoreState.activeStickerIdx = null;
            renderGrid();
        }
    });

    // Fluid Scale Handle. Pointer capture mantiene el arrastre aunque el puntero
    // salga del slot o de la ventana, asi no se pierde el tamano al mover fuera.
    $stkItem.find('.stk-scale-handle').off('.stkScale').on('pointerdown.stkScale', function(e) {
        if (e.button !== undefined && e.button !== 0) return;
        e.stopPropagation();
        e.preventDefault();

        const handle = this;
        const stkEl = $stkItem[0];
        const stkRect = stkEl.getBoundingClientRect();
        const centerX = stkRect.left + stkRect.width / 2;
        const centerY = stkRect.top + stkRect.height / 2;
        const startPoint = slotPointerPoint(e);
        const initialDist = Math.hypot(startPoint.x - centerX, startPoint.y - centerY) || 1;
        const currentRenderedSize = parseFloat($stkItem.css('width')) || stkRect.width || 40;
        const pointerId = e.pointerId;
        const namespace = '.stkScaleDrag';

        try { handle.setPointerCapture(pointerId); } catch (_) {}

        function onScaleMove(ev) {
            if (ev.pointerId !== undefined && ev.pointerId !== pointerId) return;
            const p = slotPointerPoint(ev);
            const curDist = Math.hypot(p.x - centerX, p.y - centerY);
            const distRatio = curDist / initialDist;
            const maxBase = stickerMaxSize(slotId);
            const maxRendered = Math.max(16, Math.round(maxBase * scaleFactor));
            const newRenderedSize = Math.max(16, Math.min(maxRendered, Math.round(currentRenderedSize * distRatio)));
            const normalizedBaseSize = Math.max(16, Math.min(maxBase, Math.round(newRenderedSize / scaleFactor)));

            $stkItem.css({ width: `${newRenderedSize}px`, height: `${newRenderedSize}px` });

            const sc = window.CustomStoreState.slotsConfig[slotId];
            const stk = (sc && sc.stickers) ? getSlotStickersForView(sc)[stickerIdx] : null;
            if (stk) {
                setStickerLayoutForView(sc, stickerIdx, { size: normalizedBaseSize });
                const nextSrc = stk.url ? window.optImg(stk.url, window.stickerImgWidth ? window.stickerImgWidth(newRenderedSize) : 300) : null;
                const $img = $stkItem.find('img');
                if (nextSrc && $img.attr('src') !== nextSrc) $img.attr('src', nextSrc);
            }
            syncStickerSizeControl(slotId);
        }

        function onScaleEnd(ev) {
            if (ev && ev.pointerId !== undefined && ev.pointerId !== pointerId) return;
            $(document).off(namespace);
            try { handle.releasePointerCapture(pointerId); } catch (_) {}
        }

        $(document)
            .off(namespace)
            .on('pointermove' + namespace, onScaleMove)
            .on('pointerup' + namespace + ' pointercancel' + namespace, onScaleEnd);
    });

    // Rotate Handle
    $stkItem.find('.stk-rotate-handle').on('mousedown touchstart', function(e) {
        e.stopPropagation();
        e.preventDefault();

        const stkRect = $stkItem[0].getBoundingClientRect();
        const centerX = stkRect.left + stkRect.width / 2;
        const centerY = stkRect.top + stkRect.height / 2;

        function onRotateMove(ev) {
            const p = slotPointerPoint(ev);
            const rad = Math.atan2(p.y - centerY, p.x - centerX);
            let deg = Math.round(rad * (180 / Math.PI)) + 90; // offset top handle

            const sc = window.CustomStoreState.slotsConfig[slotId];
            if (sc && sc.stickers && sc.stickers[stickerIdx]) {
                setStickerLayoutForView(sc, stickerIdx, { rotation: deg });
            }

            $stkItem.css('transform', `translate(-50%, -50%) rotate(${deg}deg)`);
        }

        function onRotateEnd() {
            $(document).off('mousemove touchmove', onRotateMove);
            $(document).off('mouseup touchend', onRotateEnd);
        }

        $(document).on('mousemove touchmove', onRotateMove);
        $(document).on('mouseup touchend', onRotateEnd);
    });

    // Drag Position inside Slot. Se usa clientX/clientY (no pageX/pageY) y se
    // conserva el punto donde el usuario agarró el sticker para que siga al
    // puntero sin saltar ni desfasarse.
    $stkItem.on('mousedown touchstart', function(e) {
        if ($(e.target).closest('.stk-handle, .stk-btn-del').length > 0) return;
        e.stopPropagation();
        e.preventDefault();

        const startPoint = slotPointerPoint(e);
        const stkRect = $stkItem[0].getBoundingClientRect();
        const grabOffsetX = startPoint.x - (stkRect.left + stkRect.width / 2);
        const grabOffsetY = startPoint.y - (stkRect.top + stkRect.height / 2);

        function onStickerMove(moveEvent) {
            const p = slotPointerPoint(moveEvent);
            const slotRect = $slotEl[0].getBoundingClientRect();

            const relX = ((p.x - grabOffsetX - slotRect.left) / slotRect.width) * 100;
            const relY = ((p.y - grabOffsetY - slotRect.top) / slotRect.height) * 100;

            $stkItem.css({
                left: `${Math.round(relX)}%`,
                top: `${Math.round(relY)}%`
            });
        }

        function onStickerUp() {
            $(document).off('mousemove touchmove', onStickerMove);
            $(document).off('mouseup touchend', onStickerUp);

            const finalLeft = parseFloat($stkItem[0].style.left) || 50;
            const finalTop = parseFloat($stkItem[0].style.top) || 50;

            const slotConfig = window.CustomStoreState.slotsConfig[slotId];
            if (slotConfig && slotConfig.stickers && slotConfig.stickers[stickerIdx]) {
                setStickerLayoutForView(slotConfig, stickerIdx, {
                    x: Math.round(finalLeft),
                    y: Math.round(finalTop)
                });
            }
        }

        $(document).on('mousemove touchmove', onStickerMove);
        $(document).on('mouseup touchend', onStickerUp);
    });
}

// 9. Global Styles Sync
function applyGlobalStylesToInputs() {
    const s = window.CustomStoreState.globalStyles;
    const bg = s.bg_color || '#1e272e';
    const border = s.border_color || '#00d2ff';
    const text = s.text_color || '#f5f6fa';

    $('#global-bg-color').val(bg);
    $('#swatch-global-bg').css('background-color', bg);

    $('#global-border-color').val(border);
    $('#swatch-global-border').css('border-color', border);

    $('#global-text-color').val(text);
    $('#swatch-global-text').css('background-color', text);

    if (s.font_family) {
        $('#global-font-family').val(s.font_family);
    }
}

function updateGlobalStylesFromInputs() {
    const s = window.CustomStoreState.globalStyles;
    s.bg_color = $('#global-bg-color').val();
    s.border_color = $('#global-border-color').val();
    s.text_color = $('#global-text-color').val();
    s.font_family = $('#global-font-family').val();

    $('#swatch-global-bg').css('background-color', s.bg_color);
    $('#swatch-global-border').css('border-color', s.border_color);
    $('#swatch-global-text').css('background-color', s.text_color);

    renderGrid();
}

// 10. Centered Unit Customization Modal
function toggleUnitCustomBar(slotId) {
    const state = window.CustomStoreState;
    const $backdrop = $('#unit-custom-modal-backdrop');

    if ($backdrop.hasClass('active') && state.selectedSlotId === slotId) {
        $backdrop.removeClass('active');
        clearSlotEditorPreview();
        renderGrid();
        return;
    }

    state.selectedSlotId = slotId;
    $('.custom-viewport-frame .tile').removeClass('slot-selected');
    $(`#custom-grid-container .tile[data-slot-id="${slotId}"]`).addClass('slot-selected');


    // The picker only selects; pan/fit happens directly on the slot.
    renderBackgroundsPicker();

    $backdrop.addClass('active');
    renderSlotEditorPreview(slotId);
    setTimeout(() => {
        if (slotPreviewSlotId === slotId && $('#unit-custom-modal-backdrop').hasClass('active')) {
            renderSlotEditorPreview(slotId);
        }
    }, 180);
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

// 11. Central Sticker Catalog (Managed only by Admin from packages.html)
async function loadAvailableStickers() {
    const state = window.CustomStoreState;
    try {
        if (typeof _supabase !== 'undefined') {
            const [stkRes, promoRes, giftRes] = await Promise.all([
                _supabase.from('stickers').select('*').order('created_at', { ascending: false }),
                _supabase.from('product_promotions').select('*').eq('status', 'active'),
                _supabase.from('gift_campaigns').select('*').eq('status', 'active')
            ]);

            state.availableStickers = stkRes.data || [];
            state.storePromotions = promoRes.data || [];
            state.storeGifts = giftRes.data || [];

            // Sumar stickers comprados que ya no existen en el catálogo
            if (window.TCGPurchase) {
                await window.TCGPurchase.loadEntitlements(state.currentUser);
                state.availableStickers = window.TCGPurchase.mergeOwnedIntoCatalog(
                    state.availableStickers, 'sticker', state.currentUser
                );
            }
        }
    } catch (err) {
        console.warn('Notice loading stickers catalog:', err);
        state.availableStickers = [];
    }
    renderStickersPicker();
}

// 11.5 Central Background Catalog (Managed only by Admin from packages.html)
async function loadAvailableBackgrounds() {
    const state = window.CustomStoreState;
    try {
        if (typeof _supabase !== 'undefined') {
            const { data, error } = await _supabase
                .from('slot_backgrounds')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) console.warn('Notice loading backgrounds catalog:', error.message);
            state.availableBackgrounds = (!error && data) ? data : [];

            // Sumar fondos comprados que ya no existen en el catálogo
            if (window.TCGPurchase) {
                await window.TCGPurchase.loadEntitlements(state.currentUser);
                state.availableBackgrounds = window.TCGPurchase.mergeOwnedIntoCatalog(
                    state.availableBackgrounds, 'background', state.currentUser
                );
            }
        }
    } catch (err) {
        console.warn('Notice loading backgrounds catalog:', err);
        state.availableBackgrounds = [];
    }
    renderBackgroundsPicker();
}

function renderBackgroundsPicker() {
    const state = window.CustomStoreState;
    const $picker = $('#bg-picker-popup');
    if (!$picker.length) return;
    $picker.empty();

    const userRole = (state.currentUser?.role || 'starter').toLowerCase();
    const purchasedBackgrounds = (state.currentUser?.purchased_background_ids || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

    const currentBgId = state.selectedSlotId && state.slotsConfig[state.selectedSlotId]?.background
        ? String(state.slotsConfig[state.selectedSlotId].background.id || '')
        : '';

    const visibleBackgrounds = (state.availableBackgrounds || []).filter(bg => {
        if (bg.sale_status === 'oculto' && userRole !== 'admin') return false;
        if (bg.sale_status === 'de_paga') return true;

        const roles = bg.target_roles || ['starter', 'premium', 'tienda'];
        if (userRole === 'admin') return true;
        return roles.includes(userRole);
    });

    if (visibleBackgrounds.length === 0) {
        $picker.append('<div class="stickers-empty-notice" style="grid-column:1/-1;"><span>No hay fondos disponibles en este momento.</span></div>');
        return;
    }

    visibleBackgrounds.forEach(bg => {
        const isPaid = bg.sale_status === 'de_paga';
        const isPurchased = purchasedBackgrounds.includes(String(bg.id)) ||
            (window.TCGPurchase?.hasUserPurchased('background', bg.id, state.currentUser) || false);
        const requiresPurchase = isPaid && !isPurchased && userRole !== 'admin';
        const basePrice = Number(bg.price_mxn) || 25;

        const pricing = window.TCGPurchase?.resolveProductPricing({
            id: bg.id,
            category: 'backgrounds',
            basePrice: basePrice,
            promotions: state.storePromotions || [],
            giftCampaigns: state.storeGifts || [],
            user: state.currentUser
        }) || { effectivePrice: basePrice, originalPrice: basePrice, hasPromo: false, isGift: false };

        const priceTagHtml = pricing.isGift
            ? 'GRATIS'
            : pricing.hasPromo
            ? `<span style="text-decoration:line-through;opacity:0.6;font-size:9px;">$${basePrice}</span> $${pricing.effectivePrice}`
            : `$${basePrice}`;

        const isActive = currentBgId && currentBgId === String(bg.id);

        const $item = $(`
            <div class="picker-bg-item ${requiresPurchase ? 'paid-bg' : ''} ${isActive ? 'active-bg' : ''}" title="${requiresPurchase ? `Comprar fondo ($${pricing.effectivePrice} MXN)` : 'Aplicar fondo al slot'}">
                <img src="${(window.optBg||window.optImg)(bg.url, 260)}" alt="${escapeHtml(bg.name || 'Fondo')}" loading="lazy" decoding="async">
                ${requiresPurchase ? `
                    <div class="sticker-lock-badge" title="Fondo de Pago"><i class="fas ${pricing.isGift ? 'fa-gift' : 'fa-lock'}"></i></div>
                    <div class="sticker-price-tag" style="${pricing.isGift ? 'background: linear-gradient(135deg, #a855f7, #7c3aed);' : pricing.hasPromo ? 'background: linear-gradient(135deg, #00d2ff, #0072ff);' : ''}">${priceTagHtml}</div>
                ` : ''}
            </div>
        `);

        $item.on('click', async function(e) {
            e.stopPropagation();
            if (requiresPurchase) {
                await purchaseBackgroundViaStripe(bg);
            } else {
                addBackgroundToCurrentSlot(bg);
            }
        });

        $picker.append($item);
    });
}

async function purchaseBackgroundViaStripe(bg) {
    const state = window.CustomStoreState;
    if (!state.currentUser || !state.currentUser.id || state.currentUser.id === '00000000-0000-0000-0000-000000000000') {
        Swal.fire('Inicia sesión', 'Debes iniciar sesión para comprar fondos de personalización.', 'info');
        return;
    }

    const basePrice = Number(bg.price_mxn) || 25;
    const pricing = window.TCGPurchase?.resolveProductPricing({
        id: bg.id,
        category: 'backgrounds',
        basePrice: basePrice,
        promotions: state.storePromotions || [],
        giftCampaigns: state.storeGifts || [],
        user: state.currentUser
    }) || { effectivePrice: basePrice, originalPrice: basePrice, hasPromo: false, isGift: false };

    const res = await Swal.fire({
        title: `Desbloquear ${bg.name || 'Fondo'}`,
        html: `
            <div style="text-align: center; margin: 12px 0;">
                <img src="${(window.optBg||window.optImg)(bg.url, 480)}" style="max-width: 220px; max-height: 140px; object-fit: cover; border-radius: 10px; box-shadow: 0 4px 10px rgba(0,0,0,0.5); margin-bottom: 12px;">
                <div style="font-size: 1.5rem; color: #c084fc; font-weight: 900;">$${pricing.effectivePrice} MXN</div>
            </div>
        `,
        showCancelButton: true,
        confirmButtonColor: '#a855f7',
        cancelButtonColor: '#475569',
        confirmButtonText: 'Comprar',
        cancelButtonText: 'Cancelar',
        background: '#0d1527',
        color: '#fff'
    });

    if (!res.isConfirmed) return;

    Swal.fire({
        title: 'Conectando con Stripe...',
        text: 'Preparando la pasarela de pago seguro.',
        allowOutsideClick: false,
        didOpen: () => { Swal.showLoading(); }
    });

    try {
        const returnUrl = window.location.origin + window.location.pathname;
        const { data: { session } } = await _supabase.auth.getSession();
        const token = session?.access_token || '';

        const response = await fetch(`${SUPABASE_URL}/functions/v1/create-checkout-session`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': SUPABASE_KEY,
                'Authorization': `Bearer ${token || SUPABASE_KEY}`
            },
            body: JSON.stringify({
                user_id: state.currentUser.id,
                purchase_type: 'background',
                background_id: bg.id,
                return_url: returnUrl
            })
        });

        const data = await response.json();
        if (!response.ok || !data.url) {
            throw new Error(data.error || 'Error al conectar con Stripe.');
        }

        window.location.href = data.url;
    } catch (err) {
        console.error('Error initiating background checkout:', err);
        Swal.fire('Error de Pago', err.message || 'No se pudo iniciar el proceso de compra.', 'error');
    }
}

// Carga las dimensiones reales de una imagen sin insertarla en el DOM.
function loadImageSize(url) {
    return new Promise(resolve => {
        const img = new Image();
        img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
        img.onerror = () => resolve(null);
        // Solo se necesitan las proporciones: pedir una miniatura de 64 px
        // evita descargar el fondo original (que puede pesar varios MB) cada
        // vez que se aplica o se reajusta un slot.
        img.src = (window.optBg || window.optImg)(url, 64);
    });
}

// Ajusta el tamano del slot al de la imagen (misma orientacion). Con esto la
// imagen llena el slot sin recortarse. En orientaciones opuestas no se toca el
// slot: ahi si se permite recortar y arrastrar.
async function autoFitSlotSpanToImage(slotId, url, opts = {}) {
    const state = window.CustomStoreState;
    const isMobile = state.currentDevice === 'mobile';
    const gridData = isMobile ? state.gridMobile[state.currentTargetView] : state.gridPc[state.currentTargetView];
    if (!gridData) return false;

    const $slot = $(`#custom-grid-container .tile[data-slot-id="${slotId}"]`);
    if (!$slot.length) return false;

    const size = await loadImageSize(url);
    const bg = state.slotsConfig[slotId] && state.slotsConfig[slotId].background;
    if (!bg || bg.url !== url) return false;
    if (!size || !size.w || !size.h) {
        bg[isMobile ? 'autoSpanMobile' : 'autoSpanPc'] = true;
        return false;
    }

    const flag = isMobile ? 'autoSpanMobile' : 'autoSpanPc';
    if (!opts.force && bg[flag] === true) return false;

    const rect = $slot[0].getBoundingClientRect();
    if (!rect.width || !rect.height) return false;

    const span = gridData.spans[slotId] || { col: 1, row: 1 };
    const gridEl = document.getElementById('custom-grid-container');
    const cs = gridEl ? getComputedStyle(gridEl) : null;
    const gapX = cs ? (parseFloat(cs.columnGap) || 0) : 0;
    const gapY = cs ? (parseFloat(cs.rowGap) || 0) : 0;
    const colW = (rect.width - gapX * ((span.col || 1) - 1)) / (span.col || 1);
    const rowH = (rect.height - gapY * ((span.row || 1) - 1)) / (span.row || 1);
    if (!(colW > 0) || !(rowH > 0)) return false;

    const imgAspect = size.w / size.h;
    const slotAspect = rect.width / rect.height;
    const imgHorizontal = imgAspect > 1.1;
    const imgVertical = imgAspect < 0.9;
    const slotHorizontal = slotAspect > 1.1;
    const slotVertical = slotAspect < 0.9;
    const cross = (slotVertical && imgHorizontal) || (slotHorizontal && imgVertical);

    // Al aplicar un fondo nuevo (force) el slot SIEMPRE se ajusta al diseno,
    // aunque cambie de orientacion. En la migracion suave se respeta un slot
    // cruzado que el usuario pudo haber elegido a mano.
    bg[flag] = true;
    if (cross && !opts.force) return false;

    const maxCols = window.tcgGridColumns(gridData, isMobile);
    const maxRows = 4;
    const candidates = [];
    for (let col = 1; col <= maxCols; col++) {
        for (let row = 1; row <= maxRows; row++) {
            const w = col * colW + (col - 1) * gapX;
            const h = row * rowH + (row - 1) * gapY;
            const aspect = w / h;
            const diff = Math.abs(Math.log(aspect / imgAspect));
            candidates.push({ col, row, diff, area: col * row });
        }
    }
    if (!candidates.length) return false;
    const minDiff = Math.min(...candidates.map(c => c.diff));
    // Si varias medidas encajan casi igual, usa la mas grande para que el
    // diseno no quede diminuto dentro de un slot pequeno.
    const best = candidates
        .filter(c => c.diff <= minDiff + 0.02)
        .sort((a, b) => (b.area - a.area) || (a.diff - b.diff))[0];

    const current = gridData.spans[slotId] || { col: 1, row: 1 };
    if (current.col === best.col && current.row === best.row) return false;
    // Conserva la posición del slot; solo cambia su tamaño.
    gridData.spans[slotId] = { ...current, col: best.col, row: best.row };
    return true;
}

// Migracion suave: los fondos guardados antes del auto-ajuste se acomodan una
// vez por dispositivo, sin tocar los que el usuario ya redimensiono a mano.
let autoFitScheduled = false;
function scheduleAutoFitMissingSpans() {
    if (autoFitScheduled) return;
    const state = window.CustomStoreState;
    const isMobile = state.currentDevice === 'mobile';
    const gridData = isMobile ? state.gridMobile[state.currentTargetView] : state.gridPc[state.currentTargetView];
    if (!gridData) return;
    const flag = isMobile ? 'autoSpanMobile' : 'autoSpanPc';

    const pending = Object.keys(state.slotsConfig || {}).filter(slotId => {
        const cfg = state.slotsConfig[slotId] || {};
        const bg = cfg.background;
        if (!bg || !bg.url || bg[flag] === true) return false;
        if (isMobile && cfg.backgroundMobile && cfg.backgroundMobile.hidden) return false;
        return true;
    });
    if (!pending.length) return;

    autoFitScheduled = true;
    (async () => {
        let changed = false;
        for (const slotId of pending) {
            const bg = state.slotsConfig[slotId] && state.slotsConfig[slotId].background;
            if (!bg) continue;
            const fitted = await autoFitSlotSpanToImage(slotId, bg.url, { force: false });
            if (fitted) changed = true;
        }
        autoFitScheduled = false;
        if (changed) renderGrid();
    })();
}

async function addBackgroundToCurrentSlot(bgTemplate) {
    const state = window.CustomStoreState;
    const slotId = state.selectedSlotId;
    if (!slotId) {
        Swal.fire('Selecciona un slot', 'Haz clic en un slot antes de añadir un fondo.', 'info');
        return;
    }

    if (!state.slotsConfig[slotId]) state.slotsConfig[slotId] = {};
    state.slotsConfig[slotId].background = {
        id: bgTemplate.id,
        name: bgTemplate.name,
        url: bgTemplate.url,
        x: 50,
        y: 50,
        zoom: 1
    };
    // Un fondo nuevo empieza con la misma colocación en los dos dispositivos.
    delete state.slotsConfig[slotId].backgroundMobile;

    // Primero ajusta el tamano del slot al diseno; luego pinta.
    await autoFitSlotSpanToImage(slotId, bgTemplate.url, { force: true });
    renderGrid();

    // Cierra el modal: el fondo ya se ve ajustado y se puede arrastrar en el slot.
    $('#unit-custom-modal-backdrop').removeClass('active');
}

function renderStickersPicker() {
    const state = window.CustomStoreState;
    const $picker = $('#stickers-picker-popup');
    $picker.empty();

    const userRole = (state.currentUser?.role || 'starter').toLowerCase();
    const purchasedStickers = (state.currentUser?.purchased_sticker_ids || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

    // Filter stickers for current plan
    const visibleStickers = (state.availableStickers || []).filter(stk => {
        // If sale_status is oculto, only admin can see it
        if (stk.sale_status === 'oculto' && userRole !== 'admin') {
            return false;
        }

        // If it's a paid sticker, it is visible so user can purchase it
        if (stk.sale_status === 'de_paga') {
            return true;
        }

        // For regular/free stickers, check target_roles
        const roles = stk.target_roles || ['starter', 'premium', 'tienda'];
        if (userRole === 'admin') return true;
        return roles.includes(userRole);
    });

    if (visibleStickers.length === 0) {
        $picker.append(`
            <div class="stickers-empty-notice">
                <span>No hay stickers disponibles en este momento.</span>
            </div>
        `);
        return;
    }

    visibleStickers.forEach(stk => {
        const isPaid = stk.sale_status === 'de_paga';
        const isPurchased = purchasedStickers.includes(String(stk.id)) ||
            (window.TCGPurchase?.hasUserPurchased('sticker', stk.id, state.currentUser) || false);
        const requiresPurchase = isPaid && !isPurchased && userRole !== 'admin';
        const basePrice = Number(stk.price_mxn) || 25;

        const pricing = window.TCGPurchase?.resolveProductPricing({
            id: stk.id,
            category: 'stickers',
            basePrice: basePrice,
            promotions: state.storePromotions || [],
            giftCampaigns: state.storeGifts || [],
            user: state.currentUser
        }) || { effectivePrice: basePrice, originalPrice: basePrice, hasPromo: false, isGift: false };

        const priceTagHtml = pricing.isGift
            ? 'GRATIS'
            : pricing.hasPromo
            ? `<span style="text-decoration:line-through;opacity:0.6;font-size:9px;">$${basePrice}</span> $${pricing.effectivePrice}`
            : `$${basePrice}`;

        const $item = $(`
            <div class="picker-sticker-item ${requiresPurchase ? 'paid-sticker' : ''}" title="${requiresPurchase ? `Comprar sticker ($${pricing.effectivePrice} MXN)` : 'Agregar sticker al slot'}">
                <img src="${window.optImg(stk.url, 160)}" alt="${escapeHtml(stk.name || 'Sticker')}">
                ${requiresPurchase ? `
                    <div class="sticker-lock-badge" title="Sticker de Pago"><i class="fas ${pricing.isGift ? 'fa-gift' : 'fa-lock'}"></i></div>
                    <div class="sticker-price-tag" style="${pricing.isGift ? 'background: linear-gradient(135deg, #a855f7, #7c3aed);' : pricing.hasPromo ? 'background: linear-gradient(135deg, #00d2ff, #0072ff);' : ''}">${priceTagHtml}</div>
                ` : ''}
            </div>
        `);

        $item.on('click', async function(e) {
            e.stopPropagation();
            if (requiresPurchase) {
                await purchaseStickerViaStripe(stk);
            } else {
                addStickerToCurrentSlot(stk);
            }
        });

        $picker.append($item);
    });
}

// Purchase Paid Sticker via Stripe Checkout
async function purchaseStickerViaStripe(stk) {
    const state = window.CustomStoreState;
    if (!state.currentUser || !state.currentUser.id || state.currentUser.id === '00000000-0000-0000-0000-000000000000') {
        Swal.fire('Inicia sesión', 'Debes iniciar sesión para comprar stickers de personalización.', 'info');
        return;
    }

    const basePrice = Number(stk.price_mxn) || 25;
    const pricing = window.TCGPurchase?.resolveProductPricing({
        id: stk.id,
        category: 'stickers',
        basePrice: basePrice,
        promotions: state.storePromotions || [],
        giftCampaigns: state.storeGifts || [],
        user: state.currentUser
    }) || { effectivePrice: basePrice, originalPrice: basePrice, hasPromo: false, isGift: false };

    const effectivePrice = pricing.effectivePrice;

    const res = await Swal.fire({
        title: `Desbloquear ${stk.name || 'Sticker'}`,
        html: `
            <div style="text-align: center; margin: 12px 0;">
                <img src="${window.optImg(stk.url, 200)}" style="max-width: 110px; max-height: 110px; object-fit: contain; filter: drop-shadow(0 4px 10px rgba(0,0,0,0.5)); margin-bottom: 12px;">
                <div style="font-size: 1.5rem; color: #c084fc; font-weight: 900;">$${effectivePrice} MXN</div>
            </div>
        `,
        showCancelButton: true,
        confirmButtonColor: '#a855f7',
        cancelButtonColor: '#475569',
        confirmButtonText: 'Comprar',
        cancelButtonText: 'Cancelar',
        background: '#0d1527',
        color: '#fff'
    });

    if (!res.isConfirmed) return;

    Swal.fire({
        title: 'Conectando con Stripe...',
        text: 'Preparando la pasarela de pago seguro.',
        allowOutsideClick: false,
        didOpen: () => { Swal.showLoading(); }
    });

    try {
        const returnUrl = window.location.origin + window.location.pathname;
        const { data: { session } } = await _supabase.auth.getSession();
        const token = session?.access_token || '';

        const response = await fetch(`${SUPABASE_URL}/functions/v1/create-checkout-session`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': SUPABASE_KEY,
                'Authorization': `Bearer ${token || SUPABASE_KEY}`
            },
            body: JSON.stringify({
                user_id: state.currentUser.id,
                purchase_type: 'sticker',
                sticker_id: stk.id,
                return_url: returnUrl
            })
        });

        const data = await response.json();
        if (!response.ok || !data.url) {
            throw new Error(data.error || 'Error al conectar con Stripe.');
        }

        window.location.href = data.url;

    } catch (err) {
        console.error('Error initiating sticker checkout:', err);
        Swal.fire('Error de Pago', err.message || 'No se pudo iniciar el proceso de compra.', 'error');
    }
}

// Check if returning from a successful Stripe Sticker payment
async function checkStickerPaymentCallback() {
    if (window.TCGPurchase) {
        await window.TCGPurchase.checkPostPaymentCallback({
            sticker: (stkData) => {
                const state = window.CustomStoreState;
                if (stkData && state.selectedSlotId) {
                    addStickerToCurrentSlot({
                        id: stkData.id,
                        name: stkData.name,
                        url: stkData.url
                    });
                }
                renderStickersPicker();
            },
            background: (bgData) => {
                const state = window.CustomStoreState;
                if (bgData && state.selectedSlotId) {
                    addBackgroundToCurrentSlot({
                        id: bgData.id,
                        name: bgData.name,
                        url: bgData.url
                    });
                }
                renderBackgroundsPicker();
            }
        });
    }
}

function addStickerToCurrentSlot(stkTemplate) {
    const state = window.CustomStoreState;
    const slotId = state.selectedSlotId;
    if (!slotId) {
        Swal.fire('Selecciona un slot', 'Haz clic en un slot antes de añadir un sticker.', 'info');
        return;
    }

    if (!state.slotsConfig[slotId]) state.slotsConfig[slotId] = {};
    if (!state.slotsConfig[slotId].stickers) state.slotsConfig[slotId].stickers = [];

    const stickers = state.slotsConfig[slotId].stickers;
    if (stickers.length >= 10) {
        Swal.fire('Límite alcanzado', 'Máximo 10 stickers por slot.', 'warning');
        return;
    }

    const cornerPositions = [
        { x: 15, y: 20 },
        { x: 85, y: 20 },
        { x: 15, y: 80 },
        { x: 85, y: 80 },
        { x: 50, y: 15 },
        { x: 50, y: 85 }
    ];
    const pos = cornerPositions[stickers.length % cornerPositions.length];

    stickers.push({
        id: `stk_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        name: stkTemplate.name,
        url: stkTemplate.url,
        x: pos.x,
        y: pos.y,
        size: 38,
        rotation: 0
    });

    state.activeStickerIdx = stickers.length - 1;
    renderGrid();

    // Auto-close customization modal so user directly sees and can manipulate the placed sticker in the slot
    $('#unit-custom-modal-backdrop').removeClass('active');
}

// 12. Save Customizations to Supabase
async function saveCustomizationsToSupabase() {
    const state = window.CustomStoreState;
    if (!state.currentUser || !state.currentUser.id || state.currentUser.id === '00000000-0000-0000-0000-000000000000') {
        Swal.fire({
            icon: 'info',
            title: 'Modo Demostración',
            text: 'Tus cambios han sido aplicados visualmente. Inicia sesión para guardar permanentemente.'
        });
        return;
    }

    Swal.fire({
        title: 'Guardando...',
        text: 'Sincronizando diseño y distribución',
        allowOutsideClick: false,
        didOpen: () => { Swal.showLoading(); }
    });

    try {
        // Sanitize orders and spans before saving so unauthorized slots are never persisted
        ['admin', 'public'].forEach(target => {
            const allowed = getUserAllowedSlots(target);
            ['gridPc', 'gridMobile'].forEach(gridKey => {
                if (state[gridKey] && state[gridKey][target]) {
                    const g = state[gridKey][target];
                    if (Array.isArray(g.order)) {
                        g.order = mergeSlotOrder(g.order, allowed);
                    }
                    if (g.spans) {
                        const cleanSpans = {};
                        allowed.forEach(s => {
                            if (g.spans[s.id]) cleanSpans[s.id] = g.spans[s.id];
                        });
                        g.spans = cleanSpans;
                    }
                }
            });
        });

        // Resolver posiciones explícitas (x/y) antes de guardar, para que
        // admin.html, public.html y el modo offline pinten exactamente lo
        // mismo que el editor.
        ['admin', 'public'].forEach(target => {
            const ids = getUserAllowedSlots(target).map(s => s.id);
            if (state.gridPc[target]) window.resolveCustomGridLayout(state.gridPc[target], ids, false);
            if (state.gridMobile[target]) window.resolveCustomGridLayout(state.gridMobile[target], ids, true);
        });

        const payload = {
            user_id: state.currentUser.id,
            global_styles: state.globalStyles,
            slots_config: state.slotsConfig,
            grid_pc: state.gridPc,
            grid_mobile: state.gridMobile,
            updated_at: new Date().toISOString()
        };

        // Cache synchronously in localStorage immediately to eliminate latency when navigating to admin or public view
        try {
            localStorage.setItem(`tcg_customization_${state.currentUser.id}`, JSON.stringify(payload));
        } catch (e) {
            console.warn('Could not cache customization in localStorage:', e);
        }

        const { error } = await _supabase
            .from('store_customizations')
            .upsert(payload, { onConflict: 'user_id' });

        if (error) throw error;

        Swal.fire({
            icon: 'success',
            title: '¡Diseño Guardado!',
            text: 'Tu personalización ha sido guardada con éxito.',
            timer: 1800,
            showConfirmButton: false
        });
    } catch (err) {
        console.error('Error saving store customizations:', err);
        Swal.fire({
            icon: 'error',
            title: 'Error al Guardar',
            text: err.message || 'No se pudo guardar la personalización.'
        });
    }
}

// 13. Reset All Configuration
function resetAllCustomizations() {
    Swal.fire({
        title: '¿Restablecer todo el diseño?',
        text: 'Se restablecerán los estilos, controles y la distribución a los valores predeterminados.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ff4757',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sí, restablecer',
        cancelButtonText: 'Cancelar'
    }).then(async (result) => {
        if (result.isConfirmed) {
            const state = window.CustomStoreState;
            state.globalStyles = {
                bg_color: '',
                border_color: '',
                text_color: '',
                font_family: "'Montserrat', sans-serif"
            };
            state.slotsConfig = {};
            state.gridPc = { admin: { order: [], spans: {} }, public: { order: [], spans: {} } };
            state.gridMobile = { admin: { order: [], spans: {} }, public: { order: [], spans: {} } };
            state.selectedSlotId = null;
            state.activeStickerIdx = null;

            // Hide unit modal
            $('#unit-custom-modal-backdrop').removeClass('active');

            populateDefaultGridStructure();
            applyGlobalStylesToInputs();
            renderGrid();

            // Clear or update local cache
            if (state.currentUser && state.currentUser.id) {
                try {
                    localStorage.removeItem(`tcg_customization_${state.currentUser.id}`);
                } catch (_) {}
            }

            Swal.fire('Restablecido', 'El diseño y los controles han sido restablecidos.', 'success');
        }
    });
}

// 14. Event Bindings
function bindEvents() {
    // Device Toggle (PC vs Celular)
    $('#btn-device-pc').on('click', function() {
        $('.segmented-group button[data-device]').removeClass('active');
        $(this).addClass('active');
        window.CustomStoreState.currentDevice = 'pc';
        $('#custom-viewport-frame').removeClass('mode-mobile').addClass('mode-pc');
        renderGrid();
    });

    $('#btn-device-mobile').on('click', function() {
        $('.segmented-group button[data-device]').removeClass('active');
        $(this).addClass('active');
        window.CustomStoreState.currentDevice = 'mobile';
        $('#custom-viewport-frame').removeClass('mode-pc').addClass('mode-mobile');
        renderGrid();
    });

    // Columnas del grid (hay un control en el panel lateral y otro en la
    // barra superior móvil; ambos comparten clase y estado).
    $(document).off('click.gridCols', '.js-grid-cols-minus').on('click.gridCols', '.js-grid-cols-minus', function() {
        const isMobile = window.CustomStoreState.currentDevice === 'mobile';
        setGridColumns(window.tcgGridColumns(currentGridData(), isMobile) - 1);
    });

    $(document).off('click.gridCols', '.js-grid-cols-plus').on('click.gridCols', '.js-grid-cols-plus', function() {
        const isMobile = window.CustomStoreState.currentDevice === 'mobile';
        setGridColumns(window.tcgGridColumns(currentGridData(), isMobile) + 1);
    });

    // Mobile Global Styles Drawer Toggle
    $('#btn-mobile-toggle-styles').on('click', function(e) {
        e.stopPropagation();
        $('#compact-global-sidebar').toggleClass('mobile-open');
    });

    $(document).on('click', function(e) {
        if ($(window).width() <= 768 && !$(e.target).closest('#compact-global-sidebar, #btn-mobile-toggle-styles').length) {
            $('#compact-global-sidebar').removeClass('mobile-open');
        }
    });

    // Target View Toggle (Panel Admin vs Tienda Pública)
    $('#btn-target-admin').on('click', function() {
        $('.segmented-group button[data-target]').removeClass('active');
        $(this).addClass('active');
        window.CustomStoreState.currentTargetView = 'admin';
        window.CustomStoreState.selectedSlotId = null;
        $('#unit-custom-modal-backdrop').removeClass('active');
        renderGrid();
    });

    $('#btn-target-public').on('click', function() {
        $('.segmented-group button[data-target]').removeClass('active');
        $(this).addClass('active');
        window.CustomStoreState.currentTargetView = 'public';
        window.CustomStoreState.selectedSlotId = null;
        $('#unit-custom-modal-backdrop').removeClass('active');
        renderGrid();
    });

    // Global Style Inputs Sync
    $('#global-bg-color').on('input change', updateGlobalStylesFromInputs);
    $('#global-border-color').on('input change', updateGlobalStylesFromInputs);
    $('#global-text-color').on('input change', updateGlobalStylesFromInputs);
    $('#global-font-family').on('change', updateGlobalStylesFromInputs);

    $('#btn-expand-slot-preview').on('click', function() {
        const $card = $('#unit-custom-modal-card');
        const expanded = $card.toggleClass('preview-expanded').hasClass('preview-expanded');
        $(this).attr('title', expanded ? 'Mostrar controles' : 'Ampliar vista');
        if (slotPreviewSlotId) {
            setTimeout(() => renderSlotEditorPreview(slotPreviewSlotId), 60);
        }
    });

    $(document).off('click.slotTextPanels').on('click.slotTextPanels', function(e) {
        if ($(e.target).closest('.slot-text-panel, .slot-text-toggle').length) return;
        if (!activeTextPanel) return;
        const $sticker = $(e.target).closest('.sticker-item');
        if ($sticker.length) {
            const slotId = $sticker.closest('.tile').data('slot-id');
            const owner = $(activeTextPanel).data('ownerTile');
            const ownerSlot = owner ? $(owner).data('slot-id') : null;
            if (slotId && ownerSlot && String(slotId) === String(ownerSlot)) {
                syncStickerSizeControl(slotId);
                scheduleTextPanelHide();
                return;
            }
        }
        closeTextPanel();
    });

    $(window).off('scroll.slotTextPanel').on('scroll.slotTextPanel', function() {
        if (!activeTextPanel) return;
        const owner = $(activeTextPanel).data('ownerTile');
        if (owner && document.body.contains(owner)) positionTextPanel($(activeTextPanel), $(owner));
        else closeTextPanel(true);
    });

    $(window).off('resize.slotPreview').on('resize.slotPreview', function() {
        if (activeTextPanel) {
            const owner = $(activeTextPanel).data('ownerTile');
            if (owner && document.body.contains(owner)) positionTextPanel($(activeTextPanel), $(owner));
            else closeTextPanel(true);
        }
        if (!slotPreviewSlotId || !$('#unit-custom-modal-backdrop').hasClass('active')) return;
        clearTimeout(window.__slotPreviewResizeTimer);
        window.__slotPreviewResizeTimer = setTimeout(() => renderSlotEditorPreview(slotPreviewSlotId), 150);
    });

    $('#btn-close-unit-modal').on('click', function() {
        $('#unit-custom-modal-backdrop').removeClass('active');
        clearSlotEditorPreview();
        renderGrid();
    });

    // Close when clicking outside card
    $('#unit-custom-modal-backdrop').on('click', function(e) {
        if ($(e.target).is('#unit-custom-modal-backdrop')) {
            $(this).removeClass('active');
            clearSlotEditorPreview();
            renderGrid();
        }
    });

    // Save & Reset Buttons
    $('#btn-save-all').on('click', saveCustomizationsToSupabase);
    $('#btn-reset-all').on('click', resetAllCustomizations);

}

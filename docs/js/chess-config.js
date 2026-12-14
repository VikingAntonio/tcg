/**
 * chess-config.js — Tarjeta "Ajedrez" de configDuel.html y configDuelMobile.html.
 *
 * Cada lado elige un set (6 piezas) y puede reemplazar cualquier pieza por una
 * pieza individual. La selección viaja a ajedrez.html por la URL.
 */
(function () {
    'use strict';

    const TYPES = ['K', 'Q', 'R', 'B', 'N', 'P'];
    const TYPE_LABEL = { K: 'Rey', Q: 'Dama', R: 'Torre', B: 'Alfil', N: 'Caballo', P: 'Peón' };
    const TYPE_GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
    const CLASSIC = 'classic';
    const PREF_KEY = 'tcg_chess_prefs';

    const S = {
        sets: [],
        pieces: [],
        whiteSet: CLASSIC,
        blackSet: CLASSIC,
        overrides: { 1: {}, '-1': {} },
        picker: null
    };

    const dom = {};

    function init() {
        dom.mode = document.getElementById('chess-mode');
        dom.level = document.getElementById('chess-level');
        dom.whiteSet = document.getElementById('chess-white-set');
        dom.blackSet = document.getElementById('chess-black-set');
        dom.whiteStrip = document.getElementById('chess-white-strip');
        dom.blackStrip = document.getElementById('chess-black-strip');
        dom.start = document.getElementById('btn-start-chess');
        dom.picker = document.getElementById('chess-picker');
        dom.pickerGrid = document.getElementById('chess-picker-grid');
        dom.pickerTitle = document.getElementById('chess-picker-title');
        dom.pickerClose = document.getElementById('chess-picker-close');
        if (!dom.mode || !dom.start) return;

        bind();
        toggleLevel();
        loadData();
    }

    function bind() {
        dom.mode.addEventListener('change', toggleLevel);

        if (dom.whiteSet) dom.whiteSet.addEventListener('change', () => onSetChange(1));
        if (dom.blackSet) dom.blackSet.addEventListener('change', () => onSetChange(-1));

        if (dom.whiteStrip) dom.whiteStrip.addEventListener('click', onStripClick);
        if (dom.blackStrip) dom.blackStrip.addEventListener('click', onStripClick);

        if (dom.picker) {
            dom.picker.addEventListener('click', (e) => {
                if (e.target === dom.picker) closePicker();
            });
        }
        if (dom.pickerClose) dom.pickerClose.addEventListener('click', closePicker);
        if (dom.pickerGrid) dom.pickerGrid.addEventListener('click', onPickClick);

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && dom.picker && !dom.picker.hidden) closePicker();
        });

        dom.start.addEventListener('click', startGame);
    }

    function toggleLevel() {
        if (!dom.level) return;
        const isAI = dom.mode.value === 'ai';
        dom.level.disabled = !isAI;
        const field = dom.level.closest('.form-group, .field');
        if (field) field.hidden = !isAI;
    }

    /* ------------------------------- Datos --------------------------------- */

    async function loadData() {
        if (window._supabase) {
            try {
                const { data, error } = await _supabase
                    .from('chess_piece_sets')
                    .select('*')
                    .order('created_at', { ascending: true });
                if (!error && Array.isArray(data)) {
                    const visible = data.filter(isVisible);
                    S.sets = visible.filter((row) => !TYPES.includes(String(row.piece_type || '').toUpperCase()));
                    S.pieces = visible.filter((row) => TYPES.includes(String(row.piece_type || '').toUpperCase()));
                }
            } catch (_) { /* tabla aún no creada: se queda solo el set clásico */ }
        }

        restorePrefs();
        populateSelects();
        renderStrips();
    }

    function isVisible(row) {
        if (!row) return false;
        if (window.OFFLINE_MODE) return true;
        if (isAdmin()) return true;
        if (row.sale_status === 'oculto') return false;
        if (row.sale_status === 'de_paga') return true;
        const roles = (Array.isArray(row.target_roles)
            ? row.target_roles
            : String(row.target_roles || '').replace(/[{}"]/g, '').split(','))
            .map((role) => String(role).trim().toLowerCase())
            .filter(Boolean);
        const user = currentUser();
        const role = String((user && user.role) || 'starter').toLowerCase();
        return roles.length === 0 || roles.includes(role);
    }

    function currentUser() {
        try {
            return JSON.parse(localStorage.getItem('tcg_session') || 'null');
        } catch (_) {
            return null;
        }
    }

    function isAdmin() {
        const user = currentUser();
        const role = String((user && user.role) || '').toLowerCase();
        return role === 'admin' || role === 'superadmin' || role === 'admin_store';
    }

    function isSetAvailable(set) {
        if (!set) return false;
        if (window.OFFLINE_MODE) return true;
        const user = currentUser();
        const role = String((user && user.role) || 'starter').toLowerCase();
        if (role === 'admin' || role === 'superadmin' || role === 'admin_store') return true;
        if (userOwnsSet(set, user)) return true;

        const status = set.sale_status || 'disponible';
        if (status !== 'disponible') return false;

        const roles = Array.isArray(set.target_roles)
            ? set.target_roles
            : String(set.target_roles || '').replace(/[{}"]/g, '').split(',').filter(Boolean);
        return roles.length === 0 || roles.includes(role);
    }

    function userOwnsSet(set, user) {
        if (!user) return false;
        const csv = String(user.purchased_chess_set_ids || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        if (csv.includes(String(set.id))) return true;
        if (window.TCGPurchase && typeof window.TCGPurchase.hasUserPurchased === 'function') {
            try {
                return !!window.TCGPurchase.hasUserPurchased('chess_set', set.id, user);
            } catch (_) { return false; }
        }
        return false;
    }

    function parsePieces(raw) {
        let value = raw;
        if (typeof value === 'string') {
            try { value = JSON.parse(value); } catch (_) { value = {}; }
        }
        const out = { type: {}, white: {}, black: {} };
        if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
        TYPES.forEach((type) => {
            if (value[type]) out.type[type] = value[type];
            if (value['w' + type]) out.white[type] = value['w' + type];
            if (value['b' + type]) out.black[type] = value['b' + type];
        });
        return out;
    }

    function setPieceUrl(side, type) {
        const id = side === 1 ? S.whiteSet : S.blackSet;
        if (id === CLASSIC) return '';
        const set = S.sets.find((s) => String(s.id) === String(id));
        if (!set) return '';
        const pieces = parsePieces(set.pieces);
        if (side === 1) return pieces.white[type] || pieces.type[type] || pieces.black[type] || '';
        return pieces.black[type] || pieces.type[type] || pieces.white[type] || '';
    }

    function pieceUrlForSide(side, type) {
        const ov = S.overrides[side][type];
        if (ov) return ov.classic ? '' : (ov.url || '');
        return setPieceUrl(side, type);
    }

    /* ---------------------------- Preferencias ----------------------------- */

    function restorePrefs() {
        let p = {};
        try {
            p = JSON.parse(localStorage.getItem(PREF_KEY) || '{}') || {};
        } catch (_) { p = {}; }

        const legacy = p.setId ? String(p.setId) : '';
        S.whiteSet = p.whiteSetId ? String(p.whiteSetId) : (legacy || CLASSIC);
        S.blackSet = p.blackSetId ? String(p.blackSetId) : (legacy || CLASSIC);

        S.overrides[1] = cleanOverrides(p.whiteOverrides);
        S.overrides[-1] = cleanOverrides(p.blackOverrides);
    }

    function cleanOverrides(raw) {
        const out = {};
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
        TYPES.forEach((type) => {
            const ov = raw[type];
            if (!ov || typeof ov !== 'object') return;
            if (ov.classic) out[type] = { classic: true };
            else if (ov.url) out[type] = { id: ov.id || '', url: String(ov.url), name: ov.name || '' };
        });
        return out;
    }

    function savePrefs() {
        let p = {};
        try {
            p = JSON.parse(localStorage.getItem(PREF_KEY) || '{}') || {};
        } catch (_) { p = {}; }
        p.whiteSetId = S.whiteSet;
        p.blackSetId = S.blackSet;
        p.whiteOverrides = S.overrides[1];
        p.blackOverrides = S.overrides[-1];
        delete p.setId;
        try {
            localStorage.setItem(PREF_KEY, JSON.stringify(p));
        } catch (_) { /* almacenamiento lleno o bloqueado */ }
    }

    /* ------------------------------- UI ------------------------------------ */

    function populateSelects() {
        fillSetSelect(dom.whiteSet, S.whiteSet, 1);
        fillSetSelect(dom.blackSet, S.blackSet, -1);
    }

    function fillSetSelect(select, value, side) {
        if (!select) return;
        select.innerHTML = '';

        const classic = document.createElement('option');
        classic.value = CLASSIC;
        classic.textContent = 'Clásico';
        select.appendChild(classic);

        S.sets.forEach((set) => {
            const option = document.createElement('option');
            option.value = String(set.id);
            const locked = !isSetAvailable(set);
            option.textContent = set.name + (locked ? ' · $' + (Number(set.price_mxn) || 0) : '');
            select.appendChild(option);
        });

        const exists = Array.from(select.options).some((o) => o.value === String(value));
        if (!exists) {
            if (side === 1) S.whiteSet = CLASSIC;
            else S.blackSet = CLASSIC;
        }
        select.value = exists ? String(value) : CLASSIC;
    }

    function onSetChange(side) {
        const select = side === 1 ? dom.whiteSet : dom.blackSet;
        if (!select) return;
        const id = select.value || CLASSIC;
        if (side === 1) S.whiteSet = id;
        else S.blackSet = id;
        S.overrides[side] = {};
        renderStrip(side);
        savePrefs();
    }

    function renderStrips() {
        renderStrip(1);
        renderStrip(-1);
    }

    function renderStrip(side) {
        const strip = side === 1 ? dom.whiteStrip : dom.blackStrip;
        if (!strip) return;
        strip.innerHTML = '';

        TYPES.forEach((type) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'chess-piece-btn';
            btn.dataset.side = String(side);
            btn.dataset.type = type;
            btn.title = TYPE_LABEL[type];
            if (S.overrides[side][type]) btn.classList.add('is-override');

            const media = document.createElement('span');
            media.className = 'chess-piece-media';
            const url = pieceUrlForSide(side, type);
            if (url) {
                const img = document.createElement('img');
                img.src = optimizeImage(url, 120);
                img.alt = TYPE_LABEL[type];
                img.loading = 'lazy';
                img.addEventListener('error', () => {
                    img.remove();
                    media.textContent = TYPE_GLYPH[type];
                }, { once: true });
                media.appendChild(img);
                if (window.ChessPieceArt) {
                    ChessPieceArt.apply(img, type, url, { scale: 0.9 });
                }
            } else {
                media.textContent = TYPE_GLYPH[type];
            }

            const badge = document.createElement('span');
            badge.className = 'chess-piece-badge';
            badge.textContent = TYPE_GLYPH[type];

            btn.appendChild(media);
            btn.appendChild(badge);
            strip.appendChild(btn);
        });
    }

    function onStripClick(e) {
        const btn = e.target.closest('.chess-piece-btn');
        if (!btn) return;
        openPicker(Number(btn.dataset.side), btn.dataset.type);
    }

    function openPicker(side, type) {
        if (!dom.picker || !dom.pickerGrid) return;
        S.picker = { side, type };
        dom.pickerTitle.textContent = TYPE_LABEL[type] + ' · ' + (side === 1 ? 'Blancas' : 'Negras');

        const current = S.overrides[side][type];
        const options = [];
        const setId = side === 1 ? S.whiteSet : S.blackSet;
        const set = S.sets.find((s) => String(s.id) === String(setId));
        const setUrl = setPieceUrl(side, type);

        if (setUrl) {
            options.push({
                kind: 'set',
                label: set ? set.name : 'Set',
                url: setUrl,
                active: !current
            });
        }
        options.push({
            kind: 'classic',
            label: 'Clásico',
            glyph: TYPE_GLYPH[type],
            active: !current && !setUrl
        });

        S.pieces.filter((p) => String(p.piece_type || '').toUpperCase() === type).forEach((p) => {
            const pieces = parsePieces(p.pieces);
            const url = pieces.type[type] || p.preview_url || '';
            if (!url) return;
            options.push({
                kind: 'piece',
                id: String(p.id),
                label: p.name || TYPE_LABEL[type],
                url,
                active: !!(current && !current.classic && String(current.id) === String(p.id))
            });
        });

        dom.pickerGrid.innerHTML = options.map((opt) => {
            const media = opt.url
                ? '<img src="' + optimizeImage(opt.url, 200) + '" data-art-url="' + escapeHtml(opt.url) + '" alt="" loading="lazy">'
                : '<span class="chess-pick-glyph">' + (opt.glyph || TYPE_GLYPH[type]) + '</span>';
            return '' +
                '<button type="button" class="chess-pick-tile' + (opt.active ? ' is-active' : '') + '"' +
                    ' data-kind="' + opt.kind + '"' + (opt.id ? ' data-id="' + escapeHtml(opt.id) + '"' : '') + '>' +
                    '<span class="chess-pick-media">' + media + '</span>' +
                    '<span class="chess-pick-label">' + escapeHtml(opt.label) + '</span>' +
                '</button>';
        }).join('');

        if (window.ChessPieceArt) {
            dom.pickerGrid.querySelectorAll('img[data-art-url]').forEach((img) => {
                ChessPieceArt.apply(img, type, img.dataset.artUrl, { scale: 0.9 });
            });
        }

        dom.picker.hidden = false;
        document.body.classList.add('chess-picker-open');
    }

    function closePicker() {
        if (!dom.picker) return;
        dom.picker.hidden = true;
        S.picker = null;
        document.body.classList.remove('chess-picker-open');
    }

    function onPickClick(e) {
        const tile = e.target.closest('.chess-pick-tile');
        if (!tile || !S.picker) return;
        const { side, type } = S.picker;
        const kind = tile.dataset.kind;

        if (kind === 'set') {
            delete S.overrides[side][type];
        } else if (kind === 'classic') {
            S.overrides[side][type] = { classic: true };
        } else if (kind === 'piece') {
            const piece = S.pieces.find((p) => String(p.id) === String(tile.dataset.id));
            if (!piece) return;
            const pieces = parsePieces(piece.pieces);
            const url = pieces.type[type] || piece.preview_url || '';
            if (!url) return;
            S.overrides[side][type] = {
                id: String(piece.id),
                url,
                name: piece.name || TYPE_LABEL[type]
            };
        }

        renderStrip(side);
        savePrefs();
        closePicker();
    }

    /* ------------------------------- Inicio -------------------------------- */

    function encodeOverrides(side) {
        return TYPES
            .filter((type) => S.overrides[side][type])
            .map((type) => {
                const ov = S.overrides[side][type];
                if (ov.classic) return type + '.c';
                if (ov.id) return type + '.i.' + ov.id;
                return '';
            })
            .filter(Boolean)
            .join(',');
    }

    function startGame() {
        const params = new URLSearchParams();
        params.set('mode', dom.mode.value === 'ai' ? 'ai' : 'local');
        if (dom.level && dom.mode.value === 'ai') params.set('level', dom.level.value);
        params.set('ws', S.whiteSet);
        params.set('bs', S.blackSet);
        const wo = encodeOverrides(1);
        const bo = encodeOverrides(-1);
        if (wo) params.set('wo', wo);
        if (bo) params.set('bo', bo);
        params.set('from', window.OFFLINE_MODE ? 'offline' : 'config');
        savePrefs();
        window.location.href = 'ajedrez.html?' + params.toString();
    }

    /* ------------------------------ Utilidades ----------------------------- */

    function optimizeImage(url, width) {
        if (!url) return url;
        if (url.indexOf('/image/upload/') === -1) return url;
        if (/\/image\/upload\/[^/]*(?:f_auto|q_auto|w_\d+)/.test(url)) return url;
        return url.replace('/image/upload/', '/image/upload/f_auto,q_auto,w_' + width + ',c_limit/');
    }

    function escapeHtml(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[ch]));
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

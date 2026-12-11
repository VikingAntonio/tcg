/**
 * chess-config.js — Tarjeta "Ajedrez" de configDuel.html y configDuelMobile.html.
 * Solo enlaza a ajedrez.html; no modifica los modos de duelo existentes.
 */
(function () {
    'use strict';

    function init() {
        const mode = document.getElementById('chess-mode');
        const level = document.getElementById('chess-level');
        const setSelect = document.getElementById('chess-set-select');
        const start = document.getElementById('btn-start-chess');
        if (!mode || !start) return;

        const toggleLevel = () => {
            if (!level) return;
            const isAI = mode.value === 'ai';
            level.disabled = !isAI;
            const field = level.closest('.form-group, .field');
            if (field) field.hidden = !isAI;
        };
        mode.addEventListener('change', toggleLevel);
        toggleLevel();

        start.addEventListener('click', () => {
            const params = new URLSearchParams();
            params.set('mode', mode.value === 'ai' ? 'ai' : 'local');
            if (level && mode.value === 'ai') params.set('level', level.value);
            if (setSelect && setSelect.value) params.set('set', setSelect.value);
            params.set('from', window.OFFLINE_MODE ? 'offline' : 'config');
            window.location.href = 'ajedrez.html?' + params.toString();
        });

        loadSets(setSelect);
    }

    async function loadSets(select) {
        if (!select || !window._supabase) return;
        try {
            const { data, error } = await _supabase
                .from('chess_piece_sets')
                .select('id, name, sale_status, price_mxn, target_roles')
                .order('created_at', { ascending: true });
            if (error || !Array.isArray(data)) return;

            const user = currentUser();
            const role = String((user && user.role) || 'starter').toLowerCase();
            const isAdmin = ['admin', 'superadmin', 'admin_store'].includes(role);
            const offline = !!window.OFFLINE_MODE;

            data.forEach((set) => {
                if (set.sale_status === 'oculto' && !isAdmin && !offline) return;
                const option = document.createElement('option');
                option.value = String(set.id);
                const roles = Array.isArray(set.target_roles) ? set.target_roles : [];
                const free = set.sale_status === 'disponible' && (roles.length === 0 || roles.includes(role));
                const owned = String((user && user.purchased_chess_set_ids) || '')
                    .split(',')
                    .map((s) => s.trim())
                    .includes(String(set.id));
                const available = offline || isAdmin || owned || free;
                option.textContent = set.name + (available ? '' : ' · $' + (Number(set.price_mxn) || 0));
                select.appendChild(option);
            });
        } catch (_) { /* tabla aún no creada: se queda solo el set clásico */ }
    }

    function currentUser() {
        try {
            return JSON.parse(localStorage.getItem('tcg_session') || 'null');
        } catch (_) {
            return null;
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

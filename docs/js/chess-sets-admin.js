/**
 * chess-sets-admin.js — Sets de piezas y piezas individuales de ajedrez.
 * Se carga solo en packages.html.
 *
 * Un set guarda 6 imágenes (una por tipo, sin color). Una pieza individual
 * guarda una sola imagen y su tipo; sirve para reemplazar esa pieza en
 * cualquier set durante una partida.
 */
(function () {
    'use strict';

    const TYPES = ['K', 'Q', 'R', 'B', 'N', 'P'];
    const ALL_ROLES = ['starter', 'premium', 'tienda'];
    const TYPE_LABEL = { K: 'Rey', Q: 'Dama', R: 'Torre', B: 'Alfil', N: 'Caballo', P: 'Peón' };
    const TYPE_GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };

    // 512 px es suficiente para el tablero a DPR 3; se fuerza el reescalado
    // aunque el archivo pese poco, para no guardar originales de 2000 px.
    const PIECE_UPLOAD = { maxDimension: 512, quality: 0.9, force: true };

    const state = {
        sets: [],
        pending: null,
        search: '',
        tab: 'sets'
    };

    let dom = {};

    document.addEventListener('DOMContentLoaded', init);

    function init() {
        dom = {
            section: document.getElementById('section-chess-sets-manager'),
            editor: document.getElementById('chess-set-editor'),
            name: document.getElementById('chess-set-name'),
            statusPicker: document.getElementById('chess-set-status-picker'),
            accessField: document.getElementById('chess-set-access-field'),
            accessPicker: document.getElementById('chess-set-access-picker'),
            price: document.getElementById('chess-set-price'),
            priceField: document.getElementById('chess-set-price-field'),
            plansField: document.getElementById('chess-set-plans-field'),
            planChecks: () => Array.from(document.querySelectorAll('.chess-plan-chk')),
            typeField: document.getElementById('chess-piece-type-field'),
            typePicker: document.getElementById('chess-piece-type-picker'),
            dropzone: document.getElementById('chess-set-dropzone'),
            dropLabel: document.getElementById('chess-set-drop-label'),
            fileInput: document.getElementById('input-chess-set-files'),
            uploadList: document.getElementById('chess-upload-list'),
            slots: document.getElementById('chess-slots-grid'),
            save: document.getElementById('btn-chess-save'),
            cancel: document.getElementById('btn-chess-cancel'),
            newSet: document.getElementById('btn-chess-new-set'),
            grid: document.getElementById('chess-sets-grid'),
            count: document.getElementById('chess-sets-count'),
            search: document.getElementById('chess-set-search'),
            tabs: document.getElementById('chess-admin-tabs')
        };
        if (!dom.section || !dom.grid) return;

        bind();
        loadSets();
    }

    function bind() {
        dom.newSet.addEventListener('click', () => openEditor(null));
        dom.cancel.addEventListener('click', closeEditor);
        dom.save.addEventListener('click', savePending);

        if (dom.tabs) {
            dom.tabs.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-chess-tab]');
                if (!btn) return;
                state.tab = btn.dataset.chessTab === 'pieces' ? 'pieces' : 'sets';
                syncTabs();
                renderCatalog();
            });
        }

        dom.dropzone.addEventListener('click', () => dom.fileInput.click());
        dom.dropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dom.dropzone.classList.add('is-dragging');
        });
        dom.dropzone.addEventListener('dragleave', () => dom.dropzone.classList.remove('is-dragging'));
        dom.dropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            dom.dropzone.classList.remove('is-dragging');
            handleFiles(e.dataTransfer.files);
        });
        dom.fileInput.addEventListener('change', () => {
            const files = Array.from(dom.fileInput.files || []);
            dom.fileInput.value = '';
            handleFiles(files);
        });

        dom.uploadList.addEventListener('change', onUploadTypeChange);
        dom.uploadList.addEventListener('click', onUploadListClick);
        dom.slots.addEventListener('change', onSlotFileChange);
        dom.slots.addEventListener('click', onSlotClick);
        dom.typePicker.addEventListener('click', onTypePickerClick);

        dom.statusPicker.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-status]');
            if (!btn || !state.pending) return;
            state.pending.status = btn.dataset.status;
            if (state.pending.status === 'de_paga') state.pending.access = 'all';
            renderStatusPicker();
            syncEditorFields();
        });

        dom.accessPicker.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-access]');
            if (!btn || !state.pending) return;
            state.pending.access = btn.dataset.access;
            renderAccessPicker();
            syncEditorFields();
        });

        dom.search.addEventListener('input', () => {
            state.search = dom.search.value.trim().toLowerCase();
            renderCatalog();
        });

        dom.grid.addEventListener('click', onCatalogClick);
    }

    function syncTabs() {
        if (!dom.tabs) return;
        dom.tabs.querySelectorAll('[data-chess-tab]').forEach((btn) => {
            btn.classList.toggle('is-active', btn.dataset.chessTab === state.tab);
        });
        if (dom.newSet) {
            dom.newSet.innerHTML = '<i class="fas fa-plus"></i> ' + (state.tab === 'pieces' ? 'NUEVA PIEZA' : 'NUEVO SET');
        }
    }

    /* ------------------------------ Catálogo -------------------------------- */

    async function loadSets() {
        if (!window._supabase) {
            dom.grid.innerHTML = '<p class="chess-admin-empty">Sin conexión a la base de datos.</p>';
            return;
        }
        dom.grid.innerHTML = '<p class="chess-admin-empty">Cargando piezas de ajedrez...</p>';
        try {
            const { data, error } = await _supabase
                .from('chess_piece_sets')
                .select('*')
                .order('created_at', { ascending: true });
            if (error) {
                if (error.code === '42P01' || error.code === 'PGRST205') {
                    dom.grid.innerHTML = '<p class="chess-admin-empty">La tabla <b>chess_piece_sets</b> no existe todavía. Ejecuta <b>docs/U_add_chess_piece_sets.sql</b> en Supabase.</p>';
                } else {
                    dom.grid.innerHTML = '<p class="chess-admin-empty">No se pudieron cargar las piezas: ' + escapeHtml(error.message) + '</p>';
                }
                return;
            }
            state.sets = data || [];
            renderCatalog();
        } catch (err) {
            dom.grid.innerHTML = '<p class="chess-admin-empty">Error cargando piezas: ' + escapeHtml(err.message) + '</p>';
        }
    }

    function isPieceRow(row) {
        return !!(row && TYPES.includes(String(row.piece_type || '').toUpperCase()));
    }

    function renderCatalog() {
        const term = state.search;
        const list = state.sets.filter((row) => {
            if ((state.tab === 'pieces') !== isPieceRow(row)) return false;
            return !term || String(row.name || '').toLowerCase().includes(term);
        });

        dom.count.textContent = String(list.length);

        if (!list.length) {
            dom.grid.innerHTML = '<p class="chess-admin-empty">' +
                (state.sets.length
                    ? 'Nada coincide con la búsqueda.'
                    : (state.tab === 'pieces' ? 'Todavía no hay piezas individuales.' : 'Todavía no hay sets.')) +
                '</p>';
            return;
        }

        dom.grid.innerHTML = list.map((row) => (isPieceRow(row) ? pieceCard(row) : setCard(row))).join('');
    }

    function statusBadge(status, isPiece) {
        const cls = status === 'de_paga' ? 'paid' : status === 'disponible' ? 'free' : 'hidden';
        const label = status === 'de_paga' ? 'De paga' : status === 'disponible' ? (isPiece ? 'Visible' : 'Público') : 'Oculto';
        return '<span class="chess-set-status ' + cls + '">' + label + '</span>';
    }

    function normalizeRoles(raw) {
        const list = Array.isArray(raw)
            ? raw
            : String(raw || '').replace(/[{}"]/g, '').split(',');
        return list.map((role) => String(role).trim().toLowerCase()).filter((role) => ALL_ROLES.includes(role));
    }

    function accessSummary(set) {
        const status = set.sale_status || 'oculto';
        if (status === 'oculto') return '';
        const roles = normalizeRoles(set.target_roles);
        const isAll = roles.length === 0 || roles.length === ALL_ROLES.length;
        if (status === 'de_paga') {
            return 'Todos los paquetes · $' + (Number(set.price_mxn) || 0);
        }
        if (isAll) return 'Todos los paquetes';
        const names = { starter: 'Starter', premium: 'Premium', tienda: 'Tienda' };
        return 'Solo ' + roles.map((role) => names[role] || capitalize(role)).join(', ');
    }

    function setCard(set) {
        const pieces = normalizePieces(set.pieces);
        const preview = set.preview_url || firstPieceUrl(pieces);
        const count = TYPES.filter((t) => pieces[t]).length;
        const status = set.sale_status || 'oculto';
        const access = accessSummary(set);

        const mini = TYPES.map((type) => {
            const url = pieces[type];
            return url
                ? '<span class="chess-mini"><img src="' + optimize(url, 120) + '" alt="' + TYPE_LABEL[type] + '" loading="lazy"></span>'
                : '<span class="chess-mini empty">' + TYPE_GLYPH[type] + '</span>';
        }).join('');

        return '' +
            '<div class="chess-set-card" data-id="' + escapeHtml(set.id) + '">' +
                '<div class="chess-set-card-head">' +
                    '<div class="chess-set-thumb">' + (preview ? '<img src="' + optimize(preview, 200) + '" alt="" loading="lazy">' : '<i class="fas fa-chess-knight"></i>') + '</div>' +
                    '<div class="chess-set-info">' +
                        '<strong>' + escapeHtml(set.name || 'Sin nombre') + '</strong>' +
                        statusBadge(status, false) +
                        '<small>' + count + ' / 6 piezas</small>' +
                        (access ? '<small class="chess-set-access">' + escapeHtml(access) + '</small>' : '') +
                    '</div>' +
                '</div>' +
                '<div class="chess-set-pieces">' + mini + '</div>' +
                '<div class="chess-set-actions">' +
                    '<button type="button" class="chess-admin-btn small" data-action="edit"><i class="fas fa-pen"></i> Editar</button>' +
                    '<button type="button" class="chess-admin-btn small danger" data-action="delete"><i class="fas fa-trash"></i> Eliminar</button>' +
                '</div>' +
            '</div>';
    }

    function pieceCard(row) {
        const type = String(row.piece_type || '').toUpperCase();
        const pieces = normalizePieces(row.pieces);
        const url = pieces[type] || row.preview_url || '';
        const status = row.sale_status || 'oculto';

        return '' +
            '<div class="chess-set-card chess-piece-card" data-id="' + escapeHtml(row.id) + '">' +
                '<div class="chess-set-card-head">' +
                    '<div class="chess-set-thumb">' + (url ? '<img src="' + optimize(url, 200) + '" alt="" loading="lazy">' : '<span class="chess-piece-glyph">' + TYPE_GLYPH[type] + '</span>') + '</div>' +
                    '<div class="chess-set-info">' +
                        '<strong>' + escapeHtml(row.name || 'Sin nombre') + '</strong>' +
                        '<span class="chess-type-badge">' + TYPE_GLYPH[type] + ' ' + TYPE_LABEL[type] + '</span>' +
                        statusBadge(status, true) +
                    '</div>' +
                '</div>' +
                '<div class="chess-set-actions">' +
                    '<button type="button" class="chess-admin-btn small" data-action="edit"><i class="fas fa-pen"></i> Editar</button>' +
                    '<button type="button" class="chess-admin-btn small danger" data-action="delete"><i class="fas fa-trash"></i> Eliminar</button>' +
                '</div>' +
            '</div>';
    }

    function onCatalogClick(e) {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;
        const card = btn.closest('.chess-set-card');
        if (!card) return;
        const row = state.sets.find((s) => String(s.id) === String(card.dataset.id));
        if (!row) return;

        if (btn.dataset.action === 'edit') openEditor(row);
        if (btn.dataset.action === 'delete') deleteRow(row);
    }

    async function deleteRow(row) {
        const isPiece = isPieceRow(row);
        const { isConfirmed } = await Swal.fire({
            title: isPiece ? '¿Eliminar pieza?' : '¿Eliminar set?',
            text: 'Se borrarán sus imágenes del catálogo.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ff4757',
            confirmButtonText: 'Sí, eliminar'
        });
        if (!isConfirmed) return;

        try {
            const urls = Object.values(normalizePieces(row.pieces)).filter(Boolean);
            if (urls.length && window.MediaUpload && MediaUpload.deleteImages) {
                try {
                    await MediaUpload.deleteImages(urls, { table: 'chess_piece_sets', id: row.id });
                } catch (imgErr) {
                    console.warn('No se pudieron borrar todas las imágenes:', imgErr);
                }
            }
            const { error } = await _supabase.from('chess_piece_sets').delete().eq('id', row.id);
            if (error) throw error;
            state.sets = state.sets.filter((s) => String(s.id) !== String(row.id));
            renderCatalog();
            Swal.fire({ icon: 'success', title: 'Eliminado', toast: true, position: 'top-end', timer: 1600, showConfirmButton: false });
        } catch (err) {
            Swal.fire('Error', 'No se pudo eliminar: ' + err.message, 'error');
        }
    }

    /* ------------------------------ Editor --------------------------------- */

    function openEditor(row) {
        const isPiece = row ? isPieceRow(row) : state.tab === 'pieces';
        const pieces = row ? normalizePieces(row.pieces) : {};

        const rowStatus = row ? (row.sale_status || 'oculto') : null;
        const status = isPiece
            ? (rowStatus === 'oculto' ? 'oculto' : 'disponible')
            : (['disponible', 'de_paga', 'oculto'].includes(rowStatus) ? rowStatus : 'disponible');
        const rowRoles = row ? normalizeRoles(row.target_roles) : [];
        const roles = rowRoles.length ? rowRoles : ALL_ROLES.slice();
        const access = !isPiece && status === 'disponible' && rowRoles.length > 0 && rowRoles.length < ALL_ROLES.length
            ? 'plans'
            : 'all';

        state.pending = {
            id: row ? row.id : null,
            kind: isPiece ? 'piece' : 'set',
            name: row ? (row.name || '') : '',
            status,
            access,
            price: row ? (Number(row.price_mxn) || 25) : 25,
            roles,
            pieceType: isPiece ? (row && TYPES.includes(String(row.piece_type || '').toUpperCase()) ? String(row.piece_type).toUpperCase() : 'K') : 'K',
            pieces,
            uploads: []
        };

        dom.name.value = state.pending.name;
        dom.price.value = state.pending.price;
        dom.planChecks().forEach((chk) => { chk.checked = state.pending.roles.includes(chk.value); });

        dom.typeField.hidden = state.pending.kind !== 'piece';
        dom.name.placeholder = state.pending.kind === 'piece' ? 'Ej: Dragón' : 'Ej: Héroes';
        dom.dropLabel.textContent = state.pending.kind === 'piece' ? 'Arrastra la imagen de la pieza o haz clic' : 'Arrastra las 6 imágenes o haz clic';
        dom.fileInput.multiple = state.pending.kind !== 'piece';
        dom.fileInput.value = '';

        renderTypePicker();
        renderStatusPicker();
        renderAccessPicker();
        syncEditorFields();
        dom.editor.hidden = false;
        renderUploads();
        renderSlots();
        dom.editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function renderStatusPicker() {
        if (!state.pending) return;
        const isPiece = state.pending.kind === 'piece';
        const options = isPiece
            ? [{ value: 'disponible', label: 'Visible' }, { value: 'oculto', label: 'Oculto' }]
            : [{ value: 'disponible', label: 'Público' }, { value: 'de_paga', label: 'De paga' }, { value: 'oculto', label: 'Oculto' }];
        dom.statusPicker.innerHTML = options.map((opt) =>
            '<button type="button" class="chess-status-btn' + (state.pending.status === opt.value ? ' is-active' : '') + '" data-status="' + opt.value + '">' + opt.label + '</button>'
        ).join('');
    }

    function renderAccessPicker() {
        if (!state.pending) return;
        const options = [{ value: 'all', label: 'Todos' }, { value: 'plans', label: 'Solo paquetes' }];
        dom.accessPicker.innerHTML = options.map((opt) =>
            '<button type="button" class="chess-status-btn' + (state.pending.access === opt.value ? ' is-active' : '') + '" data-access="' + opt.value + '">' + opt.label + '</button>'
        ).join('');
    }

    function syncEditorFields() {
        if (!state.pending) return;
        const isPiece = state.pending.kind === 'piece';
        const status = state.pending.status;
        dom.accessField.hidden = isPiece || status !== 'disponible';
        dom.plansField.hidden = isPiece || status !== 'disponible' || state.pending.access !== 'plans';
        dom.priceField.hidden = isPiece || status !== 'de_paga';
    }

    function renderTypePicker() {
        if (!state.pending) return;
        dom.typePicker.innerHTML = TYPES.map((type) => {
            const active = state.pending.pieceType === type;
            return '<button type="button" class="chess-type-btn' + (active ? ' is-active' : '') + '" data-piece-type="' + type + '" title="' + TYPE_LABEL[type] + '">' +
                '<span class="chess-type-glyph">' + TYPE_GLYPH[type] + '</span>' +
                '<span class="chess-type-name">' + TYPE_LABEL[type] + '</span>' +
            '</button>';
        }).join('');
    }

    function onTypePickerClick(e) {
        const btn = e.target.closest('[data-piece-type]');
        if (!btn || !state.pending) return;
        const next = btn.dataset.pieceType;
        if (!TYPES.includes(next) || next === state.pending.pieceType) return;
        const current = state.pending.pieces[state.pending.pieceType];
        if (current) {
            delete state.pending.pieces[state.pending.pieceType];
            state.pending.pieces[next] = current;
        }
        state.pending.pieceType = next;
        renderTypePicker();
        renderUploads();
        renderSlots();
    }

    function closeEditor() {
        state.pending = null;
        dom.editor.hidden = true;
        dom.uploadList.innerHTML = '';
        dom.slots.innerHTML = '';
    }

    function readEditorMeta() {
        if (!state.pending) return;
        state.pending.name = dom.name.value.trim();
        if (state.pending.kind === 'piece') {
            state.pending.status = state.pending.status === 'oculto' ? 'oculto' : 'disponible';
            return;
        }
        state.pending.price = Math.max(5, Number(dom.price.value) || 25);
        if (state.pending.status === 'disponible' && state.pending.access === 'plans') {
            state.pending.roles = dom.planChecks().filter((c) => c.checked).map((c) => c.value);
        } else {
            state.pending.roles = ALL_ROLES.slice();
        }
    }

    async function savePending() {
        if (!state.pending) return;
        readEditorMeta();

        const isPiece = state.pending.kind === 'piece';
        if (!state.pending.name) {
            Swal.fire('Falta el nombre', 'Escribe un nombre.', 'warning');
            return;
        }
        if (!isPiece && state.pending.status === 'disponible' && state.pending.access === 'plans' && !state.pending.roles.length) {
            Swal.fire('Falta un paquete', 'Elige al menos un paquete o usa "Todos".', 'warning');
            return;
        }

        const pieces = {};
        TYPES.forEach((type) => {
            if (state.pending.pieces[type]) pieces[type] = state.pending.pieces[type];
        });

        if (isPiece) {
            if (!pieces[state.pending.pieceType]) {
                Swal.fire('Falta la imagen', 'Sube la imagen de la pieza.', 'warning');
                return;
            }
        } else if (!Object.keys(pieces).length) {
            Swal.fire('Faltan imágenes', 'Sube al menos una pieza antes de guardar.', 'warning');
            return;
        }

        const missing = isPiece ? 0 : TYPES.length - Object.keys(pieces).length;
        if (missing > 0) {
            const confirm = await Swal.fire({
                title: 'Set incompleto',
                text: 'Faltan ' + missing + ' pieza(s). Se usarán las clásicas en esos casos. ¿Guardar igual?',
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: 'Guardar',
                cancelButtonText: 'Cancelar'
            });
            if (!confirm.isConfirmed) return;
        }

        const payload = isPiece
            ? {
                name: state.pending.name,
                pieces: { [state.pending.pieceType]: pieces[state.pending.pieceType] },
                preview_url: pieces[state.pending.pieceType],
                sale_status: state.pending.status,
                piece_type: state.pending.pieceType
            }
            : {
                name: state.pending.name,
                pieces,
                preview_url: firstPieceUrl(pieces),
                sale_status: state.pending.status,
                price_mxn: state.pending.status === 'de_paga' ? state.pending.price : 0,
                target_roles: state.pending.status === 'disponible' && state.pending.access === 'plans'
                    ? state.pending.roles
                    : ALL_ROLES.slice()
            };

        Swal.fire({ title: 'Guardando...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        const editingId = state.pending.id;
        const previousRow = editingId ? state.sets.find((s) => String(s.id) === String(editingId)) : null;
        const previousPieces = previousRow ? normalizePieces(previousRow.pieces) : {};

        try {
            let error;
            if (editingId) {
                ({ error } = await _supabase.from('chess_piece_sets').update(payload).eq('id', editingId));
            } else {
                ({ error } = await _supabase.from('chess_piece_sets').insert([payload]));
            }

            if (error && /preview_url/i.test(error.message || '')) {
                delete payload.preview_url;
                if (editingId) {
                    ({ error } = await _supabase.from('chess_piece_sets').update(payload).eq('id', editingId));
                } else {
                    ({ error } = await _supabase.from('chess_piece_sets').insert([payload]));
                }
            }

            if (error) {
                const missingTable = error.code === '42P01' || error.code === 'PGRST205';
                const missingColumn = error.code === '42703' || error.code === 'PGRST204' || /piece_type/i.test(error.message || '');
                throw new Error(missingTable
                    ? 'La tabla chess_piece_sets no existe. Ejecuta docs/U_add_chess_piece_sets.sql en Supabase.'
                    : missingColumn && isPiece
                        ? 'Falta la columna piece_type. Ejecuta docs/V_add_individual_chess_pieces.sql en Supabase.'
                        : error.message);
            }

            if (editingId) {
                const used = new Set(Object.values(pieces));
                const removed = [...new Set(Object.values(previousPieces))].filter((url) => url && !used.has(url));
                if (removed.length && window.MediaUpload && MediaUpload.deleteImages) {
                    try {
                        await MediaUpload.deleteImages(removed, { table: 'chess_piece_sets', id: editingId });
                    } catch (imgErr) {
                        console.warn('No se pudieron borrar las imágenes reemplazadas:', imgErr);
                    }
                }
            }

            state.tab = isPiece ? 'pieces' : 'sets';
            syncTabs();
            closeEditor();
            await loadSets();
            Swal.fire({ icon: 'success', title: 'Guardado', toast: true, position: 'top-end', timer: 1800, showConfirmButton: false });
        } catch (err) {
            Swal.fire('Error', 'No se pudo guardar: ' + err.message, 'error');
        }
    }

    /* --------------------------- Subida de piezas --------------------------- */

    async function handleFiles(files) {
        const fileList = Array.from(files || []);
        if (!state.pending) openEditor(null);
        const valid = fileList.filter((f) => /^image\/(png|webp)$/i.test(f.type || ''));
        if (!valid.length) {
            Swal.fire('Formato no válido', 'Usa PNG o WebP con fondo transparente.', 'warning');
            return;
        }
        if (!window.MediaUpload || !MediaUpload.uploadImage) {
            Swal.fire('No disponible', 'El cargador de imágenes no está cargado.', 'error');
            return;
        }

        const queue = state.pending.kind === 'piece' ? valid.slice(0, 1) : valid;
        dom.dropLabel.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Subiendo ' + queue.length + ' imagen(es)...';
        try {
            for (const file of queue) {
                const url = await MediaUpload.uploadImage(file, PIECE_UPLOAD);
                if (!url) continue;
                if (state.pending.kind === 'piece') {
                    state.pending.pieces[state.pending.pieceType] = url;
                } else {
                    state.pending.uploads.push({
                        id: 'u' + Date.now() + Math.random().toString(36).slice(2, 7),
                        url,
                        name: file.name.replace(/\.[^/.]+$/, ''),
                        type: detectPieceType(file.name)
                    });
                }
            }
            assignUploadTypes();
            renderUploads();
            renderSlots();
        } catch (err) {
            Swal.fire('Error al subir', 'No se pudo subir una imagen: ' + err.message, 'error');
        } finally {
            dom.dropLabel.textContent = state.pending.kind === 'piece' ? 'Arrastra la imagen de la pieza o haz clic' : 'Arrastra las 6 imágenes o haz clic';
        }
    }

    function assignUploadTypes() {
        if (!state.pending) return;
        const used = {};
        state.pending.uploads.forEach((up) => {
            if (!up.type) return;
            if (used[up.type]) {
                up.duplicate = true;
            } else {
                used[up.type] = true;
                up.duplicate = false;
                state.pending.pieces[up.type] = up.url;
            }
        });
    }

    function renderUploads() {
        if (!state.pending) return;
        if (!state.pending.uploads.length) {
            dom.uploadList.innerHTML = '';
            return;
        }

        dom.uploadList.innerHTML = state.pending.uploads.map((up) => {
            const options = ['<option value="">— Pieza —</option>'].concat(
                TYPES.map((type) => '<option value="' + type + '"' + (up.type === type ? ' selected' : '') + '>' + TYPE_LABEL[type] + '</option>')
            ).join('');
            return '' +
                '<div class="chess-upload-card' + (up.duplicate ? ' duplicate' : '') + '" data-upload="' + up.id + '">' +
                    '<div class="chess-upload-thumb"><img src="' + optimize(up.url, 120) + '" alt="" loading="lazy"></div>' +
                    '<div class="chess-upload-body">' +
                        '<small>' + escapeHtml(up.name || 'Imagen') + '</small>' +
                        '<select class="clean-input chess-upload-select">' + options + '</select>' +
                        (up.duplicate ? '<em>Ya hay otra imagen para esa pieza; se usará la primera.</em>' : '') +
                    '</div>' +
                    '<button type="button" class="chess-admin-btn small danger" data-remove-upload="' + up.id + '" title="Quitar imagen"><i class="fas fa-xmark"></i></button>' +
                '</div>';
        }).join('');
    }

    function onUploadTypeChange(e) {
        const select = e.target.closest('.chess-upload-select');
        if (!select || !state.pending) return;
        const card = select.closest('.chess-upload-card');
        const up = state.pending.uploads.find((u) => u.id === card.dataset.upload);
        if (!up) return;

        if (up.type && state.pending.pieces[up.type] === up.url) delete state.pending.pieces[up.type];
        up.type = select.value;
        if (up.type) state.pending.pieces[up.type] = up.url;

        assignUploadTypes();
        renderUploads();
        renderSlots();
    }

    function onUploadListClick(e) {
        const btn = e.target.closest('[data-remove-upload]');
        if (!btn || !state.pending) return;
        const id = btn.dataset.removeUpload;
        const up = state.pending.uploads.find((u) => u.id === id);
        if (up && up.type && state.pending.pieces[up.type] === up.url) delete state.pending.pieces[up.type];
        state.pending.uploads = state.pending.uploads.filter((u) => u.id !== id);
        assignUploadTypes();
        renderUploads();
        renderSlots();
    }

    /* ---------------------------- Slots de piezas --------------------------- */

    function renderSlots() {
        if (!state.pending) return;
        const types = state.pending.kind === 'piece' ? [state.pending.pieceType] : TYPES;
        dom.slots.innerHTML = types.map((type) => {
            const url = state.pending.pieces[type];
            return '' +
                '<div class="chess-slot-card' + (url ? ' filled' : ' empty') + '" data-slot="' + type + '">' +
                    '<div class="chess-slot-preview">' +
                        (url
                            ? '<img src="' + optimize(url, 120) + '" alt="' + TYPE_LABEL[type] + '" loading="lazy">'
                            : '<span class="white-glyph">' + TYPE_GLYPH[type] + '</span>') +
                    '</div>' +
                    '<span class="chess-slot-label">' + TYPE_LABEL[type] + '</span>' +
                    '<div class="chess-slot-actions">' +
                        '<button type="button" class="chess-admin-btn tiny" data-pick-slot="' + type + '"><i class="fas fa-upload"></i> ' + (url ? 'Cambiar' : 'Subir') + '</button>' +
                        (url ? '<button type="button" class="chess-admin-btn tiny danger" data-clear-slot="' + type + '" title="Quitar"><i class="fas fa-xmark"></i></button>' : '') +
                    '</div>' +
                    '<input type="file" accept="image/png,image/webp" data-slot-input="' + type + '" hidden>' +
                '</div>';
        }).join('');
    }

    function onSlotClick(e) {
        if (!state.pending) return;
        const pick = e.target.closest('[data-pick-slot]');
        if (pick) {
            const type = pick.dataset.pickSlot;
            const input = dom.slots.querySelector('input[data-slot-input="' + type + '"]');
            if (input) input.click();
            return;
        }
        const clear = e.target.closest('[data-clear-slot]');
        if (clear) {
            delete state.pending.pieces[clear.dataset.clearSlot];
            renderSlots();
        }
    }

    async function onSlotFileChange(e) {
        const input = e.target.closest('input[data-slot-input]');
        if (!input || !state.pending) return;
        const type = input.dataset.slotInput;
        const file = (input.files || [])[0];
        input.value = '';
        if (!file) return;
        if (!/^image\/(png|webp)$/i.test(file.type || '')) {
            Swal.fire('Formato no válido', 'Usa PNG o WebP con fondo transparente.', 'warning');
            return;
        }
        if (!window.MediaUpload || !MediaUpload.uploadImage) {
            Swal.fire('No disponible', 'El cargador de imágenes no está cargado.', 'error');
            return;
        }
        try {
            Swal.fire({ title: 'Subiendo pieza...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
            const url = await MediaUpload.uploadImage(file, PIECE_UPLOAD);
            if (url) {
                state.pending.pieces[type] = url;
                renderSlots();
            }
            Swal.close();
        } catch (err) {
            Swal.fire('Error', 'No se pudo subir la imagen: ' + err.message, 'error');
        }
    }

    /* ------------------------------- Utilidades ----------------------------- */

    function detectPieceType(filename) {
        const clean = String(filename || '')
            .replace(/\.[^/.]+$/, '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, ' ')
            .trim();
        const tokens = clean.split(/\s+/).filter(Boolean);

        const direct = tokens.find((t) => /^[wb]?[kqrbnp]$/.test(t));
        if (direct) return direct.slice(-1).toUpperCase();

        if (tokens.some((t) => ['king', 'rey'].includes(t))) return 'K';
        if (tokens.some((t) => ['queen', 'dama', 'reina'].includes(t))) return 'Q';
        if (tokens.some((t) => ['rook', 'torre'].includes(t))) return 'R';
        if (tokens.some((t) => ['bishop', 'alfil'].includes(t))) return 'B';
        if (tokens.some((t) => ['knight', 'caballo', 'horse'].includes(t))) return 'N';
        if (tokens.some((t) => ['pawn', 'peon'].includes(t))) return 'P';
        return '';
    }

    function normalizePieces(raw) {
        let value = raw;
        if (typeof value === 'string') {
            try { value = JSON.parse(value); } catch (_) { value = {}; }
        }
        if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
        const out = {};
        TYPES.forEach((type) => {
            const url = value[type] || value['w' + type] || value['b' + type];
            if (url && typeof url === 'string') out[type] = url;
        });
        return out;
    }

    function firstPieceUrl(pieces) {
        for (const type of TYPES) {
            if (pieces[type]) return pieces[type];
        }
        return '';
    }

    function optimize(url, width) {
        if (!url) return '';
        if (url.indexOf('/image/upload/') === -1) return url;
        if (/\/image\/upload\/[^/]*(?:f_auto|q_auto|w_\d+)/.test(url)) return url;
        return url.replace('/image/upload/', '/image/upload/f_auto,q_auto,w_' + width + ',c_limit/');
    }

    function capitalize(value) {
        return String(value || '').charAt(0).toUpperCase() + String(value || '').slice(1);
    }

    function escapeHtml(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[ch]));
    }
})();

/**
 * chess-sets-admin.js — Administración de sets de piezas de ajedrez.
 * Se carga solo en packages.html. No toca stickers, fondos ni accesorios.
 */
(function () {
    'use strict';

    const CODES = ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP'];
    const LABELS = {
        wK: 'Rey blanco', wQ: 'Dama blanca', wR: 'Torre blanca', wB: 'Alfil blanco', wN: 'Caballo blanco', wP: 'Peón blanco',
        bK: 'Rey negro', bQ: 'Dama negra', bR: 'Torre negra', bB: 'Alfil negro', bN: 'Caballo negro', bP: 'Peón negro'
    };
    const GLYPH = {
        wK: '♚', wQ: '♛', wR: '♜', wB: '♝', wN: '♞', wP: '♟',
        bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟'
    };

    // 512 px es suficiente para el tablero a DPR 3; se fuerza el reescalado
    // aunque el archivo pese poco, para no guardar originales de 2000 px.
    const PIECE_UPLOAD = { maxDimension: 512, quality: 0.9, force: true };

    const state = {
        sets: [],
        pending: null,
        search: ''
    };

    let dom = {};

    document.addEventListener('DOMContentLoaded', init);

    function init() {
        dom = {
            section: document.getElementById('section-chess-sets-manager'),
            editor: document.getElementById('chess-set-editor'),
            name: document.getElementById('chess-set-name'),
            status: document.getElementById('chess-set-status'),
            price: document.getElementById('chess-set-price'),
            planChecks: () => Array.from(document.querySelectorAll('.chess-plan-chk')),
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
            saveCatalog: document.getElementById('btn-chess-save-catalog')
        };
        if (!dom.section || !dom.grid) return;

        bind();
        loadSets();
    }

    function bind() {
        dom.newSet.addEventListener('click', () => openEditor(null));

        dom.cancel.addEventListener('click', closeEditor);

        dom.save.addEventListener('click', savePendingSet);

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

        dom.uploadList.addEventListener('change', onUploadCodeChange);
        dom.uploadList.addEventListener('click', onUploadListClick);
        dom.slots.addEventListener('change', onSlotFileChange);
        dom.slots.addEventListener('click', onSlotClick);

        dom.search.addEventListener('input', () => {
            state.search = dom.search.value.trim().toLowerCase();
            renderCatalog();
        });

        if (dom.saveCatalog) dom.saveCatalog.addEventListener('click', saveCatalogChanges);

        dom.grid.addEventListener('click', onCatalogClick);
    }

    /* ------------------------------ Catálogo -------------------------------- */

    async function loadSets() {
        if (!window._supabase) {
            dom.grid.innerHTML = '<p class="chess-admin-empty">Sin conexión a la base de datos.</p>';
            return;
        }
        dom.grid.innerHTML = '<p class="chess-admin-empty">Cargando sets de ajedrez...</p>';
        try {
            const { data, error } = await _supabase
                .from('chess_piece_sets')
                .select('*')
                .order('created_at', { ascending: true });
            if (error) {
                if (error.code === '42P01' || error.code === 'PGRST205') {
                    dom.grid.innerHTML = '<p class="chess-admin-empty">La tabla <b>chess_piece_sets</b> no existe todavía. Ejecuta <b>docs/U_add_chess_piece_sets.sql</b> en Supabase.</p>';
                } else {
                    dom.grid.innerHTML = '<p class="chess-admin-empty">No se pudieron cargar los sets: ' + escapeHtml(error.message) + '</p>';
                }
                return;
            }
            state.sets = data || [];
            renderCatalog();
        } catch (err) {
            dom.grid.innerHTML = '<p class="chess-admin-empty">Error cargando sets: ' + escapeHtml(err.message) + '</p>';
        }
    }

    function renderCatalog() {
        dom.count.textContent = String(state.sets.length);
        const term = state.search;
        const list = state.sets.filter((s) => !term || String(s.name || '').toLowerCase().includes(term));

        if (!list.length) {
            dom.grid.innerHTML = '<p class="chess-admin-empty">' + (state.sets.length ? 'Ningún set coincide con la búsqueda.' : 'Todavía no hay sets. Pulsa "Nuevo set" para crear el primero.') + '</p>';
            return;
        }

        dom.grid.innerHTML = list.map((set) => {
            const pieces = normalizePieces(set.pieces);
            const preview = set.preview_url || pieces.wK || pieces.wQ || pieces.wN || '';
            const count = Object.keys(pieces).length;
            const status = set.sale_status || 'oculto';
            const roles = Array.isArray(set.target_roles) ? set.target_roles : [];
            const statusClass = status === 'de_paga' ? 'paid' : status === 'disponible' ? 'free' : 'hidden';
            const statusLabel = status === 'de_paga' ? 'De paga' : status === 'disponible' ? 'Disponible' : 'Oculto';

            const mini = ['wK', 'wQ', 'wN', 'bK', 'bQ', 'bN'].map((code) => {
                const url = pieces[code];
                return url
                    ? '<span class="chess-mini"><img src="' + optimize(url, 120) + '" alt="' + code + '" loading="lazy"></span>'
                    : '<span class="chess-mini empty">' + GLYPH[code] + '</span>';
            }).join('');

            return '' +
                '<div class="chess-set-card" data-id="' + escapeHtml(set.id) + '">' +
                    '<div class="chess-set-card-head">' +
                        '<div class="chess-set-thumb">' + (preview ? '<img src="' + optimize(preview, 200) + '" alt="" loading="lazy">' : '<i class="fas fa-chess-knight"></i>') + '</div>' +
                        '<div class="chess-set-info">' +
                            '<strong>' + escapeHtml(set.name || 'Sin nombre') + '</strong>' +
                            '<span class="chess-set-status ' + statusClass + '">' + statusLabel + '</span>' +
                            '<small>' + count + ' / 12 piezas</small>' +
                        '</div>' +
                    '</div>' +
                    '<div class="chess-set-pieces">' + mini + '</div>' +
                    '<div class="chess-set-controls">' +
                        '<label><span>Estado</span><select class="clean-input chess-quick-status">' +
                            '<option value="oculto"' + (status === 'oculto' ? ' selected' : '') + '>Oculto</option>' +
                            '<option value="disponible"' + (status === 'disponible' ? ' selected' : '') + '>Disponible</option>' +
                            '<option value="de_paga"' + (status === 'de_paga' ? ' selected' : '') + '>De paga</option>' +
                        '</select></label>' +
                        '<label><span>Precio MXN</span><input type="number" min="5" step="1" class="clean-input chess-quick-price" value="' + (Number(set.price_mxn) || 25) + '"></label>' +
                        '<div class="chess-quick-plans">' +
                            ['starter', 'premium', 'tienda'].map((role) =>
                                '<label><input type="checkbox" class="chess-quick-plan" value="' + role + '"' + (roles.includes(role) ? ' checked' : '') + '> ' + capitalize(role) + '</label>'
                            ).join('') +
                        '</div>' +
                    '</div>' +
                    '<div class="chess-set-actions">' +
                        '<button type="button" class="chess-admin-btn small" data-action="edit"><i class="fas fa-pen"></i> Editar</button>' +
                        '<button type="button" class="chess-admin-btn small danger" data-action="delete"><i class="fas fa-trash"></i> Eliminar</button>' +
                    '</div>' +
                '</div>';
        }).join('');
    }

    async function saveCatalogChanges() {
        const cards = Array.from(dom.grid.querySelectorAll('.chess-set-card'));
        if (!cards.length) return;

        Swal.fire({ title: 'Guardando sets...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        try {
            for (const card of cards) {
                const id = card.dataset.id;
                const status = card.querySelector('.chess-quick-status').value;
                const price = Math.max(5, Number(card.querySelector('.chess-quick-price').value) || 25);
                const roles = Array.from(card.querySelectorAll('.chess-quick-plan:checked')).map((c) => c.value);

                const { error } = await _supabase
                    .from('chess_piece_sets')
                    .update({ sale_status: status, price_mxn: price, target_roles: roles })
                    .eq('id', id);
                if (error) throw error;

                const match = state.sets.find((s) => String(s.id) === String(id));
                if (match) {
                    match.sale_status = status;
                    match.price_mxn = price;
                    match.target_roles = roles;
                }
            }
            renderCatalog();
            Swal.fire({ icon: 'success', title: 'Cambios guardados', toast: true, position: 'top-end', timer: 1800, showConfirmButton: false });
        } catch (err) {
            Swal.fire('Error', 'No se pudieron guardar los cambios: ' + err.message, 'error');
        }
    }

    function onCatalogClick(e) {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;
        const card = btn.closest('.chess-set-card');
        if (!card) return;
        const set = state.sets.find((s) => String(s.id) === String(card.dataset.id));
        if (!set) return;

        if (btn.dataset.action === 'edit') openEditor(set);
        if (btn.dataset.action === 'delete') deleteSet(set);
    }

    async function deleteSet(set) {
        const { isConfirmed } = await Swal.fire({
            title: '¿Eliminar set?',
            text: 'Se borrarán el set y sus imágenes del catálogo.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ff4757',
            confirmButtonText: 'Sí, eliminar'
        });
        if (!isConfirmed) return;

        try {
            const pieces = normalizePieces(set.pieces);
            const urls = Object.values(pieces).filter(Boolean);
            if (urls.length && window.MediaUpload && MediaUpload.deleteImages) {
                try {
                    await MediaUpload.deleteImages(urls, { table: 'chess_piece_sets', id: set.id });
                } catch (imgErr) {
                    console.warn('No se pudieron borrar todas las imágenes:', imgErr);
                }
            }
            const { error } = await _supabase.from('chess_piece_sets').delete().eq('id', set.id);
            if (error) throw error;
            state.sets = state.sets.filter((s) => String(s.id) !== String(set.id));
            renderCatalog();
            Swal.fire({ icon: 'success', title: 'Set eliminado', toast: true, position: 'top-end', timer: 1600, showConfirmButton: false });
        } catch (err) {
            Swal.fire('Error', 'No se pudo eliminar el set: ' + err.message, 'error');
        }
    }

    /* ------------------------------ Editor --------------------------------- */

    function openEditor(set) {
        state.pending = set ? {
            id: set.id,
            name: set.name || '',
            status: set.sale_status || 'oculto',
            price: Number(set.price_mxn) || 25,
            roles: Array.isArray(set.target_roles) ? set.target_roles.slice() : ['starter', 'premium', 'tienda'],
            pieces: normalizePieces(set.pieces),
            uploads: []
        } : {
            id: null,
            name: '',
            status: 'oculto',
            price: 25,
            roles: ['starter', 'premium', 'tienda'],
            pieces: {},
            uploads: []
        };

        dom.name.value = state.pending.name;
        dom.status.value = state.pending.status;
        dom.price.value = state.pending.price;
        dom.planChecks().forEach((chk) => { chk.checked = state.pending.roles.includes(chk.value); });

        dom.editor.hidden = false;
        renderUploads();
        renderSlots();
        dom.editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
        state.pending.status = dom.status.value;
        state.pending.price = Math.max(5, Number(dom.price.value) || 25);
        state.pending.roles = dom.planChecks().filter((c) => c.checked).map((c) => c.value);
    }

    async function savePendingSet() {
        if (!state.pending) return;
        readEditorMeta();

        if (!state.pending.name) {
            Swal.fire('Falta el nombre', 'Escribe un nombre para el set.', 'warning');
            return;
        }
        const pieces = {};
        Object.entries(state.pending.pieces).forEach(([code, url]) => {
            if (CODES.includes(code) && url) pieces[code] = url;
        });
        if (!Object.keys(pieces).length) {
            Swal.fire('Faltan imágenes', 'Sube al menos una pieza antes de guardar.', 'warning');
            return;
        }

        const missing = CODES.length - Object.keys(pieces).length;
        if (missing > 0) {
            const confirm = await Swal.fire({
                title: 'Set incompleto',
                text: 'Faltan ' + missing + ' pieza(s). Se usarán las piezas clásicas en esos casos. ¿Guardar igual?',
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: 'Guardar',
                cancelButtonText: 'Cancelar'
            });
            if (!confirm.isConfirmed) return;
        }

        const payload = {
            name: state.pending.name,
            pieces,
            preview_url: pieces.wK || pieces.wQ || pieces.wN || pieces.bK || '',
            sale_status: state.pending.status,
            price_mxn: state.pending.price,
            target_roles: state.pending.roles
        };

        Swal.fire({ title: 'Guardando set...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        const editingId = state.pending.id;
        const previousSet = editingId ? state.sets.find((s) => String(s.id) === String(editingId)) : null;
        const previousPieces = previousSet ? normalizePieces(previousSet.pieces) : {};
        try {
            let error;
            if (state.pending.id) {
                ({ error } = await _supabase.from('chess_piece_sets').update(payload).eq('id', state.pending.id));
            } else {
                ({ error } = await _supabase.from('chess_piece_sets').insert([payload]));
            }

            if (error && /preview_url/i.test(error.message || '')) {
                delete payload.preview_url;
                if (state.pending.id) {
                    ({ error } = await _supabase.from('chess_piece_sets').update(payload).eq('id', state.pending.id));
                } else {
                    ({ error } = await _supabase.from('chess_piece_sets').insert([payload]));
                }
            }

            if (error) {
                const missingTable = error.code === '42P01' || error.code === 'PGRST205';
                throw new Error(missingTable
                    ? 'La tabla chess_piece_sets no existe. Ejecuta docs/U_add_chess_piece_sets.sql en Supabase.'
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

            closeEditor();
            await loadSets();
            Swal.fire({ icon: 'success', title: 'Set guardado', toast: true, position: 'top-end', timer: 1800, showConfirmButton: false });
        } catch (err) {
            Swal.fire('Error', 'No se pudo guardar el set: ' + err.message, 'error');
        }
    }

    /* --------------------------- Subida de piezas --------------------------- */

    async function handleFiles(files) {
        if (!state.pending) openEditor(null);
        const valid = Array.from(files || []).filter((f) => /^image\/(png|webp)$/i.test(f.type || ''));
        if (!valid.length) {
            Swal.fire('Formato no válido', 'Usa PNG o WebP con fondo transparente, 512×512 px.', 'warning');
            return;
        }
        if (!window.MediaUpload || !MediaUpload.uploadImage) {
            Swal.fire('No disponible', 'El cargador de imágenes no está cargado.', 'error');
            return;
        }

        dom.dropLabel.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Subiendo ' + valid.length + ' imagen(es)...';
        try {
            for (const file of valid) {
                const url = await MediaUpload.uploadImage(file, PIECE_UPLOAD);
                if (!url) continue;
                state.pending.uploads.push({
                    id: 'u' + Date.now() + Math.random().toString(36).slice(2, 7),
                    url,
                    name: file.name.replace(/\.[^/.]+$/, ''),
                    code: detectPieceCode(file.name)
                });
            }
            assignUploadCodes();
            renderUploads();
            renderSlots();
        } catch (err) {
            Swal.fire('Error al subir', 'No se pudo subir una imagen: ' + err.message, 'error');
        } finally {
            dom.dropLabel.textContent = 'Arrastra las imágenes de las piezas o haz clic para cargar';
        }
    }

    function assignUploadCodes() {
        if (!state.pending) return;
        const used = {};
        state.pending.uploads.forEach((up) => {
            if (!up.code) return;
            if (used[up.code]) {
                up.duplicate = true;
            } else {
                used[up.code] = true;
                up.duplicate = false;
                state.pending.pieces[up.code] = up.url;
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
            const options = ['<option value="">— Asignar pieza —</option>'].concat(
                CODES.map((code) => '<option value="' + code + '"' + (up.code === code ? ' selected' : '') + '>' + LABELS[code] + '</option>')
            ).join('');
            return '' +
                '<div class="chess-upload-card' + (up.duplicate ? ' duplicate' : '') + '" data-upload="' + up.id + '">' +
                    '<div class="chess-upload-thumb"><img src="' + optimize(up.url, 140) + '" alt="" loading="lazy"></div>' +
                    '<div class="chess-upload-body">' +
                        '<small>' + escapeHtml(up.name || 'Imagen') + '</small>' +
                        '<select class="clean-input chess-upload-select">' + options + '</select>' +
                        (up.duplicate ? '<em>Ya hay otra imagen para esa pieza; se usará la primera.</em>' : '') +
                    '</div>' +
                    '<button type="button" class="chess-admin-btn small danger" data-remove-upload="' + up.id + '" title="Quitar imagen"><i class="fas fa-xmark"></i></button>' +
                '</div>';
        }).join('');
    }

    function onUploadCodeChange(e) {
        const select = e.target.closest('.chess-upload-select');
        if (!select || !state.pending) return;
        const card = select.closest('.chess-upload-card');
        const up = state.pending.uploads.find((u) => u.id === card.dataset.upload);
        if (!up) return;

        if (up.code && state.pending.pieces[up.code] === up.url) delete state.pending.pieces[up.code];
        up.code = select.value;
        if (up.code) state.pending.pieces[up.code] = up.url;

        assignUploadCodes();
        renderUploads();
        renderSlots();
    }

    function onUploadListClick(e) {
        const btn = e.target.closest('[data-remove-upload]');
        if (!btn || !state.pending) return;
        const id = btn.dataset.removeUpload;
        const up = state.pending.uploads.find((u) => u.id === id);
        if (up && up.code && state.pending.pieces[up.code] === up.url) delete state.pending.pieces[up.code];
        state.pending.uploads = state.pending.uploads.filter((u) => u.id !== id);
        assignUploadCodes();
        renderUploads();
        renderSlots();
    }

    /* ------------------------- Slots de las 12 piezas ------------------------ */

    function renderSlots() {
        if (!state.pending) return;
        dom.slots.innerHTML = CODES.map((code) => {
            const url = state.pending.pieces[code];
            const isWhite = code[0] === 'w';
            return '' +
                '<div class="chess-slot-card' + (url ? ' filled' : ' empty') + '" data-slot="' + code + '">' +
                    '<div class="chess-slot-preview">' +
                        (url
                            ? '<img src="' + optimize(url, 140) + '" alt="' + LABELS[code] + '" loading="lazy">'
                            : '<span class="' + (isWhite ? 'white-glyph' : 'black-glyph') + '">' + GLYPH[code] + '</span>') +
                    '</div>' +
                    '<span class="chess-slot-label">' + LABELS[code] + '</span>' +
                    '<div class="chess-slot-actions">' +
                        '<button type="button" class="chess-admin-btn tiny" data-pick-slot="' + code + '"><i class="fas fa-upload"></i> ' + (url ? 'Cambiar' : 'Subir') + '</button>' +
                        (url ? '<button type="button" class="chess-admin-btn tiny danger" data-clear-slot="' + code + '" title="Quitar"><i class="fas fa-xmark"></i></button>' : '') +
                    '</div>' +
                    '<input type="file" accept="image/png,image/webp" data-slot-input="' + code + '" hidden>' +
                '</div>';
        }).join('');
    }

    function onSlotClick(e) {
        if (!state.pending) return;
        const pick = e.target.closest('[data-pick-slot]');
        if (pick) {
            const code = pick.dataset.pickSlot;
            const input = dom.slots.querySelector('input[data-slot-input="' + code + '"]');
            if (input) input.click();
            return;
        }
        const clear = e.target.closest('[data-clear-slot]');
        if (clear) {
            const code = clear.dataset.clearSlot;
            delete state.pending.pieces[code];
            renderSlots();
        }
    }

    async function onSlotFileChange(e) {
        const input = e.target.closest('input[data-slot-input]');
        if (!input || !state.pending) return;
        const code = input.dataset.slotInput;
        const file = (input.files || [])[0];
        input.value = '';
        if (!file) return;
        if (!/^image\/(png|webp)$/i.test(file.type || '')) {
            Swal.fire('Formato no válido', 'Usa PNG o WebP con fondo transparente, 512×512 px.', 'warning');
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
                state.pending.pieces[code] = url;
                renderSlots();
            }
            Swal.close();
        } catch (err) {
            Swal.fire('Error', 'No se pudo subir la imagen: ' + err.message, 'error');
        }
    }

    /* ------------------------------- Utilidades ----------------------------- */

    function detectPieceCode(filename) {
        const clean = String(filename || '')
            .replace(/\.[^/.]+$/, '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, ' ')
            .trim();
        const tokens = clean.split(/\s+/).filter(Boolean);

        const direct = tokens.find((t) => /^[wb][kqrbnp]$/.test(t));
        if (direct) return direct;

        const isBlack = tokens.some((t) => ['black', 'negro', 'negra', 'b'].includes(t));
        const isWhite = tokens.some((t) => ['white', 'blanco', 'blanca', 'w'].includes(t));
        const color = isBlack && !isWhite ? 'b' : 'w';

        let type = '';
        if (tokens.some((t) => ['king', 'rey'].includes(t))) type = 'K';
        else if (tokens.some((t) => ['queen', 'dama', 'reina'].includes(t))) type = 'Q';
        else if (tokens.some((t) => ['rook', 'torre'].includes(t))) type = 'R';
        else if (tokens.some((t) => ['bishop', 'alfil'].includes(t))) type = 'B';
        else if (tokens.some((t) => ['knight', 'caballo', 'horse'].includes(t))) type = 'N';
        else if (tokens.some((t) => ['pawn', 'peon'].includes(t))) type = 'P';

        return type ? color + type : '';
    }

    function normalizePieces(raw) {
        let value = raw;
        if (typeof value === 'string') {
            try { value = JSON.parse(value); } catch (_) { value = {}; }
        }
        if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
        const out = {};
        CODES.forEach((code) => {
            if (value[code] && typeof value[code] === 'string') out[code] = value[code];
        });
        return out;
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

let currentAlbumId = null;
let currentPageId = null;
let currentSlotIndex = null;
let currentUser = null;
let localAlbumSlots = [];
let albumSlotsToDelete = [];
let currentSlotId = null;
let originalSlotImage = '';
let originalSlotExtraImages = [];
let originalAlbumCover = '';
let originalAlbumBack = '';
let localVikingData = [];
let editingType = 'slot';
let currentSlotExtraImages = [];

function getActiveScrollContainer() {
    const activeView = $('.admin-section.active')[0];
    if (activeView) return activeView;
    return window;
}

function captureScroll() {
    const container = getActiveScrollContainer();
    return container === window ? window.scrollY : container.scrollTop;
}

function restoreScroll(pos) {
    const container = getActiveScrollContainer();
    if (container === window) {
        window.scrollTo(0, pos);
    } else {
        container.scrollTop = pos;
    }
}

window.shareQR = null;

window.openShareModal = function(title, type, id, extraId) {
    const baseUrl = window.location.origin + '/public.html';
    const identifier = currentUser.is_store && currentUser.store_name ? currentUser.store_name : currentUser.username;

    let shareUrl = `${baseUrl}?id=${encodeURIComponent(identifier)}&view=${type}`;
    if (id !== null && id !== undefined) {
        const paramName = type === 'binders' || type === 'albums' ? 'binderId' : 'deckId';
        shareUrl += `&${paramName}=${id}`;
    }

    $('#share-modal-title').text(`Compartir ${title}`);
    $('#share-link-input').val(shareUrl);
    $('#share-overlay').addClass('active');

    if (window.botInstance) {
        const shareMsg = `¡Genial! Comparte este link con quien quieras para mostrarle "${title}". También puedes usar el código QR para que lo escaneen directamente.`;
        window.botInstance.say(shareMsg, { duration: 10 });
    }

    $('#share-qr-code').empty();
    window.shareQR = new QRCode(document.getElementById("share-qr-code"), {
        text: shareUrl,
        width: 200,
        height: 200,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
    });

    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedText = encodeURIComponent(`¡Mira esto en VikingTCG: ${title}!`);

    $('#share-wa').off('click').on('click', () => window.open(`https://wa.me/?text=${encodedText}%20${encodedUrl}`, '_blank'));
    $('#share-tg').off('click').on('click', () => window.open(`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`, '_blank'));
    $('#share-fb').off('click').on('click', () => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, '_blank'));
    $('#share-ms').off('click').on('click', () => window.open(`fb-messenger://share/?link=${encodedUrl}`, '_blank'));
};

function renderExtraImagesPreview() {
    const $preview = $('#slot-extra-images-preview').empty();
    if (!currentSlotExtraImages || currentSlotExtraImages.length === 0) return;

    currentSlotExtraImages.forEach((imgUrl, idx) => {
        const $thumb = $(`
            <div style="position: relative; width: 70px; height: 95px; border-radius: 8px; overflow: hidden; border: 1px solid rgba(255,255,255,0.2); background: #000;">
                <img src="${imgUrl}" style="width: 100%; height: 100%; object-fit: cover;">
                <button type="button" class="btn-delete-extra-img" data-index="${idx}" style="position: absolute; top: 3px; right: 3px; background: rgba(255,71,87,0.9); color: #fff; border: none; border-radius: 50%; width: 20px; height: 20px; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 10px;">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `);
        $thumb.find('.btn-delete-extra-img').click(function(e) {
            e.stopPropagation();
            const removeIdx = $(this).data('index');
            const removed = currentSlotExtraImages.splice(removeIdx, 1)[0];
            if (removed) {
                if (currentSlotId) {
                    MediaUpload.trackPending(removed, { table: 'binder_card_slots', id: currentSlotId });
                } else {
                    MediaUpload.deleteImage(removed);
                }
            }
            renderExtraImagesPreview();
        });
        $preview.append($thumb);
    });
}

async function handleFilesUpload(files) {
    if (!files || files.length === 0) return;
    Swal.fire({ title: 'Subiendo imágenes...', allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });

    try {
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            if (!file.type.startsWith('image/')) continue;
            const uploadedUrl = await MediaUpload.uploadImage(file);
            if (uploadedUrl) {
                currentSlotExtraImages.push(uploadedUrl);
            }
        }
        renderExtraImagesPreview();
        Swal.close();
    } catch (err) {
        Swal.fire('Error', 'No se pudieron subir las imágenes: ' + (err.message || ''), 'error');
    }
}

$(document).ready(async function() {
    await checkSession();
    initTheme();

    $("#btn-login").click(function(e) { e.preventDefault(); handleLogin(); });
    $(document).on("click", "#btn-back-to-web", function(e) { e.preventDefault(); window.location.href = "admin.html"; });

    // Drag and Drop & File Upload handlers for Extra Images
    $(document).on('click', '#slot-dropzone', function() { $('#slot-file-input').click(); });
    $(document).on('change', '#slot-file-input', function() {
        handleFilesUpload(this.files);
        $(this).val('');
    });
    $(document).on('dragover dragenter', '#slot-dropzone', function(e) {
        e.preventDefault(); e.stopPropagation();
        $(this).css('border-color', '#00ff88');
    });
    $(document).on('dragleave drop', '#slot-dropzone', function(e) {
        e.preventDefault(); e.stopPropagation();
        $(this).css('border-color', 'rgba(0, 210, 255, 0.4)');
    });
    $(document).on('drop', '#slot-dropzone', function(e) {
        const files = e.originalEvent.dataTransfer ? e.originalEvent.dataTransfer.files : null;
        if (files && files.length > 0) {
            handleFilesUpload(files);
        }
    });

    $(document).on('click', '#btn-create-album', async function(e) {
        e.preventDefault();
        if (!currentUser) return;

        const { count } = await _supabase.from('binders').select('*', { count: 'exact', head: true }).eq('user_id', currentUser.id);
        if (count >= (currentUser.max_albums || 10)) {
            Swal.fire('Límite alcanzado', `Tu plan actual permite un máximo de ${currentUser.max_albums || 10} álbumes.`, 'warning');
            return;
        }

        const { data, error } = await _supabase.from('binders').insert([{ title: 'Nuevo Álbum', user_id: currentUser.id, is_public: true }]).select();
        if (error) Swal.fire('Error', 'No se pudo crear el álbum', 'error');
        else loadAlbums();
    });

    $(document).on('click', '#btn-save-album-meta', async function(e) {
        e.preventDefault();
        Swal.fire({ title: 'Guardando...', allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });

        const title = $('#input-album-title').val();
        const cover = $('#input-album-cover').val();
        const back = $('#input-album-back').val();
        const is_public = $('#input-album-public').is(':checked');
        const grid_layout = $('#input-album-grid-layout').val() || '3x3';

        let updateData = { title, cover_image_url: cover, back_image_url: back, cover_color: '#1a1a1a', back_color: '#1a1a1a', is_public, grid_layout };

        try {
            let { error: albumErr } = await _supabase.from('binders').update(updateData).eq('id', currentAlbumId);
            if (albumErr) throw albumErr;

            if (localAlbumSlots.length > 0) {
                let slotsToUpsert = localAlbumSlots.map(s => { const { id, obtained, created_at, ...rest } = s; return rest; });
                let { error: slotErr } = await _supabase.from('binder_card_slots').upsert(slotsToUpsert, { onConflict: 'page_id,slot_index' });
                if (slotErr && slotErr.message && (slotErr.message.includes('column') || slotErr.message.includes('schema cache'))) {
                    // Stripping optional columns that might not exist in Supabase schema
                    const optionalCols = ['quantity', 'language', 'edition', 'cost_price', 'description', 'extra_images'];
                    let fallbackSlots = slotsToUpsert.map(s => {
                        const copy = { ...s };
                        optionalCols.forEach(col => {
                            if (slotErr.message.includes(`'${col}'`) || slotErr.message.includes(col)) {
                                delete copy[col];
                            }
                        });
                        return copy;
                    });
                    const retry = await _supabase.from('binder_card_slots').upsert(fallbackSlots, { onConflict: 'page_id,slot_index' });
                    if (retry.error) {
                        // Extreme fallback: keep only guaranteed base columns
                        fallbackSlots = slotsToUpsert.map(s => ({
                            page_id: s.page_id,
                            slot_index: s.slot_index,
                            image_url: s.image_url,
                            name: s.name,
                            rarity: s.rarity,
                            expansion: s.expansion,
                            condition: s.condition,
                            price: s.price
                        }));
                        await _supabase.from('binder_card_slots').upsert(fallbackSlots, { onConflict: 'page_id,slot_index' });
                    }
                }
            }

            if (originalAlbumCover && originalAlbumCover !== cover) {
                MediaUpload.deleteImage(originalAlbumCover, { table: 'binders', id: currentAlbumId });
            }
            if (originalAlbumBack && originalAlbumBack !== back) {
                MediaUpload.deleteImage(originalAlbumBack, { table: 'binders', id: currentAlbumId });
            }
            originalAlbumCover = cover || '';
            originalAlbumBack = back || '';

            Swal.fire({ title: '¡Guardado!', icon: 'success', timer: 1500, showConfirmButton: false });
            localAlbumSlots = []; albumSlotsToDelete = [];
            loadAlbums();
            showView('dashboard');
        } catch (err) {
            Swal.fire('Error', 'No se pudieron guardar los cambios: ' + (err.message || ''), 'error');
        }
    });

    $(document).on('click', '#btn-add-page, #btn-add-page-bottom', async function(e) {
        e.preventDefault();
        const { count } = await _supabase.from('binder_pages').select('*', { count: 'exact', head: true }).eq('binder_id', currentAlbumId);
        if (count >= (currentUser.max_pages || 30)) {
            Swal.fire('Límite alcanzado', `Máximo ${currentUser.max_pages || 30} páginas.`, 'warning');
            return;
        }
        await _supabase.from('binder_pages').insert([{ binder_id: currentAlbumId, page_index: count }]);
        loadAlbumPages(currentAlbumId, false);
    });

    // Live update image thumbnail preview box
    $(document).on('input change', '#slot-image-url', function() {
        const url = $(this).val().trim();
        if (url) {
            $('#slot-preview-img').attr('src', url).show();
            $('#slot-preview-placeholder').hide();
        } else {
            $('#slot-preview-img').attr('src', '').hide();
            $('#slot-preview-placeholder').show();
        }
    });

    $(document).on('click', '#btn-save-slot', async function(e) {
        e.preventDefault();
        const imageUrl = $('#slot-image-url').val();
        if (!imageUrl) { Swal.fire('Error', 'URL de la imagen requerida', 'warning'); return; }

        Swal.fire({ title: 'Guardando carta...', allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });

        const cardData = {
            page_id: currentPageId,
            slot_index: currentSlotIndex,
            image_url: imageUrl,
            name: $('#slot-name').val() || '',
            rarity: $('#slot-rarity').val() || '',
            expansion: $('#slot-expansion').val() || '',
            condition: $('#slot-condition').val() || 'M',
            price: $('#slot-price').val() || '',
            cost_price: $('#slot-cost-price').val() || '',
            quantity: parseInt($('#slot-quantity').val(), 10) >= 0 ? parseInt($('#slot-quantity').val(), 10) : 1,
            language: $('#slot-language').val() || '',
            edition: $('#slot-edition').val() || '',
            description: $('#slot-description').val() || '',
            extra_images: currentSlotExtraImages || [],
            obtained: true
        };

        try {
            let { data, error } = await _supabase
                .from('binder_card_slots')
                .upsert([cardData], { onConflict: 'page_id,slot_index' })
                .select();

            // Intelligent schema-aware fallback: if any column is missing in schema cache, remove and retry
            if (error && error.message && (error.message.includes('column') || error.message.includes('schema cache'))) {
                const fallbackData = { ...cardData };
                const optionalCols = ['quantity', 'language', 'edition', 'cost_price', 'description', 'extra_images'];
                optionalCols.forEach(col => {
                    if (error.message.includes(`'${col}'`) || error.message.includes(col)) {
                        delete fallbackData[col];
                    }
                });

                let retry = await _supabase
                    .from('binder_card_slots')
                    .upsert([fallbackData], { onConflict: 'page_id,slot_index' })
                    .select();

                if (retry.error && retry.error.message && (retry.error.message.includes('column') || retry.error.message.includes('schema cache'))) {
                    // If multiple optional columns are missing, strip all non-core columns
                    const coreOnlyData = {
                        page_id: currentPageId,
                        slot_index: currentSlotIndex,
                        image_url: imageUrl,
                        name: $('#slot-name').val() || '',
                        rarity: $('#slot-rarity').val() || '',
                        expansion: $('#slot-expansion').val() || '',
                        condition: $('#slot-condition').val() || 'M',
                        price: $('#slot-price').val() || '',
                        obtained: true
                    };
                    retry = await _supabase
                        .from('binder_card_slots')
                        .upsert([coreOnlyData], { onConflict: 'page_id,slot_index' })
                        .select();
                }

                error = retry.error;
                data = retry.data;
            }

            if (error) throw error;

            const savedSlot = (data && data.length > 0) ? data[0] : cardData;
            const savedSlotId = savedSlot.id || currentSlotId;
            const removedImages = originalSlotExtraImages.filter(u => !currentSlotExtraImages.includes(u));
            if (originalSlotImage && originalSlotImage !== imageUrl) removedImages.push(originalSlotImage);
            if (removedImages.length) {
                MediaUpload.deleteImages(removedImages, { table: 'binder_card_slots', id: savedSlotId });
            }
            MediaUpload.discardPending();
            currentSlotId = savedSlotId;
            originalSlotImage = imageUrl;
            originalSlotExtraImages = currentSlotExtraImages.slice();

            const existingIdx = localAlbumSlots.findIndex(s => s.page_id === currentPageId && s.slot_index === currentSlotIndex);
            if (existingIdx !== -1) localAlbumSlots[existingIdx] = { ...localAlbumSlots[existingIdx], ...savedSlot };
            else localAlbumSlots.push(savedSlot);

            Swal.fire({ title: '¡Carta Guardada!', icon: 'success', timer: 1200, showConfirmButton: false });
            $('#slot-modal').removeClass('active');
            loadAlbumPages(currentAlbumId, false);
        } catch (err) {
            Swal.fire('Error', 'No se pudo guardar la carta: ' + (err.message || ''), 'error');
        }
    });

    $(document).on('click', '#btn-delete-slot', async function(e) {
        e.preventDefault();
        const res = await Swal.fire({
            title: '¿Vaciar Slot?',
            text: 'Esta carta será eliminada del álbum.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, vaciar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#ff4757'
        });

        if (res.isConfirmed) {
            Swal.fire({ title: 'Eliminando carta...', allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });
            try {
                const slot = localAlbumSlots.find(s => s.page_id === currentPageId && s.slot_index === currentSlotIndex);
                if (slot) {
                    await MediaUpload.deleteImages([slot.image_url, slot.extra_images], { table: 'binder_card_slots', id: slot.id });
                }
                const { error } = await _supabase
                    .from('binder_card_slots')
                    .delete()
                    .eq('page_id', currentPageId)
                    .eq('slot_index', currentSlotIndex);

                if (error) throw error;

                localAlbumSlots = localAlbumSlots.filter(s => !(s.page_id === currentPageId && s.slot_index === currentSlotIndex));

                Swal.fire({ title: 'Slot Vaciado', icon: 'success', timer: 1200, showConfirmButton: false });
                $('#slot-modal').removeClass('active');
                loadAlbumPages(currentAlbumId, false);
            } catch (err) {
                Swal.fire('Error', 'No se pudo vaciar el slot: ' + (err.message || ''), 'error');
            }
        }
    });

    // --- Drag and Drop Rearrangement of Cards between Slots ---
    let draggedSlotInfo = null;

    $(document).on('dragstart', '.binder-dnd-slot', function(e) {
        const pageId = $(this).data('page-id') || $(this).closest('.admin-page-item').data('id');
        const slotIdx = parseInt($(this).data('index'), 10);
        const slotData = localAlbumSlots.find(s => s.page_id === pageId && s.slot_index === slotIdx);

        if (!slotData || !slotData.image_url) {
            e.preventDefault();
            return false;
        }

        draggedSlotInfo = {
            pageId: pageId,
            slotIndex: slotIdx,
            slotData: slotData
        };

        $(this).addClass('slot-dragging');
        if (e.originalEvent && e.originalEvent.dataTransfer) {
            e.originalEvent.dataTransfer.effectAllowed = 'move';
            e.originalEvent.dataTransfer.setData('text/plain', JSON.stringify({ pageId, slotIdx }));
        }
    });

    $(document).on('dragend', '.binder-dnd-slot', function() {
        $('.binder-dnd-slot').removeClass('slot-dragging slot-drag-over');
        draggedSlotInfo = null;
    });

    $(document).on('dragover', '.binder-dnd-slot', function(e) {
        if (!draggedSlotInfo) return;
        e.preventDefault();
        if (e.originalEvent && e.originalEvent.dataTransfer) {
            e.originalEvent.dataTransfer.dropEffect = 'move';
        }
        $(this).addClass('slot-drag-over');
    });

    $(document).on('dragleave', '.binder-dnd-slot', function() {
        $(this).removeClass('slot-drag-over');
    });

    $(document).on('drop', '.binder-dnd-slot', async function(e) {
        if (!draggedSlotInfo) return;
        e.preventDefault();
        e.stopPropagation();
        $(this).removeClass('slot-drag-over');

        const targetPageId = $(this).data('page-id') || $(this).closest('.admin-page-item').data('id');
        const targetSlotIdx = parseInt($(this).data('index'), 10);

        const sourcePageId = draggedSlotInfo.pageId;
        const sourceSlotIdx = draggedSlotInfo.slotIndex;
        const sourceSlot = draggedSlotInfo.slotData;

        // Si es el mismo slot, no hacer nada
        if (sourcePageId === targetPageId && sourceSlotIdx === targetSlotIdx) {
            return;
        }

        const targetSlot = localAlbumSlots.find(s => s.page_id === targetPageId && s.slot_index === targetSlotIdx);

        try {
            // Actualizar localmente de inmediato para UX fluida
            if (targetSlot && targetSlot.image_url) {
                // Intercambio (Swap) entre dos cartas
                const tempPage = sourceSlot.page_id;
                const tempIndex = sourceSlot.slot_index;

                sourceSlot.page_id = targetSlot.page_id;
                sourceSlot.slot_index = targetSlot.slot_index;

                targetSlot.page_id = tempPage;
                targetSlot.slot_index = tempIndex;

                // Re-render local inmediatamente
                const { data: pages } = await _supabase
                    .from('binder_pages')
                    .select('*')
                    .eq('binder_id', currentAlbumId)
                    .order('page_index', { ascending: true });
                renderAlbumPagesLocal(pages || []);

                // Persistir intercambio en Supabase
                const updates = [
                    _supabase.from('binder_card_slots').update({
                        page_id: sourceSlot.page_id,
                        slot_index: sourceSlot.slot_index
                    }).eq('id', sourceSlot.id),
                    _supabase.from('binder_card_slots').update({
                        page_id: targetSlot.page_id,
                        slot_index: targetSlot.slot_index
                    }).eq('id', targetSlot.id)
                ];
                await Promise.all(updates);

            } else {
                // Mover a un slot vacío
                sourceSlot.page_id = targetPageId;
                sourceSlot.slot_index = targetSlotIdx;

                if (targetSlot) {
                    // Si existía un registro de slot vacío
                    targetSlot.slot_index = sourceSlotIdx;
                    targetSlot.page_id = sourcePageId;
                }

                // Re-render local inmediatamente
                const { data: pages } = await _supabase
                    .from('binder_pages')
                    .select('*')
                    .eq('binder_id', currentAlbumId)
                    .order('page_index', { ascending: true });
                renderAlbumPagesLocal(pages || []);

                // Persistir en Supabase
                await _supabase.from('binder_card_slots').update({
                    page_id: targetPageId,
                    slot_index: targetSlotIdx
                }).eq('id', sourceSlot.id);
            }

            const Toast = Swal.mixin({
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 1500,
                background: '#162035',
                color: '#fff'
            });
            Toast.fire({
                icon: 'success',
                title: 'Carta reacomodada'
            });

        } catch (err) {
            console.error("Error al reacomodar carta:", err);
            Swal.fire('Error', 'No se pudo guardar la nueva posición: ' + (err.message || ''), 'error');
            // Recargar datos originales en caso de error
            loadAlbumPages(currentAlbumId, true);
        }
    });

    $(document).on('click', '.card-slot', function(e) {
        if ($(e.target).closest('.btn-delete-card-top, .switch-searching').length) return;
        // Evitar abrir modal si el usuario estaba arrastrando
        if ($(this).hasClass('slot-dragging')) return;
        currentPageId = $(this).closest('.admin-page-item').data('id');
        currentSlotIndex = $(this).data('index');
        loadSlotData(currentPageId, currentSlotIndex);
    });

    $(document).on('click', '#btn-back-to-albums', function(e) { e.preventDefault(); showView('dashboard'); loadAlbums(); });

    async function redistributeLocalSlots(newLayout) {
        const { data: pages, error } = await _supabase
            .from('binder_pages')
            .select('*')
            .eq('binder_id', currentAlbumId)
            .order('page_index', { ascending: true });

        if (error || !pages || pages.length === 0) return;

        const pageMap = {};
        pages.forEach(p => pageMap[p.id] = p.page_index);

        let activeSlots = localAlbumSlots.filter(s => pageMap[s.page_id] !== undefined && s.image_url);
        activeSlots.sort((a, b) => {
            const pageDiff = pageMap[a.page_id] - pageMap[b.page_id];
            if (pageDiff !== 0) return pageDiff;
            return a.slot_index - b.slot_index;
        });

        let numSlots = 9;
        if (newLayout === '4x3') numSlots = 12;
        else if (newLayout === '4x4') numSlots = 16;
        else if (newLayout === '2x2') numSlots = 4;
        else if (newLayout === '1x1') numSlots = 1;

        const redistributed = [];
        let currentSlotCount = 0;

        for (const slot of activeSlots) {
            const pageIdx = Math.floor(currentSlotCount / numSlots);
            const slotIdx = currentSlotCount % numSlots;

            if (pageIdx < pages.length) {
                const targetPage = pages[pageIdx];
                const { id, page_id, slot_index, ...rest } = slot;
                redistributed.push({
                    ...rest,
                    page_id: targetPage.id,
                    slot_index: slotIdx
                });
                currentSlotCount++;
            }
        }

        localAlbumSlots = redistributed;
    }

    $(document).on('change', '#input-album-grid-layout', async function() {
        const newLayout = $(this).val();
        window.currentAlbumGridLayout = newLayout;

        Swal.fire({
            title: 'Acomodando cartas...',
            text: 'Reorganizando las cartas para el nuevo tamaño',
            allowOutsideClick: false,
            didOpen: () => { Swal.showLoading(); }
        });

        await redistributeLocalSlots(newLayout);

        Swal.close();
        loadAlbumPages(currentAlbumId, false);
    });

    // Live typing external card search with debounce
    let externalSearchTimeout = null;
    $(document).on('input', '#external-search-input', function() {
        clearTimeout(externalSearchTimeout);
        const query = $(this).val().trim();
        if (query.length < 2) {
            $('#external-search-results').empty();
            return;
        }
        externalSearchTimeout = setTimeout(() => {
            window.searchExternalCard('#external-search-input', '#external-search-results', (card) => {
                $('#slot-image-url').val(card.high_res || card.image).trigger('change');
                $('#slot-name').val(card.name);
                $('#slot-rarity').val(card.rarity || '');
                $('#slot-expansion').val(card.set || '');
                $('#slot-price').val(card.price || '');
            });
        }, 350);
    });

    $(document).on('click', '#btn-external-search', async function() {
        window.searchExternalCard('#external-search-input', '#external-search-results', (card) => {
            $('#slot-image-url').val(card.high_res || card.image).trigger('change');
            $('#slot-name').val(card.name);
            $('#slot-rarity').val(card.rarity || '');
            $('#slot-expansion').val(card.set || '');
            $('#slot-price').val(card.price || '');
        });
    });

    $(document).on('click', '.slot-tab-btn', function() {
        const tabId = $(this).data('tab');
        $('.slot-tab-btn').removeClass('active'); $(this).addClass('active');
        $('.slot-tab-content').removeClass('active').hide();
        $(`#${tabId}`).addClass('active').show();
    });

    $(document).on('click', '#close-slot-modal', function() { $('#slot-modal').removeClass('active'); MediaUpload.discardPending(); });

    $(document).on('click', '#btn-organize-albums', function(e) { e.preventDefault(); openOrganizeModal('binders'); });
    $(document).on('click', '#btn-finish-organize', function() { $('#organize-modal').removeClass('active'); });

    $(document).on('click', '#avatar-btn', function(e) { e.stopPropagation(); $('#user-dropdown').toggleClass('active'); });
    $(document).on('click', function(e) { if (!$(e.target).closest('.user-menu-container').length) $('#user-dropdown').removeClass('active'); });

    $(document).on('click', '.theme-btn, .theme-btn-small', function() { applyTheme($(this).data('theme')); });
});

async function checkSession() {
    const { data: { session } } = await _supabase.auth.getSession();
    if (session) {
        const { data: user } = await _supabase.from('usuarios').select('*').eq('id', session.user.id).single();
        if (user) { currentUser = user; showAuthenticatedContent(); }
        else showLoginView();
    } else showLoginView();
}

async function handleLogin() {
    const user = $('#login-username').val().trim();
    const pass = $('#login-password').val().trim();
    let email = user;
    if (!user.includes('@')) {
        // Igual que el resto de vistas: primero el correo real de la cuenta y,
        // si no existe, el pseudo-correo histórico.
        const { data: resolvedEmail } = await _supabase.rpc('get_login_email', { p_identifier: user });
        email = resolvedEmail || `${user}@vikingtcg.xyz`;
    }
    const { error } = await _supabase.auth.signInWithPassword({ email: email, password: pass });
    if (error) Swal.fire('Error', 'Credenciales incorrectas', 'error');
    else window.location.reload();
}

async function handleLogout() {
    await window.tcgSignOut();
    window.location.href = 'login.html';
}

function initTheme() { applyTheme(localStorage.getItem('tcg_theme') || 'theme-dark'); }
function applyTheme(theme) {
    $('body').removeClass('theme-light theme-medium theme-dark theme-purple').addClass(theme);
    localStorage.setItem('tcg_theme', theme);
    $('.theme-btn, .theme-btn-small').removeClass('active');
    $(`.theme-btn[data-theme="${theme}"], .theme-btn-small[data-theme="${theme}"]`).addClass('active');
}

async function showAuthenticatedContent() {
    $('body').addClass('public-body');
    $('#login-modal').removeClass('active');
    $('#authenticated-content').show();
    $('#top-panel').show();
    $('#dropdown-user-name').text(currentUser.username);
    showView('dashboard');
    loadAlbums();
    if (typeof initMichatbot === 'function') initMichatbot(true);
}

function showLoginView() { $('#login-modal').addClass('active'); $('#authenticated-content, #top-panel').hide(); }
function showView(view) { $('.admin-section').hide().removeClass('active'); $(`#view-${view}`).show().addClass('active'); if (window.botInstance) window.botInstance.setContext(view); }

async function loadAlbums() {
    const { data: albums } = await _supabase.from('binders').select('*').eq('user_id', currentUser.id).order('position', { ascending: true });
    const $list = $('#album-list').empty();
    if (!albums || albums.length === 0) { $list.html('<div class="empty">No tienes álbumes.</div>'); return; }
    albums.forEach(album => {
        const $card = $(`
            <div class="album-card album-item" data-id="${album.id}">
                <img src="${(window.optImg?window.optImg(album.cover_image_url, 400):album.cover_image_url) || 'https://via.placeholder.com/300x150'}">
                <h3>${album.title}</h3>
                <div style="display:flex; gap:10px; margin-top:10px;">
                    <button class="btn btn-edit-album" style="flex:1;">Editar</button>
                    <button class="btn btn-share-album">Compartir</button>
                    <button class="btn btn-danger btn-delete-album">Eliminar</button>
                </div>
            </div>
        `);
        $card.find('.btn-edit-album').click(() => editAlbum(album));
        $card.find('.btn-delete-album').click(() => deleteAlbum(album.id));
        $card.find('.btn-share-album').click(() => openShareModal(album.title, 'binders', album.id));
        $list.append($card);
    });
}

async function deleteAlbum(id) {
    const res = await Swal.fire({ title: '¿Eliminar?', icon: 'warning', showCancelButton: true });
    if (!res.isConfirmed) return;

    const { data: binder } = await _supabase.from('binders').select('*').eq('id', id).maybeSingle();
    if (binder) {
        await MediaUpload.deleteImages(
            [binder.cover_image_url, binder.back_image_url, binder.extra_images],
            { table: 'binders', id }
        );
    }

    const { data: pages } = await _supabase.from('binder_pages').select('id').eq('binder_id', id);
    const pageIds = (pages || []).map(p => p.id);
    if (pageIds.length) {
        const { data: slots } = await _supabase
            .from('binder_card_slots')
            .select('id, image_url, extra_images')
            .in('page_id', pageIds);
        for (const slot of (slots || [])) {
            await MediaUpload.deleteImages(
                [slot.image_url, slot.extra_images],
                { table: 'binder_card_slots', id: slot.id }
            );
        }
    }

    await _supabase.from('binders').delete().eq('id', id);
    loadAlbums();
}

async function editAlbum(album) {
    currentAlbumId = album.id;
    originalAlbumCover = album.cover_image_url || '';
    originalAlbumBack = album.back_image_url || '';
    $('#editor-title').text(`Editando: ${album.title}`);
    $('#input-album-title').val(album.title);
    $('#input-album-cover').val(album.cover_image_url || '');
    $('#input-album-back').val(album.back_image_url || '');

    const gridLayout = album.grid_layout || '3x3';
    $('#input-album-grid-layout').val(gridLayout);
    window.currentAlbumGridLayout = gridLayout;

    $('#input-album-public').prop('checked', album.is_public !== false);
    showView('editor');
    loadAlbumPages(album.id, true);
}

async function loadAlbumPages(albumId, fetchSlots = true) {
    const { data: pages } = await _supabase.from('binder_pages').select('*').eq('binder_id', albumId).order('page_index', { ascending: true });
    if (fetchSlots && pages) {
        const { data: slots } = await _supabase.from('binder_card_slots').select('*').in('page_id', pages.map(p => p.id));
        localAlbumSlots = slots || [];
    }
    renderAlbumPagesLocal(pages || []);
}

function renderAlbumPagesLocal(pages) {
    const $list = $('#page-list').empty();
    pages.forEach(page => {
        const $page = $(`
            <div class="admin-page-item" data-id="${page.id}">
                <h3>Página ${page.page_index + 1} <button class="btn btn-danger btn-sm btn-delete-page">Eliminar</button></h3>
                <div class="grid-container admin-grid-preview"></div>
            </div>
        `);
        $page.find('.btn-delete-page').click(() => deletePage(page.id));
        const $grid = $page.find('.grid-container');
        const gridLayout = window.currentAlbumGridLayout || '3x3';
        $grid.addClass('grid-layout-' + gridLayout);

        let numSlots = 9;
        if (gridLayout === '4x3') numSlots = 12;
        else if (gridLayout === '4x4') numSlots = 16;
        else if (gridLayout === '2x2') numSlots = 4;
        else if (gridLayout === '1x1') numSlots = 1;

        for (let i = 0; i < numSlots; i++) {
            const slot = localAlbumSlots.find(s => s.page_id === page.id && s.slot_index === i);
            const hasCard = !!(slot && slot.image_url);
            const $slot = $(`<div class="card-slot binder-dnd-slot" data-index="${i}" data-page-id="${page.id}" draggable="${hasCard ? 'true' : 'false'}"></div>`);
            if (hasCard) {
                let slotHtml = `<img src="${optImg(slot.image_url, 400)}" class="tcg-card" alt="${slot.name || 'Carta'}" draggable="false">`;
                if (slot.price) slotHtml += `<div style="position: absolute; top: 2px; right: 2px; background: rgba(0,255,136,0.9); color: #000; font-weight: 900; font-size: 10px; padding: 1px 4px; border-radius: 4px; z-index: 2;">$${slot.price}</div>`;
                $slot.html(slotHtml);
                $slot.attr('title', 'Arrastra para reacomodar en otro slot o intercambiar');
            } else {
                $slot.html('<div class="slot-empty-label" style="color: rgba(255,255,255,0.25); font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; text-align: center; display: flex; align-items: center; justify-content: center; height: 100%; width: 100%;">Vacío</div>');
            }
            $grid.append($slot);
        }
        $list.append($page);
    });
}

async function deletePage(id) {
    const res = await Swal.fire({ title: '¿Eliminar página?', text: 'Se eliminarán todas las cartas en esta página.', icon: 'warning', showCancelButton: true });
    if (res.isConfirmed) {
        Swal.fire({ title: 'Eliminando página...', allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });
        try {
            const { data: slots } = await _supabase
                .from('binder_card_slots')
                .select('id, image_url, extra_images')
                .eq('page_id', id);
            for (const slot of (slots || [])) {
                await MediaUpload.deleteImages(
                    [slot.image_url, slot.extra_images],
                    { table: 'binder_card_slots', id: slot.id }
                );
            }
            const { error } = await _supabase.from('binder_pages').delete().eq('id', id);
            if (error) throw error;
            localAlbumSlots = localAlbumSlots.filter(s => s.page_id !== id);
            Swal.close();
            loadAlbumPages(currentAlbumId, false);
        } catch (err) {
            Swal.fire('Error', 'No se pudo eliminar la página: ' + (err.message || ''), 'error');
        }
    }
}

async function loadSlotData(pageId, slotIndex) {
    const data = localAlbumSlots.find(s => s.page_id === pageId && s.slot_index === slotIndex);
    $('#slot-image-url, #slot-name, #slot-rarity, #slot-expansion, #slot-condition, #slot-price, #slot-cost-price, #slot-quantity, #slot-language, #slot-edition, #slot-description').val('');
    $('#slot-quantity').val(1);
    currentSlotExtraImages = [];
    currentSlotId = data && data.id ? data.id : null;
    originalSlotImage = data ? (data.image_url || '') : '';
    originalSlotExtraImages = [];

    if (data && data.image_url) {
        $('#slot-image-url').val(data.image_url || '').trigger('change');
        $('#slot-name').val(data.name || '');
        $('#slot-rarity').val(data.rarity || '');
        $('#slot-expansion').val(data.expansion || '');
        $('#slot-condition').val(data.condition || '');
        $('#slot-price').val(data.price || '');
        $('#slot-cost-price').val(data.cost_price || '');
        $('#slot-quantity').val(data.quantity !== undefined && data.quantity !== null ? data.quantity : 1);
        $('#slot-language').val(data.language || '');
        $('#slot-edition').val(data.edition || '');
        $('#slot-description').val(data.description || '');
        if (data.extra_images && Array.isArray(data.extra_images)) {
            currentSlotExtraImages = [...data.extra_images];
        }
        originalSlotExtraImages = currentSlotExtraImages.slice();
        $('#btn-delete-slot').show();
    } else {
        $('#slot-image-url').trigger('change');
        $('#btn-delete-slot').hide();
    }
    $('.slot-tab-btn[data-tab="slot-tab-info"]').click();
    renderExtraImagesPreview();
    $('#slot-modal').addClass('active');
}

async function openOrganizeModal(type) {
    const $grid = $('#organize-grid').empty();
    $('#organize-modal').addClass('active');
    const { data: items } = await _supabase.from('binders').select('id, title, cover_image_url').eq('user_id', currentUser.id).order('position', { ascending: true });
    if (!items) return;
    items.forEach(item => {
        $grid.append(`<div class="organize-item" data-id="${item.id}"><img src="${optImg(item.cover_image_url || '', 400)}"><span>${item.title}</span></div>`);
    });
    if (window.Sortable) {
        Sortable.create($grid[0], { animation: 150, onEnd: async () => {
            const ids = []; $grid.find('.organize-item').each(function() { ids.push($(this).data('id')); });
            const promises = ids.map((id, index) => _supabase.from('binders').update({ position: index }).eq('id', id));
            await Promise.all(promises);
            loadAlbums();
        }});
    }
}

// ====================================================================
// VISTAS: INVERSIONES (STOCK DE BINDERS) Y REPORTES DE VENTAS
// ====================================================================

let allUserBinderSlots = [];
let allUserBinders = [];
let allUserBinderPages = [];
let invBinderFilter = '';
let pendingInvChanges = {};

function invEsc(value) {
    return String(value === undefined || value === null ? '' : value)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function slotQty(slot) {
    const raw = slot.quantity;
    const qty = (raw !== undefined && raw !== null && raw !== '') ? parseInt(raw, 10) : 1;
    return isNaN(qty) ? 0 : Math.max(0, qty);
}

function slotMetrics(slot) {
    const qty = slotQty(slot);
    const costUnit = parseFloat(slot.cost_price || 0) || 0;
    const saleUnit = parseFloat(slot.price || 0) || 0;
    return {
        qty,
        costUnit,
        saleUnit,
        costTotal: costUnit * qty,
        saleTotal: saleUnit * qty,
        profit: (saleUnit - costUnit) * qty
    };
}

function invMoney(value) {
    return (value < 0 ? '-$' : '$') + Math.abs(value).toFixed(2);
}

$(document).on('click', '#btn-nav-inversiones', function(e) {
    e.preventDefault();
    showView('inversiones');
    loadInversionesStockTable();
});

$(document).on('click', '#btn-nav-reportes', function(e) {
    e.preventDefault();
    showView('reportes');
    loadReportesVentasTable();
});

$(document).on('click', '.btn-back-to-binders-view', function(e) {
    e.preventDefault();
    showView('dashboard');
    loadAlbums();
});

$(document).on('click', '#btn-refresh-reportes', function(e) {
    e.preventDefault();
    loadReportesVentasTable();
});

// Cargar tabla completa de Inversiones / Stock de todas las cartas de binders
async function loadInversionesStockTable() {
    const $tbody = $('#inversiones-table-body');
    const emptyRow = msg => `<tr><td colspan="12" style="text-align: center; padding: 30px; color: #94a3b8;">${msg}</td></tr>`;
    $tbody.html(emptyRow('<i class="fas fa-spinner fa-spin"></i> Cargando inventario de cartas...'));
    $('#inv-table-totals').empty().hide();
    pendingInvChanges = {};

    try {
        if (!currentUser || !currentUser.id) return;

        // 1. Obtener todos los binders del usuario
        const { data: binders } = await _supabase
            .from('binders')
            .select('id, title')
            .eq('user_id', currentUser.id);

        if (!binders || binders.length === 0) {
            allUserBinders = [];
            allUserBinderSlots = [];
            renderInvBinderFilter();
            $('#inv-binders-breakdown').empty();
            $tbody.html(emptyRow('No tienes binders creados todavía.'));
            return;
        }

        allUserBinders = binders;

        const binderMap = {};
        binders.forEach(b => { binderMap[b.id] = b.title; });

        // 2. Obtener páginas de esos binders
        const { data: pages } = await _supabase
            .from('binder_pages')
            .select('id, binder_id, page_index')
            .in('binder_id', binders.map(b => b.id))
            .order('page_index', { ascending: true });

        allUserBinderPages = pages || [];
        if (!pages || pages.length === 0) {
            allUserBinderSlots = [];
            renderInvBinderFilter();
            $('#inv-binders-breakdown').empty();
            $tbody.html(emptyRow('No hay páginas ni cartas registradas en tus binders.'));
            return;
        }

        const pageInfoMap = {};
        pages.forEach(p => {
            pageInfoMap[p.id] = {
                binder_id: p.binder_id,
                binder_title: binderMap[p.binder_id] || 'Binder',
                page_index: p.page_index
            };
        });

        // 3. Obtener slots con cartas
        const { data: slots, error } = await _supabase
            .from('binder_card_slots')
            .select('*')
            .in('page_id', pages.map(p => p.id))
            .not('image_url', 'is', null);

        if (error) throw error;

        allUserBinderSlots = (slots || []).map(s => {
            const pInfo = pageInfoMap[s.page_id] || {};
            return {
                ...s,
                binder_id: pInfo.binder_id,
                binder_title: pInfo.binder_title || 'Binder',
                page_index: pInfo.page_index !== undefined ? pInfo.page_index : 0
            };
        });

        renderInvBinderFilter();
        renderInversionesSummary(binders, pages, allUserBinderSlots);
        applyInvFilters();

    } catch (err) {
        console.error("Error al cargar inversiones:", err);
        $tbody.html(emptyRow(`<span style="color: #ff4757;">Error al cargar inventario: ${invEsc(err.message || '')}</span>`));
    }
}

function renderInvBinderFilter() {
    const $select = $('#inv-binder-filter');
    const previous = invBinderFilter;
    $select.html('<option value="">Todos los binders</option>');
    allUserBinders.forEach(b => {
        $select.append(`<option value="${invEsc(b.id)}">${invEsc(b.title || 'Binder')}</option>`);
    });
    const stillExists = allUserBinders.some(b => String(b.id) === String(previous));
    invBinderFilter = stillExists ? previous : '';
    $select.val(invBinderFilter);
}

function getFilteredInvSlots() {
    const term = ($('#inv-table-search').val() || '').toLowerCase().trim();
    return allUserBinderSlots.filter(s => {
        if (invBinderFilter && String(s.binder_id) !== String(invBinderFilter)) return false;
        if (!term) return true;
        return (s.name && s.name.toLowerCase().includes(term)) ||
            (s.binder_title && s.binder_title.toLowerCase().includes(term)) ||
            (s.expansion && s.expansion.toLowerCase().includes(term)) ||
            (s.rarity && s.rarity.toLowerCase().includes(term));
    });
}

function applyInvFilters() {
    $('.inv-binder-card').each(function() {
        const id = $(this).data('binder-id');
        $(this).toggleClass('inv-binder-active', !!invBinderFilter && String(id) === String(invBinderFilter));
    });
    $('#inv-binder-filter').val(invBinderFilter);
    renderInversionesTable(getFilteredInvSlots());
}


function renderInversionesSummary(binders, pages, slots) {
    const $container = $('#inv-binders-breakdown').empty();
    if (!binders || binders.length === 0) return;

    let overallGrandTotalSale = 0;
    let overallGrandTotalCost = 0;
    let overallTotalCards = 0;

    binders.forEach(b => {
        const binderPages = pages.filter(p => p.binder_id === b.id);
        const binderSlots = slots.filter(s => s.binder_id === b.id);

        let binderTotalSale = 0;
        let binderTotalCost = 0;
        let binderTotalCards = 0;

        const pageRowsHtml = binderPages.map(page => {
            const pageSlots = binderSlots.filter(s => s.page_id === page.id);
            let pageSale = 0;
            let pageCost = 0;
            let pageCards = 0;

            pageSlots.forEach(s => {
                const m = slotMetrics(s);
                pageSale += m.saleTotal;
                pageCost += m.costTotal;
                pageCards += m.qty;
            });

            binderTotalSale += pageSale;
            binderTotalCost += pageCost;
            binderTotalCards += pageCards;

            return `
                <tr style="border-bottom: 1px solid rgba(255,255,255,0.05); font-size: 0.82rem;">
                    <td style="padding: 8px 10px; color: #cbd5e1; font-weight: 600;">Hoja ${page.page_index + 1}</td>
                    <td style="padding: 8px 10px; text-align: center; color: #94a3b8;">${pageCards} cartas</td>
                    <td style="padding: 8px 10px; text-align: right; color: #f59e0b; font-weight: 700;">$${pageCost.toFixed(2)}</td>
                    <td style="padding: 8px 10px; text-align: right; color: #00ff88; font-weight: 800;">$${pageSale.toFixed(2)}</td>
                </tr>
            `;
        }).join('');

        overallGrandTotalSale += binderTotalSale;
        overallGrandTotalCost += binderTotalCost;
        overallTotalCards += binderTotalCards;

        const binderProfit = binderTotalSale - binderTotalCost;
        const isActive = !!invBinderFilter && String(invBinderFilter) === String(b.id);

        const $binderCard = $(`
            <div class="inv-binder-card${isActive ? ' inv-binder-active' : ''}" data-binder-id="${invEsc(b.id)}" title="Ver solo las cartas de este binder" style="background: rgba(15, 23, 42, 0.9); border: 1px solid rgba(168, 85, 247, 0.3); border-radius: 14px; padding: 18px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between;">
                <div>
                    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 10px; margin-bottom: 12px;">
                        <h3 style="margin: 0; font-size: 1.1rem; font-weight: 800; color: #ffffff !important;">${invEsc(b.title || 'Binder')}</h3>
                        <span style="background: rgba(168, 85, 247, 0.2); color: #c084fc; border: 1px solid #a855f7; padding: 3px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 800;">
                            ${binderPages.length} Hoja${binderPages.length !== 1 ? 's' : ''}
                        </span>
                    </div>

                    <div class="inv-pages-scroll">
                        <table style="width: 100%; border-collapse: collapse;">
                            <thead>
                                <tr style="color: #94a3b8; font-size: 0.75rem; text-transform: uppercase;">
                                    <th style="text-align: left; padding: 4px 10px;">Hoja</th>
                                    <th style="text-align: center; padding: 4px 10px;">Cartas</th>
                                    <th style="text-align: right; padding: 4px 10px;">Inversión</th>
                                    <th style="text-align: right; padding: 4px 10px;">Venta</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${pageRowsHtml || '<tr><td colspan="4" style="text-align: center; color: #64748b; padding: 10px;">Sin hojas</td></tr>'}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div class="inv-binder-totals">
                    <div class="inv-binder-total-item">
                        <span class="inv-binder-total-label">Valor total</span>
                        <span class="inv-binder-total-value inv-sale">$${binderTotalSale.toFixed(2)}</span>
                    </div>
                    <div class="inv-binder-total-item">
                        <span class="inv-binder-total-label">Inversión</span>
                        <span class="inv-binder-total-value inv-cost">$${binderTotalCost.toFixed(2)}</span>
                    </div>
                    <div class="inv-binder-total-item">
                        <span class="inv-binder-total-label">Ganancia</span>
                        <span class="inv-binder-total-value inv-profit${binderProfit < 0 ? ' negative' : ''}">${invMoney(binderProfit)}</span>
                    </div>
                </div>
            </div>
        `);
        $container.append($binderCard);
    });

    // Tarjeta destacada de Gran Total de todos los Binders
    const overallProfit = overallGrandTotalSale - overallGrandTotalCost;
    const $grandTotalCard = $(`
        <div class="inv-grand-total" style="grid-column: 1 / -1; background: linear-gradient(135deg, rgba(88, 28, 135, 0.4), rgba(15, 23, 42, 0.9)); border: 1px solid #a855f7; border-radius: 14px; padding: 18px 25px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 15px; box-sizing: border-box; min-width: 0;">
            <div style="min-width: 0;">
                <div style="font-size: 0.82rem; text-transform: uppercase; letter-spacing: 0.5px; color: #c084fc; font-weight: 800;">Gran Total de Todos los Binders Creados</div>
                <div style="font-size: 1.1rem; color: #ffffff; font-weight: 700; margin-top: 2px;">${binders.length} Binders &bull; ${overallTotalCards} Cartas en Stock</div>
            </div>
            <div class="inv-grand-total-metrics" style="display: flex; gap: 25px; align-items: center; flex-wrap: wrap;">
                <div style="text-align: right;">
                    <div style="font-size: 0.75rem; color: #f59e0b; font-weight: 700; text-transform: uppercase;">Inversión Total</div>
                    <div style="font-size: 1.25rem; font-weight: 900; color: #f59e0b;">$${overallGrandTotalCost.toFixed(2)}</div>
                </div>
                <div style="text-align: right;">
                    <div style="font-size: 0.75rem; color: #00ff88; font-weight: 700; text-transform: uppercase;">Valor Total en Venta</div>
                    <div style="font-size: 1.5rem; font-weight: 900; color: #00ff88;">$${overallGrandTotalSale.toFixed(2)}</div>
                </div>
                <div style="text-align: right;">
                    <div style="font-size: 0.75rem; color: #00d2ff; font-weight: 700; text-transform: uppercase;">Ganancia Total</div>
                    <div style="font-size: 1.5rem; font-weight: 900; color: ${overallProfit < 0 ? '#ff4757' : '#00d2ff'};">${invMoney(overallProfit)}</div>
                </div>
            </div>
        </div>
    `);
    $container.prepend($grandTotalCard);
}


function renderInversionesTable(slots) {
    const $tbody = $('#inversiones-table-body').empty();
    $('#inv-table-totals').empty().hide();

    if (!slots || slots.length === 0) {
        $tbody.html('<tr><td colspan="12" style="text-align: center; padding: 30px; color: #94a3b8;">No se encontraron cartas en tus binders.</td></tr>');
        return;
    }

    let totalQty = 0;
    let totalCost = 0;
    let totalSale = 0;
    let totalProfit = 0;

    slots.forEach(slot => {
        const m = slotMetrics(slot);
        const isSoldOut = m.qty <= 0;

        totalQty += m.qty;
        totalCost += m.costTotal;
        totalSale += m.saleTotal;
        totalProfit += m.profit;

        const profitColor = m.profit < 0 ? '#ff4757' : '#00d2ff';

        const $row = $(`
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.06); transition: background 0.2s;" data-slot-id="${invEsc(slot.id)}">
                <td style="padding: 10px; text-align: center;">
                    <img src="${optImg(invEsc(slot.image_url), 200)}" style="width: 36px; height: 50px; object-fit: cover; border-radius: 4px; border: 1px solid rgba(255,255,255,0.15); display: inline-block;">
                </td>
                <td style="padding: 10px 12px; font-weight: 700; color: #cbd5e1;">${invEsc(slot.binder_title)}</td>
                <td style="padding: 10px 12px; font-weight: 800; color: #fff;">${invEsc(slot.name || 'Sin nombre')}</td>
                <td style="padding: 10px; color: #94a3b8;">${invEsc(slot.rarity || '-')}</td>
                <td style="padding: 10px; color: #94a3b8;">${invEsc(slot.expansion || '-')}</td>
                <td style="padding: 10px; text-align: right;">
                    <input type="number" step="0.01" class="inv-input-cost" data-id="${invEsc(slot.id)}" value="${m.costUnit > 0 ? m.costUnit.toFixed(2) : ''}" placeholder="0.00" style="width: 90px; text-align: right; background: rgba(0,0,0,0.4); border: 1px solid rgba(245,158,11,0.3); color: #f59e0b; font-weight: 700; border-radius: 6px; padding: 4px 6px;">
                </td>
                <td style="padding: 10px; text-align: right;">
                    <input type="number" step="0.01" class="inv-input-price" data-id="${invEsc(slot.id)}" value="${m.saleUnit > 0 ? m.saleUnit.toFixed(2) : ''}" placeholder="0.00" style="width: 90px; text-align: right; background: rgba(0,0,0,0.4); border: 1px solid rgba(0,255,136,0.3); color: #00ff88; font-weight: 700; border-radius: 6px; padding: 4px 6px;">
                </td>
                <td style="padding: 10px; text-align: center;">
                    <input type="number" min="0" class="inv-input-qty" data-id="${invEsc(slot.id)}" value="${m.qty}" style="width: 70px; text-align: center; background: rgba(0,0,0,0.4); border: 1px solid rgba(0,210,255,0.3); color: #00d2ff; font-weight: 800; border-radius: 6px; padding: 4px 6px;">
                </td>
                <td class="inv-cell-cost-total" data-id="${invEsc(slot.id)}" style="padding: 10px 12px; text-align: right; color: #f59e0b; font-weight: 700;">${invMoney(m.costTotal)}</td>
                <td class="inv-cell-sale-total" data-id="${invEsc(slot.id)}" style="padding: 10px 12px; text-align: right; color: #00ff88; font-weight: 800;">${invMoney(m.saleTotal)}</td>
                <td class="inv-cell-profit" data-id="${invEsc(slot.id)}" style="padding: 10px 12px; text-align: right; color: ${profitColor}; font-weight: 800;">${invMoney(m.profit)}</td>
                <td style="padding: 10px; text-align: center;">
                    <span class="status-badge-${invEsc(slot.id)}" style="display: inline-block; padding: 3px 8px; border-radius: 12px; font-weight: 800; font-size: 0.75rem; ${isSoldOut ? 'background: rgba(239,68,68,0.2); color: #ff4757; border: 1px solid #ff4757;' : 'background: rgba(0,255,136,0.2); color: #00ff88; border: 1px solid #00ff88;'}">
                        ${isSoldOut ? 'AGOTADO' : 'DISPONIBLE'}
                    </span>
                </td>
            </tr>
        `);
        $tbody.append($row);
    });

    renderInvTotalsFooter({ totalQty, totalCost, totalSale, totalProfit });
}

function renderInvTotalsFooter(totals) {
    const $bar = $('#inv-table-totals').empty();
    if (!totals) return;

    // Sin filtro, el "Gran Total" de arriba ya muestra estos mismos números.
    if (!invBinderFilter) {
        $bar.hide();
        return;
    }
    $bar.show();

    const scopeLabel = invEsc((allUserBinders.find(b => String(b.id) === String(invBinderFilter)) || {}).title || 'Binder');

    $bar.html(`
        <div>
            <div class="inv-totals-scope">Totales &bull; ${scopeLabel}</div>
            <div class="inv-totals-cards">${totals.totalQty} cartas</div>
        </div>
        <div class="inv-totals-metrics">
            <div class="inv-totals-item cost">
                <span class="inv-totals-label">Inversión total</span>
                <span class="inv-totals-value">${invMoney(totals.totalCost)}</span>
            </div>
            <div class="inv-totals-item sale">
                <span class="inv-totals-label">Venta total</span>
                <span class="inv-totals-value">${invMoney(totals.totalSale)}</span>
            </div>
            <div class="inv-totals-item profit${totals.totalProfit < 0 ? ' negative' : ''}">
                <span class="inv-totals-label">Ganancia</span>
                <span class="inv-totals-value">${invMoney(totals.totalProfit)}</span>
            </div>
        </div>
    `);
}

// Búsqueda en vivo en la tabla de inversiones
$(document).on('input', '#inv-table-search', function() {
    renderInversionesTable(getFilteredInvSlots());
});

// Filtro por binder (select o click en la tarjeta del binder)
$(document).on('change', '#inv-binder-filter', function() {
    invBinderFilter = $(this).val() || '';
    applyInvFilters();
});

$(document).on('click', '.inv-binder-card', function() {
    const id = String($(this).data('binder-id'));
    invBinderFilter = (invBinderFilter === id) ? '' : id;
    applyInvFilters();
    const $scroll = $('.inv-table-scroll');
    if ($scroll.length) {
        $scroll[0].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
});


// Guardar cambios en lote de la tabla de Inversiones / Stock
$(document).on('change', '.inv-input-qty, .inv-input-cost, .inv-input-price', function() {
    const slotId = $(this).data('id');
    if (!pendingInvChanges[slotId]) pendingInvChanges[slotId] = {};

    if ($(this).hasClass('inv-input-qty')) {
        const val = parseInt($(this).val());
        const finalVal = isNaN(val) ? 0 : Math.max(0, val);
        pendingInvChanges[slotId].quantity = finalVal;

        // Actualizar etiqueta visual de inmediato
        const $badge = $(`.status-badge-${slotId}`);
        if (finalVal <= 0) {
            $badge.text('AGOTADO').css({ background: 'rgba(239,68,68,0.2)', color: '#ff4757', border: '1px solid #ff4757' });
        } else {
            $badge.text('DISPONIBLE').css({ background: 'rgba(0,255,136,0.2)', color: '#00ff88', border: '1px solid #00ff88' });
        }
    } else if ($(this).hasClass('inv-input-cost')) {
        pendingInvChanges[slotId].cost_price = $(this).val();
    } else if ($(this).hasClass('inv-input-price')) {
        pendingInvChanges[slotId].price = $(this).val();
    }
    refreshInvRowTotals(slotId);
});

function refreshInvRowTotals(slotId) {
    const slot = allUserBinderSlots.find(s => String(s.id) === String(slotId));
    if (!slot) return;
    const merged = Object.assign({}, slot, pendingInvChanges[slotId] || {});
    const m = slotMetrics(merged);
    $('.inv-cell-cost-total[data-id="' + slotId + '"]').text(invMoney(m.costTotal));
    $('.inv-cell-sale-total[data-id="' + slotId + '"]').text(invMoney(m.saleTotal));
    $('.inv-cell-profit[data-id="' + slotId + '"]')
        .text(invMoney(m.profit))
        .css('color', m.profit < 0 ? '#ff4757' : '#00d2ff');
    refreshInvTotalsFooter();
}

function refreshInvTotalsFooter() {
    let totalQty = 0, totalCost = 0, totalSale = 0, totalProfit = 0;
    getFilteredInvSlots().forEach(slot => {
        const m = slotMetrics(Object.assign({}, slot, pendingInvChanges[slot.id] || {}));
        totalQty += m.qty;
        totalCost += m.costTotal;
        totalSale += m.saleTotal;
        totalProfit += m.profit;
    });
    renderInvTotalsFooter({ totalQty, totalCost, totalSale, totalProfit });
}

$(document).on('click', '#btn-save-inv-table', async function(e) {
    e.preventDefault();
    const ids = Object.keys(pendingInvChanges);
    if (ids.length === 0) {
        Swal.fire({ icon: 'info', title: 'Sin Cambios', text: 'No has modificado ningún valor aún.', timer: 1500, showConfirmButton: false });
        return;
    }

    Swal.fire({ title: 'Guardando cambios de inventario...', allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });

    try {
        const updates = ids.map(id => {
            const patch = pendingInvChanges[id];
            return _supabase.from('binder_card_slots').update(patch).eq('id', id);
        });

        await Promise.all(updates);

        // Actualizar datos locales
        ids.forEach(id => {
            const slot = allUserBinderSlots.find(s => s.id === id);
            if (slot) Object.assign(slot, pendingInvChanges[id]);
            const localSlot = localAlbumSlots.find(s => s.id === id);
            if (localSlot) Object.assign(localSlot, pendingInvChanges[id]);
        });

        pendingInvChanges = {};
        renderInversionesSummary(allUserBinders, allUserBinderPages, allUserBinderSlots);
        applyInvFilters();
        Swal.fire({ icon: 'success', title: '¡Inventario Actualizado!', text: 'Los cambios de stock y precios se han guardado con éxito.', timer: 1500, showConfirmButton: false });
    } catch (err) {
        Swal.fire('Error', 'No se pudieron guardar los cambios: ' + err.message, 'error');
    }
});


// Cargar tabla de Reportes de Ventas
async function loadReportesVentasTable() {
    const $tbody = $('#reportes-table-body');
    $tbody.html('<tr><td colspan="8" style="text-align: center; padding: 30px; color: #94a3b8;"><i class="fas fa-spinner fa-spin"></i> Cargando reporte de ventas...</td></tr>');

    try {
        if (!currentUser || !currentUser.id) return;

        const { data: sales, error } = await _supabase
            .from('binder_sales')
            .select('*')
            .eq('seller_id', currentUser.id)
            .order('created_at', { ascending: false });

        if (error) throw error;

        renderReportesTable(sales || []);

    } catch (err) {
        console.error("Error al cargar reportes:", err);
        $tbody.html(`<tr><td colspan="8" style="text-align: center; padding: 30px; color: #ff4757;">Error al cargar ventas: ${err.message || ''}</td></tr>`);
    }
}

function renderReportesTable(sales) {
    const $tbody = $('#reportes-table-body').empty();

    if (!sales || sales.length === 0) {
        $tbody.html('<tr><td colspan="8" style="text-align: center; padding: 30px; color: #94a3b8;">Aún no tienes ventas registradas desde tus binders.</td></tr>');
        return;
    }

    sales.forEach(sale => {
        const items = Array.isArray(sale.items) ? sale.items : [];
        let totalItemsCount = 0;
        const itemsListHtml = items.map(it => {
            const q = parseInt(it.cart_quantity) || 1;
            totalItemsCount += q;
            const bTitle = it.binder_title || it.album_title || 'Binder';
            return `<div style="font-size: 0.82rem; margin-bottom: 2px;">• <strong>${it.name || 'Carta'}</strong> x${q} <span style="color: #94a3b8;">(${bTitle})</span></div>`;
        }).join('') || '<span style="color: #64748b;">Sin desglose</span>';

        const dateStr = sale.created_at ? new Date(sale.created_at).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' }) : 'Reciente';

        let statusBadge = '';
        if (sale.status === 'confirmada') {
            statusBadge = '<span style="background: rgba(0,255,136,0.2); color: #00ff88; border: 1px solid #00ff88; padding: 4px 10px; border-radius: 12px; font-weight: 800; font-size: 0.75rem;">CONFIRMADA</span>';
        } else if (sale.status === 'cancelada') {
            statusBadge = '<span style="background: rgba(239,68,68,0.2); color: #ff4757; border: 1px solid #ff4757; padding: 4px 10px; border-radius: 12px; font-weight: 800; font-size: 0.75rem;">CANCELADA</span>';
        } else {
            statusBadge = '<span style="background: rgba(245,158,11,0.2); color: #f59e0b; border: 1px solid #f59e0b; padding: 4px 10px; border-radius: 12px; font-weight: 800; font-size: 0.75rem;">PENDIENTE</span>';
        }

        let actionButtons = '';
        if (sale.status === 'pendiente') {
            actionButtons = `
                <div style="display: flex; gap: 8px; justify-content: center;">
                    <button class="btn btn-confirm-sale" data-id="${sale.id}" style="background: #00ff88; color: #000; font-weight: 900; border: none; padding: 6px 12px; border-radius: 20px; font-size: 0.8rem; cursor: pointer;" title="Confirmar venta y descontar existencias">
                        Sí (Efectuada)
                    </button>
                    <button class="btn btn-reject-sale" data-id="${sale.id}" style="background: #ff4757; color: #fff; font-weight: 800; border: none; padding: 6px 12px; border-radius: 20px; font-size: 0.8rem; cursor: pointer;" title="Rechazar o cancelar pedido">
                        No
                    </button>
                </div>
            `;
        } else {
            actionButtons = `<span style="color: #64748b; font-size: 0.8rem;">Procesada</span>`;
        }

        const platformIcon = sale.platform === 'messenger'
            ? '<i class="fab fa-facebook-messenger" style="color: #0084ff; font-size: 1.1rem;" title="Messenger"></i>'
            : '<i class="fab fa-whatsapp" style="color: #25d366; font-size: 1.1rem;" title="WhatsApp"></i>';

        const $row = $(`
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.06);" id="sale-row-${sale.id}">
                <td style="padding: 12px; color: #94a3b8; font-size: 0.8rem;">${dateStr}</td>
                <td style="padding: 12px;">
                    <strong style="color: #00d2ff;">@${sale.buyer_username || 'usuario'}</strong>
                    <div style="font-size: 0.78rem; color: #cbd5e1;">${sale.buyer_name || ''}</div>
                    ${sale.buyer_contact ? `<div style="font-size: 0.75rem; color: #64748b;">${sale.buyer_contact}</div>` : ''}
                </td>
                <td style="padding: 12px;">${itemsListHtml}</td>
                <td style="padding: 12px; text-align: center; font-weight: 800; color: #fff;">${totalItemsCount}</td>
                <td style="padding: 12px; text-align: right; font-weight: 900; color: #00ff88; font-size: 0.95rem;">$${parseFloat(sale.total_amount || 0).toFixed(2)}</td>
                <td style="padding: 12px; text-align: center;">${platformIcon}</td>
                <td style="padding: 12px; text-align: center;">${statusBadge}</td>
                <td style="padding: 12px; text-align: center;">${actionButtons}</td>
            </tr>
        `);
        $tbody.append($row);
    });
}

// Confirmar venta: descontar stock de las cartas del binder
$(document).on('click', '.btn-confirm-sale', async function(e) {
    e.preventDefault();
    const saleId = $(this).data('id');

    const result = await Swal.fire({
        title: '¿Confirmar venta realizada?',
        text: 'Al confirmar que la venta se efectuó, se restarán automáticamente las cartas del inventario. Si alguna carta llega a 0 existencias, quedará marcada como AGOTADA.',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sí, efectuar venta',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#00ff88',
        cancelButtonColor: '#475569'
    });

    if (!result.isConfirmed) return;

    Swal.fire({ title: 'Actualizando stock y ventas...', allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });

    try {
        const { data: sale, error } = await _supabase
            .from('binder_sales')
            .select('*')
            .eq('id', saleId)
            .single();

        if (error) throw error;

        // Descontar existencias de cada carta vendida
        const items = Array.isArray(sale.items) ? sale.items : [];
        for (const item of items) {
            if (item.id) {
                const qtySold = parseInt(item.cart_quantity) || 1;
                // Buscar slot en Supabase
                const { data: slot } = await _supabase
                    .from('binder_card_slots')
                    .select('id, quantity')
                    .eq('id', item.id)
                    .maybeSingle();

                if (slot) {
                    const currentQty = slot.quantity !== undefined && slot.quantity !== null ? parseInt(slot.quantity) : 1;
                    const newQty = Math.max(0, currentQty - qtySold);
                    await _supabase
                        .from('binder_card_slots')
                        .update({ quantity: newQty })
                        .eq('id', item.id);
                }
            }
        }

        // Actualizar estado de la venta a confirmada
        await _supabase
            .from('binder_sales')
            .update({ status: 'confirmada', is_read: true })
            .eq('id', saleId);

        Swal.fire({
            icon: 'success',
            title: '¡Venta Confirmada!',
            text: 'Se efectuó la venta y se descontaron las copias vendidas del stock del binder.',
            confirmButtonColor: '#00d2ff'
        });

        loadReportesVentasTable();

    } catch (err) {
        console.error("Error al confirmar venta:", err);
        Swal.fire('Error', 'No se pudo procesar la confirmación: ' + (err.message || ''), 'error');
    }
});

// Rechazar o marcar venta como no efectuada
$(document).on('click', '.btn-reject-sale', async function(e) {
    e.preventDefault();
    const saleId = $(this).data('id');

    const result = await Swal.fire({
        title: '¿Venta no efectuada?',
        text: 'La venta se marcará como cancelada. No se modificará el stock de tus cartas.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Marcar no efectuada',
        cancelButtonText: 'Regresar',
        confirmButtonColor: '#ff4757',
        cancelButtonColor: '#475569'
    });

    if (!result.isConfirmed) return;

    Swal.fire({ title: 'Actualizando registro...', allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });

    try {
        await _supabase
            .from('binder_sales')
            .update({ status: 'cancelada', is_read: true })
            .eq('id', saleId);

        Swal.fire({
            icon: 'info',
            title: 'Venta Cancelada',
            text: 'El reporte se actualizó sin alterar el inventario de cartas.',
            confirmButtonColor: '#00d2ff'
        });

        loadReportesVentasTable();

    } catch (err) {
        console.error("Error al cancelar venta:", err);
        Swal.fire('Error', 'No se pudo actualizar el registro: ' + (err.message || ''), 'error');
    }
});

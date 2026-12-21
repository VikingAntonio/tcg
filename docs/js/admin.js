
function getAccessoryFaces(rawUrl) {
    if (!rawUrl) return [];
    if (typeof rawUrl === 'object') {
        const parsed = rawUrl;
        if (parsed.heads || parsed.tails) {
            const list = [];
            if (parsed.heads) list.push({ label: 'Cara', url: parsed.heads });
            if (parsed.tails) list.push({ label: 'Cruz', url: parsed.tails });
            return list;
        }
        const diceKeys = Object.keys(parsed).sort();
        if (diceKeys.length > 0) {
            return diceKeys.map(k => ({ label: `Cara ${k}`, url: parsed[k] }));
        }
    }
    if (typeof rawUrl === 'string' && rawUrl.trim().startsWith('{')) {
        try {
            const parsed = JSON.parse(rawUrl);
            if (parsed.heads || parsed.tails) {
                const list = [];
                if (parsed.heads) list.push({ label: 'Cara', url: parsed.heads });
                if (parsed.tails) list.push({ label: 'Cruz', url: parsed.tails });
                return list;
            }
            const diceKeys = Object.keys(parsed).sort();
            if (diceKeys.length > 0) {
                return diceKeys.map(k => ({ label: `Cara ${k}`, url: parsed[k] }));
            }
        } catch(e) {}
    }
    return [{ label: '', url: rawUrl }];
}

function getAccessoryDisplayUrl(rawUrl, width = 400, eco = false) {
    if (!rawUrl) return '';
    const faces = getAccessoryFaces(rawUrl);
    const url = (faces && faces.length > 0 && faces[0].url) ? faces[0].url : rawUrl;
    const opt = eco ? (window.optBg || window.optImg) : window.optImg;
    return opt ? opt(url, width) : url;
}

function generateDeckAccessoriesBundleHtml(deck) {
    const defaultMat = 'img/tablero_poke.jpg';
    const defaultBox = 'https://res.cloudinary.com/dfm5vgdbe/image/upload/v1724040000/default_box.png';
    const defaultSleeves = 'https://res.cloudinary.com/dfm5vgdbe/image/upload/v1724040000/default_sleeves.png';
    const defaultCoin = 'https://res.cloudinary.com/dfm5vgdbe/image/upload/v1724040000/default_coin.png';

    const mat = deck.mats || defaultMat;
    const box = deck.deckbox || deck.box || defaultBox;
    const sleeves = deck.sleeves || defaultSleeves;
    const coin = deck.coin || defaultCoin;

    const renderItemMedia = (url, cls, width, eco = false) => {
        if (!url) return '';
        const displayUrl = getAccessoryDisplayUrl(url, width, eco);
        return `<img src="${displayUrl}" alt="Accesorio" class="${cls}" loading="lazy" decoding="async" onerror="this.style.display='none'">`;
    };

    const rawCounters = deck.counters || null;
    const countersList = window.optimizeDeckCounters ? window.optimizeDeckCounters(rawCounters, 200) : (window.normalizeDeckCounters ? window.normalizeDeckCounters(rawCounters) : (rawCounters ? [rawCounters] : []));

    let countersHtml = '';
    if (countersList.length > 0) {
        const items = countersList.map((cUrl, idx) => {
            const dUrl = getAccessoryDisplayUrl(cUrl, 200);
            return `<img src="${dUrl}" alt="Contador ${idx+1}" class="deck-bundle-counter-img" loading="lazy" decoding="async" onerror="this.style.display='none'">`;
        }).join('');
        countersHtml = `<div class="deck-bundle-counters-container">${items}</div>`;
    }

    return `
        <div class="deck-accessories-bundle-preview" title="Accesorios del Deck: ${escapeHtml(deck.name || '')}">
            ${renderItemMedia(mat, 'deck-bundle-mat', 480, true)}
            ${renderItemMedia(sleeves, 'deck-bundle-sleeves', 200)}
            ${renderItemMedia(box, 'deck-bundle-box', 200)}
            ${renderItemMedia(coin, 'deck-bundle-coin', 200)}
            ${countersHtml}
        </div>
    `;
}

let currentAlbumId = null;
let currentDeckId = null;
let deckSortOrder = 'position';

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


let currentDeckCardId = null; // New for deck card editing
let activeNexusSection = 'Main';
let currentSlotIndex = null;
let currentPageId = null;
let currentUser = null;
let editingType = 'slot'; // 'slot' or 'deck-card'

// --- Sharing System Functions ---
window.shareQR = null;

window.openShareModal = function(title, type, id, extraId) {
    const baseUrl = window.location.origin + '/public.html';
    const identifier = currentUser.is_store && currentUser.store_name ? currentUser.store_name : currentUser.username;

    // Build direct link
    let shareUrl = `${baseUrl}?id=${encodeURIComponent(identifier)}&view=${type}`;
    if (id !== null && id !== undefined) {
        if (type === 'wishlist') {
            shareUrl += `&slot=${id}`;
            if (extraId) shareUrl += `&wishlistId=${extraId}`;
        } else {
            const paramName = type === 'albums' ? 'albumId' :
                            type === 'decks' ? 'deckId' :
                            type === 'sealed' ? 'productId' :
                            type === 'preorders' ? 'preorderId' : 'eventId';
            shareUrl += `&${paramName}=${id}`;
        }
    }

    $('#share-modal-title').text(`Compartir ${title}`);
    $('#share-link-input').val(shareUrl);
    $('#share-overlay').addClass('active');

    // Bot interaction for sharing
    if (window.botInstance) {
        const shareMsg = `¡Genial! Comparte este link con quien quieras para mostrarle "${title}". También puedes usar el código QR para que lo escaneen directamente.`;
        window.botInstance.say(shareMsg, { duration: 10 });
    }

    // Generate QR Code
    $('#share-qr-code').empty();
    window.shareQR = new QRCode(document.getElementById("share-qr-code"), {
        text: shareUrl,
        width: 200,
        height: 200,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
    });

    // Setup Social Links
    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedText = encodeURIComponent(`¡Mira esto en VikingTCG: ${title}!`);

    $('#share-wa').off('click').on('click', () => window.open(`https://wa.me/?text=${encodedText}%20${encodedUrl}`, '_blank'));
    $('#share-tg').off('click').on('click', () => window.open(`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`, '_blank'));
    $('#share-fb').off('click').on('click', () => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, '_blank'));
    $('#share-ms').off('click').on('click', () => window.open(`fb-messenger://share/?link=${encodedUrl}`, '_blank'));
};

// Local state for batch saving
let localAlbumSlots = [];
let albumSlotsToDelete = [];
let localDeckCards = [];
let deckCardsToDelete = [];
let localVikingData = [];
let bddQueue = [];
let currentAlbumExtraImages = [];
let currentSlotExtraImages = [];

// Mask editor state is now global in utils.js

let droppedGltfFile = null;
let droppedExtraFiles = [];
let originalSpiritPoster = '';
let originalSpiritTexture = '';
let originalAlbumCoverAdmin = '';
let originalAlbumBackAdmin = '';
let originalAlbumExtraImagesAdmin = [];

$(document).ready(async function() {
    await checkSession();
    initTheme();
    checkPostPaymentRedirect();

    // Realtime listener for accessory / spirit / sticker unlocks without page reload
    window.addEventListener('tcg_item_unlocked', (e) => {
        const cached = localStorage.getItem('tcg_session');
        if (cached) {
            try { currentUser = Object.assign(currentUser || {}, JSON.parse(cached)); } catch(_) {}
        }
        if (typeof loadAndRenderAccessories === 'function') {
            loadAndRenderAccessories();
        }
        if (typeof loadSpirits === 'function') {
            loadSpirits();
        }
    });

    if (typeof window.setupMultiMaskField === 'function') {
        window.setupMultiMaskField('#slot-custom-mask', '#slot-multi-mask-rows-container', '#btn-slot-add-mask-row');
    }

    // Check if user just returned from a Stripe payment (Unifies Accessory, Spirit, Sticker, and Subscription)
    async function checkPostPaymentRedirect() {
        const urlParams = new URLSearchParams(window.location.search);
        const paymentStatus = urlParams.get('payment');
        const paymentType = urlParams.get('type');

        if (paymentStatus === 'success') {
            if (paymentType === 'spirit' || paymentType === 'accessory' || paymentType === 'sticker' || paymentType === 'pack') {
                if (window.TCGPurchase) {
                    await window.TCGPurchase.checkPostPaymentCallback({
                        spirit: (spiritData) => {
                            const cached = localStorage.getItem('tcg_session');
                            if (cached) {
                                try { currentUser = Object.assign(currentUser || {}, JSON.parse(cached)); } catch(_) {}
                            }
                            if (spiritData?.id) {
                                currentUser.selected_spirit_id = spiritData.id;
                                try { localStorage.setItem('tcg_session', JSON.stringify(currentUser)); } catch (_) {}
                                if (spiritData.gltf_url) {
                                    window.currentSpirit = spiritData;
                                    if (typeof setCachedSpirit === 'function') setCachedSpirit(spiritData, 'user:' + currentUser.id);
                                    if (typeof initMichatbot === 'function') initMichatbot(true);
                                }
                            }
                            loadSpirits();
                        },
                        accessory: () => {
                            const cached = localStorage.getItem('tcg_session');
                            if (cached) {
                                try { currentUser = Object.assign(currentUser || {}, JSON.parse(cached)); } catch(_) {}
                            }
                            loadAndRenderAccessories();
                        },
                        sticker: () => {
                            const cached = localStorage.getItem('tcg_session');
                            if (cached) {
                                try { currentUser = Object.assign(currentUser || {}, JSON.parse(cached)); } catch(_) {}
                            }
                        },
                        pack: () => {
                            const cached = localStorage.getItem('tcg_session');
                            if (cached) {
                                try { currentUser = Object.assign(currentUser || {}, JSON.parse(cached)); } catch(_) {}
                            }
                            loadAndRenderAccessories();
                            loadSpirits();
                        }
                    });
                }
            } else {
                // Suscripción: se confirma con Stripe antes de anunciar la activación
                const sessionId = urlParams.get('session_id') || '';
                let confirmed = false;

                if (sessionId && window.TCGPurchase?.confirmCheckoutSession) {
                    confirmed = await window.TCGPurchase.confirmCheckoutSession(
                        sessionId,
                        currentUser,
                        { expectEntitlement: false }
                    );
                }
                if (window.TCGPurchase?.refreshUserFromDb) {
                    await window.TCGPurchase.refreshUserFromDb(currentUser);
                }

                window.history.replaceState({}, document.title, window.location.pathname);

                Swal.fire({
                    title: confirmed ? '¡Suscripción Activada!' : 'Pago en proceso',
                    text: confirmed
                        ? 'Tu plan se ha actualizado con éxito. ¡Disfruta de todos los beneficios Premium!'
                        : 'Stripe está confirmando el pago. Tu plan se activará en cuanto se complete; recarga la página en un momento.',
                    icon: confirmed ? 'success' : 'info'
                });
            }
        } else if (paymentStatus === 'canceled') {
            Swal.fire({
                title: 'Pago Cancelado',
                text: 'La transacción no se completó. Puedes intentarlo nuevamente cuando desees.',
                icon: 'info'
            });
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    }

    // Bindings for Second Holo Effect in Card Slot Modal
    $(document).on('click', '#btn-slot-add-second-holo', function() {
        $('#slot-second-holo-container').show();
        $('#slot-add-second-holo-container').hide();
    });

    $(document).on('click', '#btn-slot-remove-second-holo', function() {
        $('#slot-second-holo-container').hide();
        $('#slot-add-second-holo-container').show();
        $('#slot-second-holo-effect').val('').trigger('change');
    });

    $(document).on('change', '#slot-second-holo-effect', function() {
        const val = $(this).val();
        if (typeof checkMaskContainerVisibility === 'function') {
            checkMaskContainerVisibility();
        }
        if (val === '') {
            $('#slot-second-holo-container').hide();
            $('#slot-add-second-holo-container').show();
        }
        if (val === 'custom-foil') {
            $('#slot-second-custom-foil-type-container').show();
        } else {
            $('#slot-second-custom-foil-type-container').hide();
        }
    });

    // --- Navigation (Dashboard Tiles) ---
    $(document).on('click', '#btn-show-albums, #menu-btn-albums', function(e) {
        e.preventDefault();
        window.location.href = 'binders.html';
    });

    $(document).on('click', '#btn-widgets, #menu-btn-widgets', function(e) {
        e.preventDefault();
        const role = currentUser ? (currentUser.role || '') : '';
        const subStatus = currentUser ? (currentUser.subscription_status || 'inactive') : 'inactive';
        const hasActiveAccess = role === 'admin' || role === 'premium' || subStatus === 'active' || subStatus === 'trialing';

        if (!hasActiveAccess) {
            Swal.fire({
                title: '<span style="color: #38bdf8; font-weight: 800;">Suscripción Requerida</span>',
                html: `
                    <div style="text-align: left; color: #cbd5e1; font-size: 0.95rem; line-height: 1.5; font-family: sans-serif;">
                        <p style="margin-bottom: 12px;">Para activar e integrar los <strong>Widgets / Custom Labels</strong> en tu sitio web personalizado, necesitas contar con una suscripción activa al <strong>Paquete Premium</strong>.</p>
                        <div style="background: rgba(56, 189, 248, 0.1); border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 12px; padding: 12px; margin-bottom: 15px; text-align: center;">
                            <span style="font-size: 1.5rem; font-weight: 900; color: #38bdf8;">$300 MXN</span>
                            <span style="font-size: 0.85rem; color: #94a3b8;"> / mes</span>
                        </div>
                        <p style="font-size: 0.82rem; color: #94a3b8;">Puedes revisar tus códigos e instrucciones en la sección de Widgets, pero su funcionamiento en dominios externos requiere tu suscripción activa.</p>
                    </div>
                `,
                icon: 'info',
                showCancelButton: true,
                confirmButtonText: 'Ir a Widgets',
                cancelButtonText: 'Cancelar',
                confirmButtonColor: '#38bdf8',
                cancelButtonColor: '#334155',
                background: '#0f172a',
                color: '#fff'
            }).then((result) => {
                if (result.isConfirmed) {
                    window.location.href = 'widgets.html';
                }
            });
        } else {
            window.location.href = 'widgets.html';
        }
    });

    async function redistributeLocalSlots(newLayout) {
        const { data: pages, error } = await _supabase
            .from('pages')
            .select('*')
            .eq('album_id', currentAlbumId)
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

    $(document).on('click', '#btn-back-to-decks', function(e) {
        e.preventDefault();
        showView('decks');
        loadDecks();
    });


    $(document).on('click', '#btn-nexus-test-deck', function(e) {
        e.preventDefault();
        if (!currentDeckId) {
            Swal.fire('Atención', 'Por favor, selecciona o guarda un deck primero.', 'warning');
            return;
        }
        window.location.href = 'magic.html?deck1=' + currentDeckId;
    });

    $(document).on('click', '#btn-show-decks', function(e) {
        e.preventDefault();
        window.location.href = typeof window.deckBuilderUrl === 'function' ? window.deckBuilderUrl() : 'constrcutorDecks.html';
    });

    $(document).on('click', '#btn-show-spirits', function(e) {
        e.preventDefault();
        showView('spirits');
        loadSpirits();
    });

    $(document).on('click', '#btn-chatbot-config', function(e) {
        e.preventDefault();
        showView('chatbot-config');
        loadBotMessages();
    });

    // Removido listener de #btn-show-investments para permitir redirección nativa a inversiones.html


    $(document).on('click', '#btn-wishlist, #menu-btn-wishlist', function(e) {
        // Redirigir a Wanted
        window.location.href = 'wanted.html';
    });

    $(document).on('click', '#btn-show-expansiones', function(e) {
        e.preventDefault();
        if (typeof showExpansionView === 'function') {
            showExpansionView();
        } else {
            showView('expansiones');
        }
    });

    $(document).on('click', '#btn-logout-tile', function(e) {
        e.preventDefault();
        handleLogout();
    });

    $(document).on('click', '#btn-subastas, #menu-btn-subastas', function(e) {
        e.preventDefault();
        window.location.href = 'subastas.html';
    });

    $('#menu-btn-subastas-ganadas, #btn-subastas-ganadas-tile').click(function(e) {
        e.preventDefault();
        showView('SubastasGanadas');
        loadWonAuctionsList();
        if (window.botInstance) window.botInstance.setContext('SubastasGanadas');
    });

    // --- Floating Panel Logic ---
    $(document).on('click', '#avatar-btn', function(e) {
        e.stopPropagation();
        $('#user-dropdown').toggleClass('active');
    });

    $(document).on('click', function(e) {
        if (!$(e.target).closest('.user-menu-container').length) {
            $('#user-dropdown').removeClass('active');
        }
    });

    $(document).on('click', '.theme-btn, .theme-btn-small', function() {
        const theme = $(this).data('theme');
        applyTheme(theme);
    });

    // Special Price Toggle
    $(document).on('change', '#input-deck-use-special', function() {
        if ($(this).is(':checked')) {
            $('#special-price-container').show();
        } else {
            $('#special-price-container').hide();
        }
    });

    // Slot Modal Tabs switching logic
    $(document).on('click', '.slot-tab-btn', function() {
        const tabId = $(this).data('tab');
        const $parent = $(this).closest('.album-card, .overlay-content, .bot-config-layout');

        $parent.find('.slot-tab-btn').removeClass('active');
        $(this).addClass('active');
        $parent.find('.slot-tab-content').removeClass('active');
        $(`#${tabId}`).addClass('active');
    });

    // Visual Cover Style Selection
    $(document).on("click", ".cover-preview-item", function() {
        $(".cover-preview-item").removeClass("active");
        $(this).addClass("active");
        const style = $(this).data("style");
        $("#input-album-cover-style").val(style);
    });



    $('#close-gltf-overlay').click(function() {
        $('#gltf-overlay').removeClass('active');
        // Clear src to stop rendering/loading
        $('#expanded-gltf-viewer').attr('src', '');
        if (!$('#image-overlay').hasClass('active') && !$('#spirit-modal').hasClass('active')) {
            $('body').removeClass('modal-open');
        }
    });

    // --- Companion Menu Logic ---
    $(document).on('click', function(e) {
        if (!$(e.target).closest('#floating-companion-container, #companion-menu').length) {
            $('#companion-menu').removeClass('active');
        }
    });


    $('#menu-btn-home').click(function(e) { e.preventDefault(); showView('main-dashboard'); $('#user-dropdown').removeClass('active'); });
    $('#menu-btn-albums').click(function(e) { e.preventDefault(); window.location.href = 'binders.html'; });
    $('#menu-btn-decks').click(function(e) { e.preventDefault(); showView('decks'); loadDecks(); $('#user-dropdown').removeClass('active'); });
    $('#menu-btn-spirits').click(function(e) { e.preventDefault(); showView('spirits'); loadSpirits(); $('#user-dropdown').removeClass('active'); });
    $('#menu-btn-logout').click(function(e) { e.preventDefault(); handleLogout(); });

    $(document).on('click', '#nav-btn-auctions-won', function() {
        showView('SubastasGanadas');

        // Default to Mis Subastas (Winners) if user is a store
        if (currentUser.is_store) {
            $('#btn-tab-mis-subastas').click();
        } else {
            $('#btn-tab-ganadas').click();
        }

        // Reacción del bot al abrir subastas ganadas
        if (window.botInstance) {
            window.botInstance.say("Aquí puedes gestionar tus subastas y ver quiénes ganaron, o revisar lo que tú mismo has ganado.", { duration: 8 });
        }
    });

    $('#btn-tab-mis-subastas').click(function() {
        $('.tab-pill').removeClass('active');
        $(this).addClass('active');
        $('#my-winners-container').show();
        $('#won-auctions-container').hide();
        loadMyAuctionsWinners();
    });

    $('#btn-tab-ganadas').click(function() {
        $('.tab-pill').removeClass('active');
        $(this).addClass('active');
        $('#my-winners-container').hide();
        $('#won-auctions-container').show();
        loadWonAuctionsList();
    });

    // --- Upgrade Button Logic ---
    $(document).on('click', '#btn-upgrade-plan', function(e) {
        e.preventDefault();
        Swal.fire({
            title: '<span style="color: #a855f7; font-weight: 800;">Mejora a Plan Premium</span>',
            html: `
                <div style="text-align: left; color: #eee; font-size: 0.92rem; line-height: 1.6;">
                    <div style="text-align: center; margin-bottom: 15px; padding: 12px; background: rgba(99, 91, 255, 0.12); border: 1px solid rgba(99, 91, 255, 0.35); border-radius: 16px;">
                        <span style="font-size: 2.2rem; font-weight: 900; color: #00ff88;">$300 MXN</span>
                        <span style="font-size: 0.9rem; color: #c084fc; font-weight: 700;"> / mes</span>
                    </div>
                    <ul style="list-style-type: none; padding-left: 0; margin: 0 0 15px 0;">
                        <li style="margin-bottom: 6px;"><i class="fas fa-check-circle" style="color: #00ff88; margin-right: 8px;"></i> Hasta <strong>15 álbumes activos</strong>.</li>
                        <li style="margin-bottom: 6px;"><i class="fas fa-check-circle" style="color: #00ff88; margin-right: 8px;"></i> Hasta <strong>10 páginas</strong> por álbum.</li>
                        <li style="margin-bottom: 6px;"><i class="fas fa-check-circle" style="color: #00ff88; margin-right: 8px;"></i> Hasta <strong>30 decks personalizados</strong>.</li>
                        <li style="margin-bottom: 6px;"><i class="fas fa-check-circle" style="color: #00ff88; margin-right: 8px;"></i> Hasta <strong>50 cartas</strong> en Wishlist por lista.</li>
                        <li style="margin-bottom: 6px;"><i class="fas fa-check-circle" style="color: #00ff88; margin-right: 8px;"></i> Hasta <strong>60 productos sellados</strong>.</li>
                        <li style="margin-bottom: 6px;"><i class="fas fa-check-circle" style="color: #00ff88; margin-right: 8px;"></i> Hasta <strong>30 preventas activas</strong>.</li>
                        <li style="margin-bottom: 6px;"><i class="fas fa-check-circle" style="color: #00ff88; margin-right: 8px;"></i> Gestión de hasta <strong>100 clientes</strong>.</li>
                        <li style="margin-bottom: 6px;"><i class="fas fa-check-circle" style="color: #00ff88; margin-right: 8px;"></i> Gestión de hasta <strong>100 subastas</strong>.</li>
                        <li style="margin-bottom: 6px;"><i class="fas fa-check-circle" style="color: #00ff88; margin-right: 8px;"></i> Gestión de hasta <strong>50 eventos</strong>.</li>
                        <li style="margin-bottom: 6px;"><i class="fas fa-check-circle" style="color: #00ff88; margin-right: 8px;"></i> Acceso a todos los <strong>asistentes IA avanzada</strong>.</li>
                        <li style="margin-bottom: 6px;"><i class="fas fa-check-circle" style="color: #00ff88; margin-right: 8px;"></i> Acceso a <strong>widgets para tu pagina web</strong>.</li>
                        <li style="margin-bottom: 6px;"><i class="fas fa-check-circle" style="color: #00ff88; margin-right: 8px;"></i> <strong>Soporte prioritario</strong>.</li>
                    </ul>
                </div>
            `,
            icon: 'info',
            showCancelButton: true,
            confirmButtonText: 'Desbloquear Plan Premium',
            cancelButtonText: 'Tal vez luego',
            confirmButtonColor: '#635bff',
            cancelButtonColor: '#334155',
            background: '#0f172a',
            color: '#fff'
        }).then(async (result) => {
            if (result.isConfirmed) {
                if (typeof _supabase === 'undefined') return;
                Swal.fire({
                    title: 'Conectando con Stripe Checkout...',
                    text: 'Por favor espera un momento.',
                    allowOutsideClick: false,
                    didOpen: () => Swal.showLoading()
                });
                try {
                    const { data: { session } } = await _supabase.auth.getSession();
                    const token = session?.access_token || '';
                    const returnUrl = window.location.origin + window.location.pathname;
                    const userId = currentUser?.id || session?.user?.id;

                    const reqPayload = {
                        user_id: userId,
                        purchase_type: 'subscription',
                        return_url: returnUrl
                    };

                    let checkoutUrl = null;

                    // Try direct fetch first with explicit auth headers and error body extraction
                    try {
                        const response = await fetch(`${SUPABASE_URL}/functions/v1/create-checkout-session`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'apikey': SUPABASE_KEY,
                                'Authorization': `Bearer ${token || SUPABASE_KEY}`
                            },
                            body: JSON.stringify(reqPayload)
                        });

                        const resData = await response.json();
                        if (response.ok && resData && resData.url) {
                            checkoutUrl = resData.url;
                        } else {
                            throw new Error(resData?.error || 'Error al conectar con Stripe.');
                        }
                    } catch (fetchErr) {
                        // Fallback to Supabase functions invoke
                        const { data, error } = await _supabase.functions.invoke('create-checkout-session', {
                            body: reqPayload
                        });
                        if (error) throw error;
                        if (data && data.url) {
                            checkoutUrl = data.url;
                        } else {
                            throw new Error(data?.error || fetchErr.message || 'No se pudo generar la sesión de pago.');
                        }
                    }

                    if (checkoutUrl) {
                        window.location.href = checkoutUrl;
                    } else {
                        throw new Error('No se recibió la URL de pago de Stripe.');
                    }
                } catch (err) {
                    console.error('Error initiating premium checkout:', err);
                    Swal.fire('Error de Pago', err.message || 'Error al conectar con Stripe Checkout.', 'error');
                }
            }
        });
    });

    // --- Back Buttons ---
    $(document).on('click', '#btn-back-to-main, .btn-back-main', function(e) {
        e.preventDefault();
        showView('main-dashboard');
    });

    $(document).on('click', '#btn-back-to-albums', function(e) {
        e.preventDefault();
        showView('dashboard');
        loadAlbums();
    });

    // Zoom Toggle (Admin)
    // Spirit Navigation
    $('#btn-prev-spirit-admin').click(function() {
        if (!window.allSpirits || window.allSpirits.length <= 1) return;
        window.currentSpiritIndex = (window.currentSpiritIndex - 1 + window.allSpirits.length) % window.allSpirits.length;
        updateMainViewer(window.allSpirits[window.currentSpiritIndex], window.selectedSpiritId);
    });

    $('#btn-next-spirit-admin').click(function() {
        if (!window.allSpirits || window.allSpirits.length <= 1) return;
        window.currentSpiritIndex = (window.currentSpiritIndex + 1) % window.allSpirits.length;
        updateMainViewer(window.allSpirits[window.currentSpiritIndex], window.selectedSpiritId);
    });

    $('#btn-toggle-zoom-admin').on('click', function() {
        const viewer = document.getElementById('main-spirit-viewer');
        const icon = $(this).find('i');

        if (viewer.hasAttribute('disable-zoom')) {
            viewer.removeAttribute('disable-zoom');
            icon.removeClass('fa-search-plus').addClass('fa-search-minus');
            $(this).css('background', 'rgba(0, 210, 255, 0.6)');
            Swal.fire({
                title: 'Zoom Activado',
                text: 'Ahora puedes usar la rueda del ratón o pellizcar para hacer zoom.',
                icon: 'info',
                timer: 1500,
                showConfirmButton: false,
                toast: true,
                position: 'top-end'
            });
        } else {
            viewer.setAttribute('disable-zoom', '');
            icon.removeClass('fa-search-minus').addClass('fa-search-plus');
            $(this).css('background', 'rgba(0,0,0,0.5)');
        }
    });

    // Authentication Actions
    $('#btn-login').click(function(e) {
        e.preventDefault();
        handleLogin();
    });
    $('#btn-logout').click(function(e) {
        e.preventDefault();
        handleLogout();
    });

    // Navigation
    $('#btn-dashboard').click(function(e) {
        e.preventDefault();
        showView('dashboard');
        loadAlbums();
    });

    $('#btn-decks').click(function(e) {
        e.preventDefault();
        showView('decks');
        loadDecks();
    });

    $('#btn-spirits').click(function(e) {
        e.preventDefault();
        showView('spirits');
        loadSpirits();
    });

    $('#btn-create-album').click(async function(e) {
        e.preventDefault();
        if (!currentUser) return;

        // Limite de álbumes
        const { count } = await _supabase
            .from('albums')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', currentUser.id);

        if (count >= (currentUser.max_albums || 3)) {
            Swal.fire('Límite alcanzado', `Tu plan actual permite un máximo de ${currentUser.max_albums || 3} álbumes.`, 'warning');
            return;
        }

        const { data, error } = await _supabase
            .from('albums')
            .insert([{ title: 'Nuevo Álbum', user_id: currentUser.id }])
            .select();

        if (error) {
            Swal.fire('Error', 'No se pudo crear el álbum', 'error');
            console.error(error);
        } else {
            loadAlbums();
        }
    });

    // Album Meta Save (Batch Save)
    $('#btn-save-album-meta').click(async function(e) {
        e.preventDefault();

        Swal.fire({
            title: 'Guardando cambios...',
            text: 'Esto puede tardar unos segundos dependiendo del volumen de cartas.',
            allowOutsideClick: false,
            didOpen: () => { Swal.showLoading(); }
        });

        const title = $('#input-album-title').val();
        const cover = $('#input-album-cover').val();
        const back = $('#input-album-back').val();
        const coverColor = $('#input-album-cover-color').val();
        const backColor = $('#input-album-back-color').val();
        const coverStyle = $('#input-album-cover-style').val();
        const is_public = $('#input-album-public').is(':checked');
        const grid_layout = $('#input-album-grid-layout').val() || '3x3';

        let updateData = {
            title,
            cover_image_url: cover,
            back_image_url: back,
            cover_color: '#1a1a1a',
            back_color: backColor,
            cover_style: 'style-cosmic',
            is_public,
            grid_layout,
            extra_images: currentAlbumExtraImages
        };

        try {
            // 1. Save Album Metadata
            let { error: albumErr } = await _supabase
                .from('albums')
                .update(updateData)
                .eq('id', currentAlbumId);

            if (albumErr && (albumErr.code === '42703' || (albumErr.message && (albumErr.message.includes('is_public') || albumErr.message.includes('grid_layout') || albumErr.message.includes('extra_images'))))) {
                delete updateData.is_public;
                delete updateData.grid_layout;
                delete updateData.extra_images;
                const retry = await _supabase.from('albums').update(updateData).eq('id', currentAlbumId);
                albumErr = retry.error;
            }
            if (albumErr) throw albumErr;

            if (originalAlbumCoverAdmin && originalAlbumCoverAdmin !== cover) {
                MediaUpload.deleteImage(originalAlbumCoverAdmin, { table: 'albums', id: currentAlbumId });
            }
            if (originalAlbumBackAdmin && originalAlbumBackAdmin !== back) {
                MediaUpload.deleteImage(originalAlbumBackAdmin, { table: 'albums', id: currentAlbumId });
            }
            const removedAlbumExtras = originalAlbumExtraImagesAdmin.filter(u => !currentAlbumExtraImages.includes(u));
            if (removedAlbumExtras.length) {
                MediaUpload.deleteImages(removedAlbumExtras, { table: 'albums', id: currentAlbumId });
            }
            originalAlbumCoverAdmin = cover || '';
            originalAlbumBackAdmin = back || '';
            originalAlbumExtraImagesAdmin = currentAlbumExtraImages.slice();

            // 2. Clear all existing slots of these pages to prevent duplicate leftover slots from layout shifts
            const { data: albumPages } = await _supabase
                .from('pages')
                .select('id')
                .eq('album_id', currentAlbumId);
            const pageIds = albumPages ? albumPages.map(p => p.id) : [];
            if (pageIds.length > 0) {
                const { data: existingSlots } = await _supabase
                    .from('card_slots')
                    .select('id, image_url, extra_images')
                    .in('page_id', pageIds);
                const keptUrls = new Set();
                localAlbumSlots.forEach(s => {
                    MediaUpload._normalizeUrls([s.image_url, s.extra_images]).forEach(u => keptUrls.add(u));
                });
                for (const slot of (existingSlots || [])) {
                    const orphans = MediaUpload._normalizeUrls([slot.image_url, slot.extra_images])
                        .filter(u => !keptUrls.has(u));
                    if (orphans.length) {
                        await MediaUpload.deleteImages(orphans, { table: 'card_slots', id: slot.id });
                    }
                }

                const { error: clearErr } = await _supabase
                    .from('card_slots')
                    .delete()
                    .in('page_id', pageIds);
                if (clearErr) throw clearErr;
            }

            // 3. Perform Batch Insert for Slots
            if (localAlbumSlots.length > 0) {
                // Remove ID from objects to allow clean insert/upsert
                const slotsToUpsert = localAlbumSlots.map(s => {
                    // Safety: strip 'obtained' field for card_slots as it might not exist in that table
                    const { id, obtained, ...rest } = s;
                    return rest;
                });
                const { error: upsertErr } = await _supabase
                    .from('card_slots')
                    .upsert(slotsToUpsert, { onConflict: 'page_id,slot_index' });
                if (upsertErr) throw upsertErr;
            }

            // 4. Batch Save to VikingData
            if (localVikingData.length > 0) {
                const sanitizedVikingData = localVikingData.map(item => ({
                    name: item.name,
                    image_url: item.image_url,
                    expansion: item.expansion || '',
                    rarity: item.rarity || '',
                    tcg: item.tcg || 'custom',
                    price: item.price || '',
                    type: item.type || 'card',
                    user_id: item.user_id
                }));
                const { error: vikErr } = await _supabase.from('viking_data').insert(sanitizedVikingData);
                if (vikErr) console.warn("Error saving to viking_data:", vikErr);
            }

            Swal.fire({
                title: '¡Actualizado!',
                text: 'Todos los cambios se han guardado correctamente',
                icon: 'success',
                timer: 2000,
                showConfirmButton: false
            });

            // Clear local state
            localAlbumSlots = [];
            albumSlotsToDelete = [];
            localVikingData = [];

            loadAlbums();
            showView('dashboard');

        } catch (err) {
            Swal.fire('Error', 'No se pudieron guardar los cambios: ' + (err.message || ''), 'error');
            console.error(err);
        }
    });

    // Page Management
    $('#btn-add-page, #btn-add-page-bottom').click(async function(e) {
        e.preventDefault();

        // Limite de páginas por álbum
        const { count } = await _supabase
            .from('pages')
            .select('*', { count: 'exact', head: true })
            .eq('album_id', currentAlbumId);

        if (count >= (currentUser.max_pages || 5)) {
            Swal.fire('Límite alcanzado', `Tu plan actual permite un máximo de ${currentUser.max_pages || 5} páginas por álbum.`, 'warning');
            return;
        }

        const { data: pages } = await _supabase
            .from('pages')
            .select('page_index')
            .eq('album_id', currentAlbumId)
            .order('page_index', { ascending: false })
            .limit(1);

        const nextIndex = (pages && pages.length > 0) ? pages[0].page_index + 1 : 0;

        const { data, error } = await _supabase
            .from('pages')
            .insert([{ album_id: currentAlbumId, page_index: nextIndex }])
            .select();

        if (error) {
            Swal.fire('Error', 'No se pudo añadir la página', 'error');
            console.error(error);
        } else {
            loadAlbumPages(currentAlbumId, false);
        }
    });

    // Slot Management
    $(document).on('click', '.card-slot', function(e) {
        if ($(e.target).closest('.btn-delete-card-top, .switch-searching').length) return;
        currentPageId = $(this).closest('.admin-page-item').data('id');
        currentSlotIndex = $(this).data('index');
        loadSlotData(currentPageId, currentSlotIndex);
    });

    $('#btn-save-slot').click(async function(e) {
        e.preventDefault();
        const imageUrl = $('#slot-image-url').val();

        if (!imageUrl) {
            Swal.fire('Atención', 'La URL de la imagen es obligatoria.', 'warning');
            return;
        }

        let holoEffect = $('#slot-holo-effect').val() || '';
        const complexBase = $('#slot-modal').attr('data-complex-val') || '';

        // Preserve prefixes if base effect hasn't changed
        if (complexBase && (complexBase.endsWith('|' + holoEffect) || complexBase.endsWith(':' + holoEffect) || complexBase === holoEffect)) {
            holoEffect = complexBase;
        } else if (holoEffect === 'custom-foil') {
            const subType = $('#slot-custom-foil-type').val() || 'foil';
            holoEffect = `custom-foil|${subType}`;
        } else if (holoEffect === 'custom-textures') {
            holoEffect = `custom-textures|rainbow`;
        } else if (holoEffect === 'multiFoils') {
            holoEffect = 'multiFoils';
        }

        // Always apply L: prefix when a holo effect is selected so foil is always active
        if (holoEffect && !holoEffect.startsWith('L:')) {
            holoEffect = 'L:' + holoEffect;
        }

        // Serialize second holo if present
        let secondHoloVal = $('#slot-second-holo-effect').val() || '';
        if (secondHoloVal) {
            if (secondHoloVal === 'custom-foil') {
                const subType = $('#slot-second-custom-foil-type').val() || 'foil';
                secondHoloVal = `custom-foil|${subType}`;
            }
            const secondHoloFitMask = $('#slot-second-holo-fit-mask').is(':checked');
            holoEffect = `${holoEffect};${secondHoloVal}${!secondHoloFitMask ? ';ignoreMask' : ''}`;
        }

        const cardData = {
            image_url: imageUrl,
            name: $('#slot-name').val() || '',
            holo_effect: holoEffect,
            custom_mask_url: $('#slot-custom-mask').val() || '',
            rarity: $('#slot-rarity').val() || '',
            expansion: $('#slot-expansion').val() || '',
            condition: $('#slot-condition').val() || '',
            quantity: parseInt($('#slot-quantity').val()) || 1,
            price: $('#slot-price').val() || '',
            language: $('#slot-language').val() || '',
            edition: $('#slot-edition').val() || '',
            description: $('#slot-description').val() || '',
            extra_images: currentSlotExtraImages,
            obtained: $('#slot-modal').data('current-obtained') !== false
        };

        // Queue to VikingData (Shared Database)
        localVikingData.push({
            ...cardData,
            tcg: 'custom',
            type: 'card',
            user_id: currentUser.id
        });

        if (editingType === 'slot') {
            const slotData = { ...cardData, page_id: currentPageId, slot_index: currentSlotIndex };
            // Update local state
            const existingIdx = localAlbumSlots.findIndex(s => s.page_id === currentPageId && s.slot_index === currentSlotIndex);
            if (existingIdx !== -1) {
                localAlbumSlots[existingIdx] = { ...localAlbumSlots[existingIdx], ...slotData };
            } else {
                localAlbumSlots.push(slotData);
            }

            Swal.fire({
                title: 'Preparado',
                text: 'Carta lista para guardar (haz clic en "Guardar Cambios" para finalizar)',
                icon: 'success',
                timer: 1500,
                showConfirmButton: false
            });
            $('#slot-modal').removeClass('active');
            window.card3dActive = false;
            loadAlbumPages(currentAlbumId, false);
            return;
        } else {
            // Update local state
            const existingIdx = localDeckCards.findIndex(c => (c.id && c.id === currentDeckCardId) || (c.localId && c.localId === currentDeckCardId));
            if (existingIdx !== -1) {
                localDeckCards[existingIdx] = { ...localDeckCards[existingIdx], ...cardData };
            }

            Swal.fire({
                title: 'Preparado',
                text: 'Carta actualizada (haz clic en "Guardar Cambios" para finalizar)',
                icon: 'success',
                timer: 1500,
                showConfirmButton: false
            });
            $('#slot-modal').removeClass('active');
            window.card3dActive = false;
            renderDeckCardsLocal();
            renderNexusDeck();
        }
    });

    $('#btn-add-to-cart').click(function(e) {
        e.preventDefault();
        const cardData = {
            image_url: $('#slot-image-url').val(),
            name: $('#slot-name').val(),
            rarity: $('#slot-rarity').val(),
            expansion: $('#slot-expansion').val(),
            price: $('#slot-price').val()
        };

        if (!cardData.name || !cardData.image_url) {
            Swal.fire('Atención', 'La carta debe tener al menos nombre e imagen para añadirla al carrito.', 'warning');
            return;
        }

        if (typeof Cart !== 'undefined') {
            Cart.add(cardData);
            Swal.fire({
                title: '¡Añadido!',
                text: `${cardData.name} se ha añadido al carrito.`,
                icon: 'success',
                timer: 1500,
                showConfirmButton: false,
                toast: true,
                position: 'top-end'
            });
        }
    });

    $('#close-slot-modal').click(function() {
        $('#slot-modal').removeClass('active');
        window.card3dActive = false;
    });

    function checkMaskContainerVisibility() {
        const val1 = $('#slot-holo-effect').val();
        const val2 = $('#slot-second-holo-effect').val();
        const needsMask1 = (val1 === 'custom-texture' || val1 === 'custom-foil' || val1 === 'custom-textures' || val1 === 'multiFoils');
        const needsMask2 = (val2 === 'custom-texture' || val2 === 'custom-foil' || val2 === 'custom-textures' || val2 === 'multiFoils');

        if (needsMask1 || needsMask2) {
            $('#custom-mask-container').show();
        } else {
            $('#custom-mask-container').hide();
        }
    }
    window.checkMaskContainerVisibility = checkMaskContainerVisibility;

    $('#slot-holo-effect').change(function() {
        const val = $(this).val();
        checkMaskContainerVisibility();

        if (val === 'custom-foil') {
            $('#custom-foil-type-container').show();
        } else {
            $('#custom-foil-type-container').hide();
        }

        if (val) {
            $('#slot-foil-list-container').show();
        } else {
            $('#slot-foil-list-container').hide();
            $('#slot-show-foil-list').prop('checked', false);
        }
    });

    $('#btn-open-mask-editor').click(function(e) {
        e.preventDefault();
        const cardImgUrl = $('#slot-image-url').val();
        if (!cardImgUrl) {
            Swal.fire('Atención', 'Primero debes poner la URL de la imagen de la carta para usar de referencia.', 'warning');
            return;
        }

        // Set target input for the global save logic in utils.js
        window.maskTargetInput = '#slot-custom-mask';
        // Set card as background
        $('#mask-canvas-wrapper').css('background-image', `url(${window.optImg ? window.optImg(cardImgUrl, 800) : cardImgUrl})`);

        // Initialize canvas
        window.initMaskCanvas();

        $('#mask-editor-overlay').addClass('active');
    });

    $('#bdd-holo-effect').change(function() {
        const val = $(this).val();
        if (val === 'custom-texture' || val === 'custom-foil') {
            $('#bdd-mask-container').show();
        } else {
            $('#bdd-mask-container').hide();
        }
    });

    $('#btn-open-mask-editor-bdd').click(function(e) {
        e.preventDefault();
        const cardImgUrl = $('#bdd-image-url').val();
        if (!cardImgUrl) {
            Swal.fire('Atención', 'Primero debes poner la URL de la imagen de la carta para usar de referencia.', 'warning');
            return;
        }

        // Set target input for the global save logic in utils.js
        window.maskTargetInput = '#bdd-custom-mask';

        // Set card as background
        $('#mask-canvas-wrapper').css('background-image', `url(${window.optImg ? window.optImg(cardImgUrl, 800) : cardImgUrl})`);

        // Initialize canvas
        window.initMaskCanvas();

        $('#mask-editor-overlay').addClass('active');
    });

    $('#close-mask-editor').click(function() {
        $('#mask-editor-overlay').removeClass('active');
    });

    // --- External Search Logic (Debounced Real-time for Album Card Search) ---
    let albumCardSearchTimeout = null;
    $(document).on('input', '#external-search-input', function() {
        clearTimeout(albumCardSearchTimeout);
        const q = $(this).val().trim();
        if (q.length < 1) {
            $('#external-search-results').empty();
            return;
        }
        albumCardSearchTimeout = setTimeout(() => {
            window.searchExternalCard('#external-search-input', '#external-search-results', function(card) {
                $('#slot-name').val(card.name);
                $('#slot-image-url').val(card.high_res);
                Swal.fire({
                    title: 'Carta Seleccionada',
                    text: card.name,
                    icon: 'success',
                    timer: 1000,
                    showConfirmButton: false
                });
            });
        }, 250);
    });

    $('#btn-external-search').click(function(e) {
        e.preventDefault();
        clearTimeout(albumCardSearchTimeout);
        window.searchExternalCard('#external-search-input', '#external-search-results', function(card) {
            $('#slot-name').val(card.name);
            $('#slot-image-url').val(card.high_res);
            Swal.fire({
                title: 'Carta Seleccionada',
                text: card.name,
                icon: 'success',
                timer: 1000,
                showConfirmButton: false
            });
        });
    });

    $('#external-search-input').keypress(function(e) {
        if (e.which == 13) {
            e.preventDefault();
            $('#btn-external-search').click();
        }
    });

    // Deck Search Listeners
    $(document).on('click', '#btn-deck-external-search', function(e) {
        e.preventDefault();
        window.searchExternalCard('#deck-external-search-input', '#deck-external-search-results', async function(card) {
            // Limite de cartas por deck
            if (localDeckCards.length >= (currentUser.max_cards_per_deck || 60)) {
                Swal.fire('Límite alcanzado', `Este deck ya tiene el máximo de ${currentUser.max_cards_per_deck || 60} cartas permitidas.`, 'warning');
                return;
            }

            // Local add to deck
            const newCard = {
                localId: 'new_' + Date.now(),
                deck_id: currentDeckId,
                image_url: card.high_res,
                name: card.name,
                quantity: 1,
                position: localDeckCards.length
            };
            localDeckCards.push(newCard);

            Swal.fire({
                title: '¡Añadida!',
                text: card.name + ' (haz clic en "Guardar Cambios" para finalizar)',
                icon: 'success',
                timer: 1000,
                showConfirmButton: false
            });
            renderDeckCardsLocal();
            renderNexusDeck();
        });
    });

    $(document).on('keypress', '#deck-external-search-input', function(e) {
        if (e.which == 13) {
            e.preventDefault();
            $('#btn-deck-external-search').click();
        }
    });


    // Deck Management Actions
    $('#btn-create-deck').click(async function(e) {
        e.preventDefault();
        if (!currentUser) return;

        // Limite de decks
        const { count } = await _supabase
            .from('decks')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', currentUser.id);

        if (count >= (currentUser.max_decks || 1)) {
            Swal.fire('Límite alcanzado', `Tu plan actual permite un máximo de ${currentUser.max_decks || 1} deck.`, 'warning');
            return;
        }

        // Get max position to append
        const { data: posData } = await _supabase
            .from('decks')
            .select('position')
            .eq('user_id', currentUser.id)
            .order('position', { ascending: false })
            .limit(1);

        const nextPos = (posData && posData.length > 0) ? (posData[0].position + 1) : 0;

        const { data, error } = await _supabase
            .from('decks')
            .insert([{ name: 'Nuevo Deck', user_id: currentUser.id, position: nextPos }])
            .select();

        if (error) {
            Swal.fire('Error', 'No se pudo crear el deck', 'error');
        } else {
            loadDecks();
        }
    });


    // Deck Meta Save (Batch Save)
    $('#btn-save-deck-meta').click(async function(e) {
        e.preventDefault();

        // Sync Nexus layout before saving if PC
        if ($('#deck-editor-pc-layout').is(':visible')) {
            syncNexusCardsFromDOM();
        }

        if (localDeckCards.length === 0) {
            const confirm = await Swal.fire({
                title: '¿Guardar deck vacío?',
                text: "No hay cartas en el deck actualmente.",
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: 'Sí, guardar vacío',
                cancelButtonText: 'Cancelar'
            });
            if (!confirm.isConfirmed) return;
        }

        Swal.fire({
            title: 'Guardando cambios...',
            text: 'Estamos procesando todas las cartas de tu deck.',
            allowOutsideClick: false,
            didOpen: () => { Swal.showLoading(); }
        });

        const name = $('#input-deck-name').val();
        const format_tag = $('#input-deck-format').val() || $('#nexus-input-deck-format').val() || '';
        const is_public = $('#input-deck-public').is(':checked');
        const use_special_price = $('#input-deck-use-special').is(':checked');
        const special_price = $('#input-deck-special-price').val();
        const sleeves = window.selectedSleeves || null;
        const deckbox = window.selectedDeckbox || null;
        const coin = window.selectedCoin || null;
        const dice = window.selectedDice || null;
        let savedCounters = null;
        if (Array.isArray(window.selectedCounters) && window.selectedCounters.length > 0) {
            savedCounters = window.selectedCounters.length === 1 ? window.selectedCounters[0] : JSON.stringify(window.selectedCounters);
        } else if (typeof window.selectedCounters === 'string' && window.selectedCounters.trim()) {
            savedCounters = window.selectedCounters;
        }
        const counters = savedCounters;
        const mats = window.selectedMats || null;

        let updateData = { name, is_public, format_tag, use_special_price, special_price, sleeves, deckbox, coin, dice, counters, mats };

        try {
            // 1. Save Deck Metadata & Cards in parallel if possible, but cards need deck to exist (it does)
            let deckUpdatePromise = _supabase
                .from('decks')
                .update(updateData)
                .eq('id', currentDeckId);

            // 2. Clear all existing cards for this deck
            const delErr = await _supabase
                .from('deck_cards')
                .delete()
                .eq('deck_id', currentDeckId);

            if (delErr.error) throw delErr.error;

            // 3. Perform Batch Insert for all current cards
            let insPromise = Promise.resolve({ error: null });
            if (localDeckCards.length > 0) {
                const cardsToInsert = localDeckCards.map((c, index) => {
                    const card = {
                        deck_id: currentDeckId,
                        image_url: c.image_url,
                        name: c.name,
                        quantity: c.quantity || 1,
                        position: index,
                        section: c.section || 'Main',
                        holo_effect: c.holo_effect || '',
                        custom_mask_url: c.custom_mask_url || '',
                        rarity: c.rarity || '',
                        expansion: c.expansion || '',
                        condition: c.condition || 'M',
                        price: c.price || '',
                        obtained: c.obtained !== false
                    };
                    return card;
                });
                insPromise = _supabase.from('deck_cards').insert(cardsToInsert);
            }

            let [deckRes, insRes] = await Promise.all([deckUpdatePromise, insPromise]);

            if (deckRes.error && deckRes.error.code === '42703') {
                // Try without format_tag first if column missing
                delete updateData.format_tag;
                let retryRes = await _supabase.from('decks').update(updateData).eq('id', currentDeckId);

                if (retryRes.error && retryRes.error.code === '42703') {
                    // Try without mats
                    const fallbackData = { name, is_public, use_special_price, special_price, sleeves, deckbox, coin };
                    retryRes = await _supabase.from('decks').update(fallbackData).eq('id', currentDeckId);

                    if (retryRes.error && retryRes.error.code === '42703') {
                        // Try without any accessories
                        const basicRes = await _supabase.from('decks').update({ name, is_public }).eq('id', currentDeckId);
                        deckRes = basicRes;
                        console.warn("La tabla decks no tiene las columnas opcionales. Se guardo el deck con info básica.");
                    } else {
                        deckRes = retryRes;
                    }
                } else {
                    deckRes = retryRes;
                }
            } else if (deckRes.error) throw deckRes.error;

            if (insRes.error) throw insRes.error;

            // 4. Batch Save to VikingData
            if (localVikingData.length > 0) {
                const sanitizedVikingData = localVikingData.map(item => ({
                    name: item.name,
                    image_url: item.image_url,
                    expansion: item.expansion || '',
                    rarity: item.rarity || '',
                    tcg: item.tcg || 'custom',
                    price: item.price || '',
                    type: item.type || 'card',
                    user_id: item.user_id
                }));
                const { error: vikErr } = await _supabase.from('viking_data').insert(sanitizedVikingData);
                if (vikErr) console.warn("Error saving to viking_data:", vikErr);
            }

            Swal.fire({
                icon: 'success',
                title: '¡Éxito!',
                text: 'Todos los cambios del deck se han guardado correctamente',
                timer: 1500,
                showConfirmButton: false
            });

            // Refrescar para ver el orden guardado
            loadDeckCards(currentDeckId, true);
        } catch (err) {
            Swal.fire('Error', 'No se pudo actualizar el deck: ' + (err.message || ''), 'error');
            console.error(err);
        }
    });


    // --- Spirit Management ---
    function updateDropZoneUI(zoneId, files) {
        const $zone = $(`#${zoneId}`);
        const $fileName = $zone.find('.file-name');
        if (files && files.length > 0) {
            if (files.length === 1) {
                $fileName.text(files[0].name);
            } else {
                $fileName.text(`${files.length} archivos seleccionados`);
            }
            $zone.find('p').hide();
        } else {
            $fileName.text('');
            $zone.find('p').show();
        }
    }

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
    };

    $(document).on('dragover dragenter', '.drop-zone', function(e) {
        handleDrag(e);
        $(this).addClass('drag-over');
        if ($(this).hasClass('file-drop-zone')) $(this).addClass('dragover');
    });

    $(document).on('dragleave dragend drop', '.drop-zone', function(e) {
        handleDrag(e);
        $(this).removeClass('drag-over');
        if ($(this).hasClass('file-drop-zone')) $(this).removeClass('dragover');
    });

    $(document).on('drop', '#drop-zone-spirit', function(e) {
        const files = e.originalEvent.dataTransfer.files;
        if (files.length > 0) {
            droppedGltfFile = null;
            droppedExtraFiles = [];
            processSpiritFiles(files);
        }
    });

    // Drag & Drop de imagen del slot
    $(document).on('drop', '#drop-zone-slot', async function(e) {
        e.preventDefault(); e.stopPropagation();
        $(this).removeClass('dragover');
        const files = e.originalEvent.dataTransfer.files;
        if (files.length > 0) {
            handleMediaUpload(files[0], '#slot-image-url', '#drop-zone-slot .file-name');
        }
    });
    $(document).on('dragover dragenter', '#drop-zone-slot', function(e) { e.preventDefault(); e.stopPropagation(); $(this).addClass('dragover'); });
    $(document).on('dragleave dragend drop', '#drop-zone-slot', function(e) { e.preventDefault(); e.stopPropagation(); $(this).removeClass('dragover'); });

    $(document).on('change', '#input-slot-file', function() {
        if (this.files.length > 0) {
            handleMediaUpload(this.files[0], '#slot-image-url', '#drop-zone-slot .file-name');
        }
    });

    // Album Cover
    $(document).on('drop', '#drop-zone-album-cover', async function(e) {
        e.preventDefault(); e.stopPropagation();
        $(this).removeClass('dragover');
        const files = e.originalEvent.dataTransfer.files;
        if (files.length > 0) {
            handleMediaUpload(files[0], '#input-album-cover', '#drop-zone-album-cover .file-name');
        }
    });
    $(document).on('dragover dragenter', '#drop-zone-album-cover', function(e) { e.preventDefault(); e.stopPropagation(); $(this).addClass('dragover'); });
    $(document).on('dragleave dragend drop', '#drop-zone-album-cover', function(e) { e.preventDefault(); e.stopPropagation(); $(this).removeClass('dragover'); });
    $(document).on('change', '#input-album-cover-file', function() {
        if (this.files.length > 0) handleMediaUpload(this.files[0], '#input-album-cover', '#drop-zone-album-cover .file-name');
    });

    // Album Back
    $(document).on('drop', '#drop-zone-album-back', async function(e) {
        e.preventDefault(); e.stopPropagation();
        $(this).removeClass('dragover');
        const files = e.originalEvent.dataTransfer.files;
        if (files.length > 0) {
            handleMediaUpload(files[0], '#input-album-back', '#drop-zone-album-back .file-name');
        }
    });
    $(document).on('dragover dragenter', '#drop-zone-album-back', function(e) { e.preventDefault(); e.stopPropagation(); $(this).addClass('dragover'); });
    $(document).on('dragleave dragend drop', '#drop-zone-album-back', function(e) { e.preventDefault(); e.stopPropagation(); $(this).removeClass('dragover'); });
    $(document).on('change', '#input-album-back-file', function() {
        if (this.files.length > 0) handleMediaUpload(this.files[0], '#input-album-back', '#drop-zone-album-back .file-name');
    });

    // Album Extra Images Drag & Drop
    async function handleAlbumExtraImagesUpload(files) {
        const $fileName = $('#drop-zone-album-extra .file-name');
        $fileName.text("Subiendo imágenes...").css('color', '#aaa');
        try {
            for (let i = 0; i < files.length; i++) {
                const url = await MediaUpload.uploadImage(files[i]);
                currentAlbumExtraImages.push(url);
            }
            $fileName.text("¡Cargadas!").css('color', '#00ff88');
            setTimeout(() => $fileName.text(""), 2000);
            renderAlbumExtraImagesPreview();
        } catch (err) {
            $fileName.text("Error al subir").css('color', '#ff4757');
            Swal.fire('Error', 'No se pudieron subir las imágenes: ' + err.message, 'error');
        }
    }

    $(document).on('drop', '#drop-zone-album-extra', async function(e) {
        e.preventDefault(); e.stopPropagation();
        $(this).removeClass('dragover');
        const files = e.originalEvent.dataTransfer.files;
        if (files.length > 0) {
            handleAlbumExtraImagesUpload(files);
        }
    });
    $(document).on('dragover dragenter', '#drop-zone-album-extra', function(e) { e.preventDefault(); e.stopPropagation(); $(this).addClass('dragover'); });
    $(document).on('dragleave dragend drop', '#drop-zone-album-extra', function(e) { e.preventDefault(); e.stopPropagation(); $(this).removeClass('dragover'); });
    $(document).on('change', '#input-album-extra-files', function() {
        if (this.files.length > 0) {
            handleAlbumExtraImagesUpload(this.files);
        }
    });

    // Slot Extra Images Upload Handlers
    async function handleSlotExtraImagesUpload(files) {
        const $fileName = $('#drop-zone-slot-extra .file-name');
        $fileName.text("Subiendo imágenes...").css('color', '#aaa');
        try {
            for (let i = 0; i < files.length; i++) {
                const url = await MediaUpload.uploadImage(files[i]);
                currentSlotExtraImages.push(url);
            }
            $fileName.text("¡Cargadas!").css('color', '#00ff88');
            setTimeout(() => $fileName.text(""), 2000);
            renderSlotExtraImagesPreview();
        } catch (err) {
            $fileName.text("Error al subir").css('color', '#ff4757');
            Swal.fire('Error', 'No se pudieron subir las imágenes: ' + err.message, 'error');
        }
    }

    $(document).on('drop', '#drop-zone-slot-extra', async function(e) {
        e.preventDefault(); e.stopPropagation();
        $(this).removeClass('dragover');
        const files = e.originalEvent.dataTransfer.files;
        if (files.length > 0) {
            handleSlotExtraImagesUpload(files);
        }
    });
    $(document).on('dragover dragenter', '#drop-zone-slot-extra', function(e) { e.preventDefault(); e.stopPropagation(); $(this).addClass('dragover'); });
    $(document).on('dragleave dragend drop', '#drop-zone-slot-extra', function(e) { e.preventDefault(); e.stopPropagation(); $(this).removeClass('dragover'); });
    $(document).on('change', '#input-slot-extra-files', function() {
        if (this.files.length > 0) {
            handleSlotExtraImagesUpload(this.files);
        }
    });

    // Deck Drop Zone
    $(document).on('drop', '#drop-zone-deck', async function(e) {
        e.preventDefault(); e.stopPropagation();
        $(this).removeClass('dragover');
        const files = e.originalEvent.dataTransfer.files;
        if (files.length > 0) {
            handleDeckImageUpload(files[0]);
        }
    });
    $(document).on('dragover dragenter', '#drop-zone-deck', function(e) { e.preventDefault(); e.stopPropagation(); $(this).addClass('dragover'); });
    $(document).on('dragleave dragend drop', '#drop-zone-deck', function(e) { e.preventDefault(); e.stopPropagation(); $(this).removeClass('dragover'); });
    $(document).on('change', '#input-deck-file', function() {
        if (this.files.length > 0) handleDeckImageUpload(this.files[0]);
    });

    // Spirit Poster Drop Zone
    $(document).on('drop', '#drop-zone-spirit-poster', async function(e) {
        e.preventDefault(); e.stopPropagation();
        $(this).removeClass('dragover');
        const files = e.originalEvent.dataTransfer.files;
        if (files.length > 0) {
            handleMediaUpload(files[0], '#input-spirit-poster-url', '#drop-zone-spirit-poster .file-name');
        }
    });
    $(document).on('dragover dragenter', '#drop-zone-spirit-poster', function(e) { e.preventDefault(); e.stopPropagation(); $(this).addClass('dragover'); });
    $(document).on('dragleave dragend drop', '#drop-zone-spirit-poster', function(e) { e.preventDefault(); e.stopPropagation(); $(this).removeClass('dragover'); });
    $(document).on('change', '#input-spirit-poster', function() {
        if (this.files.length > 0) handleMediaUpload(this.files[0], '#input-spirit-poster-url', '#drop-zone-spirit-poster .file-name');
    });

    // Spirit Particle Asset Drop Zone
    $(document).on('drop', '#drop-zone-spirit-particle', async function(e) {
        e.preventDefault(); e.stopPropagation();
        $(this).removeClass('dragover');
        const files = e.originalEvent.dataTransfer.files;
        if (files.length > 0) {
            handleMediaUpload(files[0], '#input-spirit-particle-asset', '#drop-zone-spirit-particle .file-name');
        }
    });
    $(document).on('dragover dragenter', '#drop-zone-spirit-particle', function(e) { e.preventDefault(); e.stopPropagation(); $(this).addClass('dragover'); });
    $(document).on('dragleave dragend drop', '#drop-zone-spirit-particle', function(e) { e.preventDefault(); e.stopPropagation(); $(this).removeClass('dragover'); });
    $(document).on('change', '#input-spirit-particle-file', function() {
        if (this.files.length > 0) handleMediaUpload(this.files[0], '#input-spirit-particle-asset', '#drop-zone-spirit-particle .file-name');
    });

    // Spirit Poster Search Logic
    $(document).on('click', '#btn-spirit-poster-search', function(e) {
        e.preventDefault();
        window.searchExternalCard('#spirit-poster-search-input', '#spirit-poster-search-results', function(card) {
            $('#input-spirit-poster-url').val(card.high_res);
            $('#drop-zone-spirit-poster .file-name').text('¡Seleccionada!').css('color', '#00ff88');
            Swal.fire({
                title: 'Poster Seleccionado',
                text: card.name,
                icon: 'success',
                timer: 1000,
                showConfirmButton: false
            });
        });
    });

    $(document).on('keypress', '#spirit-poster-search-input', function(e) {
        if (e.which == 13) {
            e.preventDefault();
            $('#btn-spirit-poster-search').click();
        }
    });

    // BDD Drop Zone
    $(document).on('drop', '#drop-zone-bdd', async function(e) {
        e.preventDefault(); e.stopPropagation();
        $(this).removeClass('dragover');
        const files = e.originalEvent.dataTransfer.files;
        if (files.length > 0) {
            handleMediaUpload(files[0], '#bdd-image-url', '#drop-zone-bdd .file-name');
        }
    });
    $(document).on('dragover dragenter', '#drop-zone-bdd', function(e) { e.preventDefault(); e.stopPropagation(); $(this).addClass('dragover'); });
    $(document).on('dragleave dragend drop', '#drop-zone-bdd', function(e) { e.preventDefault(); e.stopPropagation(); $(this).removeClass('dragover'); });
    $(document).on('change', '#input-bdd-file', function() {
        if (this.files.length > 0) handleMediaUpload(this.files[0], '#bdd-image-url', '#drop-zone-bdd .file-name');
    });

    $(document).on('change', '#bdd-type', function() {
        if ($(this).val() === 'accessories') {
            $('#bdd-accessory-type-container').show();
        } else {
            $('#bdd-accessory-type-container').hide();
        }
    });

    $('#btn-queue-bdd').click(function() {
        const type = $('#bdd-type').val();
        const name = $('#bdd-name').val().trim();
        const imageUrl = $('#bdd-image-url').val().trim();
        const tcg = $('#bdd-tcg').val();
        const expansion = $('#bdd-expansion').val().trim();
        const rarity = $('#bdd-rarity').val().trim();
        const price = $('#bdd-price').val().trim();

        if (!name || !imageUrl) {
            Swal.fire('Atención', 'El nombre y la imagen son obligatorios.', 'warning');
            return;
        }

        let finalRarity = rarity;
        let finalExpansion = expansion;
        if (type === 'accessories') {
            finalRarity = $('#bdd-accessory-type').val() || 'sleeves';
            finalExpansion = finalRarity;
        }

        bddQueue.push({
            name,
            image_url: imageUrl,
            expansion: finalExpansion,
            rarity: finalRarity,
            tcg,
            price,
            type,
            user_id: currentUser.id,
            holo_effect: $('#bdd-holo-effect').val(),
            custom_mask_url: $('#bdd-custom-mask').val()
        });

        renderPendingBdd();
        resetBddForm();
        Swal.fire({ icon: 'success', title: 'Añadido a la cola', timer: 1000, showConfirmButton: false, toast: true, position: 'top-end' });
    });

    $('#btn-save-bdd-batch').click(async function() {
        if (bddQueue.length === 0) return;

        Swal.fire({ title: 'Guardando en BDD...', text: `Subiendo ${bddQueue.length} elementos.`, allowOutsideClick: false, didOpen: () => Swal.showLoading() });

        try {
            const { error } = await _supabase.from('viking_data').insert(bddQueue);
            if (error) throw error;

            Swal.fire('¡Éxito!', 'Todos los elementos han sido guardados en la BDD global.', 'success');
            bddQueue = [];
            renderPendingBdd();
        } catch (err) {
            console.error(err);
            Swal.fire('Error', 'No se pudo guardar la cola: ' + err.message, 'error');
        }
    });

    function renderPendingBdd() {
        const $container = $('#pending-bdd-container');
        const $grid = $('#pending-bdd-grid');
        $grid.empty();

        if (bddQueue.length === 0) {
            $container.hide();
            return;
        }

        $container.show();

        bddQueue.forEach((item, index) => {
            const $el = $(`
                <div class="fast-result-item" style="position: relative; width: 80px; height: 110px;" title="${item.name}">
                    <img src="${optImg(item.image_url, 200)}" alt="${item.name}" style="width: 100%; height: 80px; object-fit: cover; border-radius: 4px;">
                    <span style="font-size: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; color: #fff;">${item.name}</span>
                    <div class="btn-delete-card-top" style="top: -5px; right: -5px; width: 20px; height: 20px; font-size: 10px; line-height: 20px;" data-index="${index}">
                        <i class="fas fa-times"></i>
                    </div>
                </div>
            `);

            $el.find('.btn-delete-card-top').click(function(e) {
                e.stopPropagation();
                bddQueue.splice(index, 1);
                renderPendingBdd();
            });

            $grid.append($el);
        });
    }

    function resetBddForm() {
        $('#bdd-type').val('card');
        $('#bdd-accessory-type').val('sleeves');
        $('#bdd-accessory-type-container').hide();
        $('#bdd-name').val('');
        $('#bdd-image-url').val('');
        $('#bdd-expansion').val('');
        $('#bdd-rarity').val('');
        $('#bdd-price').val('');
        $('#drop-zone-bdd .file-name').text('');
        $('#bdd-holo-effect').val('').trigger('change');
        $('#bdd-custom-mask').val('');

        // Reset tabs
        $('.admin-section#view-bdd .slot-tab-btn').removeClass('active');
        $('.admin-section#view-bdd .slot-tab-btn[data-tab="bdd-tab-identidad"]').addClass('active');
        $('.admin-section#view-bdd .slot-tab-content').removeClass('active');
        $('#bdd-tab-identidad').addClass('active');
    }

    async function handleDeckImageUpload(file) {
        const $fileName = $('#drop-zone-deck .file-name');
        $fileName.text("Subiendo...").css('color', '#aaa');
        try {
            // Limite de cartas por deck
            if (localDeckCards.length >= (currentUser.max_cards_per_deck || 60)) {
                Swal.fire('Límite alcanzado', `Este deck ya tiene el máximo de ${currentUser.max_cards_per_deck || 60} cartas permitidas.`, 'warning');
                $fileName.text("");
                return;
            }

            const url = await MediaUpload.uploadImage(file);
            const newCard = {
                localId: 'new_' + Date.now(),
                deck_id: currentDeckId,
                image_url: url,
                name: file.name.split('.')[0],
                quantity: 1,
                position: localDeckCards.length
            };
            localDeckCards.push(newCard);

            $fileName.text("¡Añadida!").css('color', '#00ff88');
            setTimeout(() => $fileName.text(""), 2000);
            renderDeckCardsLocal();
        } catch (err) {
            $fileName.text("Error al subir").css('color', '#ff4757');
            Swal.fire('Error', 'No se pudo añadir al deck: ' + err.message, 'error');
        }
    }

    window.handleMediaUpload = async function(file, inputSelector, nameSelector) {
        $(nameSelector).text("Subiendo...").css('color', '#aaa');
        try {
            const url = await MediaUpload.uploadImage(file);
            $(inputSelector).val(url);
            $(nameSelector).text("¡Imagen subida!").css('color', '#00ff88');
            Swal.fire({
                title: '¡Subida Exitosa!',
                text: 'Imagen cargada con éxito',
                icon: 'success',
                timer: 1500,
                showConfirmButton: false,
                toast: true,
                position: 'top-end'
            });
        } catch (err) {
            $(nameSelector).text("Error al subir").css('color', '#ff4757');
            Swal.fire('Error', 'No se pudo subir la imagen: ' + err.message, 'error');
        }
    }

    $(document).on('change', '#input-spirit-files', function() {
        if (this.files.length > 0) {
            droppedGltfFile = null;
            droppedExtraFiles = [];
            processSpiritFiles(this.files);
        }
    });

    $('#btn-open-upload-spirit').click(function() {
        // Reset form
        $('#spirit-modal-title').text('Subir Nuevo Compañero');
        $('#edit-spirit-id').val('');
        $('#input-spirit-name').val('');
        $('#input-spirit-animation').val('orbit');
        $('#input-spirit-particle-movement').val('falling');
        $('#input-spirit-scale').val(1.8);
        $('#input-spirit-poster-url').val('');
        $('#input-spirit-particle-asset').val(''); // Clear hidden input
        $('#input-spirit-storage').val('primary');
        $('#drop-zone-spirit-poster .file-name').text('');
        $('#drop-zone-spirit-particle .file-name').text('');
        $('#spirit-poster-search-input').val('');
        $('#spirit-poster-search-results').empty();
        droppedGltfFile = null;
        droppedExtraFiles = [];
        originalSpiritPoster = '';
        originalSpiritTexture = '';
        updateSpiritDropZoneUI(null);
        $('#spirit-upload-modal').addClass('active');
    });

    $('#close-spirit-upload-modal').click(function() {
        $('#spirit-upload-modal').removeClass('active');
    });

    $('#btn-save-spirit').click(async function() {
        const name = $('#input-spirit-name').val();
        const editId = $('#edit-spirit-id').val();
        let gltfFile = droppedGltfFile;
        let extraFiles = droppedExtraFiles;
        const animation = $('#input-spirit-animation').val();
        const voiceType = $('#input-spirit-voice').val() || 'hombreAdulto';
        const particleAsset = $('#input-spirit-particle-asset').val() || 'cerezo.png';
        const particleMovement = $('#input-spirit-particle-movement').val();
        const scale = parseFloat($('#input-spirit-scale').val()) || 1.8;
        const isPublic = $('#input-spirit-public').is(':checked');
        const posterUrl = $('#input-spirit-poster-url').val();

        if (!name) {
            Swal.fire('Atención', 'El nombre es obligatorio', 'warning');
            return;
        }

        if (!editId && !gltfFile) {
            Swal.fire('Atención', 'El archivo GLTF es obligatorio para nuevos asistentes', 'warning');
            return;
        }

        // Se comprime el modelo antes de subirlo (malla al 8 %, texturas a 1024 px
        // y Draco). Si el navegador no puede, se sube el original sin avisar.
        let optimization = null;
        let previewFile = null;
        if (gltfFile && window.ModelOptimizer && window.ModelOptimizer.isAvailable()) {
            Swal.fire({
                title: 'Optimizando modelo…',
                html: '<small id="spirit-optimize-step">Preparando…</small>',
                allowOutsideClick: false,
                didOpen: () => { Swal.showLoading(); }
            });
            const optimized = await window.ModelOptimizer.optimize(
                [gltfFile, ...extraFiles],
                (message) => {
                    const step = document.getElementById('spirit-optimize-step');
                    if (step) step.textContent = message;
                },
                { requestPreview: !posterUrl, nameHint: gltfFile.name }
            );
            if (optimized.stats) {
                gltfFile = optimized.files[0];
                extraFiles = [];
                previewFile = optimized.preview;
                optimization = optimized.stats;
            } else {
                console.info('[Asistentes] Se sube sin optimizar:', optimized.skipped);
            }
        }

        Swal.fire({
            title: editId ? 'Actualizando Compañero...' : 'Subiendo Compañero...',
            allowOutsideClick: false,
            didOpen: () => { Swal.showLoading(); }
        });

        try {
            let gltfUrl = null;
            let textureUrl = null;
            let alternateError = null;
            const storage = $('#input-spirit-storage').val() || 'primary';

            if (gltfFile) {
                // El servidor alterno evita el egress del principal.
                if (storage === 'alternate' && window.MediaUpload?.uploadModelFiles) {
                    try {
                        const result = await window.MediaUpload.uploadModelFiles([gltfFile, ...extraFiles]);
                        gltfUrl = result.url;
                        const texture = result.files.find(f => /\.(png|jpe?g|webp)$/i.test(f.name));
                        if (texture) textureUrl = texture.url;
                    } catch (err) {
                        alternateError = err;
                        console.warn('El servidor alterno no pudo subir el modelo, se usa el principal:', err);
                    }
                }

                if (!gltfUrl) {
                    // 1. Upload into a unique folder to preserve relative paths
                    const folderId = Date.now() + '_' + Math.floor(Math.random() * 1000);

                    // Upload main GLTF
                    const gltfPath = `models/${folderId}/${gltfFile.name}`;
                    const { data: gltfData, error: gltfErr } = await _supabase.storage
                        .from('spirits')
                        .upload(gltfPath, gltfFile, { cacheControl: 'public, max-age=31536000, immutable' });

                    if (gltfErr) throw gltfErr;
                    gltfUrl = _supabase.storage.from('spirits').getPublicUrl(gltfPath).data.publicUrl;

                    // 2. Upload extra files (textures, bin, etc.) into the SAME folder
                    for (const file of extraFiles) {
                        const path = `models/${folderId}/${file.name}`;
                        const { error: extraErr } = await _supabase.storage
                            .from('spirits')
                            .upload(path, file, { cacheControl: 'public, max-age=31536000, immutable' });
                        if (extraErr) console.warn("Error subiendo archivo extra:", file.name, extraErr);

                        // If it's an image, we might use it as the main texture if needed
                        if (file.type.startsWith('image/')) {
                            textureUrl = _supabase.storage.from('spirits').getPublicUrl(path).data.publicUrl;
                        }
                    }
                }
            }

            // El modelo optimizado es un único .glb con las texturas dentro, así
            // que ya no queda una imagen suelta que usar de miniatura. Si no hay
            // póster, se sube la textura del modelo reducida para que las rejillas
            // nunca tengan que pedir la textura original a Storage.
            if (gltfUrl && !textureUrl && !posterUrl && previewFile && window.MediaUpload?.uploadImage) {
                try {
                    textureUrl = await window.MediaUpload.uploadImage(previewFile);
                } catch (err) {
                    console.warn('No se pudo subir la miniatura del modelo:', err);
                }
            }

            // 3. Save to DB
            const spiritData = {
                name: name,
                animation_type: animation,
                voice_type: voiceType,
                particle_asset: particleAsset,
                particle_movement_type: particleMovement,
                scale: scale,
                is_public: isPublic,
                poster_url: posterUrl,
                user_id: currentUser.id
            };

            if (gltfUrl) {
                spiritData.gltf_url = gltfUrl;
                spiritData.texture_url = textureUrl;
            }

            let dbErr;
            if (editId) {
                const { error } = await _supabase
                    .from('spirits')
                    .update(spiritData)
                    .eq('id', editId);
                dbErr = error;
            } else {
                const { error } = await _supabase
                    .from('spirits')
                    .insert([spiritData]);
                dbErr = error;
            }

            if (dbErr) throw dbErr;

            if (editId) {
                if (originalSpiritPoster && originalSpiritPoster !== posterUrl) {
                    MediaUpload.deleteImage(originalSpiritPoster, { table: 'spirits', id: editId });
                }
                if (gltfUrl && originalSpiritTexture && originalSpiritTexture !== textureUrl) {
                    MediaUpload.deleteImage(originalSpiritTexture, { table: 'spirits', id: editId });
                }
                originalSpiritPoster = posterUrl || '';
                if (gltfUrl) originalSpiritTexture = textureUrl || '';
            }

            Swal.fire({
                icon: 'success',
                title: editId ? 'Compañero actualizado correctamente' : 'Compañero subido correctamente',
                html: [
                    optimization ? `Modelo optimizado: <b>${window.ModelOptimizer.formatStats(optimization)}</b>` : null,
                    alternateError
                        ? `Se guardó en el servidor principal porque el alterno no lo aceptó:<br><small>${escapeHtml(alternateError.message || String(alternateError))}</small>`
                        : null
                ].filter(Boolean).join('<br><br>') || undefined
            });
            $('#spirit-upload-modal').removeClass('active');
            loadSpirits();
        } catch (err) {
            console.error(err);
            Swal.fire('Error', 'No se pudo guardar el asistente: ' + (err.message || ''), 'error');
        }
    });

    function escapeHtml(value) {
        return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    // Toggle Public/Private from list (Albums, Decks, Spirits)
    // --- Chatbot Config Actions ---
    $(document).on('click', '.btn-save-slot', async function() {
        const $card = $(this).closest('.bot-slot-card');
        const type = $card.data('type');
        const content = $card.find('.slot-content').val().trim();
        const isActive = $card.find('.toggle-slot').is(':checked');
        const redirect = $card.find('.slot-redirect').val();
        const duration = parseInt($card.find('.slot-duration').val()) || 5;
        const viewType = $card.find('.slot-view-type').val() || 'all';

        if (!content && isActive) {
            Swal.fire('Atención', 'Si el mensaje está activo, debe tener contenido.', 'warning');
            return;
        }

        Swal.fire({ title: 'Guardando...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });

        try {
            const msgData = {
                user_id: currentUser.id,
                type: type,
                content: content,
                is_active: isActive,
                redirect_url: redirect || null,
                duration: duration,
                view_type: 'public:' + viewType
            };

            const { error } = await _supabase
                .from('bot_messages')
                .upsert(msgData, { onConflict: 'user_id,type' });

            if (error) throw error;

            Swal.fire({ title: '¡Configuración Guardada!', icon: 'success', timer: 1500, showConfirmButton: false });
        } catch (err) {
            console.error(err);
            Swal.fire('Error', 'No se pudo guardar la configuración: ' + err.message, 'error');
        }
    });

    // --- Share Modal Close & Actions ---
    $(document).on('click', '#close-share-modal, #share-overlay', function(e) {
        if (e.target === this || $(this).hasClass('close-btn')) {
            $('#share-overlay').removeClass('active');
        }
    });

    $(document).on('click', '#btn-copy-share-link', function() {
        const input = document.getElementById('share-link-input');
        input.select();
        input.setSelectionRange(0, 99999);
        navigator.clipboard.writeText(input.value);

        const $btn = $(this);
        const originalHtml = $btn.html();
        $btn.html('<i class="fas fa-check"></i>').css('background', '#22c55e');
        setTimeout(() => {
            $btn.html(originalHtml).css('background', '');
        }, 2000);

        Swal.fire({
            icon: 'success',
            title: 'Enlace copiado',
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2000
        });
    });

    // --- Organize Modal Listeners ---
    $(document).on('click', '#btn-organize-albums', function(e) { e.preventDefault(); openOrganizeModal('albums'); });
    $(document).on('click', '#btn-organize-decks', function(e) { e.preventDefault(); openOrganizeModal('decks'); });
    $(document).on('click', '#btn-organize-cards', function(e) { e.preventDefault(); openOrganizeModal('cards'); });
    $(document).on('click', '#close-organize-modal, #btn-finish-organize', function() { $('#organize-modal').removeClass('active'); });

    // --- Accessories Modal Listeners ---
    $(document).on('click', '#btn-deck-accessories', function(e) {
        e.preventDefault();
        if (!currentUser) {
            const cached = localStorage.getItem('tcg_session');
            if (cached) {
                try { currentUser = JSON.parse(cached); } catch(_) {}
            }
        }
        $('#accessories-modal').addClass('active');
        loadAndRenderAccessories();
        // Select the first tab on open
        $('.acc-tab-btn[data-tab="sleeves"]').click();
    });

    $(document).on('click', '#close-accessories-modal, #btn-save-accessories-modal', function() {
        $('#accessories-modal').removeClass('active');
    });

    $(document).on('click', '.acc-tab-btn', function() {
        const tab = $(this).data('tab');
        $('.acc-tab-btn').removeClass('active');
        $(this).addClass('active');

        $('.acc-tab-pane').removeClass('active');
        $(`#pane-${tab}`).addClass('active');
    });

    $(document).on('click', '.selected-acc-preview-card', function() {
        const tab = $(this).data('target-tab');
        $(`.acc-tab-btn[data-tab="${tab}"]`).click();
    });

    $(document).on('change', '.toggle-public', async function() {
        const id = $(this).data('id');
        const type = $(this).data('type');
        const isChecked = $(this).is(':checked');
        const $label = $(this).parent().next();
        const $card = $(this).closest('.album-card, .spirit-card');

        // Optimistic UI update
        $label.text(isChecked ? 'Público' : 'Privado');
        if ($card.length) {
            $card.css('transition', 'opacity 0.3s ease');
            $card.css('opacity', isChecked ? '1' : '0.7');
        }

        const { error } = await _supabase
            .from(type)
            .update({ is_public: isChecked })
            .eq('id', id);

        if (error) {
            console.error('Error updating visibility:', error);
            if (error.code === '42703' || (error.message && error.message.includes('is_public'))) {
                Swal.fire('Error de Base de Datos', 'La columna "is_public" no existe en la tabla ' + type + '.', 'error');
            } else {
                Swal.fire({
                    title: 'Error',
                    text: 'No se pudo actualizar la visibilidad',
                    icon: 'error',
                    toast: true,
                    position: 'top-end',
                    timer: 3000,
                    showConfirmButton: false
                });
            }
            // Revert UI if error
            $(this).prop('checked', !isChecked);
            $label.text(!isChecked ? 'Público' : 'Privado');
            if ($card.length) $card.css('opacity', !isChecked ? '1' : '0.7');
        }
    });
});

function updateSpiritDropZoneUI(files) {
    const $zone = $('#drop-zone-spirit');
    const $fileName = $zone.find('.file-name');
    if (files && files.length > 0) {
        let html = "";
        if (droppedGltfFile) {
            html += `<div style="color: #00d2ff; font-weight: bold; margin-bottom: 5px;"><i class="fas fa-file-code"></i> Principal: ${droppedGltfFile.name}</div>`;
        }
        if (droppedExtraFiles.length > 0) {
            html += `<div style="font-size: 11px; color: #aaa;"><i class="fas fa-paperclip"></i> ${droppedExtraFiles.length} archivos adicionales</div>`;
        }
        $fileName.html(html);
        $zone.find('p').hide();
        $zone.find('i.fa-cloud-upload-alt').hide();
    } else {
        $fileName.text('');
        $zone.find('p').show();
        $zone.find('i.fa-cloud-upload-alt').show();
    }
}

function processSpiritFiles(files) {
    const fileArray = Array.from(files);
    let foundGltf = false;

    fileArray.forEach(file => {
        const name = file.name.toLowerCase();
        if (!foundGltf && (name.endsWith('.gltf') || name.endsWith('.glb'))) {
            droppedGltfFile = file;
            foundGltf = true;
        } else {
            droppedExtraFiles.push(file);
        }
    });

    updateSpiritDropZoneUI(fileArray);
}

function editSpirit(spirit) {
    $('#spirit-modal-title').text('Editar Compañero: ' + spirit.name);
    $('#edit-spirit-id').val(spirit.id);
    $('#input-spirit-name').val(spirit.name);
    $('#input-spirit-animation').val(spirit.animation_type || 'orbit');
    $('#input-spirit-voice').val(spirit.voice_type || 'hombreAdulto');
    $('#input-spirit-particle-asset').val(spirit.particle_asset || '');
    $('#input-spirit-particle-movement').val(spirit.particle_movement_type || 'falling');
    $('#input-spirit-scale').val(spirit.scale || 1.8);
    $('#input-spirit-public').prop('checked', spirit.is_public !== false);
    $('#input-spirit-poster-url').val(spirit.poster_url || '');
    $('#input-spirit-storage').val(/cloudinary\.com/.test(spirit.gltf_url || '') ? 'alternate' : 'primary');
    originalSpiritPoster = spirit.poster_url || '';
    originalSpiritTexture = spirit.texture_url || '';

    // UI Status
    $('#drop-zone-spirit-poster .file-name').text(spirit.poster_url ? '¡Cargado!' : '').css('color', '#00ff88');
    $('#drop-zone-spirit-particle .file-name').text(spirit.particle_asset ? '¡Cargado!' : '').css('color', '#00ff88');
    $('#spirit-poster-search-input').val('');
    $('#spirit-poster-search-results').empty();

    // Reset file selection for edit (optional)
    droppedGltfFile = null;
    droppedExtraFiles = [];
    updateSpiritDropZoneUI(null);

    $('#spirit-upload-modal').addClass('active');
}

// Auth Functions
async function checkSession() {
    try {
        const { data: { session } } = await _supabase.auth.getSession();
        if (session) {
            const { data: user, error } = await _supabase
                .from('usuarios')
                .select('*')
                .eq('id', session.user.id)
                .single();

            if (user) {
                currentUser = user;
                localStorage.setItem('tcg_session', JSON.stringify(user));
                if (session.access_token) {
                    localStorage.setItem('viking_auth_tokens', JSON.stringify({
                        access_token: session.access_token,
                        refresh_token: session.refresh_token || ''
                    }));
                }
                showAuthenticatedContent();
                return;
            } else if (error) {
                console.warn("Error fetching user, checking cache...", error);
            }
        }
    } catch (e) {
        console.error("Session check failed:", e);
    }

    // La caché de localStorage solo se acepta sin conexión (panel offline). Con
    // red, si Supabase no devuelve una sesión válida se va al login: un
    // localStorage manipulado no debe abrir el panel.
    const cachedUser = localStorage.getItem('tcg_session');
    if (cachedUser && navigator.onLine === false) {
        currentUser = JSON.parse(cachedUser);
        console.log("Using cached session for offline access");
        showAuthenticatedContent();
    } else {
        showLoginView();
    }
}

async function handleLogin() {
    const userInput = $('#login-username').val().trim();
    const password = $('#login-password').val().trim();

    if (!userInput || !password) {
        Swal.fire('Atención', 'Por favor, completa todos los campos', 'warning');
        return;
    }

    let emails = [userInput];

    if (!userInput.includes('@')) {
        // El correo real se resuelve con la RPC: desde la migración M_ la clave
        // anónima ya no puede leer usuarios.email.
        const { data: resolvedEmail } = await _supabase
            .rpc('get_login_email', { p_identifier: userInput });

        emails = [...new Set([
            resolvedEmail,
            `${userInput}@tcgdual.com`,
            `${userInput}@vikingtcg.xyz`,
            `${userInput}@vikingtcg.com`
        ].filter(Boolean))];
    }

    let data = null;
    let error = null;
    for (const email of emails) {
        const response = await _supabase.auth.signInWithPassword({
            email,
            password: password,
        });
        if (!response.error) {
            data = response.data;
            error = null;
            break;
        }
        error = response.error;
    }

    if (error) {
        Swal.fire('Error', 'Error al iniciar sesión: ' + error.message, 'error');
    } else {
        const { data: profile } = await _supabase
            .from('usuarios')
            .select('id, username, store_name, store_logo, is_store, role, whatsapp_link, messenger_link, selected_spirit_id, max_albums, max_pages, max_decks, max_cards_per_deck, allowed_spirit_ids, has_tracking, has_clients, has_auctions, has_events, max_events, auction_reset_date, monthly_created_count, monthly_bid_count')
            .eq('id', data.user.id)
            .single();

        currentUser = profile;
        localStorage.setItem('tcg_session', JSON.stringify(profile));
        if (data?.session?.access_token) {
            localStorage.setItem('viking_auth_tokens', JSON.stringify({
                access_token: data.session.access_token,
                refresh_token: data.session.refresh_token || ''
            }));
        }
        // Use relative path for better offline/local support
        window.location.href = './admin.html';
    }
}

async function handleLogout() {
    await window.tcgSignOut();
    currentUser = null;
    window.location.replace('login.html');
}

function showLoginView() {
    // admin.html ya no tiene modal de login: se usa la vista dedicada login.html.
    // Otras vistas (constrcutorDecks.html) conservan su modal propio.
    if (!$('#login-modal').length) {
        const page = window.location.pathname.split('/').pop() || 'admin.html';
        const next = encodeURIComponent(`${page}${window.location.search}`);
        window.location.replace(`login.html?next=${next}`);
        return;
    }
    $('body').removeClass('public-body');
    $('#login-modal').addClass('active');
    $('#authenticated-content').hide();
}

function initTheme() {
    const savedTheme = localStorage.getItem('tcg_theme') || 'theme-dark';
    applyTheme(savedTheme);
}

function applyTheme(theme) {
    $('body').removeClass('theme-light theme-medium theme-dark theme-purple').addClass(theme);
    localStorage.setItem('tcg_theme', theme);

    // Update theme icons
    $('.theme-btn, .theme-btn-small').removeClass('active');
    $(`.theme-btn[data-theme="${theme}"], .theme-btn-small[data-theme="${theme}"]`).addClass('active');
}

async function showAuthenticatedContent() {
    document.body.setAttribute('data-chatbot', 'on');
    $('body').addClass('public-body');
    initTheme(); // Ensure theme is applied after showing content
    $('#login-modal').removeClass('active');
    $('#authenticated-content').show();
    $('#welcome-message').text(`Panel de ${currentUser.username}`);

    // Update floating panel
    $('#top-panel').show();
    if (currentUser.is_store) {
        $('#dropdown-user-logo').show().attr('src', (window.storeLogoUrl?window.storeLogoUrl(currentUser.store_logo):currentUser.store_logo) || 'https://midominio.com/placeholder-logo.png');
        $('#dropdown-user-name').text(currentUser.store_name || currentUser.username);
        $('#dropdown-user-role').hide();
    } else {
        $('#dropdown-user-logo').hide();
        $('#dropdown-user-name').text(currentUser.username);
        $('#dropdown-user-role').hide();
    }

    if (currentUser) {
        if (currentUser.role === 'admin') {
            $('#btn-users-panel').show();
            $('#btn-packages').show();
            $('#admin-upload-container').show();
        } else {
            $('#btn-users-panel').hide();
            $('#btn-packages').hide();
            $('#admin-upload-container').hide();
        }
    }

    // Show/Hide feature tiles based on permissions
    if (currentUser.has_tracking) $('#btn-tracking').show(); else $('#btn-tracking').hide();
    if (currentUser.has_clients) $('#btn-clientes').show(); else $('#btn-clientes').hide();
    if (currentUser.has_auctions) {
        $('#btn-subastas').show();
        $('#menu-btn-subastas').show();
    } else {
        $('#btn-subastas').hide();
        $('#menu-btn-subastas').hide();
    }

    // Claims Integration
    if (currentUser.is_store || currentUser.role === 'admin' || currentUser.role === 'admin_store' || currentUser.role === 'tienda') {
        $('#btn-claims, #menu-btn-claims').show();
        $('#btn-admin-claims, #menu-btn-admin-claims').show();
    } else {
        // If not a store, maybe they won something? Show only management
        $('#btn-admin-claims, #menu-btn-admin-claims').show();
    }

    if (currentUser.has_events !== false) $('#btn-eventos').show(); else $('#btn-eventos').hide();

    // Upgrade button for starter users
    if (currentUser.role === 'starter' || currentUser.role === 'user') {
        $('#upgrade-button-container').html(`
            <button id="btn-upgrade-plan" class="btn-upgrade">
                <i class="fas fa-rocket"></i> Upgrade a Premium
            </button>
        `);
    } else {
        $('#upgrade-button-container').empty();
    }

    // Generate public store link
    const identifier = currentUser.is_store && currentUser.store_name ? encodeURIComponent(currentUser.store_name) : encodeURIComponent(currentUser.username);
    const publicUrl = `${window.location.origin}/${identifier}`;

    const linkHtml = `
        <div class="share-card">
            <div class="share-info">
                <i class="fas fa-link"></i>
                <span>Enlace de tu tienda:</span>
                <input type="text" id="public-link-input" value="${publicUrl}" readonly>
            </div>
            <button onclick="copyPublicLink()" class="btn btn-copy">
                <i class="fas fa-copy"></i> Copiar
            </button>
            <a href="${publicUrl}" target="_blank" class="btn btn-visit">
                <i class="fas fa-external-link-alt"></i> Visitar
            </a>
        </div>
    `;
    $('#store-link-container').html(linkHtml);

    showView('main-dashboard');
    $('#nav-btn-auctions-won').attr('style', 'display: flex !important');
    loadWonAuctions();

    // Apply store customization to dashboard tiles
    await applyStoreCustomizationsToAdmin();

    // Load store contact data
    $('#store-whatsapp').val(currentUser.whatsapp_link || '');
    $('#store-messenger').val(currentUser.messenger_link || '');

    // Load current spirit for floating companion
    if (currentUser.selected_spirit_id) {
        const { data: spiritData } = await _supabase
            .from('spirits')
            .select('*')
            .eq('id', currentUser.selected_spirit_id)
            .single();
        if (spiritData) {
            window.currentSpirit = spiritData;
        }
    }

    // Fetch additional data for CompanionBot
    try {
        const [{ data: botMessages }, { data: sealedProducts }] = await Promise.all([
            _supabase.from('bot_messages').select('*').eq('user_id', currentUser.id).eq('is_active', true),
            _supabase.from('sealed_products').select('id').eq('user_id', currentUser.id).limit(1),
            // Data priming: Fetch decks to ensure they are in Service Worker cache
            _supabase.from('decks').select('*').eq('user_id', currentUser.id).order('position', { ascending: true }).order('id', { ascending: true })
        ]);

        window.currentStoreDataForBot = {
            user: currentUser,
            customMessages: botMessages || [],
            hasSealed: sealedProducts && sealedProducts.length > 0
        };
    } catch (e) {
        console.warn("Error fetching data for CompanionBot:", e);
        window.currentStoreDataForBot = {
            user: currentUser,
            customMessages: [],
            hasSealed: false
        };
    }

    if (typeof initMichatbot === 'function') initMichatbot(true);
}

function copyPublicLink() {
    const copyText = document.getElementById("public-link-input");
    copyText.select();
    copyText.setSelectionRange(0, 99999); // For mobile devices
    navigator.clipboard.writeText(copyText.value);

    const btn = document.querySelector('.btn-copy');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-check"></i> ¡Copiado!';
    btn.classList.add('btn-success');

    setTimeout(() => {
        btn.innerHTML = originalText;
        btn.classList.remove('btn-success');
    }, 2000);
}

// Data Functions
// Deck Functions
window.userDecksCache = [];

async function loadDecks() {
    const scrollPos = captureScroll();
    if ($('#deck-list').children().length === 0) {
        $('#deck-list').html('<div class="loading">Cargando decks...</div>');
    }

    let { data: decks, error } = await _supabase
        .from('decks')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('position', { ascending: true })
        .order('id', { ascending: true });

    if (error) {
        console.warn("Error loading decks, trying to continue...", error);
        if (!decks) {
            $('#deck-list').html('<div class="error">Error al cargar decks. Revisa tu conexión.</div>');
            return;
        }
    }

    if (!decks || decks.length === 0) {
        window.userDecksCache = [];
        $('#deck-list').html('<div class="empty">No tienes decks. Crea uno para empezar.</div>');
        return;
    }

    window.userDecksCache = decks;
    populateDeckFilterOptions(decks);
    renderFilteredDecks(scrollPos);
}

function populateDeckFilterOptions(decks) {
    const $select = $('#filter-deck-tag');
    const currentVal = $select.length ? ($select.val() || '') : '';

    const customTags = new Set();
    (decks || []).forEach(d => {
        if (d.format_tag && d.format_tag.trim()) {
            customTags.add(d.format_tag.trim());
        }
    });
    if (window.availableCustomTags && Array.isArray(window.availableCustomTags)) {
        window.availableCustomTags.forEach(t => {
            if (t && t.trim()) customTags.add(t.trim());
        });
    }

    if ($select.length) {
        let html = '<option value="">TODOS</option>';
        customTags.forEach(tag => {
            html += `<option value="${escapeHtml(tag)}">${escapeHtml(tag)}</option>`;
        });
        $select.html(html);
        $select.val(currentVal);
    }

    updateDeckEditorTagSelects();
}

function updateDeckEditorTagSelects(selectedVal) {
    const decks = window.userDecksCache || [];
    const customTags = new Set();
    decks.forEach(d => {
        if (d.format_tag && d.format_tag.trim()) {
            customTags.add(d.format_tag.trim());
        }
    });
    if (window.availableCustomTags && Array.isArray(window.availableCustomTags)) {
        window.availableCustomTags.forEach(t => {
            if (t && t.trim()) customTags.add(t.trim());
        });
    }

    let html = '<option value=""></option>';
    customTags.forEach(tag => {
        html += `<option value="${escapeHtml(tag)}">${escapeHtml(tag)}</option>`;
    });

    const $nexusSelect = $('#nexus-input-deck-format');
    const $mobileSelect = $('#input-deck-format');

    const currNexus = selectedVal !== undefined ? selectedVal : ($nexusSelect.val() || '');
    const currMobile = selectedVal !== undefined ? selectedVal : ($mobileSelect.val() || '');

    if ($nexusSelect.length) {
        $nexusSelect.html(html);
        $nexusSelect.val(currNexus);
    }
    if ($mobileSelect.length) {
        $mobileSelect.html(html);
        $mobileSelect.val(currMobile);
    }
}

function setDeckFormatTag(tag) {
    const val = tag ? tag.trim() : '';
    updateDeckEditorTagSelects(val);
}

function openTagManagementModal() {
    function getAllTags() {
        const decks = window.userDecksCache || [];
        const customTags = new Set();
        decks.forEach(d => {
            if (d.format_tag && d.format_tag.trim()) {
                customTags.add(d.format_tag.trim());
            }
        });
        if (window.availableCustomTags && Array.isArray(window.availableCustomTags)) {
            window.availableCustomTags.forEach(t => {
                if (t && t.trim()) customTags.add(t.trim());
            });
        }
        return Array.from(customTags);
    }

    function renderModalTableHtml() {
        const tags = getAllTags();
        const decks = window.userDecksCache || [];

        let rowsHtml = '';
        if (tags.length === 0) {
            rowsHtml = `<tr><td colspan="3" style="text-align: center; color: #888; padding: 15px;">No hay tags creados aún.</td></tr>`;
        } else {
            tags.forEach(tag => {
                const count = decks.filter(d => (d.format_tag || '').trim().toLowerCase() === tag.toLowerCase()).length;
                rowsHtml += `
                    <tr style="border-bottom: 1px solid rgba(255,255,255,0.08);">
                        <td style="padding: 10px 12px; text-align: left; font-weight: 700;">
                            <span class="badge-format-tag" style="background: rgba(0,210,255,0.15); color: #00d2ff; border: 1px solid rgba(0,210,255,0.3); padding: 4px 10px; border-radius: 6px; font-size: 0.85rem; display: inline-block;">
                                <i class="fas fa-tag"></i> ${escapeHtml(tag)}
                            </span>
                        </td>
                        <td style="padding: 10px 12px; text-align: center; font-size: 0.8rem; color: #aaa;">
                            ${count} ${count === 1 ? 'deck' : 'decks'}
                        </td>
                        <td style="padding: 10px 12px; text-align: right; white-space: nowrap;">
                            <button type="button" class="btn-action-edit-tag" data-tag="${escapeHtml(tag)}" style="background: rgba(255,193,7,0.2); border: 1px solid #ffc107; color: #ffc107; padding: 5px 10px; border-radius: 6px; cursor: pointer; margin-right: 6px; font-size: 0.75rem;" title="Editar / Renombrar">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button type="button" class="btn-action-delete-tag" data-tag="${escapeHtml(tag)}" style="background: rgba(255,71,87,0.2); border: 1px solid #ff4757; color: #ff4757; padding: 5px 10px; border-radius: 6px; cursor: pointer; font-size: 0.75rem;" title="Eliminar">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                `;
            });
        }

        return `
            <div style="font-family: inherit; text-align: left;">
                <div style="display: flex; gap: 8px; margin-bottom: 20px;">
                    <input type="text" id="modal-input-new-tag" placeholder="Nombre del nuevo tag..." style="flex: 1; background: rgba(0,0,0,0.4); border: 1px solid rgba(0,210,255,0.4); color: #fff; padding: 8px 12px; border-radius: 8px; font-size: 0.85rem; outline: none;">
                    <button type="button" id="modal-btn-add-tag" style="background: #00d2ff; color: #000; border: none; font-weight: 700; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-size: 0.85rem; display: flex; align-items: center; gap: 6px;">
                        <i class="fas fa-plus"></i> Crear Tag
                    </button>
                </div>
                <div style="max-height: 280px; overflow-y: auto; border: 1px solid rgba(255,255,255,0.1); border-radius: 10px; background: rgba(0,0,0,0.2);">
                    <table style="width: 100%; border-collapse: collapse; font-size: 0.85rem;">
                        <thead>
                            <tr style="background: rgba(255,255,255,0.05); border-bottom: 1px solid rgba(255,255,255,0.1); text-transform: uppercase; font-size: 0.75rem; color: #aaa;">
                                <th style="padding: 10px 12px; text-align: left;">Tag</th>
                                <th style="padding: 10px 12px; text-align: center;">Uso</th>
                                <th style="padding: 10px 12px; text-align: right;">Acciones</th>
                            </tr>
                        </thead>
                        <tbody id="modal-tag-table-body">
                            ${rowsHtml}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    Swal.fire({
        title: '<i class="fas fa-tags" style="color: #00d2ff;"></i> Configuración de Tags',
        html: renderModalTableHtml(),
        showConfirmButton: false,
        showCloseButton: true,
        background: '#0f172a',
        color: '#ffffff',
        width: '520px',
        didOpen: (modalEl) => {
            const $modal = $(modalEl);

            function refreshTable() {
                $modal.find('#modal-tag-table-body').html($(renderModalTableHtml()).find('#modal-tag-table-body').html());
            }

            $modal.on('click', '#modal-btn-add-tag', function() {
                const newTag = $modal.find('#modal-input-new-tag').val().trim();
                if (!newTag) return;

                if (!window.availableCustomTags) window.availableCustomTags = [];
                if (!window.availableCustomTags.some(t => t.toLowerCase() === newTag.toLowerCase())) {
                    window.availableCustomTags.push(newTag);
                }
                populateDeckFilterOptions(window.userDecksCache || []);
                setDeckFormatTag(newTag);
                $modal.find('#modal-input-new-tag').val('');
                refreshTable();
            });

            $modal.on('keypress', '#modal-input-new-tag', function(e) {
                if (e.which === 13) {
                    $modal.find('#modal-btn-add-tag').click();
                }
            });

            $modal.on('click', '.btn-action-edit-tag', async function() {
                const oldTag = $(this).data('tag');
                const { value: newTagName } = await Swal.fire({
                    title: 'Editar Tag',
                    input: 'text',
                    inputValue: oldTag,
                    inputLabel: 'Nuevo nombre para el tag',
                    showCancelButton: true,
                    confirmButtonText: 'Guardar',
                    cancelButtonText: 'Cancelar',
                    background: '#0f172a',
                    color: '#fff'
                });

                if (newTagName && newTagName.trim() && newTagName.trim() !== oldTag) {
                    const trimmedNew = newTagName.trim();
                    if (window.availableCustomTags) {
                        window.availableCustomTags = window.availableCustomTags.map(t => t.toLowerCase() === oldTag.toLowerCase() ? trimmedNew : t);
                    }
                    if (window.userDecksCache) {
                        window.userDecksCache.forEach(d => {
                            if ((d.format_tag || '').trim().toLowerCase() === oldTag.toLowerCase()) {
                                d.format_tag = trimmedNew;
                            }
                        });
                    }
                    const activeSelectVal = $('#nexus-input-deck-format').val() || $('#input-deck-format').val() || '';
                    if (activeSelectVal.toLowerCase() === oldTag.toLowerCase()) {
                        setDeckFormatTag(trimmedNew);
                    }
                    populateDeckFilterOptions(window.userDecksCache || []);
                    openTagManagementModal();
                }
            });

            $modal.on('click', '.btn-action-delete-tag', async function() {
                const tagToDelete = $(this).data('tag');
                const result = await Swal.fire({
                    title: '¿Eliminar Tag?',
                    text: `Se eliminará "${tagToDelete}".`,
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonText: 'Sí, eliminar',
                    cancelButtonText: 'Cancelar',
                    background: '#0f172a',
                    color: '#fff'
                });

                if (result.isConfirmed) {
                    if (window.availableCustomTags) {
                        window.availableCustomTags = window.availableCustomTags.filter(t => t.toLowerCase() !== tagToDelete.toLowerCase());
                    }
                    if (window.userDecksCache) {
                        window.userDecksCache.forEach(d => {
                            if ((d.format_tag || '').trim().toLowerCase() === tagToDelete.toLowerCase()) {
                                d.format_tag = '';
                            }
                        });
                    }
                    const activeSelectVal = $('#nexus-input-deck-format').val() || $('#input-deck-format').val() || '';
                    if (activeSelectVal.toLowerCase() === tagToDelete.toLowerCase()) {
                        setDeckFormatTag('');
                    }
                    populateDeckFilterOptions(window.userDecksCache || []);
                    openTagManagementModal();
                }
            });
        }
    });
}

$(document).on('click', '.btn-manage-tags-modal, #btn-manage-tags-nexus, #btn-manage-tags-mobile', function(e) {
    e.preventDefault();
    openTagManagementModal();
});

function renderFilteredDecks(scrollPos) {
    const decks = window.userDecksCache || [];
    const searchQuery = ($('#filter-deck-search').val() || '').toLowerCase().trim();
    const tagFilter = ($('#filter-deck-tag').val() || '').toLowerCase().trim();

    const filtered = decks.filter(deck => {
        const nameMatch = !searchQuery || (deck.name || '').toLowerCase().includes(searchQuery);
        const formatTag = (deck.format_tag || '').toLowerCase().trim();
        const tagMatch = !tagFilter || formatTag === tagFilter || formatTag.includes(tagFilter);
        return nameMatch && tagMatch;
    });

    if (filtered.length === 0) {
        $('#deck-list').html('<div class="empty" style="grid-column: 1/-1; text-align: center; padding: 30px; color: #80b3ff;">No se encontraron decks con los filtros seleccionados.</div>');
        return;
    }

    const $tempContainer = $('<div></div>');
    filtered.forEach(deck => {
        const isPublic = deck.is_public !== false;
        const formatTag = deck.format_tag || '';
        const tagBadge = (formatTag && formatTag.trim()) ? `<span class="badge-format-tag" style="background: rgba(0,210,255,0.15); color: #00d2ff; border: 1px solid rgba(0,210,255,0.3); border-radius: 6px; padding: 2px 8px; font-size: 11px; font-weight: bold;">${escapeHtml(formatTag.trim())}</span>` : '';
        const publicSwitch = `
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                <div style="display: flex; align-items: center; gap: 8px;">
                    <label class="switch">
                        <input type="checkbox" class="toggle-public" data-id="${deck.id}" data-type="decks" ${isPublic ? 'checked' : ''}>
                        <span class="slider"></span>
                    </label>
                    <span style="font-size: 10px; color: #aaa;">${isPublic ? 'Público' : 'Privado'}</span>
                </div>
                ${tagBadge}
            </div>
        `;

        const bundlePreviewHtml = generateDeckAccessoriesBundleHtml(deck);
        const $card = $(`
            <div class="album-card deck-item" data-id="${deck.id}">
                ${bundlePreviewHtml}
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 10px;">
                    <h3 style="margin:0;">${escapeHtml(deck.name)}</h3>
                </div>
                <div style="margin-top: 8px;">
                    ${publicSwitch}
                </div>
                <div style="display:flex; gap:10px; margin-top:15px; flex-wrap: wrap;">
                    <button class="btn btn-edit-deck" data-id="${deck.id}" style="flex: 1;">Editar</button>
                    <button class="btn btn-secondary" onclick="openShareModal('${(deck.name || '').replace(/'/g, "\\'")}', 'decks', '${deck.id}')" style="padding: 10px 15px;"><i class="fas fa-share-alt"></i></button>
                    <button class="btn btn-danger btn-delete-deck" data-id="${deck.id}" style="flex: 1;">Eliminar</button>
                </div>
            </div>
        `);

        $card.find('.btn-edit-deck').click((e) => { e.preventDefault(); editDeck(deck); });
        $card.find('.btn-delete-deck').click((e) => { e.preventDefault(); deleteDeck(deck.id); });

        $tempContainer.append($card);
    });
    $('#deck-list').html($tempContainer.contents());
    if (scrollPos) restoreScroll(scrollPos);
}

$(document).on('input', '#filter-deck-search', function() {
    renderFilteredDecks();
});
$(document).on('change', '#filter-deck-tag', function() {
    renderFilteredDecks();
});

function initDecksSorting() {
    const el = document.getElementById('deck-list');
    if (!el || !window.Sortable) return;

    if (el._sortable) el._sortable.destroy();

    el._sortable = Sortable.create(el, {
        animation: 150,
        ghostClass: 'sortable-ghost',
        onEnd: async function() {
            const ids = [];
            $('#deck-list .deck-item').each(function() {
                ids.push($(this).data('id'));
            });
            await updateDeckOrder(ids);
        }
    });
}

async function updateDeckOrder(ids) {
    try {
        const promises = ids.map((id, index) =>
            _supabase.from('decks').update({ position: index }).eq('id', id)
        );
        await Promise.all(promises);
        console.log("Orden de decks actualizado");
    } catch (err) {
        console.error("Error al actualizar orden de decks:", err);
    }
}

async function editDeck(deck) {
    // Reset local state
    localDeckCards = [];
    activeNexusSection = 'Main';
    $('.nexus-section-header').removeClass('active');
    $('.nexus-section-header:contains("MAIN DECK")').addClass('active');
    deckCardsToDelete = [];
    localVikingData = [];

    // Re-fetch para evitar datos obsoletos del cierre
    let latestDeck = null;
    try {
        const { data } = await _supabase
            .from('decks')
            .select('*')
            .eq('id', deck.id)
            .single();
        latestDeck = data;
    } catch (e) {
        console.warn("Error re-fetching deck, using provided data", e);
    }

    const target = latestDeck || deck;

    currentDeckId = target.id;
    $('#deck-editor-title').text(`Editando: ${target.name}`);
    $('#input-deck-name').val(target.name);
    updateDeckEditorTagSelects(target.format_tag || '');
    $('#input-deck-public').prop('checked', target.is_public !== false);
    $('#input-deck-show-foil').hide();
    $('[for="input-deck-show-foil"]').hide();

    // Load pricing fields
    $('#input-deck-use-special').prop('checked', target.use_special_price === true);
    $('#input-deck-special-price').val(target.special_price || '');
    if (target.use_special_price) {
        $('#special-price-container').show();
    } else {
        $('#special-price-container').hide();
    }

    // Initialize selected accessories
    window.selectedSleeves = target.sleeves || null;
    window.selectedDeckbox = target.deckbox || null;
    window.selectedCoin = target.coin || null;
    window.selectedDice = target.dice || null;
    window.selectedCounters = window.normalizeDeckCounters ? window.normalizeDeckCounters(target.counters) : (target.counters ? [target.counters] : []);
    window.selectedMats = target.mats || null;

    loadAndRenderAccessories();

    showView('deck-editor');
    loadDeckCards(target.id, true);
}

async function loadAndRenderAccessories() {
    try {
        let accessories = [];
        // Catálogo vivo
        const { data: accData, error: accErr } = await _supabase
            .from('accessories')
            .select('*')
            .order('created_at', { ascending: false });

        accessories = (!accErr && accData) ? accData : [];

        if (!accessories || accessories.length === 0) {
            // Fallback to viking_data
            const { data: vikData } = await _supabase
                .from('viking_data')
                .select('*')
                .or('type.eq.accessories,type.eq.accessory');

            accessories = (vikData || []).map(v => {
                const r = (v.rarity || '').toLowerCase();
                const e = (v.expansion || '').toLowerCase();
                let cat = 'sleeves';
                if (r.includes('mat') || e.includes('mat')) cat = 'mats';
                else if (r === 'deckbox' || e === 'deckbox') cat = 'deckbox';
                else if (r === 'coin' || e === 'coin') cat = 'coin';

                return {
                    id: v.id,
                    name: v.name,
                    image_url: v.image_url,
                    category: cat,
                    sale_status: 'disponible',
                    price_mxn: 25,
                    target_roles: ['starter', 'premium', 'tienda']
                };
            });
        }

        // Sumar lo que el usuario ya pagó (aunque el admin lo haya borrado)
        if (window.TCGPurchase) {
            await window.TCGPurchase.loadEntitlements(currentUser);
            accessories = window.TCGPurchase.mergeOwnedIntoCatalog(accessories, 'accessory', currentUser);
        }

        renderAccessoriesGrid(accessories);
    } catch (err) {
        console.error("Error al cargar accesorios:", err);
    }
}

function renderAccessoriesGrid(accessories) {
    const userRole = (currentUser?.role || 'starter').toLowerCase();
    const isAdmin = userRole === 'admin';

    const sections = [
        { key: 'sleeves', gridId: '#grid-sleeves', nameId: '#selected-sleeves-name', selectedVal: window.selectedSleeves, previewBoxId: '#preview-box-sleeves' },
        { key: 'deckbox', gridId: '#grid-deckbox', nameId: '#selected-deckbox-name', selectedVal: window.selectedDeckbox, previewBoxId: '#preview-box-deckbox' },
        { key: 'coin', gridId: '#grid-coin', nameId: '#selected-coin-name', selectedVal: window.selectedCoin, previewBoxId: '#preview-box-coin' },
        { key: 'dice', gridId: '#grid-dice', nameId: '#selected-dice-name', selectedVal: window.selectedDice, previewBoxId: '#preview-box-dice' },
        { key: 'counters', gridId: '#grid-counters', nameId: '#selected-counters-name', selectedVal: window.selectedCounters, previewBoxId: '#preview-box-counters' },
        { key: 'mats', gridId: '#grid-mats', nameId: '#selected-mats-name', selectedVal: window.selectedMats, previewBoxId: '#preview-box-mats' }
    ];

    sections.forEach(({ key, gridId, nameId, selectedVal, previewBoxId }) => {
        const $grid = $(gridId);
        $grid.empty();

        const filtered = accessories.filter(acc => {
            if (acc.sale_status === 'oculto' && !isAdmin) return false;

            const cat = (acc.category || acc.rarity || acc.expansion || '').toLowerCase();
            if (key === 'mats') {
                return cat === 'mats' || cat === 'playmat' || cat === 'playmats' || cat === 'mat';
            }
            return cat === key;
        });

        // Name and Preview display
        let currentSelectedName = 'Ninguno';
        const primaryVal = (key === 'counters')
            ? (Array.isArray(selectedVal) && selectedVal.length > 0 ? selectedVal[0] : null)
            : selectedVal;
        const found = filtered.find(acc => acc.image_url === primaryVal);
        if (found) {
            currentSelectedName = found.name;
            if (key === 'counters' && Array.isArray(selectedVal) && selectedVal.length > 1) {
                currentSelectedName += ` (+${selectedVal.length - 1})`;
            }
        }
        $(nameId).text(currentSelectedName);

        // Update preview box image (strictly 1 primary counter in slot)
        const $previewBox = $(previewBoxId);
        if (primaryVal) {
            const displayVal = getAccessoryDisplayUrl(primaryVal, 300);
            $previewBox.html(`<img src="${displayVal}" alt="Preview" loading="lazy" decoding="async" onerror="this.src='https://via.placeholder.com/150?text=Error'">`);
        } else {
            $previewBox.html(`<span class="acc-preview-none">Ninguno</span>`);
        }

        if (filtered.length === 0) {
            let typeLabel = key;
            if (key === 'sleeves') typeLabel = 'Sleeves (Micas)';
            if (key === 'deckbox') typeLabel = 'Deckboxes';
            if (key === 'coin') typeLabel = 'Coins (Monedas)';
            if (key === 'dice') typeLabel = 'Dados';
            if (key === 'counters') typeLabel = 'Contadores';
            if (key === 'mats') typeLabel = 'Playmats (Tapetes)';

            const $msg = $(`
                <div class="acc-upcoming-message">
                    <i class="fas fa-hourglass-half"></i>
                    <p>Próximamente habrá ${typeLabel} disponibles</p>
                </div>
            `);
            $grid.append($msg);
            return;
        }

        // Render "Ninguno" Option
        const isNoneSelected = (key === 'counters')
            ? (!selectedVal || selectedVal.length === 0)
            : !selectedVal;
        const $noneItem = $(`
            <div class="accessory-item none-option type-${key} ${isNoneSelected ? 'selected' : ''}" data-value="">
                <div>Ninguno</div>
            </div>
        `);
        $grid.append($noneItem);

        $noneItem.on('click', function() {
            if (key === 'sleeves') window.selectedSleeves = null;
            else if (key === 'deckbox') window.selectedDeckbox = null;
            else if (key === 'coin') window.selectedCoin = null;
            else if (key === 'dice') window.selectedDice = null;
            else if (key === 'mats') window.selectedMats = null;
            else if (key === 'counters') window.selectedCounters = [];
            $grid.find('.accessory-item').removeClass('selected');
            $noneItem.addClass('selected');
            $(nameId).text('Ninguno');
            $previewBox.html('<span class="acc-preview-none">Ninguno</span>');
        });

        // Render DB options with paid / unlocked / plan states
        filtered.forEach(acc => {
            const isSelected = (key === 'counters')
                ? (Array.isArray(selectedVal) && selectedVal.includes(acc.image_url))
                : (acc.image_url === selectedVal);
            const isPaid = (acc.sale_status === 'de_paga');
            const isOwned = window.TCGPurchase?.hasUserPurchased('accessory', acc.id, currentUser);
            const roles = acc.target_roles || ['starter', 'premium', 'tienda'];
            const isIncludedInPlan = roles.includes(userRole) || isAdmin;
            const canUse = isOwned || (isIncludedInPlan && !isPaid);
            const isLocked = !canUse;
            const price = Math.max(5, Number(acc.price_mxn) || 25);

            const faces = getAccessoryFaces(acc.image_url);
            const displayUrl = getAccessoryDisplayUrl(acc.image_url, 240);
            const isMulti = faces.length > 1;

            let mediaHtml = '';
            if (isMulti) {
                mediaHtml = `
                    <div class="acc-multiface-slot" style="position: relative; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;">
                        <img src="${window.optImg(faces[0].url, 240)}" alt="${escapeHtml(acc.name)}" class="acc-slot-active-img" loading="lazy" decoding="async" style="width: 100%; height: 100%; object-fit: contain;">
                        <div class="acc-slot-nav" style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: space-between; padding: 2px; pointer-events: none; z-index: 5;">
                            <button type="button" class="btn-acc-slot-prev" style="pointer-events: auto; background: rgba(15, 23, 42, 0.5); border: 1px solid rgba(0,210,255,0.3); color: #fff; width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 0.65rem; cursor: pointer; opacity: 0.7; transition: opacity 0.2s;"><i class="fas fa-chevron-left"></i></button>
                            <button type="button" class="btn-acc-slot-next" style="pointer-events: auto; background: rgba(15, 23, 42, 0.5); border: 1px solid rgba(0,210,255,0.3); color: #fff; width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 0.65rem; cursor: pointer; opacity: 0.7; transition: opacity 0.2s;"><i class="fas fa-chevron-right"></i></button>
                        </div>
                    </div>
                `;
            } else {
                mediaHtml = `<img src="${displayUrl}" alt="${escapeHtml(acc.name)}" loading="lazy" decoding="async" onerror="this.src='https://via.placeholder.com/150?text=Error'">`;
            }

            const $item = $(`
                <div class="accessory-item type-${key} ${isSelected ? 'selected' : ''} ${isLocked ? 'is-locked' : ''}" data-value="${escapeHtml(typeof acc.image_url === 'object' ? JSON.stringify(acc.image_url) : acc.image_url)}" data-id="${acc.id}" data-locked="${isLocked ? '1' : '0'}" title="${escapeHtml(acc.name)}">
                    ${mediaHtml}
                    ${isLocked ? `
                        <div class="accessory-lock-overlay">
                            <i class="fas fa-lock"></i>
                            <span>$${price}</span>
                        </div>
                    ` : ''}
                    <div class="accessory-zoom-btn" data-url="${escapeHtml(typeof acc.image_url === 'object' ? JSON.stringify(acc.image_url) : acc.image_url)}"><i class="fas fa-search"></i></div>
                </div>
            `);

            if (isMulti) {
                let currentIdx = 0;
                const $activeImg = $item.find('.acc-slot-active-img');

                $item.find('.btn-acc-slot-prev').on('click', function(e) {
                    e.stopPropagation();
                    currentIdx = (currentIdx - 1 + faces.length) % faces.length;
                    $activeImg.attr('src', window.optImg(faces[currentIdx].url, 240));
                });

                $item.find('.btn-acc-slot-next').on('click', function(e) {
                    e.stopPropagation();
                    currentIdx = (currentIdx + 1) % faces.length;
                    $activeImg.attr('src', window.optImg(faces[currentIdx].url, 240));
                });
            }

            // Zoom handler
            $item.find('.accessory-zoom-btn').on('click', function(e) {
                e.stopPropagation();
                const activeZoomImg = $item.find('.acc-slot-active-img').attr('src') || getAccessoryDisplayUrl(acc.image_url, 600);
                Swal.fire({
                    title: acc.name,
                    imageUrl: activeZoomImg,
                    imageAlt: acc.name,
                    showConfirmButton: false,
                    showCloseButton: true,
                    background: '#1a1a1a',
                    color: '#fff'
                });
            });

            // Selection / Purchase click
            $item.on('click', async function(e) {
                if (isLocked) {
                    e.stopPropagation();
                    // Prompt purchase directly in the modal
                    if (window.TCGPurchase) {
                        await window.TCGPurchase.purchaseItemViaStripe('accessory', acc, {
                            onSuccess: () => {
                                window.TCGPurchase.playAcquisitionAnimation({
                                    imageUrl: getAccessoryDisplayUrl(acc.image_url, 300),
                                    name: acc.name,
                                    category: key,
                                    targetElement: previewBoxId,
                                    onComplete: () => {
                                        loadAndRenderAccessories();
                                    }
                                });
                            }
                        });
                    }
                    return;
                }

                // Normal selection for unlocked items
                const val = $item.attr('data-value') || null;
                if (key === 'sleeves') window.selectedSleeves = val;
                else if (key === 'deckbox') window.selectedDeckbox = val;
                else if (key === 'coin') window.selectedCoin = val;
                else if (key === 'dice') window.selectedDice = val;
                else if (key === 'counters') {
                    if (!val) {
                        window.selectedCounters = [];
                        $item.siblings().removeClass('selected');
                        $item.addClass('selected');
                    } else {
                        if (!Array.isArray(window.selectedCounters)) window.selectedCounters = [];
                        $item.siblings('.none-option').removeClass('selected');
                        const exIdx = window.selectedCounters.indexOf(val);
                        if (exIdx > -1) {
                            window.selectedCounters.splice(exIdx, 1);
                            $item.removeClass('selected');
                        } else {
                            if (window.selectedCounters.length >= 3) {
                                const removed = window.selectedCounters.shift();
                                $(`.accessory-item.type-counters[data-value="${CSS.escape(removed)}"]`).removeClass('selected');
                            }
                            window.selectedCounters.push(val);
                            $item.addClass('selected');
                        }
                        if (window.selectedCounters.length === 0) {
                            $item.siblings('.none-option').addClass('selected');
                        }
                    }
                }
                else if (key === 'mats') window.selectedMats = val;

                if (key !== 'counters') {
                    $item.siblings().removeClass('selected');
                    $item.addClass('selected');
                }

                let previewCounterVal = val;
                let previewName = acc.name || 'Ninguno';
                if (key === 'counters') {
                    previewCounterVal = (Array.isArray(window.selectedCounters) && window.selectedCounters.length > 0)
                        ? window.selectedCounters[0] : null;
                    const primary = previewCounterVal ? filtered.find(a => a.image_url === previewCounterVal) : null;
                    const cCount = (Array.isArray(window.selectedCounters) ? window.selectedCounters.length : 0);
                    previewName = previewCounterVal ? ((primary && primary.name) || acc.name || 'Contador') : 'Ninguno';
                    $(nameId).text(previewCounterVal ? (previewName + (cCount > 1 ? ` (+${cCount - 1})` : '')) : 'Ninguno');
                } else {
                    $(nameId).text(acc.name || 'Ninguno');
                }

                if (previewCounterVal) {
                    const disp = getAccessoryDisplayUrl(previewCounterVal, 300);
                    $previewBox.html(`<img src="${disp}" alt="${previewName}" loading="lazy" decoding="async" onerror="this.src='https://via.placeholder.com/150?text=Error'">`);
                } else {
                    $previewBox.html(`<span class="acc-preview-none">Ninguno</span>`);
                }
            });

            $grid.append($item);
        });
    });
}

// Add the click handler on accessory zoom button
$(document).on('click', '.accessory-zoom-btn', function(e) {
    e.stopPropagation();
    e.preventDefault();
    const url = $(this).attr('data-url');
    const name = $(this).closest('.accessory-item').attr('title') || 'Accesorio';
    Swal.fire({
        title: name,
        imageUrl: getAccessoryDisplayUrl(url, 600),
        imageAlt: name,
        showConfirmButton: false,
        showCloseButton: true,
        background: '#1a1a1a',
        color: '#fff',
        customClass: {
            popup: 'custom-swal-zoom-popup',
            image: 'custom-swal-zoom-image'
        }
    });
});

async function deleteDeck(id) {
    const result = await Swal.fire({
        title: '¿Eliminar deck?',
        text: "Se eliminará el deck y todas sus cartas",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ff4757',
        confirmButtonText: 'Sí, eliminar'
    });

    if (result.isConfirmed) {
        const { error } = await _supabase.from('decks').delete().eq('id', id);
        if (error) {
            Swal.fire('Error', 'No se pudo eliminar el deck', 'error');
        } else {
            loadDecks();
        }
    }
}

async function loadDeckCards(deckId, fetchCards = true) {
    const scrollPos = captureScroll();
    if (fetchCards) {
        if ($('#deck-card-list').children().length === 0) {
            $('#deck-card-list').html('<div class="loading">Cargando cartas...</div>');
        }
        let { data: cards, error } = await _supabase
            .from('deck_cards')
            .select('*')
            .eq('deck_id', deckId)
            .order(deckSortOrder, { ascending: true });

        if (error) {
            console.warn("Error loading deck cards, trying to continue...", error);
            if (!cards) {
                $('#deck-card-list').html('<div class="error">Error al cargar cartas. Revisa tu conexión.</div>');
                return;
            }
        }
        localDeckCards = cards || [];
    }

    renderDeckCardsLocal(scrollPos);
    renderNexusDeck();
    initNexusSortables();
}

function renderDeckCardsLocal(scrollPos = null) {
    // Calculate total sum
    const totalSum = localDeckCards.reduce((sum, card) => {
        const price = parseFloat((card.price || '0').replace(/[^0-9.]/g, '')) || 0;
        const qty = parseInt(card.quantity) || 1;
        return sum + (price * qty);
    }, 0);
    $('#deck-total-sum').text('$' + totalSum.toFixed(2));

    const $tempContainer = $('<div></div>');
    localDeckCards.forEach(card => {
        const isObtained = card.obtained !== false;
        const $cardItem = $(`
            <div class="album-card deck-card-item" data-id="${card.id || card.localId}" style="cursor:pointer; position:relative;">
                <div class="switch-searching">
                    <label class="switch switch-mini">
                        <input type="checkbox" class="toggle-card-obtained" ${!isObtained ? 'checked' : ''}>
                        <span class="slider"></span>
                    </label>
                </div>
                <div class="btn-delete-card-top btn-delete-deck-card"><i class="fas fa-times"></i></div>
                <img src="${optImg(card.image_url, 400)}" style="width:100%; height:150px; object-fit:contain;">
                <div style="font-size: 12px; margin-top: 5px; color: #aaa; text-align: center;">${card.name || 'Sin nombre'}</div>
                ${!isObtained ? '<div class="label-buscando" style="position:absolute; bottom:5px; left:5px; background:rgba(255,68,68,0.9); color:white; font-size:9px; padding:2px 5px; border-radius:4px; font-weight:bold;">BUSCANDO</div>' : ''}
            </div>
        `);

        $cardItem.find('.toggle-card-obtained').change(function(e) {
            e.stopPropagation();
            const searching = $(this).is(':checked');
            card.obtained = !searching;
            if (searching) {
                if ($cardItem.find('.label-buscando').length === 0) {
                    $cardItem.append('<div class="label-buscando" style="position:absolute; bottom:5px; left:5px; background:rgba(255,68,68,0.9); color:white; font-size:9px; padding:2px 5px; border-radius:4px; font-weight:bold;">BUSCANDO</div>');
                }
            } else {
                $cardItem.find('.label-buscando').remove();
            }
        });

        $cardItem.click((e) => {
            if ($(e.target).closest('.btn-delete-deck-card, .switch-searching').length) return;
            e.preventDefault();
            editDeckCard(card);
        });

        $cardItem.find('.btn-delete-deck-card').click(async (e) => {
            e.preventDefault();
            e.stopPropagation();
            const res = await Swal.fire({
                title: '¿Eliminar carta?',
                text: "¿Estás seguro de que quieres eliminar esta carta del deck (recuerda guardar cambios)?",
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#ff4757',
                cancelButtonColor: '#333',
                confirmButtonText: 'Sí, eliminar',
                cancelButtonText: 'Cancelar'
            });
            if (res.isConfirmed) {
                if (card.id) {
                    deckCardsToDelete.push(card.id);
                }
                localDeckCards = localDeckCards.filter(c => c !== card);
                renderDeckCardsLocal();
            }
        });

        $tempContainer.append($cardItem);
    });
    $('#deck-card-list').html($tempContainer.contents());

    // Apply foil loop if enabled
    $('#deck-card-list .deck-card-item').each(function(idx) {
        const card = localDeckCards[idx];
        if (card && card.holo_effect && card.holo_effect.startsWith('L:')) {
            const $img = $(this).find('img');
            // We need a wrapper for foil to work correctly with existing logic
            if (!$img.parent().hasClass('foil-wrapper')) {
                $img.wrap('<div class="foil-wrapper" style="width:100%; height:150px; position:relative;"></div>');
            }
            const $wrapper = $(this).find('.foil-wrapper');
            // Mock applyFoilToElement for admin list if needed or use public one if available
            // For now, let's just use a simple version or ensure it's global
            if (typeof applyFoilToElement === 'function') {
                applyFoilToElement($wrapper, card.holo_effect, card.custom_mask_url);
            }
        }
    });

    if (scrollPos !== null) restoreScroll(scrollPos);
    // initDeckCardsSorting(); // Blocked reordering from main view
}

function initDeckCardsSorting() {
    const el = document.getElementById('deck-card-list');
    if (!el || !window.Sortable) return;

    // Destroy existing instance if any
    if (el._sortable) el._sortable.destroy();

    el._sortable = Sortable.create(el, {
        animation: 150,
        ghostClass: 'sortable-ghost',
        onEnd: async function() {
            const cardIds = [];
            $('#deck-card-list .deck-card-item').each(function() {
                cardIds.push($(this).data('id'));
            });
            await updateCardOrder(cardIds);
        }
    });
}

async function updateCardOrder(cardIds) {
    // Reorder localDeckCards array to match the order of cardIds
    const newOrderedCards = [];
    cardIds.forEach((id, index) => {
        const card = localDeckCards.find(c => (c.id == id) || (c.localId == id));
        if (card) {
            card.position = index;
            newOrderedCards.push(card);
        }
    });

    localDeckCards = newOrderedCards;

    // Re-render local UI with new order
    renderDeckCardsLocal();
    renderNexusDeck();
}

function editDeckCard(card) {
    editingType = 'deck-card';
    currentDeckCardId = card.id || card.localId;

    // Reset Tabs
    $('.slot-tab-btn').removeClass('active');
    $('.slot-tab-btn[data-tab="slot-tab-info"]').addClass('active');
    $('.slot-tab-content').removeClass('active');
    $('#slot-tab-info').addClass('active');

    $('#slot-modal').data('current-obtained', card.obtained !== false);
    $('#slot-image-url').val(card.image_url || '');
    $('#slot-name').val(card.name || '');

    let holo = card.holo_effect || '';
    $('#slot-modal').attr('data-complex-val', holo);
    $('#slot-show-foil-list').prop('checked', holo.startsWith('L:'));

    let firstHolo = holo;
    let secondHolo = '';
    let fitMaskForSecond = true;

    if (holo.includes(';')) {
        const parts = holo.split(';');
        firstHolo = parts[0];
        secondHolo = parts[1] || '';
        if (parts[2] === 'ignoreMask') {
            fitMaskForSecond = false;
        }
    }

    let baseHolo = firstHolo;
    if (baseHolo.startsWith('L:')) baseHolo = baseHolo.substring(2);

    if (baseHolo.startsWith('custom-foil|')) {
        const parts = baseHolo.split('|');
        $('#slot-holo-effect').val('custom-foil');
        $('#slot-custom-foil-type').val(parts[1] || 'foil');
        $('#custom-foil-type-container').show();
        $('#custom-mask-container').show();
    } else if (baseHolo.startsWith('custom-textures|')) {
        $('#slot-holo-effect').val('custom-textures');
        $('#custom-foil-type-container').hide();
        $('#custom-mask-container').show();
    } else if (baseHolo === 'multiFoils' || baseHolo.startsWith('multiFoils|')) {
        $('#slot-holo-effect').val('multiFoils');
        $('#custom-foil-type-container').hide();
        $('#custom-mask-container').show();
    } else {
        $('#slot-holo-effect').val(baseHolo);
        $('#custom-foil-type-container').hide();
        if (baseHolo === 'custom-texture') {
            $('#custom-mask-container').show();
        } else {
            $('#custom-mask-container').hide();
        }
    }

    // Load second holo selection fields
    if (secondHolo) {
        $('#slot-second-holo-container').show();
        $('#slot-add-second-holo-container').hide();

        let baseSecond = secondHolo;
        if (baseSecond.startsWith('custom-foil|')) {
            const parts = baseSecond.split('|');
            $('#slot-second-holo-effect').val('custom-foil');
            $('#slot-second-custom-foil-type').val(parts[1] || 'foil');
            $('#slot-second-custom-foil-type-container').show();
        } else {
            $('#slot-second-holo-effect').val(baseSecond);
            $('#slot-second-custom-foil-type-container').hide();
        }
        $('#slot-second-holo-fit-mask').prop('checked', fitMaskForSecond);
    } else {
        $('#slot-second-holo-container').hide();
        $('#slot-add-second-holo-container').show();
        $('#slot-second-holo-effect').val('');
        $('#slot-second-custom-foil-type-container').hide();
        $('#slot-second-holo-fit-mask').prop('checked', true);
    }

    $('#slot-custom-mask').val(card.custom_mask_url || '');

    if (typeof checkMaskContainerVisibility === 'function') {
        checkMaskContainerVisibility();
    }

    $('#slot-rarity').val(card.rarity || '');
    $('#slot-expansion').val(card.expansion || '');
    $('#slot-condition').val(card.condition || '');
    $('#slot-quantity').val(card.quantity || 1);
    $('#slot-price').val(card.price || '');
    $('#slot-language').val(card.language || '');
    $('#slot-edition').val(card.edition || '');
    $('#slot-description').val(card.description || '');

    currentSlotExtraImages = card.extra_images || [];
    renderSlotExtraImagesPreview();

    $('#slot-modal').addClass('active');
}

async function loadAlbums() {
    const scrollPos = captureScroll();
    if ($('#album-list').children().length === 0) {
        $('#album-list').html('<div class="loading">Cargando álbumes...</div>');
    }

    const { data: albums, error } = await _supabase
        .from('albums')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('position', { ascending: true })
        .order('id', { ascending: true });

    if (error) {
        $('#album-list').html('<div class="error">Error al cargar álbumes.</div>');
        return;
    }

    if (albums.length === 0) {
        $('#album-list').html('<div class="empty">No tienes álbumes. Crea uno para empezar.</div>');
        return;
    }

    const $tempContainer = $('<div></div>');
    albums.forEach(album => {
        const cover = album.cover_image_url || 'https://via.placeholder.com/300x150?text=Sin+Portada';
        const isPublic = album.is_public !== false;
        const publicSwitch = `
            <div style="display: flex; align-items: center; gap: 8px;">
                <label class="switch">
                    <input type="checkbox" class="toggle-public" data-id="${album.id}" data-type="albums" ${isPublic ? 'checked' : ''}>
                    <span class="slider"></span>
                </label>
                <span style="font-size: 10px; color: #aaa;">${isPublic ? 'Público' : 'Privado'}</span>
            </div>
        `;

        const $card = $(`
            <div class="album-card album-item" data-id="${album.id}">
                <img src="${cover}" alt="${album.title}">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 10px;">
                    <h3 style="margin:0;">${album.title}</h3>
                </div>
                <div style="margin-top: 5px;">
                    ${publicSwitch}
                </div>
                <div style="display:flex; gap:10px; margin-top:auto; flex-wrap: wrap;">
                    <button class="btn btn-edit-album" data-id="${album.id}" style="flex: 1;">Editar</button>
                    <button class="btn btn-secondary" onclick="openShareModal('${album.title.replace(/'/g, "\\'")}', 'albums', '${album.id}')" style="padding: 10px 15px;"><i class="fas fa-share-alt"></i></button>
                    <button class="btn btn-danger btn-delete-album" data-id="${album.id}" style="flex: 1;">Eliminar</button>
                </div>
            </div>
        `);

        $card.find('.btn-edit-album').click((e) => { e.preventDefault(); editAlbum(album); });
        $card.find('.btn-delete-album').click((e) => { e.preventDefault(); deleteAlbum(album.id); });

        $tempContainer.append($card);
    });
    $('#album-list').html($tempContainer.contents());
    restoreScroll(scrollPos);
    // initAlbumSorting(); // Blocked reordering from main view
}

function initAlbumSorting() {
    const el = document.getElementById('album-list');
    if (!el || !window.Sortable) return;

    if (el._sortable) el._sortable.destroy();

    el._sortable = Sortable.create(el, {
        animation: 150,
        ghostClass: 'sortable-ghost',
        onEnd: async function() {
            const ids = [];
            $('#album-list .album-item').each(function() {
                ids.push($(this).data('id'));
            });
            await updateAlbumOrder(ids);
        }
    });
}

async function updateAlbumOrder(ids) {
    try {
        const promises = ids.map((id, index) =>
            _supabase.from('albums').update({ position: index }).eq('id', id)
        );
        await Promise.all(promises);
        console.log("Orden de álbumes actualizado");
    } catch (err) {
        console.error("Error al actualizar orden de álbumes:", err);
    }
}

async function showView(view) {
    $('.admin-section').hide().removeClass('active');
    $(`#view-${view}`).show().addClass('active');

    if (window.botInstance) {
        window.botInstance.setContext(view);
    }

    // --- Build Mode Check ---
    const buildViews = ['albums', 'decks', 'auctions', 'sealed', 'preorders', 'wishlist', 'investments', 'claims', 'events'];
    const $view = $(`#view-${view}`);
    const $overlay = $view.find('.build-mode-overlay');

    if (buildViews.includes(view)) {
        try {
            const { data: assignment } = await _supabase
                .from('build_assignments')
                .select('*, build_assets(*)')
                .eq('user_id', currentUser.id)
                .eq('view_name', view)
                .eq('target', 'admin')
                .eq('is_active', true)
                .maybeSingle();

            if (assignment && assignment.build_assets) {
                const asset = assignment.build_assets;
                const scale = asset.scale || 1.8;
                const anim = asset.animation_type || 'orbit';
                const autoRotate = (anim === 'orbit' || anim === 'float') ? 'auto-rotate' : '';

                if (!$overlay.length) {
                    const $newOverlay = $(`
                        <div class="build-mode-overlay" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: var(--bg-color); z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 0;">
                            <button class="btn btn-secondary btn-back-main" style="position: absolute; top: 20px; left: 20px; z-index: 10001; border-radius: 50%; width: 50px; height: 50px; display: flex; align-items: center; justify-content: center; padding: 0; border: none; background: rgba(255,255,255,0.1); backdrop-filter: blur(10px);">
                                <i class="fas fa-arrow-left" style="font-size: 1.2rem; color: white;"></i>
                            </button>
                            <model-viewer
                                src="${asset.gltf_url}"
                                poster="${asset.poster_url || ''}"
                                loading="lazy"
                                camera-controls
                                ${autoRotate}
                                scale="${scale} ${scale} ${scale}"
                                shadow-intensity="1"
                                environment-image="neutral"
                                exposure="1.2"
                                style="width: 100%; height: 100%; max-width: 1000px;">
                            </model-viewer>
                        </div>
                    `);
                    $view.append($newOverlay);

                    $newOverlay.find('.btn-back-main').click((e) => {
                        e.stopPropagation();
                        $newOverlay.hide();
                        showView('main-dashboard');
                    });
                } else {
                    $overlay.show();
                }
            } else {
                $overlay.hide();
            }
        } catch (e) {
            console.error("Error checking build mode:", e);
        }
    } else if (view === 'main-dashboard') {
        $('.build-mode-overlay').hide();
    }
}

async function editAlbum(album) {
    // Reset local state
    localAlbumSlots = [];
    albumSlotsToDelete = [];
    localVikingData = [];

    // Re-fetch para evitar datos obsoletos del cierre
    const { data: latestAlbum } = await _supabase
        .from('albums')
        .select('*')
        .eq('id', album.id)
        .single();

    const target = latestAlbum || album;

    currentAlbumId = target.id;
    $('#editor-title').text(`Editando: ${target.title}`);
    $('#input-album-title').val(target.title);
    $('#input-album-cover').val(target.cover_image_url || '');
    $('#input-album-back').val(target.back_image_url || '');
    $('#drop-zone-album-cover .file-name').text('');
    $('#drop-zone-album-back .file-name').text('');
    $('#input-album-cover-color').val(target.cover_color || '#1a1a1a');
    $('#input-album-back-color').val(target.back_color || '#1a1a1a');
    const coverStyle = 'style-cosmic';
    $('#input-album-cover-style').val(coverStyle);

    const gridLayout = target.grid_layout || '3x3';
    $('#input-album-grid-layout').val(gridLayout);
    window.currentAlbumGridLayout = gridLayout;

    $('#input-album-public').prop('checked', target.is_public !== false);

    currentAlbumExtraImages = target.extra_images || [];
    originalAlbumCoverAdmin = target.cover_image_url || '';
    originalAlbumBackAdmin = target.back_image_url || '';
    originalAlbumExtraImagesAdmin = currentAlbumExtraImages.slice();
    renderAlbumExtraImagesPreview();

    showView('editor');
    loadAlbumPages(target.id, true);
}

function renderAlbumExtraImagesPreview() {
    const $preview = $('#album-extra-images-preview');
    if (!$preview.length) return;
    $preview.empty();

    currentAlbumExtraImages.forEach((url, idx) => {
        const $item = $(`
            <div style="position: relative; aspect-ratio: 1; border-radius: 6px; overflow: hidden; border: 1px solid rgba(255,255,255,0.15);">
                <img src="${url}" style="width: 100%; height: 100%; object-fit: cover;">
                <div class="btn-delete-card-top btn-delete-album-extra-img" data-index="${idx}" style="position: absolute; top: 2px; right: 2px; width: 18px; height: 18px; line-height: 18px; font-size: 10px; background: #ff4757; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; border: 1px solid white;">
                    <i class="fas fa-times"></i>
                </div>
            </div>
        `);

        $item.find('.btn-delete-album-extra-img').click(function(e) {
            e.stopPropagation();
            currentAlbumExtraImages.splice(idx, 1);
            renderAlbumExtraImagesPreview();
        });

        $preview.append($item);
    });
}

function renderSlotExtraImagesPreview() {
    const $preview = $('#slot-extra-images-preview');
    if (!$preview.length) return;
    $preview.empty();

    currentSlotExtraImages.forEach((url, idx) => {
        const $item = $(`
            <div style="position: relative; aspect-ratio: 1; border-radius: 6px; overflow: hidden; border: 1px solid rgba(255,255,255,0.15);">
                <img src="${url}" style="width: 100%; height: 100%; object-fit: cover;">
                <div class="btn-delete-card-top btn-delete-slot-extra-img" data-index="${idx}" style="position: absolute; top: 2px; right: 2px; width: 18px; height: 18px; line-height: 18px; font-size: 10px; background: #ff4757; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; border: 1px solid white;">
                    <i class="fas fa-times"></i>
                </div>
            </div>
        `);

        $item.find('.btn-delete-slot-extra-img').click(function(e) {
            e.stopPropagation();
            currentSlotExtraImages.splice(idx, 1);
            renderSlotExtraImagesPreview();
        });

        $preview.append($item);
    });
}

async function deleteAlbum(id) {
    const result = await Swal.fire({
        title: '¿Estás seguro?',
        text: "Se eliminará el álbum y todo su contenido permanentemente",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ff4757',
        cancelButtonColor: '#333',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
        const { data: album } = await _supabase.from('albums').select('*').eq('id', id).maybeSingle();
        if (album) {
            await MediaUpload.deleteImages(
                [album.cover_image_url, album.back_image_url, album.extra_images],
                { table: 'albums', id }
            );
        }

        const { data: pages } = await _supabase.from('pages').select('id').eq('album_id', id);
        const pageIds = (pages || []).map(p => p.id);
        if (pageIds.length) {
            const { data: slots } = await _supabase
                .from('card_slots')
                .select('id, image_url, extra_images')
                .in('page_id', pageIds);
            for (const slot of (slots || [])) {
                await MediaUpload.deleteImages(
                    [slot.image_url, slot.extra_images],
                    { table: 'card_slots', id: slot.id }
                );
            }
        }

        const { error } = await _supabase.from('albums').delete().eq('id', id);
        if (error) {
            Swal.fire('Error', 'No se pudo eliminar el álbum', 'error');
        } else {
            Swal.fire('Eliminado', 'El álbum ha sido borrado', 'success');
            loadAlbums();
        }
    }
}

async function loadAlbumPages(albumId, fetchSlots = true) {
    const scrollPos = captureScroll();
    if (fetchSlots) {
        if ($('#page-list').children().length === 0) {
            $('#page-list').html('<div class="loading">Cargando páginas y cartas...</div>');
        }
    }

    const { data: pages, error } = await _supabase
        .from('pages')
        .select('*')
        .eq('album_id', albumId)
        .order('page_index', { ascending: true });

    if (error) {
        $('#page-list').html('<div class="error">Error al cargar páginas.</div>');
        return;
    }

    if (fetchSlots) {
        const pageIds = pages.map(p => p.id);
        if (pageIds.length > 0) {
            const { data: slotsData } = await _supabase
                .from('card_slots')
                .select('*')
                .in('page_id', pageIds);
            localAlbumSlots = slotsData || [];
        } else {
            localAlbumSlots = [];
        }
    } else {
        // If not fetching slots, we should at least filter out slots from pages that might have been deleted locally
        const pageIds = new Set(pages.map(p => p.id));
        localAlbumSlots = localAlbumSlots.filter(s => pageIds.has(s.page_id));
    }

    renderAlbumPagesLocal(pages, scrollPos);
}

function renderAlbumPagesLocal(pages, scrollPos) {
    // Toggle bottom add button visibility
    if (pages && pages.length > 0) {
        $('#btn-add-page-bottom-container').show();
    } else {
        $('#btn-add-page-bottom-container').hide();
    }

    const $tempContainer = $('<div></div>');
    
    for (const page of pages) {
        const $pageItem = $(`
            <div class="admin-page-item" data-id="${page.id}">
                <h3>
                    Página ${page.page_index + 1}
                    <button class="btn btn-danger btn-sm btn-delete-page" data-id="${page.id}">Eliminar Página</button>
                </h3>
                <div class="grid-container admin-grid-preview">
                    <!-- 9 Slots -->
                </div>
            </div>
        `);

        $pageItem.find('.btn-delete-page').click((e) => {
            e.preventDefault();
            deletePage(page.id);
        });

        const $grid = $pageItem.find('.grid-container');
        const pageSlots = localAlbumSlots.filter(s => s.page_id === page.id);

        const gridLayout = window.currentAlbumGridLayout || '3x3';
        $grid.addClass('grid-layout-' + gridLayout);

        let numSlots = 9;
        if (gridLayout === '4x3') numSlots = 12;
        else if (gridLayout === '4x4') numSlots = 16;
        else if (gridLayout === '2x2') numSlots = 4;
        else if (gridLayout === '1x1') numSlots = 1;

        for (let i = 0; i < numSlots; i++) {
            const slotData = pageSlots.find(s => s.slot_index === i);
            const $slot = $(`<div class="card-slot" data-index="${i}"></div>`);
            if (slotData && slotData.image_url) {
                const isObtained = slotData.obtained !== false;
                $slot.append(`<img src="${optImg(slotData.image_url, 400)}" class="tcg-card">`);

                if (!isObtained) {
                    $slot.append('<div class="label-buscando" style="position:absolute; bottom:5px; left:5px; background:rgba(255,68,68,0.9); color:white; font-size:9px; padding:2px 5px; border-radius:4px; font-weight:bold;">BUSCANDO</div>');
                }

                // Apply foil if enabled via L: prefix
                if (slotData.holo_effect && slotData.holo_effect.startsWith('L:')) {
                    if (typeof applyFoilToElement === 'function') {
                        applyFoilToElement($slot, slotData.holo_effect, slotData.custom_mask_url);
                    }
                }

                // Add mini switch for obtained status
                const $switchSearching = $(`
                    <div class="switch-searching">
                        <label class="switch switch-mini">
                            <input type="checkbox" class="toggle-slot-obtained" ${!isObtained ? 'checked' : ''}>
                            <span class="slider"></span>
                        </label>
                    </div>
                `);

                $switchSearching.find('.toggle-slot-obtained').change(function(e) {
                    e.stopPropagation();
                    const searching = $(this).is(':checked');
                    slotData.obtained = !searching;

                    if (searching) {
                        if ($slot.find('.label-buscando').length === 0) {
                            $slot.append('<div class="label-buscando" style="position:absolute; bottom:5px; left:5px; background:rgba(255,68,68,0.9); color:white; font-size:9px; padding:2px 5px; border-radius:4px; font-weight:bold;">BUSCANDO</div>');
                        }
                    } else {
                        $slot.find('.label-buscando').remove();
                    }
                });

                $slot.append($switchSearching);

                // Add Delete Button
                const $btnDelete = $('<div class="btn-delete-card-top"><i class="fas fa-times"></i></div>');
                $btnDelete.click(async (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const res = await Swal.fire({
                        title: '¿Eliminar carta?',
                        text: "¿Estás seguro de que quieres quitar esta carta del álbum (recuerda guardar cambios)?",
                        icon: 'warning',
                        showCancelButton: true,
                        confirmButtonColor: '#ff4757',
                        cancelButtonColor: '#333',
                        confirmButtonText: 'Sí, eliminar',
                        cancelButtonText: 'Cancelar'
                    });
                    if (res.isConfirmed) {
                        // Track deletion
                        if (slotData.id) {
                            albumSlotsToDelete.push(slotData.id);
                        }
                        // Remove from local state
                        localAlbumSlots = localAlbumSlots.filter(s => !(s.page_id === page.id && s.slot_index === i));
                        loadAlbumPages(currentAlbumId, false);
                    }
                });
                $slot.append($btnDelete);
            } else {
                $slot.append('<div style="color:#444; font-size:10px; text-align:center; padding-top:10px;">Vacío</div>');
            }
            $grid.append($slot);
        }

        $tempContainer.append($pageItem);
    }

    $('#page-list').html($tempContainer.contents());
    restoreScroll(scrollPos);
}

async function deletePage(id) {
    const result = await Swal.fire({
        title: '¿Eliminar página?',
        text: "Esta acción no se puede deshacer",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ff4757',
        cancelButtonColor: '#333',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
        const { data: slots } = await _supabase
            .from('card_slots')
            .select('id, image_url, extra_images')
            .eq('page_id', id);
        for (const slot of (slots || [])) {
            await MediaUpload.deleteImages(
                [slot.image_url, slot.extra_images],
                { table: 'card_slots', id: slot.id }
            );
        }

        const { error } = await _supabase.from('pages').delete().eq('id', id);
        if (error) {
            Swal.fire('Error', 'No se pudo eliminar la página', 'error');
        } else {
            Swal.fire('Eliminada', 'La página ha sido borrada', 'success');
            loadAlbumPages(currentAlbumId, false);
        }
    }
}

async function loadSpirits() {
    $('#spirits-grid').html('<div class="loading">Cargando asistentes...</div>');

    // Fetch spirits, user's selection, purchased spirits, promotions, and gift campaigns
    const [spiritsRes, userRes, promoRes, giftRes] = await Promise.all([
        _supabase.from('spirits').select('*').order('name', { ascending: true }),
        _supabase.from('usuarios').select('selected_spirit_id, purchased_spirit_ids, allowed_spirit_ids, role').eq('id', currentUser.id).single(),
        _supabase.from('product_promotions').select('*').eq('status', 'active'),
        _supabase.from('gift_campaigns').select('*').eq('status', 'active')
    ]);

    if (spiritsRes.error || !spiritsRes.data) {
        $('#spirits-grid').html('<div class="error">Error al cargar asistentes.</div>');
        return;
    }

    let spirits = spiritsRes.data;
    const selectedId = userRes.data ? userRes.data.selected_spirit_id : null;
    const purchasedIds = (userRes.data?.purchased_spirit_ids || '').split(',').map(s => s.trim()).filter(Boolean);

    // Sumar asistentes comprados que ya no existen en el catálogo
    if (window.TCGPurchase) {
        await window.TCGPurchase.loadEntitlements(currentUser);
        spirits = window.TCGPurchase.mergeOwnedIntoCatalog(spirits, 'spirit', currentUser);
    }

    if (spirits.length === 0) {
        $('#spirits-grid').html('<div class="empty">No hay asistentes disponibles.</div>');
        return;
    }

    const $grid = $('#spirits-grid');
    $grid.empty();

    spirits.forEach(spirit => {
        const isSelected = spirit.id == selectedId;
        const isPublic = spirit.is_public !== false;
        const saleStatus = spirit.sale_status || 'disponible';
        const priceMxn = Number(spirit.price_mxn) || 50;

        // Check if user already purchased this assistant
        const isPurchased = purchasedIds.includes(spirit.id.toString()) ||
            (window.TCGPurchase?.hasUserPurchased('spirit', spirit.id, currentUser) || false);

        // Check plan/permission access
        let isAllowed = false;
        if (currentUser.role === 'admin' || currentUser.role === 'admin_store' || isPurchased) {
            isAllowed = true;
        } else if (currentUser.allowed_spirit_ids === 'all') {
            isAllowed = true;
        } else if (currentUser.allowed_spirit_ids && currentUser.allowed_spirit_ids !== '') {
            const allowedIds = currentUser.allowed_spirit_ids.split(',').map(s => s.trim());
            if (allowedIds.includes(spirit.id.toString())) {
                isAllowed = true;
            }
        } else if (currentUser.role === 'premium') {
            isAllowed = true;
        } else if (spirit.name.toLowerCase().includes('winged kuriboh')) {
            isAllowed = true;
        }

        // 3 States determination:
        // 1. Available/Unlocked (isAllowed = true)
        // 2. For Sale (saleStatus === 'de_paga' and not yet purchased/allowed)
        // 3. Hidden/Locked (not allowed and not for sale)
        const isForSale = (saleStatus === 'de_paga' && !isAllowed);

        // If it's hidden and not for sale, and user is not admin, don't show
        if (!isAllowed && !isForSale && currentUser.role !== 'admin') {
            return;
        }

        // Real-time Pricing Hierarchy (Gift -> Promo -> Base)
        const pricing = window.TCGPurchase?.resolveProductPricing({
            id: spirit.id,
            category: 'spirits',
            basePrice: priceMxn,
            promotions: promoRes.data || [],
            giftCampaigns: giftRes.data || [],
            user: currentUser
        }) || { effectivePrice: priceMxn, originalPrice: priceMxn, hasPromo: false, isGift: false };

        const priceDisplay = pricing.hasPromo
            ? `<span style="text-decoration: line-through; opacity: 0.6; font-size: 0.7rem; margin-right: 4px;">$${priceMxn}</span> $${pricing.effectivePrice} MXN`
            : pricing.isGift
            ? '¡GRATIS!'
            : `$${priceMxn} MXN`;

        // Se muestra el póster (imagen ya cacheada) en vez de montar un
        // model-viewer por asistente: cada .bin pesa ~2.7 MB y la rejilla
        // descargaba decenas de modelos por visita (egress de Storage).
        const modelViewerHTML = `
            <div class="spirit-card-media" style="position: relative; width: 100%; height: 250px; border-radius: 15px; overflow: hidden; margin-bottom: 15px; background: radial-gradient(circle, #1a1a1a 0%, #000 100%);">
                <img class="spirit-poster" src="${window.optImg(spirit.poster_url || spirit.texture_url || '', 300)}" alt="${spirit.name}" loading="lazy" style="width: 100%; height: 100%; object-fit: cover; display: block;">
                <button type="button" class="btn-preview-spirit-3d" title="Ver en 3D" style="position: absolute; right: 8px; bottom: 8px; width: 34px; height: 34px; border-radius: 50%; border: none; background: rgba(0,0,0,0.65); color: #fff; cursor: pointer; display: flex; align-items: center; justify-content: center;">
                    <i class="fas fa-cube"></i>
                </button>
            </div>
        `;

        const wrappedModelViewer = isForSale
            ? `<div class="model-viewer-paid-wrapper">${modelViewerHTML}</div>`
            : modelViewerHTML;

        const badgeBackground = pricing.isGift
            ? 'linear-gradient(135deg, #a855f7, #7c3aed)'
            : pricing.hasPromo
            ? 'linear-gradient(135deg, #00d2ff, #0072ff)'
            : 'linear-gradient(135deg, #ffd700, #ff9f43)';

        const $card = $(`
            <div class="spirit-card ${isSelected ? 'selected' : ''} ${isForSale ? 'spirit-card-for-sale' : ''}">
                ${isSelected ? '<div class="badge-selected">Seleccionado</div>' : ''}
                ${isForSale ? `<div class="badge-price-tag" style="position: absolute; top: 12px; right: 12px; background: ${badgeBackground}; color: #000; font-weight: 900; font-size: 0.75rem; padding: 4px 10px; border-radius: 20px; box-shadow: 0 4px 10px rgba(0,0,0,0.5); z-index: 10;">${priceDisplay}</div>` : ''}

                ${wrappedModelViewer}
                <h3 style="${isForSale ? 'color: #ffd700; text-shadow: 0 0 10px rgba(255, 215, 0, 0.4);' : ''}">${spirit.name}</h3>

                <div style="margin-bottom: 12px; width: 100%;">
                    <div style="display: flex; align-items: center; justify-content: center; gap: 8px;">
                        <label class="switch">
                            <input type="checkbox" class="toggle-public" data-id="${spirit.id}" data-type="spirits" ${isPublic ? 'checked' : ''}>
                            <span class="slider"></span>
                        </label>
                        <span style="font-size: 10px; color: #aaa;">${isPublic ? 'Público' : 'Privado'}</span>
                    </div>
                </div>

                <div style="display: flex; flex-direction: column; gap: 10px; width: 100%;">
                    ${isForSale ? `
                        ${pricing.isGift ? `
                            <button class="btn btn-claim-spirit-gift" style="background: linear-gradient(135deg, #a855f7 0%, #7c3aed 100%); color: #fff; font-weight: 900; font-size: 0.95rem; border: none; border-radius: 12px; padding: 12px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 4px 18px rgba(168, 85, 247, 0.5); text-transform: uppercase; letter-spacing: 0.5px;">
                                <i class="fas fa-gift"></i> Reclamar Regalo
                            </button>
                        ` : `
                            <button class="btn btn-buy-spirit" data-price="${pricing.effectivePrice}" style="background: linear-gradient(135deg, #a855f7 0%, #9333ea 100%); color: #fff; font-weight: 800; font-size: 0.95rem; border: none; border-radius: 12px; padding: 12px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 4px 18px rgba(168, 85, 247, 0.35); letter-spacing: 0.5px; transition: all 0.25s ease;">
                                Adquirir $${pricing.effectivePrice} MXN
                            </button>
                        `}
                    ` : `
                        <button class="btn btn-select ${isSelected ? 'btn-success' : ''}" ${isSelected ? 'disabled' : ''}>
                            ${isSelected ? '<i class="fas fa-check-circle"></i> Seleccionado' : 'Seleccionar'}
                        </button>
                    `}

                    ${currentUser.role === 'admin' ? `
                        <div style="display: flex; gap: 10px;">
                            <button class="btn btn-secondary btn-edit-spirit" style="flex: 1;"><i class="fas fa-edit"></i> Editar</button>
                            <button class="btn btn-danger btn-delete-spirit" data-id="${spirit.id}" style="flex: 1;"><i class="fas fa-trash"></i></button>
                        </div>
                    ` : ''}
                </div>
            </div>
        `);

        $card.find('.btn-delete-spirit').click(function() {
            const id = $(this).data('id');
            deleteSpirit(id, spirit.gltf_url);
        });

        $card.find('.btn-edit-spirit').click(function() {
            window.editSpirit(spirit);
        });

        // Assistant purchase handler (Pastel Purple & Clean Text)
        $card.find('.btn-buy-spirit').click(async function() {
            const rawEffective = $(this).data('price') || pricing.effectivePrice || priceMxn;
            Swal.fire({
                title: `Desbloquear ${spirit.name}`,
                html: `
                    <div style="text-align: center; margin: 12px 0;">
                        <img src="${optImg(spirit.poster_url || 'https://vikingtcg.xyz/favi.png', 400)}" style="max-height: 120px; border-radius: 12px; margin-bottom: 12px; object-fit: contain;">
                        <div style="font-size: 1.5rem; font-weight: 900; color: #c084fc;">$${rawEffective} MXN</div>
                    </div>
                `,
                showCancelButton: true,
                confirmButtonColor: '#a855f7',
                cancelButtonColor: '#475569',
                confirmButtonText: 'Comprar',
                cancelButtonText: 'Cancelar',
                background: '#0d1527',
                color: '#fff'
            }).then(async (res) => {
                if (res.isConfirmed) {
                    await purchaseSpiritViaStripe(Object.assign({}, spirit, { price_mxn: rawEffective }));
                }
            });
        });

        $card.find('.btn-preview-spirit-3d').click(function(e) {
            e.preventDefault();
            e.stopPropagation();
            $('#expanded-gltf-viewer').attr('src', spirit.gltf_url);
            $('#expanded-gltf-viewer').attr('poster', spirit.poster_url || '');
            $('#expanded-gltf-name').text(spirit.name || 'Asistente');
            $('#gltf-overlay').addClass('active');
            $('body').addClass('modal-open');
        });

        $card.find('.btn-select').click(async function() {
            const { error } = await _supabase
                .from('usuarios')
                .update({ selected_spirit_id: spirit.id })
                .eq('id', currentUser.id);

            if (error) {
                Swal.fire('Error', 'No se pudo seleccionar el asistente', 'error');
            } else {
                window.currentSpirit = spirit;
                // Keep the cached profile and the instant cache in sync with the
                // DB, otherwise a later fallback to the cached session brings
                // back the previously selected assistant.
                currentUser.selected_spirit_id = spirit.id;
                try { localStorage.setItem('tcg_session', JSON.stringify(currentUser)); } catch (_) {}
                if (typeof setCachedSpirit === 'function') setCachedSpirit(spirit, 'user:' + currentUser.id);
                if (typeof initMichatbot === 'function') initMichatbot(true);
                Swal.fire({
                    title: '¡Asistente Seleccionado!',
                    text: `${spirit.name} aparecerá en tus pantallas de carga.`,
                    icon: 'success',
                    timer: 2000,
                    showConfirmButton: false
                });
                loadSpirits();
            }
        });

        $grid.append($card);
    });
}

async function purchaseSpiritViaStripe(spirit) {
    Swal.fire({
        title: 'Preparando pago seguro...',
        text: 'Conectando con la pasarela de Stripe.',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });

    try {
        const { data: { session } } = await _supabase.auth.getSession();
        const token = session?.access_token || '';

        const returnUrl = window.location.origin + window.location.pathname;

        const response = await fetch(`${SUPABASE_URL}/functions/v1/create-checkout-session`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': SUPABASE_KEY,
                'Authorization': `Bearer ${token || SUPABASE_KEY}`
            },
            body: JSON.stringify({
                user_id: currentUser.id,
                purchase_type: 'spirit',
                spirit_id: spirit.id,
                return_url: returnUrl
            })
        });

        const data = await response.json();

        if (!response.ok || !data.url) {
            throw new Error(data.error || 'Error al iniciar la sesión de Stripe.');
        }

        // Redirect user to Stripe Checkout page
        window.location.href = data.url;

    } catch (err) {
        console.error('Error initiating assistant checkout:', err);
        Swal.fire('Error de Pago', err.message || 'No se pudo procesar el pago.', 'error');
    }
}



async function deleteSpirit(id, gltfUrl) {
    const result = await Swal.fire({
        title: '¿Eliminar Compañero?',
        text: "Se eliminará el registro y todos los archivos asociados en el servidor.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ff4757',
        confirmButtonText: 'Sí, eliminar'
    });

    if (result.isConfirmed) {
        Swal.fire({
            title: 'Eliminando...',
            allowOutsideClick: false,
            didOpen: () => { Swal.showLoading(); }
        });

        try {
            const { data: spiritRow } = await _supabase
                .from('spirits')
                .select('poster_url, texture_url')
                .eq('id', id)
                .maybeSingle();
            if (spiritRow) {
                await MediaUpload.deleteImages(
                    [spiritRow.poster_url, spiritRow.texture_url],
                    { table: 'spirits', id }
                );
            }

            // 1. Delete from Storage (Cleanup)
            // Extract folder path: models/{folderId}/filename.gltf
            if (gltfUrl && gltfUrl.includes('/models/')) {
                const parts = gltfUrl.split('/models/');
                if (parts.length > 1) {
                    const folderPath = parts[1].split('/')[0];
                    const fullFolderPath = `models/${folderPath}`;

                    // List files in folder to delete them
                    const { data: files, error: listErr } = await _supabase.storage
                        .from('spirits')
                        .list(fullFolderPath);

                    if (!listErr && files) {
                        const filesToRemove = files.map(f => `${fullFolderPath}/${f.name}`);
                        const { error: delErr } = await _supabase.storage
                            .from('spirits')
                            .remove(filesToRemove);
                        if (delErr) console.warn("Error eliminando archivos de storage:", delErr);
                    }
                }
            }

            // 2. Delete from DB
            const { error: dbErr } = await _supabase
                .from('spirits')
                .delete()
                .eq('id', id);

            if (dbErr) throw dbErr;

            Swal.fire('¡Eliminado!', 'El asistente ha sido borrado correctamente.', 'success');
            loadSpirits();
        } catch (err) {
            console.error(err);
            Swal.fire('Error', 'No se pudo eliminar el asistente: ' + (err.message || ''), 'error');
        }
    }
}

async function loadBotMessages() {
    // 1. Populate albums to dropdowns
    const { data: albums } = await _supabase
        .from('albums')
        .select('title')
        .eq('user_id', currentUser.id);

    $('.album-select').empty().append('<option value="">Selecciona un álbum...</option>');
    if (albums) {
        albums.forEach(a => {
            $('.album-select').append(`<option value="${a.title}">${a.title}</option>`);
        });
    }

    // 2. Load saved messages
    const { data: messages } = await _supabase
        .from('bot_messages')
        .select('*')
        .eq('user_id', currentUser.id);

    if (messages) {
        messages.forEach(msg => {
            const $card = $(`.bot-slot-card[data-type="${msg.type}"]`);
            if ($card.length) {
                $card.find('.slot-content').val(msg.content);
                $card.find('.toggle-slot').prop('checked', msg.is_active);
                $card.find('.slot-duration').val(msg.duration || 5);
                if (msg.view_type && msg.view_type.startsWith('public:')) {
                    $card.find('.slot-view-type').val(msg.view_type.split(':')[1]);
                }
                if (msg.type === 'album_link') {
                    $card.find('.album-select').val(msg.redirect_url);
                } else {
                    $card.find('.slot-redirect').val(msg.redirect_url);
                }
            }
        });
    }
}

async function loadSlotData(pageId, slotIndex) {
    editingType = 'slot';

    // Prioritize local state
    let data = localAlbumSlots.find(s => s.page_id === pageId && s.slot_index === slotIndex);

    if (!data) {
        const { data: dbData } = await _supabase
            .from('card_slots')
            .select('*')
            .eq('page_id', pageId)
            .eq('slot_index', slotIndex)
            .single();
        data = dbData;
    }

    // Reset Tabs
    $('.slot-tab-btn').removeClass('active');
    $('.slot-tab-btn[data-tab="slot-tab-info"]').addClass('active');
    $('.slot-tab-content').removeClass('active');
    $('#slot-tab-info').addClass('active');

    $('#slot-image-url').val('');
    $('#drop-zone-slot .file-name').text('');
    $('#slot-name').val('');
    $('#external-search-input').val('');
    $('#external-search-results').empty();
    $('#slot-holo-effect').val('');
    $('#slot-custom-foil-type').val('foil');
    $('#custom-foil-type-container').hide();
    $('#slot-custom-mask').val('');
    $('#custom-mask-container').hide();
    $('#slot-show-foil-list').prop('checked', false);
    $('#slot-foil-list-container').hide();
    $('#slot-rarity').val('');
    $('#slot-expansion').val('');
    $('#slot-condition').val('');
    $('#slot-quantity').val('');
    $('#slot-price').val('');
    $('#slot-language').val('');
    $('#slot-edition').val('');
    $('#slot-description').val('');

    currentSlotExtraImages = [];
    renderSlotExtraImagesPreview();

    // Reset second holo elements
    $('#slot-second-holo-container').hide();
    $('#slot-add-second-holo-container').show();
    $('#slot-second-holo-effect').val('');
    $('#slot-second-custom-foil-type-container').hide();
    $('#slot-second-holo-fit-mask').prop('checked', true);

    if (data) {
        $('#slot-modal').data('current-obtained', data.obtained !== false);
        $('#slot-image-url').val(data.image_url || '');
        $('#slot-name').val(data.name || '');

        let holo = data.holo_effect || '';
        $('#slot-modal').attr('data-complex-val', holo);
        $('#slot-show-foil-list').prop('checked', holo.startsWith('L:'));

        let firstHolo = holo;
        let secondHolo = '';
        let fitMaskForSecond = true;

        if (holo.includes(';')) {
            const parts = holo.split(';');
            firstHolo = parts[0];
            secondHolo = parts[1] || '';
            if (parts[2] === 'ignoreMask') {
                fitMaskForSecond = false;
            }
        }

        let baseHolo = firstHolo;
        if (baseHolo.startsWith('L:')) baseHolo = baseHolo.substring(2);

        if (baseHolo.startsWith('custom-foil|')) {
            const parts = baseHolo.split('|');
            $('#slot-holo-effect').val('custom-foil');
            $('#slot-custom-foil-type').val(parts[1] || 'foil');
            $('#custom-foil-type-container').show();
            $('#custom-mask-container').show();
        } else if (baseHolo.startsWith('custom-textures|')) {
            $('#slot-holo-effect').val('custom-textures');
            $('#custom-foil-type-container').hide();
            $('#custom-mask-container').show();
        } else if (baseHolo === 'multiFoils' || baseHolo.startsWith('multiFoils|')) {
            $('#slot-holo-effect').val('multiFoils');
            $('#custom-foil-type-container').hide();
            $('#custom-mask-container').show();
        } else {
            $('#slot-holo-effect').val(baseHolo);
            $('#custom-foil-type-container').hide();
            if (baseHolo === 'custom-texture') {
                $('#custom-mask-container').show();
            } else {
                $('#custom-mask-container').hide();
            }
        }

        // Load second holo selection fields
        if (secondHolo) {
            $('#slot-second-holo-container').show();
            $('#slot-add-second-holo-container').hide();

            let baseSecond = secondHolo;
            if (baseSecond.startsWith('custom-foil|')) {
                const parts = baseSecond.split('|');
                $('#slot-second-holo-effect').val('custom-foil');
                $('#slot-second-custom-foil-type').val(parts[1] || 'foil');
                $('#slot-second-custom-foil-type-container').show();
            } else {
                $('#slot-second-holo-effect').val(baseSecond);
                $('#slot-second-custom-foil-type-container').hide();
            }
            $('#slot-second-holo-fit-mask').prop('checked', fitMaskForSecond);
        }

        if (holo) {
            $('#slot-foil-list-container').show();
        } else {
            $('#slot-foil-list-container').hide();
        }

        $('#slot-custom-mask').val(data.custom_mask_url || '');

        if (typeof checkMaskContainerVisibility === 'function') {
            checkMaskContainerVisibility();
        }

        $('#slot-rarity').val(data.rarity || '');
        $('#slot-expansion').val(data.expansion || '');
        $('#slot-condition').val(data.condition || '');
        $('#slot-quantity').val(data.quantity || '');
        $('#slot-price').val(data.price || '');
        $('#slot-language').val(data.language || '');
        $('#slot-edition').val(data.edition || '');
        $('#slot-description').val(data.description || '');

        currentSlotExtraImages = data.extra_images || [];
        renderSlotExtraImagesPreview();
    }

    $('#slot-modal').addClass('active');
}

async function loadWonAuctions() {
    if (!currentUser) return;

    try {
        // Fetch ALL ended auctions where the user might be the winner
        // We look for all auctions where the user has at least one bid
        const { data: participations, error: partError } = await _supabase
            .from('subastas_pujas')
            .select('subasta_id')
            .eq('bidder_id', currentUser.id);

        if (partError) throw partError;

        // Show the button by default if user is logged in
        $('#nav-btn-auctions-won').show().css('display', 'flex');

        if (!participations || participations.length === 0) {
            $('#nav-auction-badge').hide();
            window.currentUserWonItems = [];
            return;
        }

        const auctionIds = [...new Set(participations.map(p => p.subasta_id))];

        const { data: endedAuctions, error } = await _supabase
            .from('subastas')
            .select(`
                *,
                subastas_pujas (
                    amount,
                    bidder_id,
                    bidder_name
                )
            `)
            .in('id', auctionIds);

        if (error) throw error;

        // Fetch store info separately to avoid join issues
        const sellerIds = [...new Set(endedAuctions.map(a => a.user_id))];
        const { data: sellers } = await _supabase
            .from('usuarios')
            .select('id, store_name, username, whatsapp_link, messenger_link')
            .in('id', sellerIds);

        const sellerMap = {};
        if (sellers) {
            sellers.forEach(s => sellerMap[s.id] = s);
        }

        const now = new Date();
        const wonItems = [];

        // Load hidden auctions from localStorage
        let hiddenIds = [];
        try {
            hiddenIds = JSON.parse(localStorage.getItem('hidden_won_auctions') || '[]');
        } catch (e) { hiddenIds = []; }

        console.log(`Checking ${endedAuctions?.length || 0} potential auctions for user ${currentUser.id}`);

        endedAuctions.forEach(auction => {
            // Filter out hidden auctions
            if (hiddenIds.includes(auction.id)) return;
            // Robust date parsing
            let endDate;
            if (typeof auction.end_date === 'string') {
                endDate = new Date(auction.end_date.replace(' ', 'T'));
            } else {
                endDate = new Date(auction.end_date);
            }

            const isEnded = endDate && now > endDate;

            if (!isEnded) {
                console.log(`Auction ${auction.id} (${auction.nombre}) has not ended yet. End: ${endDate}`);
                return;
            }

            const bids = auction.subastas_pujas || [];
            if (bids.length > 0) {
                bids.sort((a, b) => b.amount - a.amount);
                const highestBid = bids[0];

                // Winner check with type safety
                if (String(highestBid.bidder_id) === String(currentUser.id)) {
                    console.log(`User WON auction ${auction.id}: ${auction.nombre}`);
                    let storeData = sellerMap[auction.user_id];

                    const storeDisplayName = storeData ? (storeData.store_name || storeData.username) : 'Tienda';

                    wonItems.push({
                        ...auction,
                        won_amount: highestBid.amount,
                        store_name: storeDisplayName,
                        whatsapp_link: storeData ? storeData.whatsapp_link : null,
                        messenger_link: storeData ? storeData.messenger_link : null,
                        delivery_place: auction.delivery_place,
                        delivery_date: auction.delivery_date,
                        delivery_time_start: auction.delivery_time_start,
                        delivery_time_end: auction.delivery_time_end
                    });
                } else {
                    console.log(`Auction ${auction.id} ended but won by ${highestBid.bidder_id} (${highestBid.bidder_name})`);
                }
            }
        });

        window.currentUserWonItems = wonItems;

        if (wonItems.length > 0) {
            $('#nav-auction-badge').text(wonItems.length).show();
        } else {
            $('#nav-auction-badge').hide();
        }
    } catch (err) {
        console.error("Error loading won auctions:", err);
    }
}

async function loadWonAuctionsList() {
    const $container = $('#won-auctions-container');
    if ($container.children().length === 0) {
        $container.html('<div class="loading">Cargando victorias...</div>');
    }

    await loadWonAuctions();

    const wonItems = window.currentUserWonItems || [];
    console.log("loadWonAuctionsList: wonItems =", wonItems);

    if (wonItems.length === 0) {
        $container.html('<div class="empty">Aún no has ganado ninguna subasta. ¡Participa en alguna para empezar!</div>');
        return;
    }

    const storeGroups = {};
    wonItems.forEach(item => {
        if (!storeGroups[item.store_name]) storeGroups[item.store_name] = { items: [], total: 0 };
        storeGroups[item.store_name].items.push(item);
        storeGroups[item.store_name].total += item.won_amount;
    });

    let html = `<div class="won-auctions-grid-list" style="display: flex; flex-direction: column; gap: 25px;">`;
    Object.keys(storeGroups).forEach(store => {
        const group = storeGroups[store];
        const whatsapp = group.items[0].whatsapp_link;
        const messenger = group.items[0].messenger_link;
        html += `
            <div class="won-store-card won-store-item-group" style="background: var(--glass-bg); border: 1px solid var(--glass-border); border-radius: 25px; padding: 25px; backdrop-filter: blur(10px);" onmouseenter="if(window.botInstance) window.botInstance.say('En ${store} tienes un total de $${group.total.toFixed(2)} por pagar.')">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 15px;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <div style="width: 45px; height: 45px; background: rgba(0,210,255,0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: var(--viking-blue);">
                            <i class="fas fa-store fa-lg"></i>
                        </div>
                        <h2 style="margin: 0; font-size: 1.4rem;">${store}</h2>
                    </div>
                    <div style="text-align: right; display: flex; align-items: center; gap: 15px;">
                        <div style="text-align: right;">
                            <div style="font-size: 0.7rem; text-transform: uppercase; color: #666; font-weight: 800;">Total a Pagar</div>
                            <div style="font-size: 1.5rem; font-weight: 900; color: #00ff88;">$${group.total.toFixed(2)}</div>
                        </div>
                        ${group.items.some(i => isAuctionDeliveryPassed(i)) ? `<button class="btn-delete-auction-action group-btn" onclick="hideWonAuctionGroup(['${group.items.map(i => i.id).join("','")}'])" title="Limpiar todo el grupo"><i class="fas fa-broom"></i></button>` : ''}
                    </div>
                </div>
                <div class="won-items-table" style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 25px;">
                    ${group.items.map(item => `
                        <div style="display: flex; align-items: center; gap: 15px; background: rgba(255,255,255,0.02); padding: 10px 15px; border-radius: 12px;">
                            <img src="${optImg(item.image_url, 200)}" style="width: 40px; height: 40px; object-fit: contain; border-radius: 6px; background: #000;">
                            <div style="flex: 1;">
                                <div style="font-weight: 600;">${item.nombre}</div>
                                ${item.delivery_place ? `<div style="font-size: 0.7rem; color: #aaa;"><i class="fas fa-map-marker-alt"></i> ${item.delivery_place}</div>` : ''}
                            </div>
                            <span style="font-weight: 800; color: var(--viking-blue); margin-right: 15px;">$${item.won_amount.toFixed(2)}</span>
                            ${isAuctionDeliveryPassed(item) ? `<button class="btn-delete-auction-action" onclick="hideWonAuction('${item.id}')" title="Limpiar de mi lista"><i class="fas fa-trash-alt"></i></button>` : ''}
                        </div>
                    `).join('')}
                </div>
                <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                    <button class="btn btn-success btn-contact-store-wa" style="flex: 1; min-width: 200px; border-radius: 15px; padding: 15px; font-weight: 800; display: flex; align-items: center; justify-content: center; gap: 10px;">
                        <i class="fab fa-whatsapp fa-lg"></i> WHATSAPP
                    </button>
                    ${messenger ? `
                        <button class="btn btn-contact-store-ms" style="flex: 1; min-width: 200px; background: #0084ff; color: white; border-radius: 15px; padding: 15px; font-weight: 800; display: flex; align-items: center; justify-content: center; gap: 10px;" data-url="${messenger}">
                            <i class="fab fa-facebook-messenger fa-lg"></i> MESSENGER
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
    });
    html += `</div>`;
    $container.html(html);

    // Attach listeners
    $container.find('.btn-contact-store-wa').each(function(idx) {
        const store = Object.keys(storeGroups)[idx];
        const group = storeGroups[store];
        const whatsapp = group.items[0].whatsapp_link;

        const firstItem = group.items[0];
        const deliveryData = {
            place: firstItem.delivery_place,
            date: firstItem.delivery_date,
            start: firstItem.delivery_time_start,
            end: firstItem.delivery_time_end
        };

        $(this).on('click', () => {
            contactStoreForWonAuction(store, whatsapp || '', group.items.map(i => i.nombre).join(', '), group.total, deliveryData);
        });
    });

    $container.find('.btn-contact-store-ms').on('click', function() {
        window.open($(this).data('url'), '_blank');
    });
}

window.showWonAuctionsModal = (wonItems) => {
    if (window.botInstance) {
        window.botInstance.say("¡Mira todas las subastas que has ganado! Es momento de contactar a los vendedores.");
    }

    const storeGroups = {};
    wonItems.forEach(item => {
        if (!storeGroups[item.store_name]) storeGroups[item.store_name] = { items: [], total: 0 };
        storeGroups[item.store_name].items.push(item);
        storeGroups[item.store_name].total += item.won_amount;
    });

    let html = `<div class="won-auctions-modal-list">`;
    Object.keys(storeGroups).forEach(store => {
        const group = storeGroups[store];
        const whatsapp = group.items[0].whatsapp_link;
        html += `
            <div class="won-store-group" style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.1); border-radius: 15px; padding: 15px; margin-bottom: 15px; text-align: left;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 10px;">
                    <span style="font-weight: 800; color: #00d2ff;"><i class="fas fa-store"></i> ${store}</span>
                    <span style="font-weight: 800; color: #fff;">$${group.total.toFixed(2)}</span>
                </div>
                <div class="won-items-mini-list">
                    ${group.items.map(item => `
                        <div style="display: flex; justify-content: space-between; font-size: 0.85rem; margin-bottom: 5px;">
                            <span style="color: #eee;">${item.nombre}</span>
                            <span style="font-weight: 700; color: #00d2ff;">$${item.won_amount.toFixed(2)}</span>
                        </div>
                    `).join('')}
                </div>
                <button class="btn btn-sm btn-success btn-contact-vendedor-wa" style="width: 100%; margin-top: 10px; border-radius: 8px; background: #27ae60;">
                    <i class="fab fa-whatsapp"></i> Contactar Vendedor
                </button>
            </div>
        `;
    });
    html += `</div>`;

    Swal.fire({
        title: '¡MIS SUBASTAS GANADAS!',
        html: html,
        showCloseButton: true,
        showConfirmButton: false,
        background: '#1a1a1a',
        color: '#fff',
        width: '500px',
        customClass: {
            title: 'swal-viking-title',
            popup: 'swal-viking-popup'
        },
        didOpen: (el) => {
            $(el).find('.btn-contact-vendedor-wa').each(function(idx) {
                const store = Object.keys(storeGroups)[idx];
                const group = storeGroups[store];
                const whatsapp = group.items[0].whatsapp_link;

                const firstItem = group.items[0];
                const deliveryData = {
                    place: firstItem.delivery_place,
                    date: firstItem.delivery_date,
                    start: firstItem.delivery_time_start,
                    end: firstItem.delivery_time_end
                };

                $(this).on('click', () => {
                    contactStoreForWonAuction(store, whatsapp || '', group.items.map(i => i.nombre).join(', '), group.total, deliveryData);
                });
            });
        }
    });
};

window.contactStoreForWonAuction = async (storeName, whatsapp, auctionNames, total, delivery) => {
    let finalWhatsApp = whatsapp;

    if (!finalWhatsApp) {
        const { data: storeUser } = await _supabase
            .from('usuarios')
            .select('whatsapp_link')
            .or(`store_name.eq."${storeName}",username.eq."${storeName}"`)
            .maybeSingle();
        finalWhatsApp = storeUser ? storeUser.whatsapp_link : null;
    }

    if (finalWhatsApp) {
        let msg = `¡Hola! Gané la subasta de "${auctionNames}" en tu tienda "${storeName}" en VikingTCG.`;
        if (total > 0) msg += ` El total es $${total.toFixed(2)}.`;

        if (delivery && delivery.place) {
            let deliveryDetail = `\n\nNos vemos`;
            if (delivery.date) {
                const d = new Date(delivery.date);
                const dateStr = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
                deliveryDetail += ` el ${dateStr}`;
            }
            deliveryDetail += ` en ${delivery.place}`;
            if (delivery.start && delivery.end) {
                deliveryDetail += ` de ${delivery.start} a ${delivery.end}`;
            }
            msg += deliveryDetail + `.`;
        } else {
            msg += `\n\n¿Cómo procedemos con el pago y entrega?`;
        }

        window.open(`https://wa.me/${finalWhatsApp.replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`, '_blank');
    } else {
        Swal.fire('Atención', 'No se encontró información de contacto para esta tienda.', 'info');
    }
};

async function loadMyAuctionsWinners() {
    const $container = $('#my-winners-container');
    if ($container.children().length === 0) {
        $container.html('<div class="loading">Cargando ganadores...</div>');
    }

    try {
        // 1. Fetch ended auctions created by current user
        const now = new Date().toISOString();
        const { data: myEndedAuctions, error: aucErr } = await _supabase
            .from('subastas')
            .select(`
                *,
                subastas_pujas (
                    amount,
                    bidder_id,
                    bidder_name
                )
            `)
            .eq('user_id', currentUser.id)
            .lt('end_date', now);

        if (aucErr) throw aucErr;

        if (!myEndedAuctions || myEndedAuctions.length === 0) {
            $container.html('<div class="empty" style="text-align:center; padding: 40px; color: #666;">No tienes subastas finalizadas aún.</div>');
            return;
        }

        const winnersMap = {}; // Group by bidder_id

        myEndedAuctions.forEach(auction => {
            const bids = auction.subastas_pujas || [];
            if (bids.length > 0) {
                bids.sort((a, b) => b.amount - a.amount);
                const highestBid = bids[0];
                const bidderId = highestBid.bidder_id;

                if (!winnersMap[bidderId]) {
                    winnersMap[bidderId] = {
                        bidder_name: highestBid.bidder_name,
                        bidder_id: bidderId,
                        items: [],
                        total: 0
                    };
                }

                winnersMap[bidderId].items.push({
                    id: auction.id,
                    name: auction.nombre,
                    amount: highestBid.amount,
                    image: auction.image_url,
                    delivery_place: auction.delivery_place,
                    delivery_date: auction.delivery_date,
                    delivery_time_start: auction.delivery_time_start,
                    delivery_time_end: auction.delivery_time_end
                });
                winnersMap[bidderId].total += highestBid.amount;
            }
        });

        const winnerIds = Object.keys(winnersMap);
        if (winnerIds.length === 0) {
            $container.html('<div class="empty" style="text-align:center; padding: 40px; color: #666;">Nadie pujó en tus subastas finalizadas.</div>');
            return;
        }

        // 2. Fetch contact info for winners
        const { data: usersInfo, error: userErr } = await _supabase
            .from('usuarios')
            .select('id, whatsapp_link, messenger_link')
            .in('id', winnerIds);

        if (userErr) throw userErr;

        usersInfo.forEach(u => {
            if (winnersMap[u.id]) {
                winnersMap[u.id].whatsapp = u.whatsapp_link;
                winnersMap[u.id].messenger = u.messenger_link;
            }
        });

        // 3. Render
        let html = `<div class="winners-list" style="display: flex; flex-direction: column; gap: 20px;">`;
        Object.values(winnersMap).forEach(winner => {
            const firstItem = winner.items[0];
            const deliveryData = {
                place: firstItem.delivery_place,
                date: firstItem.delivery_date,
                start: firstItem.delivery_time_start,
                end: firstItem.delivery_time_end
            };

            html += `
                <div class="won-store-card" style="background: var(--glass-bg); border: 1px solid var(--glass-border); border-radius: 25px; padding: 25px; backdrop-filter: blur(10px);">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 15px;">
                        <div style="display: flex; align-items: center; gap: 12px;">
                            <div style="width: 45px; height: 45px; background: rgba(0,210,255,0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: var(--viking-blue);">
                                <i class="fas fa-user-check fa-lg"></i>
                            </div>
                            <div>
                                <h2 style="margin: 0; font-size: 1.4rem;">${winner.bidder_name}</h2>
                                <span style="font-size: 0.7rem; color: #888; text-transform: uppercase; font-weight: 800;">Ganador</span>
                            </div>
                        </div>
                        <div style="text-align: right; display: flex; align-items: center; gap: 15px;">
                            <div style="text-align: right;">
                                <div style="font-size: 0.7rem; text-transform: uppercase; color: #666; font-weight: 800;">Monto Total</div>
                                <div style="font-size: 1.5rem; font-weight: 900; color: #00ff88;">$${winner.total.toFixed(2)}</div>
                            </div>
                            <button class="btn-delete-auction-action group-btn" onclick="deleteAuctionGroupPerm(['${winner.items.map(i => i.id).join("','")}'])" title="Eliminar todo el grupo"><i class="fas fa-trash-alt"></i></button>
                        </div>
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 25px;">
                        ${winner.items.map(item => `
                            <div style="display: flex; align-items: center; gap: 15px; background: rgba(255,255,255,0.02); padding: 10px 15px; border-radius: 12px;">
                                <img src="${item.image}" style="width: 40px; height: 40px; object-fit: contain; border-radius: 6px; background: #000;">
                                <div style="flex: 1;">
                                    <div style="font-weight: 600;">${item.name}</div>
                                    ${item.delivery_place ? `<div style="font-size: 0.7rem; color: #aaa;"><i class="fas fa-map-marker-alt"></i> ${item.delivery_place}</div>` : ''}
                                </div>
                                <span style="font-weight: 800; color: var(--viking-blue); margin-right: 15px;">$${item.amount.toFixed(2)}</span>
                                <button class="btn-delete-auction-action" onclick="deleteAuctionPerm('${item.id}')" title="Eliminar de mi lista"><i class="fas fa-trash-alt"></i></button>
                            </div>
                        `).join('')}
                    </div>
                    <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                        <button class="btn btn-success btn-contact-wa" style="flex: 1; min-width: 200px; border-radius: 15px; padding: 15px; font-weight: 800; display: flex; align-items: center; justify-content: center; gap: 10px;">
                            <i class="fab fa-whatsapp fa-lg"></i> ENVIAR WHATSAPP
                        </button>
                        ${winner.messenger ? `
                            <button class="btn btn-contact-ms" style="flex: 1; min-width: 200px; background: #0084ff; color: white; border-radius: 15px; padding: 15px; font-weight: 800; display: flex; align-items: center; justify-content: center; gap: 10px;" data-url="${winner.messenger}">
                                <i class="fab fa-facebook-messenger fa-lg"></i> ENVIAR MESSENGER
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        });
        html += `</div>`;
        $container.html(html);

        // Attach event listeners to buttons
        $container.find('.btn-contact-wa').each(function(idx) {
            const winner = Object.values(winnersMap)[idx];
            const firstItem = winner.items[0];
            const deliveryData = {
                place: firstItem.delivery_place,
                date: firstItem.delivery_date,
                start: firstItem.delivery_time_start,
                end: firstItem.delivery_time_end
            };

            $(this).on('click', () => {
                contactWinner(winner.bidder_name, winner.whatsapp || '', winner.items.map(i => i.name).join(', '), winner.total, deliveryData);
            });
        });

        $container.find('.btn-contact-ms').on('click', function() {
            window.open($(this).data('url'), '_blank');
        });

    } catch (err) {
        console.error("Error loading my auction winners:", err);
        $container.html('<div class="error">Error al cargar ganadores.</div>');
    }
}

window.contactWinner = (name, whatsapp, auctionName, total, delivery) => {
    if (!whatsapp) {
        Swal.fire('Atención', 'El ganador no tiene configurado su WhatsApp.', 'info');
        return;
    }

    let msg = `¡Hola ${name}! Ganaste la subasta "${auctionName}" en VikingTCG.`;
    if (total > 0) msg += ` El valor total a pagar es $${total.toFixed(2)}.`;

    if (delivery && delivery.place) {
        let deliveryDetail = `\n\nNos vemos`;
        if (delivery.date) {
            const d = new Date(delivery.date);
            const dateStr = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
            deliveryDetail += ` el ${dateStr}`;
        }
        deliveryDetail += ` en ${delivery.place}`;
        if (delivery.start && delivery.end) {
            deliveryDetail += ` de ${delivery.start} a ${delivery.end}`;
        }
        msg += deliveryDetail + `.`;
    } else {
        msg += `\n\n¿Cómo deseas proceder con el pago y envío?`;
    }

    msg += `\n¡Felicidades!`;

    const waUrl = `https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, '_blank');
};

async function openOrganizeModal(type) {
    const $grid = $('#organize-grid');
    $grid.html('<div class="loading">Cargando...</div>');
    $('#organize-modal').addClass('active');

    let items = [];
    if (type === 'albums') {
        const { data } = await _supabase.from('albums').select('id, title, cover_image_url').eq('user_id', currentUser.id).order('position', { ascending: true }).order('id', { ascending: true });
        items = data || [];
    } else if (type === 'decks') {
        const { data } = await _supabase.from('decks').select('id, name').eq('user_id', currentUser.id).order('position', { ascending: true }).order('id', { ascending: true });
        items = data || [];
    } else if (type === 'cards') {
        // Use localDeckCards for current deck editing session
        items = localDeckCards || [];
    }

    $grid.empty();
    items.forEach(item => {
        const title = item.title || item.name || 'Sin nombre';
        const id = item.id || item.localId;
        let previewHtml = '';

        if (type === 'albums' && item.cover_image_url) {
            previewHtml = `<img src="${optImg(item.cover_image_url, 400)}">`;
        } else if (type === 'cards' && item.image_url) {
            previewHtml = `<img src="${optImg(item.image_url, 400)}">`;
        } else {
            previewHtml = `<div class="organize-item-icon"><i class="fas ${type === 'decks' ? 'fa-layer-group' : 'fa-book'} fa-2x"></i></div>`;
        }

        const $el = $(`
            <div class="organize-item" data-id="${id}">
                ${previewHtml}
                <span>${title}</span>
            </div>
        `);
        $grid.append($el);
    });

    if (window.Sortable) {
        if ($grid[0]._sortable) $grid[0]._sortable.destroy();
        $grid[0]._sortable = Sortable.create($grid[0], {
            animation: 150,
            ghostClass: 'sortable-ghost',
            onEnd: async function() {
                const ids = [];
                $grid.find('.organize-item').each(function() {
                    ids.push($(this).data('id'));
                });

                if (type === 'albums') {
                    await updateAlbumOrder(ids);
                    loadAlbums(); // Refresh main view
                } else if (type === 'decks') {
                    await updateDeckOrder(ids);
                    loadDecks(); // Refresh main view
                } else if (type === 'cards') {
                    await updateCardOrder(ids); // updateCardOrder already handles local state update & refresh
                }
            }
        });
    }
}

// --- Auction Cleanup & Hiding Logic ---

window.isAuctionDeliveryPassed = function(auction) {
    if (!auction.delivery_date) return false;

    // Normalize delivery date
    let endDateTime;
    try {
        const dStr = auction.delivery_date.split('T')[0];
        let timeStr = auction.delivery_time_end || '11:59 P';

        // Convert 'A/P' to 'AM/PM' for parsing
        timeStr = timeStr.replace(/ A$/, ' AM').replace(/ P$/, ' PM');

        const combinedStr = `${dStr} ${timeStr}`;
        endDateTime = window.parseDateSafe(combinedStr);
    } catch (e) {
        console.warn("Error parsing delivery end time:", e);
        return false;
    }

    if (!endDateTime) return false;
    return new Date() > endDateTime;
}

window.deleteAuctionPerm = async function(id) {
    const res = await Swal.fire({
        title: '¿Eliminar de tu lista?',
        text: "Se borrará permanentemente de la base de datos.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ff4757',
        confirmButtonText: 'Sí, eliminar'
    });

    if (res.isConfirmed) {
        Swal.fire({ title: 'Eliminando...', didOpen: () => Swal.showLoading() });
        const { error } = await _supabase.from('subastas').delete().eq('id', id);
        Swal.close();

        if (error) {
            Swal.fire('Error', 'No se pudo eliminar: ' + error.message, 'error');
        } else {
            Swal.fire({ icon: 'success', title: 'Eliminado', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500 });
            loadMyAuctionsWinners();
        }
    }
}

window.hideWonAuction = function(id) {
    let hidden = [];
    try {
        hidden = JSON.parse(localStorage.getItem('hidden_won_auctions') || '[]');
    } catch (e) { hidden = []; }

    if (!hidden.includes(id)) {
        hidden.push(id);
        localStorage.setItem('hidden_won_auctions', JSON.stringify(hidden));
    }

    Swal.fire({ icon: 'success', title: 'Lista Limpia', text: 'La subasta ha sido ocultada de tu interfaz.', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500 });
    loadWonAuctionsList();
}

window.deleteAuctionGroupPerm = async function(ids) {
    if (!ids || ids.length === 0) return;

    const res = await Swal.fire({
        title: '¿Eliminar todas las subastas de este ganador?',
        text: "Se borrarán permanentemente " + ids.length + " subastas de la base de datos.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ff4757',
        confirmButtonText: 'Sí, eliminar todo'
    });

    if (res.isConfirmed) {
        Swal.fire({ title: 'Eliminando...', didOpen: () => Swal.showLoading() });
        const { error } = await _supabase.from('subastas').delete().in('id', ids);
        Swal.close();

        if (error) {
            Swal.fire('Error', 'No se pudo eliminar el grupo: ' + error.message, 'error');
        } else {
            Swal.fire({ icon: 'success', title: 'Grupo Eliminado', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500 });
            loadMyAuctionsWinners();
        }
    }
}

window.hideWonAuctionGroup = function(ids) {
    if (!ids || ids.length === 0) return;

    let hidden = [];
    try {
        hidden = JSON.parse(localStorage.getItem('hidden_won_auctions') || '[]');
    } catch (e) { hidden = []; }

    let added = 0;
    ids.forEach(id => {
        if (!hidden.includes(id)) {
            hidden.push(id);
            added++;
        }
    });

    if (added > 0) {
        localStorage.setItem('hidden_won_auctions', JSON.stringify(hidden));
    }

    Swal.fire({ icon: 'success', title: 'Grupo Oculto', text: added + ' subastas han sido ocultadas.', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500 });
    loadWonAuctionsList();
}

// --- Nexus Deck Builder Real-time Search ---
let nexusSearchTimeout = null;
$(document).on('input', '#nexus-search-input', function() {
    triggerNexusSearch();
});

$(document).on('change', '.nexus-filter-input', function() {
    triggerNexusSearch();
});

function triggerNexusSearch() {
    clearTimeout(nexusSearchTimeout);
    const query = $('#nexus-search-input').val().trim();

    const filters = {
        cardType: $('#nexus-filter-card-type').val(),
        attribute: $('#nexus-filter-attribute').val(),
        level: $('#nexus-filter-level').val(),
        monsterType: $('#nexus-filter-monster-type').val(),
        format: $('#nexus-filter-format').val()
    };

    const hasFilters = Object.values(filters).some(v => v !== '');

    if (query.length < 1 && !hasFilters) {
        $('#nexus-search-results').empty();
        return;
    }

    nexusSearchTimeout = setTimeout(() => {
        filters.displayFn = displayNexusSearchResults;
        window.searchExternalCard('#nexus-search-input', '#nexus-search-results', function(card) {
            addCardToNexusDeck(card);
        }, filters);
    }, 250);
}

// Nexus layout uses dedicated display function to avoid global monkey-patching
function displayNexusSearchResults(results) {
    const $container = $('#nexus-search-results');
    $container.empty();

    if (results.length === 0) {
        $container.html('<div style="grid-column: 1/-1; text-align: center; padding: 10px; color: #666;">No results</div>');
        return;
    }

    results.forEach(card => {
        const $item = $( `
            <div class="nexus-card" title="${card.name}" data-name="${card.name}" data-image="${card.high_res || card.image}">
                <img src="${card.image}" loading="lazy">
            </div>
        `);

        $item.on('mouseenter', () => nexusUpdatePreview(card));
        $item.on('click', () => addCardToNexusDeck(card));

        $container.append($item);
    });
}

function nexusUpdatePreview(card) {
    $('#nexus-preview-img').attr('src', card.high_res || card.image);
    $('#nexus-preview-name').text(card.name);
    const initialDesc = card.desc || card.description;
    if (initialDesc) {
        $('#nexus-preview-desc').text(initialDesc);
    } else {
        $('#nexus-preview-desc').text(card.set || card.rarity || 'Detalles no disponibles');
        if (card.name) {
            fetch(`https://db.ygoprodeck.com/api/v7/cardinfo.php?fname=${encodeURIComponent(card.name)}`)
                .then(r => r.ok ? r.json() : null)
                .then(data => {
                    if (data && data.data && data.data.length > 0) {
                        const matched = data.data.find(c => c.name.toLowerCase() === card.name.toLowerCase()) || data.data[0];
                        if (matched && matched.desc) {
                            card.desc = matched.desc;
                            card.description = matched.desc;
                            if ($('#nexus-preview-name').text() === card.name) {
                                $('#nexus-preview-desc').text(matched.desc);
                            }
                        }
                    }
                })
                .catch(() => {});
        }
    }
}

function addCardToNexusDeck(card, section = null) {
    const targetSection = section || activeNexusSection || 'Main';

    // Calculate position: end of the target section
    const sectionCards = localDeckCards.filter(c => (c.section || 'Main') === targetSection);
    const maxPos = sectionCards.length > 0
        ? Math.max(...sectionCards.map(c => c.position || 0))
        : -1;

    const newCard = {
        localId: 'new_' + Date.now() + Math.random(),
        deck_id: currentDeckId,
        image_url: card.high_res || card.image,
        name: card.name,
        quantity: 1,
        section: targetSection,
        description: card.desc || card.description || '',
        obtained: true,
        position: maxPos + 1
    };
    localDeckCards.push(newCard);
    renderNexusDeck();
}

function initNexusSortables() {
    if (!window.Sortable) return;

    // Tablet check: Disable Drag & Drop on devices like Huion Slate 10 (medium screens + touch)
    const isTablet = window.innerWidth <= 1440 && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    if (isTablet) {
        console.log("Tablet detected: Nexus SortableJS initialization skipped (Drag & Drop disabled)");
        return;
    }

    // Search Results -> Deck sections (Clone)
    const searchResultsEl = document.getElementById('nexus-search-results');
    if (searchResultsEl) {
        Sortable.create(searchResultsEl, {
            group: {
                name: 'nexus-cards',
                pull: 'clone',
                put: false
            },
            sort: false,
            animation: 150
        });
    }

    // Deck sections reordering and moving between them
    ['nexus-grid-main', 'nexus-grid-extra', 'nexus-grid-side', 'nexus-grid-tokens'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        Sortable.create(el, {
            group: 'nexus-cards',
            animation: 150,
            onAdd: function(evt) {
                if (evt.from.id === 'nexus-search-results') {
                    const itemEl = evt.item;
                    const cardData = {
                        name: itemEl.getAttribute('data-name'),
                        image: itemEl.getAttribute('data-image')
                    };
                    const section = el.getAttribute('data-section');

                    addCardToNexusDeck(cardData, section);
                    // Remove the item SortableJS added to the DOM because renderNexusDeck will re-render
                    if (evt.item && evt.item.parentNode) {
                        evt.item.parentNode.removeChild(evt.item);
                    }
                } else {
                    syncNexusCardsFromDOM();
                }
            },
            onUpdate: function() {
                syncNexusCardsFromDOM();
            }
        });
    });
}

function syncNexusCardsFromDOM() {
    const updatedCards = [];
    ['Main', 'Extra', 'Side', 'Tokens'].forEach(section => {
        const gridId = 'nexus-grid-' + section.toLowerCase();
        const el = document.getElementById(gridId);
        if (!el) return;

        $(el).find('.nexus-card').each(function(index) {
            const id = $(this).attr('data-id');
            const localId = $(this).attr('data-local-id');
            const existingCard = localDeckCards.find(c => (id && c.id == id) || (localId && c.localId == localId));

            if (existingCard) {
                existingCard.section = section;
                existingCard.position = index;
                // Capture obtained state from the toggle
                const isSearching = $(this).find('.toggle-card-obtained').is(':checked');
                existingCard.obtained = !isSearching;
                updatedCards.push(existingCard);
            }
        });
    });
    localDeckCards = updatedCards;
    updateNexusCounts();
}

function updateNexusCounts() {
    ['Main', 'Extra', 'Side', 'Tokens'].forEach(s => {
        const count = localDeckCards.filter(c => (c.section || 'Main') === s).length;
        $('#nexus-count-' + s.toLowerCase()).text(count);
    });
}

function renderNexusDeck() {
    ['Main', 'Extra', 'Side', 'Tokens'].forEach(section => {
        const $grid = $('#nexus-grid-' + section.toLowerCase());
        if (!$grid.length) return;
        $grid.empty();

        const sectionCards = localDeckCards
            .filter(c => (c.section || 'Main') === section)
            .sort((a, b) => (a.position || 0) - (b.position || 0));

        // In Nexus layout, we fill empty slots to maintain the grid structure
        const minSlots = section === 'Main' ? 40 : 15;
        const totalSlots = Math.max(minSlots, Math.ceil(sectionCards.length / 10) * 10);

        for (let i = 0; i < totalSlots; i++) {
            const card = sectionCards[i];
            if (card) {
                const isObtained = card.obtained !== false;
                const $item = $( `
                    <div class="nexus-card"
                         data-id="${card.id || ''}"
                         data-local-id="${card.localId || ''}"
                         data-obtained="${isObtained}"
                         title="${card.name}">
                        <div class="switch-searching">
                            <label class="switch switch-mini">
                                <input type="checkbox" class="toggle-card-obtained" ${!isObtained ? 'checked' : ''}>
                                <span class="slider"></span>
                            </label>
                        </div>
                        <div class="nexus-card-remove"><i class="fas fa-times"></i></div>
                        <img src="${optImg(card.image_url, 400)}" loading="lazy">
                        ${card.quantity > 1 ? `<div class="nexus-card-qty">x${card.quantity}</div>` : ''}
                        ${!isObtained ? '<div class="label-buscando" style="position:absolute; bottom:2px; left:2px; background:rgba(255,68,68,0.9); color:white; font-size:8px; padding:1px 3px; border-radius:3px; font-weight:bold; pointer-events:none; z-index:5;">FALTANTE</div>' : ''}
                    </div>
                `);

                $item.find('.toggle-card-obtained').on('change', function(e) {
                    e.stopPropagation();
                    const searching = $(this).is(':checked');
                    card.obtained = !searching;
                    renderNexusDeck();
                });

                $item.on('mouseenter', () => nexusUpdatePreview({
                    name: card.name,
                    high_res: card.image_url,
                    image: card.image_url,
                    desc: card.description || card.desc,
                    set: card.expansion,
                    rarity: card.rarity
                }));

                $item.on('click', (e) => {
                    if ($(e.target).closest('.nexus-card-remove').length) {
                        removeCardFromNexusDeck(card);
                        return;
                    }
                    if ($(e.target).closest('.switch-searching').length) {
                        return;
                    }
                    editDeckCard(card);
                });

                $grid.append($item);
            } else {
                // Empty slot
                $grid.append('<div class="nexus-card empty" style="background: rgba(255,255,255,0.02); border: 1px dashed rgba(255,255,255,0.05); cursor: default;"></div>');
            }
        }
    });
    updateNexusCounts();
}

function removeCardFromNexusDeck(card) {
    if (card.id) {
        deckCardsToDelete.push(card.id);
    }
    localDeckCards = localDeckCards.filter(c => c !== card);
    renderNexusDeck();
}

// Sync Nexus meta inputs with legacy inputs
$(document).on('input', '.nexus-input-sync', function() {
    $($(this).data('target')).val($(this).val());
});
$(document).on('change', '.nexus-check-sync', function() {
    $($(this).data('target')).prop('checked', $(this).is(':checked'));
});

$(document).on('click', '.nexus-section-header', function() {
    $('.nexus-section-header').removeClass('active');
    $(this).addClass('active');
    activeNexusSection = $(this).find('span:first-child').text().replace(' DECK', '').trim();
    // Convert to Capital Case (Main, Extra, Side)
    activeNexusSection = activeNexusSection.charAt(0).toUpperCase() + activeNexusSection.slice(1).toLowerCase();
});

// --- Store Customization Rendering for Admin Dashboard Tiles ---
function renderStoreCustomizationsOnAdmin(data) {
    if (!data) return;
    const isMobile = window.innerWidth <= 768;
    const globalStyles = data.global_styles || {};
    const slotsConfig = data.slots_config || {};
    const gridData = (isMobile ? data.grid_mobile : data.grid_pc) || {};
    const adminGrid = gridData.admin || {};

    const $tileGrid = $('.tile-grid');
    if (!$tileGrid.length) return;

    // Reorder tiles if an order is defined, merging relative positions for any newly added tiles
    if (adminGrid.order && Array.isArray(adminGrid.order) && adminGrid.order.length > 0) {
        const domTileIds = [];
        $tileGrid.children('.tile').each(function() {
            if (this.id) domTileIds.push(this.id);
        });

        const domSet = new Set(domTileIds);
        const effectiveOrder = adminGrid.order.filter(id => domSet.has(id));

        domTileIds.forEach((id, idx) => {
            if (!effectiveOrder.includes(id)) {
                let insertIdx = -1;
                for (let i = idx - 1; i >= 0; i--) {
                    const prevPos = effectiveOrder.indexOf(domTileIds[i]);
                    if (prevPos !== -1) {
                        insertIdx = prevPos + 1;
                        break;
                    }
                }
                if (insertIdx === -1) {
                    for (let i = idx + 1; i < domTileIds.length; i++) {
                        const nextPos = effectiveOrder.indexOf(domTileIds[i]);
                        if (nextPos !== -1) {
                            insertIdx = nextPos;
                            break;
                        }
                    }
                }
                if (insertIdx !== -1) {
                    effectiveOrder.splice(insertIdx, 0, id);
                } else {
                    effectiveOrder.push(id);
                }
            }
        });

        effectiveOrder.forEach(slotId => {
            const $tile = $(`#${slotId}`);
            if ($tile.length) {
                $tileGrid.append($tile);
            }
        });
    }

    // El resolver solo debe ver slots que existen en esta vista; si no, los
    // slots no disponibles reservarían celdas y dejarían huecos.
    adminGrid.order = $tileGrid.children('.tile').map(function() { return this.id; }).get().filter(Boolean);

    // Posiciones explícitas del grid (compartidas con custom.html). Sin esto,
    // un slot agrandado se recolocaría solo por el auto-flow del CSS.
    const adminTileIds = [];
    $tileGrid.children('.tile').each(function() { if (this.id) adminTileIds.push(this.id); });
    const useCustomLayout = window.hasCustomGridLayout ? window.hasCustomGridLayout(adminGrid) : false;
    const adminLayout = (useCustomLayout && window.resolveCustomGridLayout)
        ? window.resolveCustomGridLayout(adminGrid, adminTileIds, isMobile)
        : null;
    if (adminLayout && window.applyCustomGridContainer) {
        window.applyCustomGridContainer($tileGrid[0], adminLayout.cols);
    } else if ($tileGrid[0]) {
        $tileGrid[0].style.removeProperty('grid-template-columns');
        $tileGrid[0].style.removeProperty('grid-auto-flow');
    }

    // Apply styles, spans, and stickers to each tile
    if (window.__slotBgObserver) window.__slotBgObserver.disconnect();
    $('.tile-grid .tile').each(function() {
        const tileId = $(this).attr('id');
        const slotConfig = slotsConfig[tileId] || {};

        const bg = slotConfig.bg_color || globalStyles.bg_color;
        const borderCol = slotConfig.border_color || globalStyles.border_color;
        const borderWidth = slotConfig.border_width !== undefined ? slotConfig.border_width : globalStyles.border_width;
        const borderRadius = slotConfig.border_radius !== undefined ? slotConfig.border_radius : globalStyles.border_radius;
        const textCol = slotConfig.text_color || globalStyles.text_color;
        const fontFamily = (slotConfig.font_family && slotConfig.font_family !== 'inherit') ? slotConfig.font_family : globalStyles.font_family;
        const fontSize = slotConfig.font_size || globalStyles.font_size;

        if (bg) $(this).css('background-color', bg);
        if (borderCol) $(this).css('border-color', borderCol);
        if (borderWidth !== undefined) $(this).css('border-width', typeof borderWidth === 'number' ? `${borderWidth}px` : borderWidth);
        if (borderRadius !== undefined) $(this).css('border-radius', typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius);
        if (textCol) {
            $(this).css('color', textCol);
            $(this).find('span, i').css('color', textCol);
        }
        if (fontFamily) $(this).css('font-family', fontFamily);
        $(this).find('span').css('font-size', fontSize || '');

        // Editable label + colored text outline
        const customTitle = String(slotConfig.custom_title || '').trim();
        const $label = $(this).find('span').first();
        const hasTextCustom = Boolean(customTitle || slotConfig.font_size || slotConfig.text_border_color || slotConfig.text_strike || slotConfig.text_color);
        if ($label.length) {
            if (!$label.data('originalLabel')) $label.data('originalLabel', $label.text());
            $label.text(customTitle || $label.data('originalLabel'));
            $label.addClass('slot-label-text');
            $label.css({
                'letter-spacing': hasTextCustom ? '0.5px' : '',
                'text-decoration': slotConfig.text_strike ? 'line-through' : ''
            });
        }
        const textBorder = slotConfig.text_border_color || '';
        const textBorderWidth = slotConfig.text_border_width !== undefined ? Number(slotConfig.text_border_width) : 1.5;
        if (textBorder && textBorderWidth > 0) {
            $(this).find('span').css({
                '-webkit-text-stroke': `${textBorderWidth}px ${textBorder}`,
                'paint-order': 'stroke fill'
            });
        } else {
            $(this).find('span').css({ '-webkit-text-stroke': '', 'paint-order': '' });
        }

        // El texto del slot siempre queda por encima de stickers y fondo.
        $(this).find('span').css({ position: 'relative', zIndex: 20 });

        // Posición y tamaño explícitos (resueltos arriba)
        const span = adminGrid.spans && adminGrid.spans[tileId];
        const pos = adminLayout && adminLayout.positions ? adminLayout.positions[tileId] : null;
        let bgColSpan = 1;
        if (!adminLayout) {
            this.style.removeProperty('grid-column');
            this.style.removeProperty('grid-row');
        }
        if (pos && window.applyCustomGridPlacement) {
            bgColSpan = pos.col;
            window.applyCustomGridPlacement(this, pos);
        } else if (span) {
            const maxCols = window.tcgGridColumns ? window.tcgGridColumns(adminGrid, isMobile) : (isMobile ? 2 : 4);
            const col = Math.min(span.col || span.colSpan || 1, maxCols);
            const row = span.row || span.rowSpan || 1;
            bgColSpan = col;
            this.style.setProperty('grid-column', `span ${col}`, 'important');
            this.style.setProperty('grid-row', `span ${row}`, 'important');
        }

        // Nunca recortar el texto: mismo ajuste que en el editor.
        if ($label.length && window.fitSlotLabelText) {
            window.fitSlotLabelText($label[0], this, {
                fontSize: window.slotFontSizePx ? window.slotFontSizePx(fontSize) : 0,
                useDataset: false
            });
        }

        // Background image (fills the slot, panned/zoomed by the owner)
        $(this).css({ position: 'relative', overflow: 'hidden' });
        $(this).find('.tile-bg-layer').remove();

        const bgImage = window.slotBackgroundForDevice
            ? window.slotBackgroundForDevice(slotConfig, isMobile)
            : slotConfig.background;
        if (bgImage && bgImage.url) {
            const bgWidth = window.slotBgWidth ? window.slotBgWidth(bgColSpan) : 800;
            const bgSrc = (window.optBg || window.optImg)(bgImage.url, bgWidth);
            const bgBlur = (Number(bgImage.zoom) || 1) < 1
                ? `<img class="tile-bg-blur" src="${bgSrc}" alt="" loading="lazy" decoding="async" aria-hidden="true" style="position:absolute;left:-10%;top:-10%;width:120%;height:120%;object-fit:cover;filter:blur(18px) brightness(0.6);transform:scale(1.05);pointer-events:none;">`
                : '';
            $(this).prepend(`
                <div class="tile-bg-layer" style="position:absolute;inset:0;overflow:hidden;z-index:0;pointer-events:none;">
                    ${bgBlur}
                    <img class="tile-bg-img" src="${bgSrc}" alt="" loading="lazy" decoding="async" style="position:absolute;left:0;top:0;max-width:none;max-height:none;opacity:0;transition:opacity .18s ease;pointer-events:none;">
                </div>
            `);
            const layerEl = $(this).find('.tile-bg-layer')[0];
            const imgEl = layerEl ? layerEl.querySelector('.tile-bg-img') : null;
            if (layerEl && imgEl && window.applySlotBgGeometry) {
                const apply = () => window.applySlotBgGeometry(layerEl, imgEl, bgImage);
                apply();
                if (imgEl.complete) apply();
                else imgEl.addEventListener('load', apply, { once: true });
                if (window.observeSlotBgLayer) window.observeSlotBgLayer(layerEl, () => bgImage);
            }
        }

        // Stickers (rendered with overflow: hidden clipping on tile)
        $(this).find('.tile-stickers-layer, .slot-custom-sticker').remove();

        const stickers = window.slotStickersForDevice
            ? window.slotStickersForDevice(slotConfig, isMobile)
            : (slotConfig.stickers || []);
        if (stickers.length > 0) {
            const $layer = $('<div class="tile-stickers-layer" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 5;"></div>');
            stickers.forEach(stk => {
                const x = stk.x || 50;
                const y = stk.y || 50;
                const size = stk.size || stk.scale || 40;
                const rot = stk.rotation || 0;
                const imgUrl = stk.url || stk.src || '';
                if (imgUrl) {
                    const imgWidth = window.stickerImgWidth ? window.stickerImgWidth(size) : 120;
                    $layer.append(`
                        <div style="position: absolute; left: ${x}%; top: ${y}%; width: ${size}px; height: ${size}px; transform: translate(-50%, -50%) rotate(${rot}deg); pointer-events: none;">
                            <img src="${window.optImg(imgUrl, imgWidth)}" alt="${stk.name || 'Sticker'}" loading="lazy" decoding="async" style="width: 100%; height: 100%; object-fit: contain;">
                        </div>
                    `);
                }
            });
            $(this).append($layer);
        }
    });

    // Al cambiar el ancho de la ventana los slots cambian de tamano: volver a
    // ajustar el texto para que siga sin recortarse.
    if (!window.__adminSlotLabelResizeBound) {
        window.__adminSlotLabelResizeBound = true;
        let resizeTimer = null;
        window.addEventListener('resize', () => {
            if (resizeTimer) clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                if (window.fitSlotLabelsIn) window.fitSlotLabelsIn($('.tile-grid')[0]);
            }, 120);
        });
    }
    if (window.refitSlotLabelsWhenFontsReady) {
        window.refitSlotLabelsWhenFontsReady(() => $('.tile-grid')[0]);
    }
}

async function applyStoreCustomizationsToAdmin() {
    if (!currentUser || !currentUser.id) return;
    // 1. Instant cache check from localStorage to avoid layout flash
    try {
        const cached = localStorage.getItem(`tcg_customization_${currentUser.id}`);
        if (cached) {
            renderStoreCustomizationsOnAdmin(JSON.parse(cached));
        }
    } catch (_) {}

    // 2. Fetch fresh customization from Supabase
    try {
        const { data, error } = await _supabase
            .from('store_customizations')
            .select('*')
            .eq('user_id', currentUser.id)
            .maybeSingle();

        if (error || !data) return;

        // Update local cache with fresh data
        try {
            localStorage.setItem(`tcg_customization_${currentUser.id}`, JSON.stringify(data));
        } catch (_) {}

        renderStoreCustomizationsOnAdmin(data);
    } catch (err) {
        console.warn('Error applying store customizations to admin:', err);
    }
}

// bfcache: si el navegador restaura la página con el botón atrás, los scripts
// no se ejecutan y la sesión/perfil en memoria pueden ser de una selección
// anterior. Se refresca el perfil (incluido selected_spirit_id) sin resetear
// la vista y se vuelve a pintar la rejilla de asistentes.
window.addEventListener('tcg:bfcache-restore', async function() {
    try {
        const { data: { session } } = await _supabase.auth.getSession();
        if (!session || !session.user) return;
        const { data: profile } = await _supabase
            .from('usuarios')
            .select('*')
            .eq('id', session.user.id)
            .single();
        if (profile) {
            currentUser = profile;
            try { localStorage.setItem('tcg_session', JSON.stringify(profile)); } catch (_) {}
        }
    } catch (e) {}
    if (typeof loadSpirits === 'function') loadSpirits();
});

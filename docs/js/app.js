let isDragging = false;
let isMoving = false;
let isManualPageTurn = false;
window.isManualPageTurn = false;
let startX, startY;

// applyFoilToElement is now globally defined in utils.js

// --- Loading Screen Functions ---
window.isLoading = false;
window.loadingMessage = '';

window.showLoading = function(message) {
    window.isLoading = true;
    window.loadingMessage = message;
    window.dispatchEvent(new CustomEvent('show-loading', {
        detail: { message: message }
    }));
}

window.hideLoading = function() {
    if (window.isLoading) {
        window.isLoading = false;
        window.dispatchEvent(new CustomEvent('hide-loading'));
    }
}

// Aliases for internal use
const showLoading = window.showLoading;
const hideLoading = window.hideLoading;

// --- Sharing System Functions ---
window.shareQR = null;

window.clearShareFilters = function() {
    const url = new URL(window.location);
    url.searchParams.delete('albumId');
    url.searchParams.delete('deckId');
    url.searchParams.delete('productId');
    url.searchParams.delete('preorderId');
    url.searchParams.delete('eventId');
    url.searchParams.delete('wishlistId');
    url.searchParams.delete('slot');
    window.history.replaceState({}, '', url);

    $('.shared-highlight').removeClass('shared-highlight');
    $('body').removeClass('focus-mode-active');
    $('body').removeClass('modal-open');
    $('#shared-item-modal').removeClass('active');
    $('#shared-content-container').empty();

    // Refresh current view to show all items
    const view = url.searchParams.get('view') || 'home';
    switchView(view);
};

window.openShareModal = function(title, type, id, extraId) {
    const baseUrl = window.location.origin + window.location.pathname;
    const identifier = window.currentStoreIdentifier || '';

    // Build direct link
    let shareUrl = `${baseUrl}?id=${encodeURIComponent(identifier)}&view=${type}`;
    if (id !== null && id !== undefined) {
        if (type === 'wishlist') {
            shareUrl += `&slot=${id}`;
            if (extraId) shareUrl += `&wishlistId=${extraId}`;
        } else {
            const paramName = type === 'albums' ? 'albumId' :
                            type === 'binders' ? 'binderId' :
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

window.handleDeepLinking = function(retries = 10) {
    const params = new URLSearchParams(window.location.search);
    let targetEl = null;
    let isDeepLink = false;
    let shareType = '';

    if (params.has('albumId')) {
        targetEl = document.getElementById(`album-container-${params.get('albumId')}`);
        isDeepLink = true;
        shareType = 'album';
    } else if (params.has('productId')) {
        targetEl = document.getElementById(`product-item-${params.get('productId')}`);
        isDeepLink = true;
        shareType = 'product';
    } else if (params.has('preorderId')) {
        targetEl = document.getElementById(`preorder-item-${params.get('preorderId')}`);
        isDeepLink = true;
        shareType = 'preorder';
    } else if (params.has('eventId')) {
        targetEl = document.getElementById(`event-${params.get('eventId')}`);
        isDeepLink = true;
        shareType = 'event';
    } else if (params.has('claimId')) {
        targetEl = document.getElementById(`claim-${params.get('claimId')}`);
        isDeepLink = true;
        shareType = 'claim';
    } else if (params.has('wishlistId')) {
        targetEl = document.getElementById(`wishlist-item-${params.get('wishlistId')}`);
        isDeepLink = true;
        shareType = 'wishlist-item';
    } else if (params.has('slot')) {
        const slotIdx = params.get('slot');
        $('.wishlist-tab[data-index="' + slotIdx + '"]').click();
        targetEl = document.getElementById('wishlist-container');
        isDeepLink = true;
        shareType = 'wishlist-slot';
    }

    // If target not found yet, retry a few times (elements might still be rendering)
    if (!targetEl && isDeepLink && retries > 0) {
        setTimeout(() => window.handleDeepLinking(retries - 1), 300);
        return;
    }

    if (targetEl && isDeepLink) {
        // --- isolation Mode via Modal ---
        const $clone = $(targetEl).clone();

        // Remove individual share buttons from clone to avoid recursion
        $clone.find('.btn-share-item, .btn-share-floating').remove();

        // Setup shared modal
        $('#shared-content-container').empty().append($clone);
        $('#shared-item-modal').addClass('active');
        $('body').addClass('modal-open');

        // Setup Integrated Sharing buttons in the modal
        const title = $clone.find('h3').first().text() || "Item compartido";
        const shareUrl = window.location.href;

        $('#btn-shared-copy-link').off('click').on('click', function() {
            navigator.clipboard.writeText(shareUrl);
            Swal.fire({ icon: 'success', title: 'Enlace copiado', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500 });
        });

        $('#btn-shared-show-qr').off('click').on('click', function() {
            // Reuse openShareModal to show QR properly
            window.openShareModal(title, shareType, null);
        });

        $('.shared-social-btn').off('click').on('click', function() {
            const platform = $(this).data('platform');
            const encodedUrl = encodeURIComponent(shareUrl);
            const encodedText = encodeURIComponent(`¡Mira esto en VikingTCG: ${title}!`);

            let url = '';
            if (platform === 'wa') url = `https://wa.me/?text=${encodedText}%20${encodedUrl}`;
            else if (platform === 'tg') url = `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`;
            else if (platform === 'fb') url = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
            else if (platform === 'ms') url = `fb-messenger://share/?link=${encodedUrl}`;

            if (url) window.open(url, '_blank');
        });

        // Automations inside the clone
        if (shareType === 'wishlist-item' && $clone.hasClass('card-slot')) {
            // Re-bind click to open modal even inside the clone
            $clone.on('click', () => openCardModal($(targetEl)));
            openCardModal($(targetEl));
        } else if (shareType === 'event') {
            showGeneralEventDetails(params.get('eventId'));
        }

        console.log(`Deep-link isolated in modal: ${shareType} #${targetEl.id}`);
    }
};

$(document).ready(async function() {
    // --- Share Modal Close & Actions ---
    $(document).on('click', '#btn-share-card-modal', function() {
        if (!window.currentCardData || !window.currentCardData.id) return;
        const name = window.currentCardData.name;
        const id = window.currentCardData.id;
        const type = window.currentCardData.type || 'wishlist'; // Default to wishlist if type not set
        const slot = window.currentCardData.slot || 0;

        window.openShareModal(name, type, slot, id);
    });

    $('#close-share-modal, #share-overlay').on('click', function(e) {
        if (e.target === this || $(this).hasClass('close-btn')) {
            $('#share-overlay').removeClass('active');
        }
    });

    $('#close-shared-modal, #shared-item-modal, #btn-close-focus-mode').on('click', function(e) {
        if (e.target === this || $(this).attr('id') === 'close-shared-modal' || $(this).attr('id') === 'btn-close-focus-mode' || $(this).closest('#close-shared-modal, #btn-close-focus-mode').length) {
            window.clearShareFilters();
        }
    });

    $('#btn-copy-share-link').on('click', function() {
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

    await checkSession();
    initTheme();

    // Theme Switcher
    $(document).on('click', '.theme-btn, .theme-btn-small', function() {
        const theme = $(this).data('theme');
        if (theme) applyTheme(theme);
    });

    // Home Menu Grid Navigation
    $(document).on('click', '.home-menu-item', function() {
        const view = $(this).data('view');
        if (view) switchView(view);
    });

    // --- Foil Shimmer Interaction in Lists ---
    $(document).on('mousemove', '.card-slot[data-show-foil="true"]', function(e) {
        const rect = this.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const mx = x / rect.width;
        const my = y / rect.height;
        const angle = (Math.atan2(my - 0.5, mx - 0.5) * 180 / Math.PI) + 135;

        $(this).css({
            '--mx': mx,
            '--my': my,
            '--angle': `${angle}deg`
        });
    });

    $(document).on('mouseleave', '.card-slot[data-show-foil="true"]', function() {
        $(this).css({
            '--mx': 0.5,
            '--my': 0.5,
            '--angle': '135deg'
        });
    });



    // --- Floating Panel Logic ---
    $(document).on('click', '#avatar-btn', function(e) {
        e.stopPropagation();
        $('#user-dropdown').toggleClass('active');
    });

    $(document).on('click', function(e) {
        if (!$(e.target).closest('.user-menu-container').length) {
            if ($('#user-dropdown').hasClass('active')) {
                $('#user-dropdown').removeClass('active');
            }
        }
    });

    $('#menu-spirit-btn, #menu-wishlist-btn').click(function(e) {
        e.preventDefault();
        if ($(this).attr('id') === 'menu-spirit-btn') {
            $('#spirit-modal').addClass('active');
            loadPublicSpirits();
        } else {
            switchView('wishlist');
        }
        $('#user-dropdown').removeClass('active');
    });

    // Zoom Toggle (Public)
    $('#btn-toggle-zoom-public').on('click', function() {
        const viewer = document.getElementById('public-spirit-viewer');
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

    // --- Mobile Interaction Priority (Priority over turn.js) ---
    // Interceptamos eventos en la fase de captura para evitar que turn.js
    // detecte el toque si el usuario está interactuando con un botón.
    const protectedElements = '.zoom-btn, #close-btn, .nav-btn, #clear-search';

    const stopInterference = (e) => {
        if (e.target.closest(protectedElements)) {
            // Detenemos la propagación en fase de captura.
            // Esto evita que el evento llegue a los listeners de turn.js
            e.stopPropagation();
        }
    };

    // Bloqueamos touchstart y mousedown en fase de captura
    document.addEventListener('touchstart', stopInterference, true);
    document.addEventListener('mousedown', stopInterference, true);
    document.addEventListener('pointerdown', stopInterference, true);

    if ($.isTouch === undefined) {
        $.isTouch = 'ontouchstart' in window;
    }

    const urlParams = new URLSearchParams(window.location.search);
    let initialView = urlParams.get('view') || 'home';

    // Auto-detect view from deep-links if 'view' is missing
    if (!urlParams.has('view')) {
        if (urlParams.has('binderId')) initialView = 'binders';
        else if (urlParams.has('albumId')) initialView = 'albums';
        else if (urlParams.has('deckId')) initialView = 'decks';
        else if (urlParams.has('productId')) initialView = 'sealed';
        else if (urlParams.has('preorderId')) initialView = 'preorders';
        else if (urlParams.has('eventId')) initialView = 'events';
        else if (urlParams.has('claimId')) initialView = 'claims';
        else if (urlParams.has('wishlistId') || urlParams.has('slot')) initialView = 'wishlist';
    }

    // --- Initial Entry Logic ---
    try {
        // Validation for the initial view (fixes common truncations like "albu")
        const validViews = ['home', 'binders', 'albums', 'decks', 'auctions', 'sealed', 'preorders', 'wishlist', 'investments', 'claims', 'events'];
        if (!validViews.includes(initialView)) {
            if (initialView.startsWith('bind')) initialView = 'binders';
            else if (initialView.startsWith('albu')) initialView = 'albums';
            else if (initialView.startsWith('deck')) initialView = 'decks';
            else if (initialView.startsWith('preord')) initialView = 'preorders';
            else if (initialView.startsWith('seal')) initialView = 'sealed';
            else if (initialView.startsWith('wish')) initialView = 'wishlist';
            else if (initialView.startsWith('event')) initialView = 'events';
            else if (initialView.startsWith('claim')) initialView = 'claims';
            else if (initialView.startsWith('auct') || initialView.startsWith('suba')) initialView = 'auctions';
            else if (initialView.startsWith('invest')) initialView = 'investments';
            else initialView = 'home';
        }

        // Only show 3D loading screen if the entry point is 'albums' (public/share links)
        if (initialView === 'albums') {
            showLoading('Cargando...');
        }

        // Load store data first as it's required for view initialization
        await loadStoreData();
        if (typeof initMichatbot === 'function') initMichatbot(true);

        // Initial view load (skipPush=true as the URL already contains the state)
        await switchView(initialView, true);

        // Finalize deep linking after views are ready
        setTimeout(() => window.handleDeepLinking(), 800);
    } catch (e) {
        console.error("Error during initial app load:", e);
    } finally {
        hideLoading();
    }

    $('.nav-btn').click(function() {
        const view = $(this).data('view');
        if (view) switchView(view);
    });

    // Redundant return button handler removed as docs/js/utils.js handles this globally and more robustly

    // Handle Browser Back/Forward Buttons
    window.addEventListener('popstate', function() {
        const urlParams = new URLSearchParams(window.location.search);
        let view = urlParams.get('view') || 'home';
        switchView(view, true);
    });

    $('#spirit-btn').click(function() {
        $('#spirit-modal').addClass('active');
        loadPublicSpirits();
    });

    $('#wishlist-nav-btn').click(function() {
        switchView('wishlist');
    });

    // Wishlist Tabs Logic
    window.currentWishlistTab = 0;
    $(document).on('click', '.wishlist-tab', function() {
        $('.wishlist-tab').removeClass('active');
        $(this).addClass('active');
        window.currentWishlistTab = parseInt($(this).data('index')) || 0;
        loadPublicWishlist();
    });

    // Owner "Add Card" Modal Logic
    $('#btn-owner-add-wishlist').click(function() {
        $('#wishlist-external-search-results').empty();
        $('#wishlist-external-search-input').val('');
        $('#wishlist-search-modal').addClass('active');
    });

    $('#close-wishlist-search-modal').click(function() {
        $('#wishlist-search-modal').removeClass('active');
    });

    $('#btn-wishlist-external-search').click(function(e) {
        e.preventDefault();
        searchExternalCard('#wishlist-external-search-input', '#wishlist-external-search-results', async function(card) {
            const { isConfirmed } = await Swal.fire({
                title: '¿Añadir a la Wishlist?',
                text: card.name,
                imageUrl: card.high_res,
                imageWidth: 200,
                showCancelButton: true,
                confirmButtonText: 'Sí, añadir'
            });

            if (isConfirmed) {
                const { error } = await _supabase.from('wishlist').insert([{
                    user_id: window.currentStoreId,
                    name: card.name,
                    image_url: card.high_res,
                    list_index: window.currentWishlistTab,
                    obtained: false,
                    quantity: 1
                }]);

                if (!error) {
                    Swal.fire({ icon: 'success', title: 'Añadida', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500 });
                    loadPublicWishlist();
                } else {
                    Swal.fire('Error', 'No se pudo añadir la carta.', 'error');
                }
            }
        });
    });

    $('#preorders-nav-btn').click(function() {
        switchView('preorders');
    });

    $('#close-spirit-modal').click(function() {
        $('#spirit-modal').removeClass('active');
        if (window.spiritViewer) window.spiritViewer.cleanupAllViewers();
    });

    // --- Expanded GLTF Viewer Logic ---
    $(document).on('click', '.spirit-card', function() {
        const gltf = $(this).data('gltf');
        const name = $(this).data('name');
        const poster = $(this).attr('data-poster') || $(this).find('model-viewer').attr('poster');

        if (gltf) {
            $('#expanded-gltf-viewer').attr('src', gltf);
            $('#expanded-gltf-viewer').attr('poster', poster || '');
            $('#expanded-gltf-name').text(name);
            $('#gltf-overlay').addClass('active');
            $('body').addClass('modal-open');
        }
    });

    $('#close-gltf-overlay').click(function() {
        $('#gltf-overlay').removeClass('active');
        // Clear src to stop rendering/loading
        $('#expanded-gltf-viewer').attr('src', '');
        if (!$('#image-overlay').hasClass('active') && !$('#spirit-modal').hasClass('active')) {
            $('body').removeClass('modal-open');
        }
    });

    // Spirit Navigation
    // --- Mask Editor Integration for Owner Wishlist ---
    $('#btn-open-mask-editor').click(function(e) {
        e.preventDefault();
        const cardImgUrl = $('#expanded-image').attr('src');
        if (!cardImgUrl) {
            Swal.fire('Atención', 'No hay imagen de referencia.', 'warning');
            return;
        }

        // Set target for global save logic
        window.maskTargetInput = '#owner-card-mask';

        // Set card as background
        $('#mask-canvas-wrapper').css('background-image', `url(${window.optImg ? window.optImg(cardImgUrl, 800) : cardImgUrl})`);

        window.initMaskCanvas();

        $('#mask-editor-overlay').addClass('active');
    });

    $('#close-mask-editor').click(function() {
        $('#mask-editor-overlay').removeClass('active');
    });

    $('#btn-prev-spirit-public').click(function() {
        if (!window.allSpirits || window.allSpirits.length <= 1) return;
        window.currentSpiritIndex = (window.currentSpiritIndex - 1 + window.allSpirits.length) % window.allSpirits.length;
        updatePublicSpiritViewer(window.allSpirits[window.currentSpiritIndex], window.currentSpirit ? window.currentSpirit.id : null);
    });

    $('#btn-next-spirit-public').click(function() {
        if (!window.allSpirits || window.allSpirits.length <= 1) return;
        window.currentSpiritIndex = (window.currentSpiritIndex + 1) % window.allSpirits.length;
        updatePublicSpiritViewer(window.allSpirits[window.currentSpiritIndex], window.currentSpirit ? window.currentSpirit.id : null);
    });

    // --- Card Interaction Logic (Click Protection) ---
    $(document).on("touchstart mousedown", ".card-slot, .auction-public-card", function(e) {
        isDragging = false;
        const ev = e.type.startsWith('touch') ? e.originalEvent.touches[0] : e;
        startX = ev.pageX;
        startY = ev.pageY;
    });

    $(document).on("touchmove mousemove", ".card-slot, .auction-public-card", function(e) {
        if (startX === undefined || startY === undefined) return;
        const ev = e.type.startsWith('touch') ? e.originalEvent.touches[0] : e;
        if (Math.abs(ev.pageX - startX) > 5 || Math.abs(ev.pageY - startY) > 5) {
            isDragging = true;
        }
    });

    $(document).on("touchend mouseup", function() {
        startX = undefined;
        startY = undefined;
        setTimeout(() => { isDragging = false; }, 100);
    });

    // Delegated click handler as a fallback for desktop or cards without direct listeners
    $(document).on("click", ".card-slot", function(e) {
        if (isDragging) return;
        const $slot = $(this);

        // If it's part of a Swiper (carousel), we skip this global listener
        // and let the Swiper's own click handler deal with it.
        if ($slot.closest('.swiperyg').length > 0) {
            return;
        }

        // On mobile, the zoom button handles the click directly to avoid turn.js interference.
        // If we are here on mobile and it's not the zoom button, we ignore it.
        const isMobile = window.innerWidth <= 640;
        if (isMobile) {
            if ($slot.hasClass('grid-card-item')) {
                // In grid mode, we allow clicks directly on the card
            } else if (!$(e.target).closest('.zoom-btn').length) {
                return;
            }
        }

        if ($slot.closest('.album').length > 0) {
            e.stopPropagation();
        }
        openCardModal($slot);
    });

    $(document).on("click", "#close-btn, #image-overlay", function(e) {
        if (e.target === this || $(this).attr('id') === 'close-btn' || $(e.target).closest('#close-btn').length > 0) {
            $("#image-overlay").removeClass("active");
            $("#card-3d-container").removeClass("zoomed-centered");
            $("#image-overlay").removeClass("has-zoomed-card");
            $("#zoom-magnifier-btn i").removeClass("fa-search-minus").addClass("fa-search-plus");

            // If claim modal is still open, keep modal-open class
            if (!$('#claim-detail-modal').hasClass('active')) {
                $("body").removeClass("modal-open");
            }

            // Clean up 3D effects
            if (window.sharedCard3D) {
                window.sharedCard3D.stop();
            }
        }
    });

    $(document).on("click", "#zoom-magnifier-btn", function(e) {
        e.preventDefault();
        e.stopPropagation();
        const $container = $("#card-3d-container");
        $container.toggleClass("zoomed-centered");
        $("#image-overlay").toggleClass("has-zoomed-card");

        const isZoomed = $container.hasClass("zoomed-centered");
        const icon = $(this).find("i");
        if (isZoomed) {
            icon.removeClass("fa-search-plus").addClass("fa-search-minus");
        } else {
            icon.removeClass("fa-search-minus").addClass("fa-search-plus");
        }
    });

    // Search Logic with Debounce
    let searchTimeout;
    $('#search-input').on('input', function() {
        const query = $(this).val().toLowerCase().trim();
        clearTimeout(searchTimeout);

        if (query.length > 0) {
            $('#clear-search').show();
            searchTimeout = setTimeout(() => {
                filterContent(query);
            }, 300); // 300ms debounce
        } else {
            $('#clear-search').hide();
            resetFilter();
        }
    });

    $('#clear-search').click(function() {
        $('#search-input').val('');
        $(this).hide();
        resetFilter();
    });



    $(document).on('click', '#events-container .deck-public-item', function(e) {
        if ($(e.target).closest('button').length) return;
        const id = $(this).attr('id');
        if (id && id.startsWith('event-')) {
            const eventId = id.replace('event-', '');
            showGeneralEventDetails(eventId);
        }
    });

    $('#close-ed-overlay').click(() => $('#event-details-overlay').removeClass('active'));

    // --- Companion Menu Logic ---
    $(document).on('click', function(e) {
        if (!$(e.target).closest('#floating-companion-container, #companion-menu').length) {
            $('#companion-menu').removeClass('active');
        }
    });


    // --- Cart Integration ---
    $(document).on('click', '#btn-add-to-cart', function(e) {
        e.preventDefault();
        if (window.currentCardData) {
            const qtyToBuy = parseInt($('#card-purchase-quantity').val()) || 1;
            const rawStock = window.currentCardData.quantity;
            const hasStock = rawStock !== undefined && rawStock !== null && String(rawStock).trim() !== '';
            const maxAvail = hasStock ? parseInt(rawStock) : 1;
            if (Number.isFinite(maxAvail) && maxAvail <= 0) {
                Swal.fire({
                    title: 'Agotado',
                    text: `${window.currentCardData.name || 'Esta carta'} ya no tiene existencias.`,
                    icon: 'info'
                });
                return;
            }
            const itemToAdd = {
                ...window.currentCardData,
                cart_quantity: Math.min(maxAvail, Math.max(1, qtyToBuy)),
                max_quantity: maxAvail
            };
            Cart.add(itemToAdd);
            if (window.botInstance) {
                window.botInstance.say(`¡Excelente elección! He añadido ${itemToAdd.cart_quantity} copia(s) de ${window.currentCardData.name} a tu carrito. Puedes ver tus opciones de compra por WhatsApp o Messenger.`, { duration: 8 });
            }
            Swal.fire({
                title: '¡Añadido!',
                text: `Se ha agregado ${itemToAdd.cart_quantity} copia(s) de ${window.currentCardData.name} al carrito.`,
                icon: 'success',
                timer: 1500,
                showConfirmButton: false,
                toast: true,
                position: 'top-end'
            });
        }
    });

    // --- Dynamic Album Resizing ---
    let resizeTimeout;
    $(window).on('resize', function() {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            $('.album').each(function() {
                const $album = $(this);
                if ($album.turn('is')) {
                    const $container = $album.closest('.public-album-item');
                    if ($container.length) {
                        const { width, height } = getAlbumSize($container);
                        $album.turn('size', width, height);
                    }
                }
            });
        }, 250);
    });

    // --- Wishlist Contact Buttons Logic ---
    $(document).on('click', '#btn-wishlist-whatsapp', function() {
        if (!window.currentCardData) return;
        const contact = window.currentStoreContact;
        if (!contact || !contact.whatsapp) {
            Swal.fire({
                title: 'Error',
                text: 'No hay WhatsApp configurado para este vendedor.',
                icon: 'error',
                toast: true,
                position: 'top'
            });
            return;
        }

        const message = `¡Hola! Vi tu lista de "Wanted" en Vikingdev TCG y tengo esta carta: ${window.currentCardData.name} (${window.currentCardData.rarity || 'N/A'}). ¿Te interesa?`;
        const waNumber = contact.whatsapp.replace(/\D/g, '');
        window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`, '_blank');
    });

    $(document).on('click', '#btn-wishlist-messenger', function() {
        if (!window.currentCardData) return;
        const contact = window.currentStoreContact;
        if (!contact || !contact.messenger) {
            Swal.fire({
                title: 'Error',
                text: 'No hay Messenger configurado para este vendedor.',
                icon: 'error',
                toast: true,
                position: 'top'
            });
            return;
        }

        const message = `¡Hola! Vi tu lista de "Wanted" en Vikingdev TCG y tengo esta carta: ${window.currentCardData.name} (${window.currentCardData.rarity || 'N/A'}). ¿Te interesa?`;
        let messengerLink = contact.messenger;
        if (!messengerLink.startsWith('http')) {
            messengerLink = `https://m.me/${messengerLink}`;
        }
        const separator = messengerLink.includes('?') ? '&' : '?';
        window.open(`${messengerLink}${separator}text=${encodeURIComponent(message)}`, '_blank');
    });
});

function filterContent(query) {
    let anyVisible = false;
    const keywords = query.toLowerCase().split(/\s+/).filter(k => k.length > 0);

    if (keywords.length === 0) {
        resetFilter();
        return;
    }

    // Clear previous highlights
    $('.search-highlight').removeClass('search-highlight');

    // Filtrar álbumes
    $('.public-album-item').each(function() {
        const $albumItem = $(this);
        const albumTitle = $albumItem.find('.public-album-header').text().toLowerCase();

        // El álbum coincide si el título contiene TODOS los keywords
        let albumTitleMatch = keywords.every(k => albumTitle.includes(k));

        let firstMatchPage = -1;
        let anyCardMatches = false;

        $albumItem.find('.card-slot').each(function() {
            const $slot = $(this);
            const cardName = ($slot.attr('data-name') || '').toLowerCase();

            // La búsqueda debe ser insensible a mayúsculas/minúsculas y buscar en data-name
            const cardMatch = cardName && keywords.every(k => cardName.includes(k));

            if (cardMatch) {
                anyCardMatches = true;
                $slot.addClass('search-highlight');
                if (firstMatchPage === -1) {
                    // Usar el atributo data-page pre-calculado para mayor fiabilidad
                    firstMatchPage = parseInt($slot.attr('data-page')) || -1;
                }
            }
        });

        if (albumTitleMatch || anyCardMatches) {
            $albumItem.show();
            anyVisible = true;
            // Si hubo coincidencia en cartas, girar a la primera página que coincide usando turn.js
            if (anyCardMatches && firstMatchPage !== -1) {
                const $turnAlbum = $albumItem.find('.album');
                if ($turnAlbum.turn('is')) {
                    const currentPage = $turnAlbum.turn('page');
                    // En modo double, las páginas vienen en pares (2-3, 4-5, etc.)
                    // Verificamos si la página destino ya está visible
                    const isAlreadyVisible = (currentPage === firstMatchPage) ||
                                           (currentPage % 2 === 0 && currentPage + 1 === firstMatchPage) ||
                                           (currentPage % 2 !== 0 && currentPage - 1 === firstMatchPage && currentPage > 1);

                    if (!isAlreadyVisible) {
                        isManualPageTurn = true;
                        window.isManualPageTurn = true;
                        $turnAlbum.turn('page', firstMatchPage);
                        // Aumentamos el tiempo del flag para asegurar que termine la animación
                        setTimeout(() => { isManualPageTurn = false; window.isManualPageTurn = false; }, 1500);
                    }
                }
            }
        } else {
            $albumItem.hide();
        }
    });

    // Filtrar decks usando window.allPublicDecks para mayor rendimiento
    $('.deck-public-item, .deck-menu-item').each(function() {
        const $deckEl = $(this);
        let deckName = "";

        if ($deckEl.hasClass('deck-public-item')) {
            const deckId = $deckEl.data('deck-id');
            const deckData = (window.allPublicDecks || []).find(d => d.id == deckId);
            if (deckData) deckName = (deckData.name || '').toLowerCase();
        } else {
            deckName = $deckEl.find('h3').text().toLowerCase();
        }

        let deckNameMatch = deckName && keywords.every(k => deckName.includes(k));

        if (deckNameMatch) {
            $deckEl.show();
            anyVisible = true;
        } else {
            $deckEl.hide();
        }
    });

    if (anyVisible) {
        $('#no-results').hide();
    } else {
        $('#no-results').show();
    }
}

function resetFilter() {
    $('.public-album-item, .deck-public-item, .deck-menu-item').show();
    $('.search-highlight').removeClass('search-highlight');
    $('#no-results').hide();
}

window.updateRotation = function() {
    if (window.sharedCard3D) window.sharedCard3D.updateRotation();
};

function init3DCard() {
    if (window.sharedCard3D) window.sharedCard3D.init();
}

// Global target values for LERP
window.set3DTarget = function(rx, ry) {
    if (window.sharedCard3D) {
        window.sharedCard3D.targetRX = rx;
        window.sharedCard3D.targetRY = ry;
    }
};

async function openCardModal($slot) {
    let imgSrc = $slot.data("full-img") || $slot.find("img").attr("data-src") || $slot.find("img").attr("src");
    if (imgSrc && imgSrc.startsWith('data:image/gif') && $slot.find("img").attr("data-src")) {
        imgSrc = $slot.find("img").attr("data-src");
    }

    if (!imgSrc || imgSrc.includes('placeholder') || imgSrc.startsWith('data:image/gif')) return;

    // Optimize image for modal view
    if (window.optimizeMediaUrl) {
        imgSrc = window.optimizeMediaUrl(imgSrc, 700, 700);
    }

    const id = $slot.data("id");
    const name = $slot.data("name") || "Carta de Colección";
    const rarity = $slot.data("rarity") || "";
    const holo = $slot.data("holo") || "";
    const mask = $slot.data("mask") || "";
    let use3d = $slot.data("3d") !== false && $slot.data("3d") !== "false";
    const expansion = $slot.data("expansion") || "";
    const condition = $slot.data("condition") || "";
    const quantity = $slot.data("quantity") || "1";
    const price = $slot.data("price") || "";
    const language = $slot.data("language") || "";
    const edition = $slot.data("edition") || "";
    const description = $slot.data("description") || "";
    const isWishlist = $slot.hasClass('wishlist-card-item');
    const isDeckCard = $slot.closest('.deck-public-item').length > 0 || $slot.hasClass('grid-card-item');

    // Force 3D for wishlist items to ensure gyroscope works in the modal
    if (isWishlist) use3d = true;

    // Gyroscope enabled for decks as performance is now optimized by loading one deck at a time
    const useGyro = true;

    const notes = $slot.data("notes") || "";
    const obtained = $slot.data("obtained") === true || $slot.data("obtained") === "true";

    // Detect if owner
    const isOwner = window.currentUserId === window.currentStoreId;

    // Reset the card container and force class reset to avoid inheriting grid styles (like opacity 0.5)
    const $card = $("#card-3d");
    $card[0].className = "card-3d";
    $card.html(`
        <div id="z-text-container">
            <img id="expanded-image" src="${imgSrc}" alt="${name}" class="card__front">
        </div>
        <div class="holo-layer"></div>
        <div class="card__shine"></div>
        <div class="card__glare"></div>
    `);

    const $card3d = $("#card-3d-container");

    // Cleanup Pokemon styles
    $card.removeClass("card masked interacting");
    $card.removeAttr("data-rarity data-trainer-gallery data-subtypes data-supertype");
    $card.css({'--seedx': '', '--seedy': '', '--cosmosbg': '', '--card-opacity': '0'});
    $card3d.removeClass("super-rare secret-rare ghost-rare foil rainbow starlight-rare custom-texture custom-textures custom-foil active foil-loop multi-foils multi-foils-rojo multi-foils-dorado multi-foils-verde multi-foils-azul multi-foils-clasico multi-foils-amarillo multi-foils-naranja multi-foils-rosa multi-foils-morado multi-foils-guinda multi-foils-gris multi-foils-negro multi-foils-blanco pokeball-rare duel-terminal cosmo-paldea");
    $card3d.find('.holo-layer').css('--mask-url', '');

    let baseHolo = holo;
    if (baseHolo && baseHolo.startsWith('L:')) baseHolo = baseHolo.substring(2);

    let isCustomFoil = false;
    if (baseHolo && baseHolo.startsWith('custom-foil|')) {
        isCustomFoil = true;
        baseHolo = baseHolo.split('|')[1] || 'foil';
    }
    if (baseHolo && baseHolo.startsWith('custom-textures|')) {
        baseHolo = 'custom-textures';
    }

    let isMultiFoils = false;
    let multiFoilsColor = '';
    if (baseHolo && (baseHolo === 'multiFoils' || baseHolo.startsWith('multiFoils|'))) {
        isMultiFoils = true;
        if (baseHolo.startsWith('multiFoils|')) {
            multiFoilsColor = baseHolo.split('|')[1] || '';
        }
        baseHolo = 'multiFoils';
    }

    const POKEMON_FOILS = window.POKEMON_FOILS || {};

    if (baseHolo) {
        if (POKEMON_FOILS[baseHolo]) {
            let rarityVal = POKEMON_FOILS[baseHolo];
            $card.addClass("card");
            if (rarityVal.includes('trainer gallery')) { $card.attr("data-trainer-gallery", "true"); rarityVal = rarityVal.replace('trainer gallery', ''); }
            else { $card.removeAttr("data-trainer-gallery"); }
            if (rarityVal.includes('supporter')) { $card.attr("data-subtypes", "supporter"); rarityVal = rarityVal.replace('supporter', ''); }
            else { $card.removeAttr("data-subtypes"); }
            if (rarityVal.includes('pokemon')) { $card.attr("data-supertype", "pokémon"); rarityVal = rarityVal.replace('pokemon', ''); }
            else { $card.removeAttr("data-supertype"); }
            $card.attr("data-rarity", rarityVal.trim());
            if ((isCustomFoil || baseHolo === 'custom-texture' || baseHolo === 'custom-textures') && mask) {
                $card.addClass("masked");
                const maskVal = `url(${mask})`;
                $card.css("--mask", maskVal);
                $card.css("--mask-url", maskVal);
            }
            const rx = Math.random(), ry = Math.random();
            $card.css({'--seedx': rx, '--seedy': ry, '--cosmosbg': `${Math.floor(rx * 734)}px ${Math.floor(ry * 1280)}px`});
        } else {
            if (isMultiFoils) {
                $card3d.addClass('multi-foils');
                if (multiFoilsColor) {
                    $card3d.addClass(`multi-foils-${multiFoilsColor}`);
                }
                if (mask) {
                    $card.addClass("masked");
                    const maskVal = `url(${mask})`;
                    $card.css("--mask", maskVal);
                    $card.css("--mask-url", maskVal);
                }
            } else {
                $card3d.addClass(baseHolo);
                if (baseHolo === 'pokeball-rare' && $card.find('.holo-layer-red').length === 0) {
                    $card.append('<div class="holo-layer-red"></div>');
                }
                if ((isCustomFoil || baseHolo === 'custom-texture' || baseHolo === 'custom-textures') && mask) {
                    $card.addClass("masked");
                    const maskVal = `url(${mask})`;
                    $card.css("--mask", maskVal);
                    $card.css("--mask-url", maskVal);
                }
            }
        }
    }

    // Modal UI logic
    if (isWishlist && isOwner) {
        $('#owner-wishlist-controls').show();
        $('#visitor-card-info').hide();
        $('#btn-add-to-cart').hide();
        $('#wishlist-contact-buttons').hide();

        $('#owner-card-name').val(name);
        $('#owner-card-rarity').val(rarity === '-' ? '' : rarity);
        $('#owner-card-quantity').val(quantity);
        $('#owner-card-obtained').prop('checked', obtained);
        $('#owner-obtained-label').text(obtained ? 'CONSEGUIDA' : 'BUSCANDO');
        $('#owner-card-holo').val(holo);
        $('#owner-card-mask').val(mask);
        $('#owner-card-3d').prop('checked', use3d);

        if (holo === 'custom-texture' || holo === 'custom-foil' || holo === 'multiFoils' || holo.startsWith('multiFoils|')) $('#owner-mask-container').show();
        else $('#owner-mask-container').hide();

        // Setup real-time listeners for owner
        $('.wishlist-edit-input, #owner-card-obtained, #owner-card-3d').off('change').on('change', async function() {
            // La copia sin conexión es de solo lectura: el cliente local
            // responde OFFLINE_READONLY y saldría un toast de error cada vez
            // que se abre una carta (el `val()` del mask dispara change).
            if (window.OFFLINE_MODE) return;

            const updName = $('#owner-card-name').val();
            const updRarity = $('#owner-card-rarity').val();
            const updQty = parseInt($('#owner-card-quantity').val()) || 1;
            const updObtained = $('#owner-card-obtained').is(':checked');
            const updHolo = $('#owner-card-holo').val();
            const updMask = $('#owner-card-mask').val();
            const upd3d = $('#owner-card-3d').is(':checked');

            if (updHolo === 'custom-texture' || updHolo === 'custom-foil' || updHolo === 'multiFoils' || updHolo.startsWith('multiFoils|')) $('#owner-mask-container').show();
            else $('#owner-mask-container').hide();

            $('#owner-obtained-label').text(updObtained ? 'CONSEGUIDA' : 'BUSCANDO');

            const { error } = await _supabase.from('wishlist').update({
                name: updName,
                rarity: updRarity,
                quantity: updQty,
                obtained: updObtained,
                holo_effect: updHolo,
                custom_mask_url: updMask,
                use_3d: upd3d
            }).eq('id', id);

            if (!error) {
                // Update the grid item attributes and style
                $slot.data('name', updName).attr('data-name', updName);
                $slot.data('rarity', updRarity).attr('data-rarity', updRarity);
                $slot.data('quantity', updQty).attr('data-quantity', updQty);
                $slot.data('obtained', updObtained).attr('data-obtained', updObtained);
                $slot.data('holo', updHolo).attr('data-holo', updHolo);
                $slot.data('mask', updMask).attr('data-mask', updMask);
                $slot.data('3d', upd3d).attr('data-3d', upd3d);
                $slot.find('h3').text(updName);

                // Re-render the "CONSEGUIDA" badge if needed
                $slot.find('.event-type-badge').remove();
                if (updObtained) {
                    $slot.append('<div class="event-type-badge" style="background: #00ff88; color: #000; bottom: 5px; top: auto;">CONSEGUIDA</div>');
                }

                // Update visual effects in the current modal without closing it
                applyVisualsToModal(updHolo, updMask, upd3d);
            } else {
                Swal.fire({ icon: 'error', title: 'Error al guardar', toast: true, position: 'top-end', showConfirmButton: false, timer: 2000 });
            }
        });

        $('#btn-owner-delete-wishlist').off('click').on('click', async function() {
            const { isConfirmed } = await Swal.fire({
                title: '¿Eliminar de la lista?',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#ff4757',
                confirmButtonText: 'Sí, eliminar'
            });

            if (isConfirmed) {
                const { error } = await _supabase.from('wishlist').delete().eq('id', id);
                if (!error) {
                    $("#image-overlay").removeClass("active");
                    $("body").removeClass("modal-open");
                    $slot.fadeOut(300, function() { $(this).remove(); });
                }
            }
        });

    } else {
        $('#owner-wishlist-controls').hide();
        $('#visitor-card-info').show();

        $("#card-name").text(name);

        function setOrHideField(valSelector, itemSelector, valStr, isPrice = false) {
            const cleanVal = (valStr || "").toString().trim();
            if (cleanVal && cleanVal !== "-" && cleanVal !== "null" && cleanVal !== "undefined") {
                if (isPrice) {
                    const num = parseFloat(cleanVal.replace(/[^0-9.]/g, ''));
                    if (isNaN(num) || num <= 0) {
                        $(itemSelector).hide();
                        return;
                    }
                    $(valSelector).text(cleanVal.startsWith('$') ? cleanVal : `$${cleanVal}`);
                    $(itemSelector).show();
                } else {
                    $(valSelector).text(cleanVal);
                    $(itemSelector).show();
                }
            } else {
                $(itemSelector).hide();
            }
        }

        setOrHideField("#card-rarity", "#rarity-item", rarity);
        setOrHideField("#card-expansion", "#expansion-item", expansion);
        setOrHideField("#card-condition", "#condition-item", condition);
        setOrHideField("#card-quantity", "#quantity-item", (quantity && quantity !== '0') ? quantity : '');
        setOrHideField("#card-price", "#price-item", price, true);
        setOrHideField("#card-language", "#language-item", language);
        setOrHideField("#card-edition", "#edition-item", edition);
        setOrHideField("#card-description", "#description-item", description);

        let extraImages = [];
        try {
            const rawExtra = $slot.data('extra-images') || $slot.attr('data-extra-images');
            if (typeof rawExtra === 'string' && rawExtra.trim()) {
                extraImages = JSON.parse(rawExtra);
            } else if (Array.isArray(rawExtra)) {
                extraImages = rawExtra;
            }
        } catch (e) { extraImages = []; }

        const $gallery = $('#card-extra-images-gallery');
        $gallery.empty();
        if (extraImages && Array.isArray(extraImages) && extraImages.length > 0) {
            // Filtrar URLs válidas que no sean vacías
            const validExtras = extraImages.filter(u => u && typeof u === 'string' && u.trim());
            if (validExtras.length > 0) {
                const allThumbs = [imgSrc, ...validExtras];
                allThumbs.forEach((thumbUrl, idx) => {
                    const $thumb = $(`<img src="${thumbUrl}" class="card-extra-thumb ${idx === 0 ? 'active' : ''}" style="width: 50px; height: 70px; object-fit: cover; border-radius: 6px; cursor: pointer; flex-shrink: 0; border: 2px solid ${idx === 0 ? '#ffcc00' : 'rgba(255,255,255,0.2)'}; transition: all 0.2s; box-shadow: ${idx === 0 ? '0 0 8px rgba(255,204,0,0.6)' : 'none'};">`);
                    $thumb.on('click', function(ev) {
                        ev.stopPropagation();
                        $('#expanded-image').attr('src', thumbUrl);
                        $gallery.find('img').css({ 'border-color': 'rgba(255,255,255,0.2)', 'box-shadow': 'none' });
                        $(this).css({ 'border-color': '#ffcc00', 'box-shadow': '0 0 8px rgba(255,204,0,0.6)' });
                    });
                    $gallery.append($thumb);
                });
                $gallery.css({
                    'display': 'flex',
                    'flex-wrap': 'nowrap',
                    'justify-content': 'center',
                    'gap': '8px',
                    'overflow-x': 'auto',
                    'padding': '8px 4px',
                    'width': '100%',
                    'box-sizing': 'border-box'
                }).show();
            } else {
                $gallery.hide();
            }
        } else {
            $gallery.hide();
        }

        const totalAvail = Math.max(1, parseInt(quantity) || 1);
        $('#card-purchase-quantity').attr('max', totalAvail).attr('min', 1).val(1);

        if (isWishlist) {
            $('#wishlist-contact-buttons').css('display', 'flex');
            $('#btn-add-to-cart').hide();
            $('#cart-quantity-selector-container').hide();
            $('#expansion-item, #condition-item, #price-item').hide();
            $('#card-notes').text(notes || 'Sin notas adicionales.');
            $('#wishlist-info-extra').css('display', 'flex');
        } else {
            $('#wishlist-contact-buttons').hide();
            $('#btn-add-to-cart').show();
            $('#cart-quantity-selector-container').show();
            $('#wishlist-info-extra').hide();

            $('#btn-qty-minus').off('click').on('click', function() {
                let cur = parseInt($('#card-purchase-quantity').val()) || 1;
                if (cur > 1) $('#card-purchase-quantity').val(cur - 1);
            });

            $('#btn-qty-plus').off('click').on('click', function() {
                let cur = parseInt($('#card-purchase-quantity').val()) || 1;
                if (cur < totalAvail) $('#card-purchase-quantity').val(cur + 1);
            });

            $('#card-purchase-quantity').off('change input').on('change input', function() {
                let cur = parseInt($(this).val()) || 1;
                if (cur < 1) cur = 1;
                if (cur > totalAvail) cur = totalAvail;
                $(this).val(cur);
            });
        }
    }

    if (window.botInstance && name) {
        (async () => {
            const sequence = [`¡Mira esta carta: ${name}!`];
            if (price && price !== '-') sequence.push(`Tiene un precio de ${price}.`);
            if (expansion && expansion !== '-') sequence.push(`Pertenece a la expansión ${expansion}.`);
            if (condition && condition !== '-') sequence.push(`Su estado de conservación es ${condition}.`);

            // Fetch deeper details from database
            const extra = await window.botInstance.fetchDetailedCardInfo(name);
            if (extra) {
                if (extra.tcg) sequence.push(`Es una carta de ${extra.tcg}.`);
                if (extra.type) sequence.push(`Tipo: ${extra.type}.`);
                if (extra.rarity && extra.rarity !== rarity) sequence.push(`Rareza original: ${extra.rarity}.`);
                if (extra.description) {
                    // Split description into short chunks if it's too long
                    const desc = extra.description.substring(0, 150) + (extra.description.length > 150 ? '...' : '');
                    sequence.push(`Efecto: ${desc}`);
                }
            }
            window.botInstance.saySequence(sequence);
        })();
    }

    // Store current card data for cart and sharing
    window.currentCardData = {
        id, name, image_url: imgSrc, rarity, expansion, condition, price, quantity,
        type: isWishlist ? 'wishlist' : 'albums',
        slot: isWishlist ? window.currentWishlistTab : null,
        whatsapp_link: window.currentStoreContact ? window.currentStoreContact.whatsapp : null,
        messenger_link: window.currentStoreContact ? window.currentStoreContact.messenger : null
    };

    // Restore visibility of elements that might have been hidden by zoom logic
    $('#card-3d-container').show();
    $('#visitor-card-info').show();
    $('#btn-add-to-cart').show();
    $('#btn-share-card-modal').hide();

    $("#image-overlay").addClass("active");
    $("body").addClass("modal-open");

    // Use image onload instead of timeout for better responsiveness and accuracy
    const $expandedImg = $("#expanded-image");
    const initializeVisuals = () => {
        applyVisualsToModal(holo, mask, use3d, { useGyro });
        $card3d.addClass("active");
    };

    if ($expandedImg[0].complete) {
        initializeVisuals();
    } else {
        $expandedImg.on('load', initializeVisuals);
    }
}

function applyVisualsToModal(holo, mask, use3d, options = {}) {
    let firstHolo = holo;
    let secondHolo = null;
    let ignoreMaskForSecond = false;

    if (holo && holo.includes(';')) {
        const parts = holo.split(';');
        firstHolo = parts[0];
        if (parts[1]) {
            secondHolo = parts[1];
        }
        if (parts[2] === 'ignoreMask') {
            ignoreMaskForSecond = true;
        }
    }

    holo = firstHolo;

    // Asynchronously resolve multiple masks if semicolon is present
    const masks = window.parseMultipleMasks(mask);
    if (masks.length > 1) {
        window.resolveMaskUrl(mask).then(resolvedMask => {
            applyVisualsToModal(holo + (secondHolo ? ';' + secondHolo + (ignoreMaskForSecond ? ';ignoreMask' : '') : ''), resolvedMask, use3d, options);
        });
        return;
    }

    const $card3d = $("#card-3d-container");
    const $card = $("#card-3d");

    // Cleanup all possible holo classes and styles
    $card.removeClass("card masked interacting foil-loop multi-foils multi-foils-rojo multi-foils-dorado multi-foils-verde multi-foils-azul multi-foils-clasico multi-foils-amarillo multi-foils-naranja multi-foils-rosa multi-foils-morado multi-foils-guinda multi-foils-gris multi-foils-negro multi-foils-blanco pokeball-rare duel-terminal cosmo-paldea");
    $card.removeAttr("data-rarity data-trainer-gallery data-subtypes data-supertype");
    $card.css({'--seedx': '', '--seedy': '', '--cosmosbg': '', '--card-opacity': '0', '--mask': '', '--mask-url': ''});
    $card3d.removeClass("super-rare secret-rare ghost-rare foil rainbow starlight-rare custom-texture custom-textures custom-foil active foil-loop multi-foils multi-foils-rojo multi-foils-dorado multi-foils-verde multi-foils-azul multi-foils-clasico multi-foils-amarillo multi-foils-naranja multi-foils-rosa multi-foils-morado multi-foils-guinda multi-foils-gris multi-foils-negro multi-foils-blanco pokeball-rare duel-terminal cosmo-paldea");
    $card3d.find('.holo-layer').css('--mask-url', '');

    // Strip metadata prefixes (L:, custom-foil|, custom-textures|)
    let baseHolo = holo;
    if (baseHolo && baseHolo.startsWith('L:')) baseHolo = baseHolo.substring(2);

    let isCustomFoil = false;
    if (baseHolo && baseHolo.startsWith('custom-foil|')) {
        isCustomFoil = true;
        baseHolo = baseHolo.split('|')[1] || 'foil';
    }
    if (baseHolo && baseHolo.startsWith('custom-textures|')) {
        baseHolo = 'custom-textures';
    }

    let isMultiFoils = false;
    let multiFoilsColor = '';
    if (baseHolo && (baseHolo === 'multiFoils' || baseHolo.startsWith('multiFoils|'))) {
        isMultiFoils = true;
        if (baseHolo.startsWith('multiFoils|')) {
            multiFoilsColor = baseHolo.split('|')[1] || '';
        }
        baseHolo = 'multiFoils';
    }

    const POKEMON_FOILS = window.POKEMON_FOILS || {};

    if (baseHolo) {
        if (POKEMON_FOILS[baseHolo]) {
            let rarityVal = POKEMON_FOILS[baseHolo];
            $card.addClass("card");
            if (rarityVal.includes('trainer gallery')) { $card.attr("data-trainer-gallery", "true"); rarityVal = rarityVal.replace('trainer gallery', ''); }
            if (rarityVal.includes('supporter')) { $card.attr("data-subtypes", "supporter"); rarityVal = rarityVal.replace('supporter', ''); }
            if (rarityVal.includes('pokemon')) { $card.attr("data-supertype", "pokémon"); rarityVal = rarityVal.replace('pokemon', ''); }
            $card.attr("data-rarity", rarityVal.trim());

            if (mask) {
                $card.addClass("masked");
                const maskVal = `url(${mask})`;
                $card.css("--mask", maskVal);
                $card.css("--mask-url", maskVal);
            }
            const rx = Math.random(), ry = Math.random();
            $card.css({'--seedx': rx, '--seedy': ry, '--cosmosbg': `${Math.floor(rx * 734)}px ${Math.floor(ry * 1280)}px`});
        } else {
            if (isMultiFoils) {
                $card3d.addClass('multi-foils');
                $card.addClass('multi-foils');
                if (multiFoilsColor) {
                    $card3d.addClass(`multi-foils-${multiFoilsColor}`);
                    $card.addClass(`multi-foils-${multiFoilsColor}`);
                }
                if (mask) {
                    $card.addClass("masked");
                    const maskVal = `url(${mask})`;
                    $card.css("--mask", maskVal);
                    $card.css("--mask-url", maskVal);
                }
            } else {
                $card3d.addClass(baseHolo);
                if (baseHolo === 'pokeball-rare' && $card.find('.holo-layer-red').length === 0) {
                    $card.append('<div class="holo-layer-red"></div>');
                }
                if (mask) {
                    $card.addClass("masked");
                    const maskVal = `url(${mask})`;
                    $card.css("--mask", maskVal);
                    $card.css("--mask-url", maskVal);
                }
            }
        }
    }

    if (use3d) {
        window.sharedCard3D.init('card-3d-container', 'card-3d', '#z-text-container', options);
    } else {
        $card.css('transform', 'none');
        if (window.sharedCard3D) {
            window.sharedCard3D.stop();
        }
    }

    $card3d.addClass("active");

    // Render second foil in detail view if present
    $card.find('> .foil-effect-container').remove();
    if (secondHolo) {
        const $container = $('<div class="foil-effect-container"></div>');
        $card.append($container);
        window.applyFoilToElement($container, secondHolo, ignoreMaskForSecond ? '' : mask);
    }
}

async function switchView(view, skipPush = false) {
    if (!view) return;

    // Show loader early for binders/albums to mask data loading and build mode checks.
    // El loader 3D solo se usa para 'albums'; en 'binders' ya no hace falta
    // porque primero se muestra el menú de colecciones.
    if (view === 'albums') {
        showLoading('Cargando Álbumes...');
    }

    // Robust View Validation (fixes common truncations like "albu")
    const validViews = ['home', 'binders', 'albums', 'decks', 'auctions', 'sealed', 'preorders', 'wishlist', 'investments', 'claims', 'events'];
    const originalView = view;
    let wasCorrected = false;

    if (!validViews.includes(view)) {
        if (view.startsWith('bind')) view = 'binders';
        else if (view.startsWith('albu')) view = 'albums';
        else if (view.startsWith('deck')) view = 'decks';
        else if (view.startsWith('preord')) view = 'preorders';
        else if (view.startsWith('seal')) view = 'sealed';
        else if (view.startsWith('wish')) view = 'wishlist';
        else if (view.startsWith('event')) view = 'events';
        else if (view.startsWith('claim')) view = 'claims';
        else if (view.startsWith('auct') || view.startsWith('suba')) view = 'auctions';
        else if (view.startsWith('invest')) view = 'investments';
        else view = 'home';

        if (view !== originalView) wasCorrected = true;
    }

    // Sync history state early to ensure URL reflects intent immediately
    const urlParams = new URLSearchParams(window.location.search);
    const currentUrlView = urlParams.get('view') || 'home';

    // If the URL contains a truncated/invalid view, we treat it as a correction
    if (!validViews.includes(currentUrlView)) wasCorrected = true;

    let useReplace = wasCorrected;
    if (!skipPush && currentUrlView === view && !wasCorrected) {
        skipPush = true;
    }

    if (!skipPush || useReplace) {
        const url = new URL(window.location);
        url.searchParams.set('view', view);
        if (useReplace) {
            window.history.replaceState({}, '', url);
        } else {
            window.history.pushState({}, '', url);
        }
    }

    // UI Updates
    $('.nav-btn').removeClass('active');
    $(`.nav-btn[data-view="${view}"]`).addClass('active');

    $('.view-section').removeClass('active');
    $(`#${view}-view`).addClass('active');

    // Show/Hide search bar based on view
    if (view === 'home') {
        $('.search-container').hide();
        $('.bottom-nav').hide();
    } else {
        $('.search-container').show();
        $('.bottom-nav').css('display', 'flex');
    }

    // Maintenance & Beta/Test Mode Check for public section
    if (typeof window.checkVikingMaintenance === 'function') {
        window.checkVikingMaintenance(view);
    }

    // --- Build Mode Check ---
    const buildViews = ['binders', 'albums', 'decks', 'auctions', 'sealed', 'wishlist', 'investments', 'claims', 'events'];
    if (buildViews.includes(view) && window.currentStoreId) {
        try {
            const { data: assignment } = await _supabase
                .from('build_assignments')
                .select('*, build_assets(*)')
                .eq('user_id', window.currentStoreId)
                .eq('view_name', view)
                .eq('target', 'public')
                .eq('is_active', true)
                .maybeSingle();

            const $view = $(`#${view}-view`);
            let $buildOverlay = $view.find('.public-build-overlay');

            if (assignment && assignment.build_assets) {
                const asset = assignment.build_assets;
                const scale = asset.scale || 1.8;
                const anim = asset.animation_type || 'orbit';
                const autoRotate = (anim === 'orbit' || anim === 'float') ? 'auto-rotate' : '';

                if (!$buildOverlay.length) {
                    $buildOverlay = $(`
                        <div class="public-build-overlay" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: var(--bg-color); z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 0;">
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
                    $view.append($buildOverlay);
                }

                $buildOverlay.show();
                if (window.botInstance) window.botInstance.setContext(view);
                window.scrollTo({ top: 0, behavior: 'smooth' });
                if (view === 'albums') hideLoading();
                return; // Stop further loading of this view
            } else {
                $buildOverlay.hide();
            }
        } catch (e) {
            console.error("Error checking build mode:", e);
        }
    }

    // Ensure deck menu visibility is reset when entering from main nav
    if (view === 'decks') {
        $('#deck-menu-container').show();
        $('#selected-deck-view').hide();
        $('#decks-container').empty();
    }

    // View-specific data loading
    if (view === 'binders') {
        // Vista pública de Binders: menú de colecciones (o binder directo si
        // ?binderId=...), igual que la vista pública de Inversiones. El modo
        // clásico (widget embebido) sigue usando loadPublicBinders.
        if (typeof window.publicBindersNeedsClassicRender === 'function' && window.publicBindersNeedsClassicRender()) {
            $('#public-binder-header, #public-binder-tabs, #public-binder-categories').hide();
            $('#binders-container').show();
            try {
                if (window.currentStoreId) {
                    await loadPublicBinders(window.currentStoreId);
                }
            } finally {
                hideLoading();
            }
        } else if (typeof window.loadPublicBinderCategories === 'function') {
            await window.loadPublicBinderCategories(window.currentStoreId);
        } else if (window.currentStoreId) {
            await loadPublicBinders(window.currentStoreId);
        }
    } else if (view === 'albums') {
        try {
            if (window.currentStoreId) {
                await loadPublicAlbums(window.currentStoreId);
            }
        } finally {
            hideLoading();
        }
    } else if (view === 'sealed') {
        await loadPublicSealed();
    } else if (view === 'preorders') {
        await loadPublicPreorders();
    } else if (view === 'decks') {
        await loadPublicDecks();
    } else if (view === 'wishlist') {
        await loadPublicWishlist();
    } else if (view === 'events') {
        await loadPublicEvents();
    } else if (view === 'auctions') {
        await loadPublicAuctions();
        if (window.botInstance) {
            window.botInstance.say("¡Bienvenido a las subastas! Elige un artículo para ver los detalles y colocar tu puja. ¡Mucha suerte!", { duration: 8 });
        }
    } else if (view === 'claims') {
        await loadPublicClaims();
        if (window.botInstance) {
            window.botInstance.say("¡Bienvenido a los Claims! El primero en reclamar el producto se lo lleva. ¡Sé el más rápido!", { duration: 8 });
        }
    } else if (view === 'investments') {
        await loadPublicInvestmentCategories();
    } else if (view === 'learn') {
        await loadPublicLearnItems();
    }

    if (window.botInstance) {
        window.botInstance.setContext(view);
    }

    // Scroll to top when switching views
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Helper to resolve user by identifier (store_name or username)
async function resolveUser(identifier) {
    if (!identifier) return null;
    const safeId = identifier.replace(/['"]/g, '');
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(safeId);
    const filter = isUuid
        ? `id.eq."${safeId}",store_name.eq."${safeId}",username.eq."${safeId}"`
        : `store_name.eq."${safeId}",username.eq."${safeId}"`;
    const { data } = await _supabase
        .from('usuarios')
        .select('id, username, store_name, whatsapp_link, messenger_link, store_logo, is_store')
        .or(filter)
        .maybeSingle();
    return data;
}

async function loadStoreData() {
    const urlParams = new URLSearchParams(window.location.search);
    const identifier = urlParams.get('id') || urlParams.get('store') || urlParams.get('user');

    if (!identifier) {
        $('#public-store-name').hide();
        return;
    }

    // --- Clean URL Handling ---
    if (urlParams.has('id')) {
        const params = new URLSearchParams(window.location.search);
        params.delete('id');
        params.delete('store');
        params.delete('user');
        const search = params.toString();

        // Preserve the current path to avoid breaking asset loads on refresh (especially when in subdirectories like /toonShop)
        // Ensure no double question marks or ampersands
        const currentPath = window.location.pathname;
        let newUrl = `${window.location.origin}${currentPath}?id=${encodeURIComponent(identifier)}`;
        if (search) {
            newUrl += `&${search}`;
        }
        if (window.location.hash) {
            newUrl += window.location.hash;
        }

        window.history.replaceState({}, '', newUrl);
        window.currentStoreIdentifier = identifier;
    } else {
        window.currentStoreIdentifier = identifier;
    }

    try {
        const userData = await resolveUser(identifier);

        if (!userData) {
            $('#albums-container').html(`<div class="error">Tienda o Usuario no encontrado.</div>`);
            return;
        }

        // --- Immediate Identity Assignment ---
        window.currentStoreId = userData.id;
        window.currentStoreContact = {
            whatsapp: userData.whatsapp_link,
            messenger: userData.messenger_link
        };

        // Priority: Owner's selected spirit for their public profile
        const { data: spiritRef } = await _supabase
            .from('usuarios')
            .select('selected_spirit_id')
            .eq('id', userData.id)
            .single();

        if (spiritRef && spiritRef.selected_spirit_id) {
            const { data: spiritData } = await _supabase
                .from('spirits')
                .select('*')
                .eq('id', spiritRef.selected_spirit_id)
                .single();
            if (spiritData) {
                window.currentSpirit = spiritData;
            }
        }

        // Fallback: Check localStorage if owner didn't have one set
        if (!window.currentSpirit) {
            const localSpirit = localStorage.getItem('selected_spirit');
            if (localSpirit) window.currentSpirit = JSON.parse(localSpirit);
        }

        if (userData.is_store) {
            if (userData.store_logo) {
                $('#public-store-logo').show().attr('src', (window.storeLogoUrl?window.storeLogoUrl(userData.store_logo):userData.store_logo));
                $('#public-store-icon').hide();
            } else {
                $('#public-store-logo').hide();
                $('#public-store-icon').show();
            }
            $('#public-store-name').text(`Tienda: ${userData.store_name}`).show();
        } else {
            $('#public-store-logo').hide();
            $('#public-store-icon').hide();
            $('#public-store-name').text(userData.username).show();
        }

        // Update cart link to include store name or user name
        const cartIdentifier = userData.is_store ? `store=${encodeURIComponent(userData.store_name)}` : `user=${encodeURIComponent(userData.username)}`;
        $('#cart-btn').attr('href', `carrito.html?${cartIdentifier}`);

        // Fetch additional data for CompanionBot (filtering happens in class context)
        const [{ data: botMessages }, { data: sealedProducts }] = await Promise.all([
            _supabase.from('bot_messages').select('*').eq('user_id', userData.id).eq('is_active', true),
            _supabase.from('sealed_products').select('id').eq('user_id', userData.id).limit(1)
        ]);

        window.currentStoreDataForBot = {
            user: userData,
            customMessages: botMessages,
            hasSealed: sealedProducts && sealedProducts.length > 0
        };

        // Initialize companion bot
        if (typeof initMichatbot === 'function') initMichatbot(true);

        // Apply store customization to public store home slots
        await applyStoreCustomizationsToPublic(userData.id);
    } catch (e) {
        console.error("Error in loadStoreData:", e);
    }
}

async function executePreorderAddToCart(preorder, qty, isOutOfStock, maxAllowed) {
    if (isOutOfStock) {
        Swal.fire({ icon: 'warning', title: 'Producto Agotado', text: 'No hay stock disponible para esta preventa.', toast: true, position: 'top-end', timer: 2000, showConfirmButton: false });
        return;
    }

    const parsePriceVal = (val) => {
        if (!val) return 0;
        const str = val.toString().replace(/[^0-9.,]/g, '').replace(',', '.');
        return parseFloat(str) || 0;
    };

    const totalUnitPrice = parsePriceVal(preorder.price);
    const reserveUnitPrice = parsePriceVal(preorder.reserve_amount);

    let chosenTotalPayment = null;

    if (reserveUnitPrice > 0 && reserveUnitPrice < totalUnitPrice) {
        const minTotal = reserveUnitPrice * qty;
        const maxTotal = totalUnitPrice * qty;

        const swalRes = await Swal.fire({
            title: 'Monto a pagar en preventa',
            html: `
                <div style="text-align: left; font-size: 0.95rem; color: #cbd5e1; font-family: sans-serif;">
                    <p style="margin-bottom: 12px;">Estás apartando <strong>${qty}</strong> unidad(es) de <strong>${preorder.name}</strong>.</p>
                    <div style="background: rgba(0, 210, 255, 0.1); border: 1px solid rgba(0, 210, 255, 0.3); padding: 12px; border-radius: 12px; margin-bottom: 15px;">
                        <div style="margin-bottom: 4px;"><i class="fas fa-coins" style="color: #f5af19;"></i> <strong>Apartado mín. unitario:</strong> $${reserveUnitPrice.toFixed(2)}</div>
                        <div><i class="fas fa-tag" style="color: #00ffaa;"></i> <strong>Precio total unitario:</strong> $${totalUnitPrice.toFixed(2)}</div>
                    </div>
                    <div style="margin-bottom: 15px; background: rgba(15, 23, 42, 0.8); padding: 12px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.15);">
                        <label style="display: block; font-weight: 800; color: #00d2ff; margin-bottom: 8px;">
                            ¿Cuánto deseas pagar/abonar ahora?<br>
                            <span style="font-size: 0.82rem; color: #f5af19;">Rango permitido (${qty} unidad/es): $${minTotal.toFixed(2)} - $${maxTotal.toFixed(2)}</span>
                        </label>
                        <input type="number" id="swal-preorder-amount-input" class="swal2-input" value="${minTotal}" min="${minTotal}" max="${maxTotal}" step="1" style="width: 100%; box-sizing: border-box; font-size: 1.25rem; font-weight: 900; text-align: center; color: #00ffaa; background: #000; border: 1px solid #00d2ff; border-radius: 10px; margin: 0;">
                    </div>
                    <div style="display: flex; gap: 8px; justify-content: center;">
                        <button type="button" class="btn btn-sm" id="swal-btn-preset-min" style="background: rgba(245, 175, 25, 0.2); color: #f5af19; border: 1px solid #f5af19; border-radius: 8px; padding: 6px 12px; font-size: 0.8rem; font-weight: 700; cursor: pointer;">Apartar Mínimo ($${minTotal.toFixed(2)})</button>
                        <button type="button" class="btn btn-sm" id="swal-btn-preset-max" style="background: rgba(0, 255, 170, 0.2); color: #00ffaa; border: 1px solid #00ffaa; border-radius: 8px; padding: 6px 12px; font-size: 0.8rem; font-weight: 700; cursor: pointer;">Pagar Total ($${maxTotal.toFixed(2)})</button>
                    </div>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: '<i class="fas fa-shopping-cart"></i> Agregar al Carrito',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#00d2ff',
            cancelButtonColor: '#475569',
            background: '#0f172a',
            color: '#fff',
            didOpen: () => {
                const $input = $('#swal-preorder-amount-input');
                $('#swal-btn-preset-min').on('click', () => $input.val(minTotal));
                $('#swal-btn-preset-max').on('click', () => $input.val(maxTotal));
            },
            preConfirm: () => {
                const entered = parseFloat($('#swal-preorder-amount-input').val());
                if (isNaN(entered) || entered < minTotal - 0.01 || entered > maxTotal + 0.01) {
                    Swal.showValidationMessage(`El monto debe estar entre $${minTotal.toFixed(2)} y $${maxTotal.toFixed(2)}.`);
                    return false;
                }
                return entered;
            }
        });

        if (!swalRes.isConfirmed) return;
        chosenTotalPayment = swalRes.value;
    }

    const unitDeposit = chosenTotalPayment !== null ? (chosenTotalPayment / qty) : (totalUnitPrice || 0);

    Cart.add({
        preorder_id: preorder.id,
        name: preorder.name,
        image_url: preorder.image_url,
        price: preorder.price,
        total_unit_price: totalUnitPrice,
        reserve_amount: preorder.reserve_amount,
        unit_deposit: unitDeposit,
        custom_payment_amount: chosenTotalPayment !== null ? chosenTotalPayment : (totalUnitPrice * qty),
        is_preorder: true,
        tcg: preorder.tcg,
        deadline: preorder.payment_deadline || preorder.deadline,
        cart_quantity: qty,
        max_quantity: maxAllowed,
        whatsapp_link: window.currentStoreContact ? window.currentStoreContact.whatsapp : null,
        messenger_link: window.currentStoreContact ? window.currentStoreContact.messenger : null
    });

    // Auto-register customer reservation entry in Supabase preorders.clients_list
    (async () => {
        try {
            const { data: latestPreorder } = await _supabase
                .from('preorders')
                .select('id, clients_list, max_stock')
                .eq('id', preorder.id)
                .single();

            if (latestPreorder) {
                let clients = latestPreorder.clients_list;
                if (typeof clients === 'string') {
                    try { clients = JSON.parse(clients); } catch (e) { clients = []; }
                }
                if (!Array.isArray(clients)) clients = [];

                let clientName = 'Cliente';
                if (window.currentUser && (window.currentUser.username || window.currentUser.store_name)) {
                    clientName = window.currentUser.username || window.currentUser.store_name;
                } else {
                    const localUser = localStorage.getItem('tcg_session');
                    if (localUser) {
                        try {
                            const parsed = JSON.parse(localUser);
                            if (parsed.username) clientName = parsed.username;
                        } catch (e) {}
                    }
                }

                const totalCost = totalUnitPrice * qty;
                const deposit = chosenTotalPayment !== null ? chosenTotalPayment : totalCost;

                let statusPayment = 'Pendiente';
                if (deposit >= totalCost && totalCost > 0) statusPayment = 'Liquidado';
                else if (deposit > 0) statusPayment = 'Pago Parcial';

                clients.push({
                    id: Date.now(),
                    name: clientName,
                    qty: qty,
                    deposit: deposit,
                    status_payment: statusPayment,
                    status_delivery: 'Por Entregar',
                    created_at: new Date().toISOString()
                });

                await _supabase
                    .from('preorders')
                    .update({ clients_list: clients })
                    .eq('id', preorder.id);
            }
        } catch (err) {
            console.warn("Auto-fill preorder reservation warning:", err);
        }
    })();

    const cartUrl = `carrito.html?${window.currentStoreIdentifier ? 'store=' + encodeURIComponent(window.currentStoreIdentifier) : ''}`;

    Swal.fire({
        title: '¡Añadido al Carrito!',
        text: `Se agregaron ${qty} unidad(es) de "${preorder.name}" a tu carrito.`,
        icon: 'success',
        showCancelButton: true,
        confirmButtonText: '<i class="fas fa-shopping-cart"></i> Ver Carrito',
        cancelButtonText: 'Seguir Comprando',
        confirmButtonColor: '#00d2ff'
    }).then((result) => {
        if (result.isConfirmed) {
            window.location.href = cartUrl;
        }
    });
}

function openPublicPreorderModal(preorder) {
    let clients = preorder.clients_list;
    if (typeof clients === 'string') {
        try { clients = JSON.parse(clients); } catch (e) { clients = []; }
    }
    if (!Array.isArray(clients)) clients = [];

    let reserved = clients.reduce((sum, c) => sum + (parseInt(c.qty) || 0), 0);
    let maxStock = parseInt(preorder.max_stock) || 0;
    let available = Math.max(0, maxStock - reserved);
    let isOutOfStock = available <= 0 && maxStock > 0;

    let maxAllowed = preorder.per_person_limit ? Math.min(available, preorder.per_person_limit) : available;
    if (maxAllowed <= 0 && !isOutOfStock) maxAllowed = 999;
    if (maxAllowed <= 0) maxAllowed = 1;

    const formattedPrice = preorder.price ? (preorder.price.toString().includes('$') ? preorder.price : `$${preorder.price}`) : 'Consultar';
    const reserveFormatted = preorder.reserve_amount ? (preorder.reserve_amount.toString().includes('$') ? preorder.reserve_amount : `$${preorder.reserve_amount}`) : null;
    const deadlineVal = preorder.payment_deadline || preorder.deadline || '-';
    const tcgLabel = (preorder.tcg || 'Preventa TCG').toUpperCase();

    // Determine theme for popup adaptivity
    const bodyTheme = document.body.className || 'theme-dark';
    const isLightTheme = bodyTheme.includes('theme-light') || $('body').hasClass('theme-light');

    const modalBg = isLightTheme ? '#ffffff' : '#0f172a';
    const textColor = isLightTheme ? '#0f172a' : '#f8fafc';
    const subtextColor = isLightTheme ? '#64748b' : '#94a3b8';
    const boxBg = isLightTheme ? '#f8fafc' : '#1e293b';
    const boxBorder = isLightTheme ? '#e2e8f0' : '#334155';

    Swal.fire({
        title: '',
        html: `
            <div class="amazon-modal-container" style="text-align: left; font-family: 'Montserrat', sans-serif; color: ${textColor}; padding: 5px;">
                <!-- MODAL HEADER BAR -->
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
                    <span style="font-size: 0.78rem; font-weight: 800; color: #2563eb; background: #eff6ff; border: 1px solid #bfdbfe; padding: 4px 12px; border-radius: 6px;">
                        ${tcgLabel}
                    </span>
                    <div style="display: flex; align-items: center; gap: 8px; margin-right: 45px;">
                        <button type="button" class="btn-share-modal-preorder" style="background: ${boxBg}; border: 1px solid ${boxBorder}; color: ${subtextColor}; width: 36px; height: 36px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s;" title="Compartir Preventa">
                            <i class="fas fa-share-alt"></i>
                        </button>
                    </div>
                </div>

                <!-- MAIN SPLIT LAYOUT -->
                <div class="amazon-modal-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px; align-items: start;">
                    <!-- LEFT COLUMN: IMAGE PREVIEW WITH JAGGED STARBURST STAMP -->
                    <div style="background: ${boxBg}; border: 1px solid ${boxBorder}; border-radius: 16px; padding: 20px; text-align: center; position: relative; display: flex; align-items: center; justify-content: center; min-height: 280px; overflow: hidden;">
                        ${reserveFormatted ? `
                            <div class="preorder-starburst-badge">
                                <span class="badge-lbl">Aparta desde</span>
                                <span class="badge-amt">${reserveFormatted}</span>
                            </div>
                        ` : ''}
                        ${isOutOfStock ? '<div class="sealed-soldout-overlay">AGOTADO</div>' : ''}
                        <img src="${optImg(preorder.image_url || 'https://via.placeholder.com/300x200?text=Preventa', 400)}" style="max-width: 100%; max-height: 280px; object-fit: contain; filter: drop-shadow(0 10px 20px rgba(0,0,0,0.15)); transition: transform 0.3s;" alt="${preorder.name}">
                    </div>

                    <!-- RIGHT COLUMN: PRODUCT DETAILS & BUY BOX -->
                    <div style="display: flex; flex-direction: column; gap: 14px;">
                        <h2 style="font-size: 1.35rem; font-weight: 900; color: ${textColor}; margin: 0; line-height: 1.3;">${preorder.name}</h2>

                        <hr style="border: none; border-top: 1px solid ${boxBorder}; margin: 2px 0;">

                        <!-- PRICE HERO BLOCK -->
                        <div style="display: flex; flex-direction: column; gap: 4px;">
                            <div style="font-size: 0.72rem; font-weight: 800; color: ${subtextColor}; text-transform: uppercase; letter-spacing: 0.5px;">PRECIO PREVENTA</div>
                            <div style="font-size: 2.5rem; font-weight: 900; color: ${textColor}; line-height: 1.1;">${formattedPrice}</div>
                        </div>

                        <!-- CLEAN BORDERLESS DATE METADATA -->
                        <div class="preorder-clean-metadata">
                            <div class="preorder-meta-line">
                                <span class="meta-label">Límite de Pago:</span>
                                <span class="meta-val">${deadlineVal}</span>
                            </div>
                            ${preorder.arrival_date ? `
                                <div class="preorder-meta-line">
                                    <span class="meta-label">Llegada Estimada:</span>
                                    <span class="meta-val">${preorder.arrival_date}</span>
                                </div>
                            ` : ''}
                        </div>

                        <!-- STOCK STATUS & LIMIT -->
                        <div style="font-size: 0.88rem; font-weight: 800;">
                            ${isOutOfStock ? `
                                <span style="color: #dc2626;">No disponible actualmente</span>
                            ` : `
                                <span style="color: #16a34a;">En Stock (${available} disponibles) ${preorder.per_person_limit ? `<span style="font-size: 0.8rem; color: ${subtextColor}; font-weight: 600;">• Máx. ${preorder.per_person_limit}/persona</span>` : ''}</span>
                            `}
                        </div>

                        <!-- BUY BOX ACTION ROW -->
                        <div style="margin-top: 6px; display: flex; align-items: center; gap: 10px;">
                            ${!isOutOfStock ? `
                                <div class="amazon-modal-qty-box" style="display: flex; align-items: center; background: ${boxBg}; border: 1px solid ${boxBorder}; border-radius: 10px; padding: 3px; gap: 3px;">
                                    <button type="button" class="btn-qty-minus-modal" style="width: 34px; height: 34px; border-radius: 8px; border: 1px solid ${boxBorder}; background: ${isLightTheme ? '#fff' : '#0f172a'}; color: ${textColor}; font-weight: 800; font-size: 1.1rem; cursor: pointer;">-</button>
                                    <input type="number" id="modal-preorder-qty-input" value="1" min="1" max="${maxAllowed}" readonly style="width: 36px; height: 34px; text-align: center; background: transparent; color: ${textColor}; border: none; font-size: 1rem; font-weight: 800; pointer-events: none;">
                                    <button type="button" class="btn-qty-plus-modal" style="width: 34px; height: 34px; border-radius: 8px; border: 1px solid ${boxBorder}; background: ${isLightTheme ? '#fff' : '#0f172a'}; color: ${textColor}; font-weight: 800; font-size: 1.1rem; cursor: pointer;">+</button>
                                </div>
                            ` : ''}
                            <button type="button" id="btn-modal-preorder-add-cart" class="${isOutOfStock ? 'disabled' : ''}" ${isOutOfStock ? 'disabled' : ''} style="flex: 1; height: 48px; border-radius: 10px; font-weight: 900; font-size: 0.95rem; background: ${isOutOfStock ? '#cbd5e1' : 'linear-gradient(180deg, #fef08a 0%, #fde047 100%)'}; color: #0f172a; border: 1px solid ${isOutOfStock ? '#cbd5e1' : '#eab308'}; cursor: ${isOutOfStock ? 'not-allowed' : 'pointer'}; display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 4px 10px rgba(0,0,0,0.12); letter-spacing: 0.5px;">
                                <i class="fas fa-shopping-cart"></i>
                                <span>${isOutOfStock ? 'AGOTADO' : 'Agregar al carrito'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `,
        showConfirmButton: false,
        showCloseButton: true,
        background: modalBg,
        color: textColor,
        width: '780px',
        customClass: {
            popup: 'sealed-modal-popup-custom'
        },
        didOpen: (popup) => {
            const $popup = $(popup);
            const $qtyInput = $popup.find('#modal-preorder-qty-input');

            $popup.find('.btn-qty-minus-modal').on('click', () => {
                let cur = parseInt($qtyInput.val()) || 1;
                if (cur > 1) $qtyInput.val(cur - 1);
            });

            $popup.find('.btn-qty-plus-modal').on('click', () => {
                let cur = parseInt($qtyInput.val()) || 1;
                if (cur < maxAllowed) {
                    $qtyInput.val(cur + 1);
                } else {
                    Swal.fire({ icon: 'info', title: 'Límite Alcanzado', text: `Cantidad máxima permitida: ${maxAllowed}`, toast: true, position: 'top-end', timer: 2000, showConfirmButton: false });
                }
            });

            $popup.find('.btn-share-modal-preorder').on('click', () => {
                openShareModal((preorder.name || ''), 'preorders', preorder.id);
            });

            $popup.find('#btn-modal-preorder-add-cart').on('click', () => {
                if (isOutOfStock) return;
                const qtyVal = parseInt($qtyInput.val()) || 1;
                Swal.close();
                executePreorderAddToCart(preorder, qtyVal, isOutOfStock, maxAllowed);
            });
        }
    });
}

function loadPublicPreorders() {
    return new Promise(async (resolve) => {
    let userId = window.currentStoreId;
    if (!userId) {
        const identifier = window.currentStoreIdentifier;
        const user = await resolveUser(identifier);
        if (user) {
            userId = user.id;
            window.currentStoreId = userId;
        }
    }
    if (!userId) { resolve(); return; }

    $('#preorders-container').html('<div class="loading">Cargando preventas...</div>');

    const params = new URLSearchParams(window.location.search);
    const filterId = params.get('preorderId');

    try {
        let query = _supabase
            .from('preorders')
            .select('*')
            .eq('user_id', userId)
            .eq('is_public', true)
            .order('created_at', { ascending: false });

        if (filterId) {
            query = query.eq('id', filterId);
        }

        const { data: preorders, error } = await query;

        if (error) throw error;

        if (!preorders || preorders.length === 0) {
            $('#preorders-container').html('<div class="empty">No hay preventas disponibles.</div>');
            return;
        }

        $('#preorders-container').empty();
        if (filterId && preorders && preorders.length > 0) {
            $('<div class="focus-mode-exception" style="grid-column: 1/-1; margin-bottom: 20px; text-align: center;"><button class="btn btn-primary" onclick="clearShareFilters()"><i class="fas fa-th-list"></i> Ver Todas las Preventas</button></div>').appendTo('#preorders-container');
        }
        preorders.forEach(preorder => {
            let clients = preorder.clients_list;
            if (typeof clients === 'string') {
                try { clients = JSON.parse(clients); } catch (e) { clients = []; }
            }
            if (!Array.isArray(clients)) clients = [];

            let reserved = clients.reduce((sum, c) => sum + (parseInt(c.qty) || 0), 0);
            let maxStock = parseInt(preorder.max_stock) || 0;
            let available = Math.max(0, maxStock - reserved);
            let isOutOfStock = available <= 0 && maxStock > 0;

            let maxAllowed = preorder.per_person_limit ? Math.min(available, preorder.per_person_limit) : available;
            if (maxAllowed <= 0 && !isOutOfStock) maxAllowed = 999;
            if (maxAllowed <= 0) maxAllowed = 1;

            const formattedPrice = preorder.price ? (preorder.price.toString().includes('$') ? preorder.price : `$${preorder.price}`) : 'Consultar';
            const reserveFormatted = preorder.reserve_amount ? (preorder.reserve_amount.toString().includes('$') ? preorder.reserve_amount : `$${preorder.reserve_amount}`) : null;
            const deadlineVal = preorder.payment_deadline || preorder.deadline || '-';
            const tcgLabel = (preorder.tcg || 'Preventa TCG').toUpperCase();

            const $item = $(`
                <div class="deck-public-item sealed-product-item amazon-sealed-card" id="preorder-item-${preorder.id}">
                    <div class="amazon-card-top">
                        <!-- BRAND & SHARE BAR -->
                        <div class="amazon-brand-bar">
                            <span class="amazon-tcg-tag" style="border-radius: 6px; font-weight: 800; text-transform: uppercase;">${tcgLabel}</span>
                            <button type="button" class="btn-share-preorder-single amazon-share-btn" title="Compartir Preventa">
                                <i class="fas fa-share-alt"></i>
                            </button>
                        </div>

                        <!-- PRODUCT IMAGE FRAME WITH JAGGED STARBURST PROMO STAMP & SOLD OUT OVERLAY -->
                        <div class="amazon-image-frame">
                            ${reserveFormatted ? `
                                <div class="preorder-starburst-badge">
                                    <span class="badge-lbl">Aparta desde</span>
                                    <span class="badge-amt">${reserveFormatted}</span>
                                </div>
                            ` : ''}
                            ${isOutOfStock ? '<div class="sealed-soldout-overlay">AGOTADO</div>' : ''}
                            <img src="${optImg(preorder.image_url || 'https://via.placeholder.com/300x200?text=Preventa', 400)}" alt="${preorder.name}" class="amazon-product-img">
                        </div>

                        <!-- TITLE -->
                        <h3 class="amazon-product-title">${preorder.name}</h3>
                    </div>

                    <div class="amazon-card-bottom">
                        <!-- PRICE HERO BLOCK -->
                        <div class="amazon-price-box">
                            <div class="amazon-price-promo-row">
                                <span class="amazon-promo-price amazon-regular-price" style="font-size: 2.1rem; font-weight: 900;">${formattedPrice}</span>
                            </div>
                        </div>

                        <!-- CLEAN BORDERLESS PREORDER DATE METADATA -->
                        <div class="preorder-clean-metadata">
                            <div class="preorder-meta-line">
                                <span class="meta-label">Límite de Pago:</span>
                                <span class="meta-val">${deadlineVal}</span>
                            </div>
                            ${preorder.arrival_date ? `
                                <div class="preorder-meta-line">
                                    <span class="meta-label">Llegada Estimada:</span>
                                    <span class="meta-val">${preorder.arrival_date}</span>
                                </div>
                            ` : ''}
                        </div>

                        <!-- STOCK AVAILABILITY STATUS -->
                        <div class="amazon-stock-status">
                            ${isOutOfStock ? `
                                <span style="color: #dc2626; font-weight: 700; font-size: 0.85rem;">No disponible actualmente</span>
                            ` : `
                                <span style="color: #16a34a; font-weight: 700; font-size: 0.85rem;">En Stock (${available} dispon.) ${preorder.per_person_limit ? `<span style="color: #64748b;">• Máx. ${preorder.per_person_limit}/pers.</span>` : ''}</span>
                            `}
                        </div>

                        <!-- ACTION ROW: QTY & AMAZON BUY BUTTON -->
                        <div class="amazon-action-row">
                            ${!isOutOfStock ? `
                                <div class="amazon-qty-selector">
                                    <button type="button" class="btn-qty-minus" aria-label="Restar">-</button>
                                    <input type="number" class="preorder-qty-input sealed-qty-input" value="1" min="1" max="${maxAllowed}" readonly>
                                    <button type="button" class="btn-qty-plus" aria-label="Sumar">+</button>
                                </div>
                            ` : ''}
                            <button type="button" class="btn-add-preorder-cart amazon-btn-buy ${isOutOfStock ? 'disabled' : ''}" ${isOutOfStock ? 'disabled' : ''} style="font-size: 0.92rem; font-weight: 900; letter-spacing: 0.5px;">
                                <i class="fas fa-shopping-cart"></i>
                                <span>${isOutOfStock ? 'AGOTADO' : 'Agregar al carrito'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            `);

            // Handle quantity buttons
            const $qtyInput = $item.find('.preorder-qty-input');
            const handleMinus = (e) => {
                e.preventDefault(); e.stopPropagation();
                let cur = parseInt($qtyInput.val()) || 1;
                if (cur > 1) $qtyInput.val(cur - 1);
            };
            const handlePlus = (e) => {
                e.preventDefault(); e.stopPropagation();
                let cur = parseInt($qtyInput.val()) || 1;
                if (cur < maxAllowed) {
                    $qtyInput.val(cur + 1);
                } else {
                    Swal.fire({ icon: 'info', title: 'Límite Alcanzado', text: `Cantidad máxima permitida: ${maxAllowed}`, toast: true, position: 'top-end', timer: 2000, showConfirmButton: false });
                }
            };

            $item.find('.btn-qty-minus').on('click', handleMinus);
            $item.find('.btn-qty-plus').on('click', handlePlus);

            // Clicking image or card area opens detail modal
            $item.on('click', function(e) {
                if ($(e.target).closest('button, input, .btn-add-preorder-cart, .btn-share-preorder-single, .btn-qty-minus, .btn-qty-plus').length) return;
                openPublicPreorderModal(preorder);
            });

            // Share button click
            const handleShare = (e) => {
                e.preventDefault();
                e.stopPropagation();
                openShareModal((preorder.name || ''), 'preorders', preorder.id);
            };
            $item.find('.btn-share-preorder-single').on('click', handleShare);

            // Add to cart button click
            const handleAddToCart = (e) => {
                e.preventDefault();
                e.stopPropagation();
                const qtyVal = parseInt($qtyInput.val()) || 1;
                executePreorderAddToCart(preorder, qtyVal, isOutOfStock, maxAllowed);
            };

            $item.find('.btn-add-preorder-cart').on('click', handleAddToCart);

            $('#preorders-container').append($item);
        });

    } catch (e) {
        console.error("Error loading preorders:", e);
        $('#preorders-container').html('<div class="error">Error al cargar preventas.</div>');
    } finally {
        resolve();
    }
    });
}



function loadPublicBinders(userId) {
    return new Promise(async (resolve) => {
    if (!userId) {
        userId = window.currentStoreId;
    }
    if (!userId) {
        const identifier = window.currentStoreIdentifier || new URLSearchParams(window.location.search).get('id') || new URLSearchParams(window.location.search).get('store') || new URLSearchParams(window.location.search).get('user');
        if (identifier) {
            const user = await resolveUser(identifier);
            if (user) {
                userId = user.id;
                window.currentStoreId = userId;
            }
        }
    }
    if (!userId) { resolve(); return; }

    const params = new URLSearchParams(window.location.search);
    const filterId = params.get('binderId');

    try {
        let query = _supabase
            .from('binders')
            .select('*')
            .eq('user_id', userId)
            .order('position', { ascending: true })
            .order('id', { ascending: true });

        if (filterId) {
            query = query.eq('id', filterId);
        }

        let { data: binders, error } = await query;

        if (error) {
            console.warn("Error al cargar binders, reintentando.");
            const retry = await _supabase
                .from('binders')
                .select('*')
                .eq('user_id', userId)
                .order('position', { ascending: true });
            binders = retry.data;
            error = retry.error;
        }

        if (binders) {
            binders = binders.filter(b => b.is_public !== false);
            const limitParam = parseInt(params.get('limit') || params.get('max'));
            if (!isNaN(limitParam) && limitParam > 0) {
                binders = binders.slice(0, limitParam);
            }
            window.currentBinders = binders;
        }

        if (error) {
            $('#binders-container').html('<div class="error">Error al cargar Binders.</div>');
            return;
        }

        if (binders.length === 0) {
            $('#binders-container').html('<div class="empty">No hay Binders disponibles.</div>');
            return;
        }

        $('#binders-container').empty();
        if (filterId && binders && binders.length > 0) {
            $('<div class="focus-mode-exception" style="margin-bottom: 30px; text-align: center;"><button class="btn btn-primary" onclick="clearShareFilters()"><i class="fas fa-th-list"></i> Ver Todos los Binders</button></div>').appendTo('#binders-container');
        }
        await Promise.all(binders.map(binder => renderBinder(binder)));
    } catch (e) {
        console.error("Error in loadPublicBinders:", e);
        $('#binders-container').html('<div class="error">Error al cargar los Binders.</div>');
    } finally {
        resolve();
    }
    });
}

function loadPublicAlbums(userId) {
    return new Promise(async (resolve) => {
    if (!userId) { resolve(); return; }

    const params = new URLSearchParams(window.location.search);
    const filterId = params.get('albumId');

    try {
        let query = _supabase
            .from('albums')
            .select('*')
            .eq('user_id', userId)
            .order('position', { ascending: true })
            .order('id', { ascending: true });

        if (filterId) {
            query = query.eq('id', filterId);
        }

        let { data: albums, error } = await query;

        // Fallback if query failed (might be schema mismatch)
        if (error) {
            console.warn("Error al cargar álbumes, intentando consulta básica.");
            const retry = await _supabase
                .from('albums')
                .select('*')
                .eq('user_id', userId)
                .order('position', { ascending: true })
                .order('id', { ascending: true });
            albums = retry.data;
            error = retry.error;
        }

        if (albums) {
            // Filtrar en JS para tratar null como público (true)
            // Solo ocultamos si is_public es explícitamente false
            albums = albums.filter(a => a.is_public !== false);

            // Respetar el límite de álbumes asignado al usuario en tiempo real
            const { data: userConfig } = await _supabase.from('usuarios').select('max_albums').eq('id', userId).maybeSingle();
            const maxAllowed = userConfig && userConfig.max_albums ? userConfig.max_albums : 5;
            if (albums.length > maxAllowed) {
                albums = albums.slice(0, maxAllowed);
            }

            window.currentAlbums = albums;
        }

        if (error) {
            $('#albums-container').html('<div class="error">Error al cargar álbumes.</div>');
            return;
        }

        if (albums.length === 0) {
            $('#albums-container').html('<div class="empty">No hay álbumes disponibles.</div>');
            return;
        }

        $('#albums-container').empty();
        if (filterId && albums && albums.length > 0) {
            $('<div class="focus-mode-exception" style="margin-bottom: 30px; text-align: center;"><button class="btn btn-primary" onclick="clearShareFilters()"><i class="fas fa-th-list"></i> Ver Toda la Colección</button></div>').appendTo('#albums-container');
        }
        await Promise.all(albums.map(album => renderAlbum(album)));
    } catch (e) {
        console.error("Error in loadPublicAlbums:", e);
        $('#albums-container').html('<div class="error">Error al cargar la colección.</div>');
    } finally {
        resolve();
    }
    });
}

window.allPublicDecks = [];
window.deckObserver = null;

function setupDeckObserver() {
    if (!window.deckObserver) {
        window.deckObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const deckId = $(entry.target).data('deck-id');
                    renderDeckCards(deckId);
                    window.deckObserver.unobserve(entry.target);
                }
            });
        }, {
            rootMargin: '300px 0px', // Cargar con antelación
            threshold: 0.01
        });
    }
}

function populateDeckSlide($slide, card) {
    if ($slide.hasClass('is-populated')) return;

    const imgSrc = window.optimizeMediaUrl ? window.optimizeMediaUrl(card.image_url, 500, 500) : card.image_url;
    const isMissing = card.obtained === false || card.obtained === 'false';

    $slide.html(`
        <img src="${imgSrc}" alt="${card.name || 'Carta'}" loading="lazy" decoding="async" />
        ${isMissing ? '<div class="event-type-badge" style="background: #ff4757; color: #fff; bottom: 5px; top: auto;">FALTANTE</div>' : ''}
        <div class="zoom-btn"><i class="fas fa-search-plus"></i></div>
    `);

    // Re-bind click handler for the newly rendered zoom button
    $slide.find('.zoom-btn').on('click', function(e) {
        e.stopPropagation();
        openCardModal($(this).closest('.card-slot'));
    });

    // Foil is disabled in deck slides to avoid performance issues (only activated inside the card modal)
    $slide.addClass('is-populated');
}

function loadDeckBatch(swiper, deck, targetIndex, bufferSize = 5) {
    if (!deck || !deck.deck_cards || !swiper) return;

    // Cargar también cartas anteriores por si el usuario retrocede
    const start = Math.max(0, targetIndex - 2);
    const end = Math.min(deck.deck_cards.length, targetIndex + bufferSize);

    for (let i = start; i < end; i++) {
        const card = deck.deck_cards[i];
        const $slide = $(swiper.slides[i]);
        if (card && $slide.length) {
            populateDeckSlide($slide, card);
        }
    }
}

function renderDeckCards(deckId) {
    const deck = (window.allPublicDecks || []).find(d => d.id == deckId);
    if (!deck || deck.isRendered) return;

    const $deckItem = $(`#deck-item-${deckId}`);
    const $wrapper = $deckItem.find('.swiper-wrapper');
    const swiperClass = `deck-swiper-${deckId}`;

    if (deck.deck_cards) {
        deck.deck_cards.sort((a, b) => (a.position || 0) - (b.position || 0));
    }

    // Render shells only to improve initial performance
    const cardsHtml = (deck.deck_cards || []).map(card => `
        <div class="swiper-slide card-slot"
             data-name="${card.name || ''}"
             data-rarity="${card.rarity || ''}"
             data-holo="${card.holo_effect || ''}"
             data-mask="${card.custom_mask_url || ''}"
             data-expansion="${card.expansion || ''}"
             data-condition="${card.condition || ''}"
             data-quantity="${card.quantity || '1'}"
             data-price="${card.price || ''}"
             data-obtained="${card.obtained === false || card.obtained === 'false' ? 'false' : 'true'}"
             data-show-foil="${card.show_foil_in_list || false}"
             data-full-img="${card.image_url}">
             <div class="loading-cards" style="padding: 100px 0; color: #666; font-style: italic; text-align: center; width: 100%;">
                <i class="fas fa-spinner fa-spin"></i>
             </div>
        </div>
    `).join('');

    $wrapper.html(cardsHtml);

    // Initialize Swiper for this specific deck with progressive loading
    const swiper = new Swiper(`.${swiperClass}`, {
        effect: "cards",
        grabCursor: true,
        perSlideOffset: 8,
        perSlideRotate: 2,
        rotate: true,
        slideShadows: true,
        watchSlidesProgress: true,
        preventClicksPropagation: false,
        observer: true,
        observeParents: true,
        updateOnWindowResize: true,
        on: {
            init: function() {
                // Initial batch: first 3 cards
                loadDeckBatch(this, deck, 0, 3);
            },
            slideChange: function() {
                // Load next 5 cards from current index
                loadDeckBatch(this, deck, this.activeIndex, 5);
            },
            click: function(s, e) {
                if (!isDragging) {
                    const $slot = $(e.target).closest('.card-slot');
                    if ($slot.length) {
                        if (s.clickedIndex !== s.activeIndex) return;
                        openCardModal($slot);
                    }
                }
            }
        }
    });

    // Final force update to ensure first cards are visible
    setTimeout(() => {
        swiper.update();
    }, 100);

    deck.isRendered = true;
    console.log(`Deck ${deckId} rendered with progressive loading via observer.`);
}

function renderDeckShell(deck) {
    const swiperClass = `deck-swiper-${deck.id}`;

    // Calculate Total Sum
    const totalSum = (deck.deck_cards || []).reduce((sum, card) => {
        const priceStr = card.price || '0';
        const price = parseFloat(priceStr.replace(/[^0-9.]/g, '')) || 0;
        const qty = parseInt(card.quantity) || 1;
        return sum + (price * qty);
    }, 0);

    const hasSpecialPrice = deck.use_special_price && deck.special_price;
    const priceDisplay = hasSpecialPrice
        ? `<div class="deck-price-container">
            <span class="price-total price-strikethrough">$${totalSum.toFixed(2)}</span>
            <span class="price-special">${deck.special_price}</span>
           </div>`
        : `<div class="deck-price-container">
            <span class="price-total">$${totalSum.toFixed(2)}</span>
           </div>`;

    const $deckItem = $(`
        <div class="deck-public-item" id="deck-item-${deck.id}" data-deck-id="${deck.id}">
            <div class="deck-header-info">
                <h3 style="margin-bottom: 5px;">${deck.name}</h3>
                ${priceDisplay}
            </div>
            <button class="btn-share-item btn-share-floating" onclick="openShareModal('${deck.name.replace(/'/g, "\\'")}', 'decks', '${deck.id}')" title="Compartir Deck">
                <i class="fas fa-share-alt"></i>
            </button>

            <div class="container deck-carousel-container">
                <div class="swiper swiperyg ${swiperClass}">
                    <div class="swiper-wrapper">
                        <!-- Cards will be lazy-rendered here -->
                        <div class="loading-cards" style="padding: 100px 0; color: #666; font-style: italic;">
                            <i class="fas fa-spinner fa-spin"></i> Cargando cartas...
                        </div>
                    </div>
                </div>
            </div>

            <div class="deck-toggle-container">
                <button class="btn btn-sm btn-toggle-deck-view" data-deck-id="${deck.id}" title="Ver Lista">
                    <i class="fas fa-th"></i> Modo Lista
                </button>
                <button class="btn btn-sm btn-try-deck-inline" data-deck-id="${deck.id}" title="Probar Deck">
                    <i class="fas fa-play"></i> Probar Deck
                </button>
            </div>
        </div>
    `);

    $('#decks-container').append($deckItem);

    // Observe this shell
    if (window.deckObserver) {
        window.deckObserver.observe($deckItem[0]);
    }
}

function loadPublicDecks() {
    return new Promise(async (resolve) => {
        const identifier = window.currentStoreIdentifier;
        if (!identifier) { resolve(); return; }

        const params = new URLSearchParams(window.location.search);
        const filterId = params.get('deckId');

        try {
            let user;
            if (window.currentStoreId) {
                user = { id: window.currentStoreId };
            } else {
                user = await resolveUser(identifier);
                if (user) window.currentStoreId = user.id;
            }

            if (!user) { resolve(); return; }

            // Fetch metadata for all decks (to build menu)
            // Including counts by section requires cards or a separate query.
            // Fetching all cards for all decks might be what caused performance issues.
            // Let's fetch only metadata first, then maybe cards for counts if not too many.

            let deckQuery = _supabase
                .from('decks')
                .select(`
                    *,
                    deck_cards (section)
                `)
                .eq('user_id', user.id)
                .order('position', { ascending: true })
                .order('id', { ascending: true });

            let { data: decks, error } = await deckQuery;

            if (error) {
                console.warn("Error loading decks metadata:", error);
                const retry = await _supabase.from('decks').select('*, deck_cards(section)').eq('user_id', user.id).order('position', { ascending: true }).order('id', { ascending: true });
                decks = retry.data;
                error = retry.error;
            }

            if (decks) {
                decks = decks.filter(d => d.is_public !== false);
                window.allPublicDecks = decks;
            }

            if (error || !decks) {
                $('#deck-menu-container').html('<div class="error">No se pudieron cargar los decks.</div>');
                return;
            }

            if (decks.length === 0) {
                $('#deck-menu-container').html('<div class="empty">Esta tienda aún no tiene decks públicos.</div>');
                return;
            }

            // Decide what to show
            if (filterId) {
                const selectedDeck = decks.find(d => d.id == filterId);
                if (selectedDeck) {
                    await selectDeck(filterId, true); // skipPush=true because URL already has the ID
                } else {
                    renderDeckMenuUI(decks);
                }
            } else {
                renderDeckMenuUI(decks);
            }

        } catch (e) {
            console.error("Error in loadPublicDecks:", e);
        } finally {
            resolve();
        }
    });
}

function renderDeckMenuUI(decks) {
    const $container = $('#deck-menu-container');
    $container.empty().show();
    $('#selected-deck-view').hide();
    $('#decks-container').empty();

    decks.forEach(deck => {
        const cards = deck.deck_cards || [];
        const mainCount = cards.filter(c => !c.section || c.section === 'Main').length;
        const extraCount = cards.filter(c => c.section === 'Extra').length;
        const sideCount = cards.filter(c => c.section === 'Side').length;

        const $item = $(`
            <div class="deck-menu-item" onclick="window.selectDeck('${deck.id}')">
                <h3>${deck.name}</h3>
                <div class="deck-menu-stats">
                    <span>Main: ${mainCount}</span>
                    <span>Extra: ${extraCount}</span>
                    <span>Side: ${sideCount}</span>
                </div>
            </div>
        `);
        $container.append($item);
    });
}

async function selectDeck(deckId, skipPush = false) {
    const deck = (window.allPublicDecks || []).find(d => d.id == deckId);
    if (!deck) return;

    // Show Probar Deck button
    $('#btn-try-deck').show().off('click').on('click', function(e) {
        e.preventDefault();
        e.stopPropagation();

        // Auto-detect mobile vs desktop
        const isMobile = window.innerWidth <= 768 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

        if (isMobile) {
            window.location.href = `configDuelMobile.html?deckId=${deckId}`;
        } else {
            window.location.href = `configDuel.html?deckId=${deckId}`;
        }
    });

    // Show loading for the specific deck
    $('#decks-container').html('<div class="loading"><i class="fas fa-spinner fa-spin"></i> Cargando deck...</div>');
    $('#deck-menu-container').hide();
    $('#selected-deck-view').show();

    // Update URL without full reload
    if (!skipPush) {
        const url = new URL(window.location);
        url.searchParams.set('deckId', deckId);
        window.history.pushState({ deckId }, '', url);
    }

    // Update Title Area
    // Calculate Total Sum (duplicated logic from renderDeckShell for consistency)
    // We need the full cards to calculate price, but metadata only has sections
    // So we fetch full cards for this specific deck now
    try {
        const { data: cards, error } = await _supabase
            .from('deck_cards')
            .select('*')
            .eq('deck_id', deckId)
            .order('position', { ascending: true });

        if (error) throw error;
        deck.deck_cards = cards;
        // renderDeckCards sale temprano si isRendered: al reabrir el mismo deck
        // hay que permitir que vuelva a pintar las cartas.
        deck.isRendered = false;

        const totalSum = (cards || []).reduce((sum, card) => {
            const priceStr = card.price || '0';
            const price = parseFloat(priceStr.replace(/[^0-9.]/g, '')) || 0;
            const qty = parseInt(card.quantity) || 1;
            return sum + (price * qty);
        }, 0);

        const hasSpecialPrice = deck.use_special_price && deck.special_price;
        const priceHtml = hasSpecialPrice
            ? `<div class="deck-price-container" style="align-items: flex-end; margin-bottom: 0;">
                <span class="price-total price-strikethrough" style="font-size: 0.8rem;">$${totalSum.toFixed(2)}</span>
                <span class="price-special" style="font-size: 1.2rem;">${deck.special_price}</span>
               </div>`
            : `<div class="deck-price-container" style="align-items: flex-end; margin-bottom: 0;">
                <span class="price-total" style="font-size: 1.2rem;">$${totalSum.toFixed(2)}</span>
               </div>`;

        $('#selected-deck-title-area').html(`
            <h2 style="margin: 0; font-size: 1.4rem; color: var(--primary-color);">${deck.name}</h2>
            ${priceHtml}
        `);

        // Render the deck
        $('#decks-container').empty();
        setupDeckObserver();
        renderDeckShell(deck);

        // Force immediate render since it's only one deck
        renderDeckCards(deckId);

    } catch (e) {
        console.error("Error loading selected deck cards:", e);
        $('#decks-container').html('<div class="error">Error al cargar las cartas del deck.</div>');
    }
}

window.selectDeck = selectDeck;

window.showDeckMenu = function() {
    const url = new URL(window.location);
    url.searchParams.delete('deckId');
    window.history.pushState({}, '', url);

    $('#btn-try-deck').hide();

    $('#selected-deck-view').hide();
    $('#deck-menu-container').show();
    $('#decks-container').empty();

    // Refresh menu if we have cached decks
    if (window.allPublicDecks && window.allPublicDecks.length > 0) {
        renderDeckMenuUI(window.allPublicDecks);
    } else {
        loadPublicDecks();
    }
};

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

async function checkSession() {
    const { data: { session } } = await _supabase.auth.getSession();
    if (session) {
        window.currentUserId = session.user.id;
        const { data: user } = await _supabase
            .from('usuarios')
            .select('id, username, store_name, store_logo, is_store, role, whatsapp_link, messenger_link, auction_reset_date, monthly_created_count, monthly_bid_count')
            .eq('id', session.user.id)
            .single();

        try {
            if (user) {
                localStorage.setItem('tcg_session', JSON.stringify(user));
                window.currentUser = user;
                if (user.is_store) {
                    $('#dropdown-user-logo').show().attr('src', (window.storeLogoUrl?window.storeLogoUrl(user.store_logo):user.store_logo) || 'https://midominio.com/placeholder-logo.png');
                    $('#dropdown-user-name').text(user.store_name || user.username);
                    $('#dropdown-user-role').hide();
                } else {
                    $('#dropdown-user-logo').hide();
                    $('#dropdown-user-name').text(user.username);
                    $('#dropdown-user-role').hide();
                }
            }
        } catch (e) {
            console.error("Error parsing session:", e);
        }
    } else {
        $('#dropdown-user-logo').hide();
        $('#dropdown-user-name').text('Invitado');
        $('#dropdown-user-role').text('Invitado').show();
    }
}

async function loadPublicSpirits() {
    // El usuario no quiere pantalla de carga completa (loading screen) aquí
    $('#public-spirits-grid').html('<div class="loading">Cargando interfaz...</div>');

    const { data: spirits, error } = await _supabase
        .from('spirits')
        .select('*')
        .order('name', { ascending: true });

    if (error || !spirits) {
        $('#public-spirits-grid').html('<div class="error">Error al cargar compañeros.</div>');
        return;
    }

    // Filtrar solo públicos
    const visibleSpirits = spirits.filter(s => s.is_public !== false);

    const selectedId = window.currentSpirit ? window.currentSpirit.id : null;

    if (visibleSpirits.length === 0) {
        $('#public-spirits-grid').html('<div class="empty">No hay compañeros disponibles.</div>');
        return;
    }

    const $grid = $('#public-spirits-grid');
    $grid.empty();

    window.dispatchEvent(new CustomEvent('hide-loading'));

    visibleSpirits.forEach(spirit => {
        const isSelected = spirit.id == selectedId;

        const $card = $(`
            <div class="spirit-card ${isSelected ? 'selected' : ''}"
                 data-id="${spirit.id}"
                 data-gltf="${spirit.gltf_url}"
                 data-name="${spirit.name}"
                 data-poster="${spirit.poster_url || ''}">
                <div class="badge-selected">Actual</div>
                <img class="spirit-poster" src="${window.optImg(spirit.poster_url || spirit.texture_url || '', 300)}" alt="${spirit.name}" loading="lazy">
                <h3>${spirit.name}</h3>
                <div class="zoom-btn" style="display: flex;"><i class="fas fa-search-plus"></i></div>
            </div>
        `);

        $grid.append($card);
    });
}

function getAlbumSize($albumContainer) {
    const isMobile = window.innerWidth <= 640;
    let width = 540;
    let height = 378;

    if (isMobile) {
        // En móvil usamos el ancho del contenedor con un pequeño margen
        const containerWidth = $albumContainer.width() || $(window).width();
        const availableWidth = Math.min(600, containerWidth - 20);
        width = availableWidth;
        height = Math.floor(width * (420 / 600));
    }
    return { width, height };
}

function loadPageImages($album, page) {
    // turn.js standard class is .p[number], and we also use data-page-num
    const $page = $album.find(`.page[data-page-num="${page}"], .p${page}`);
    if (!$page.length) return;

    $page.find('img[data-src]').each(function() {
        const $img = $(this);
        const src = $img.attr('data-src');
        if (src) {
            $img.attr('decoding', 'async');
            $img.attr('src', src);
            $img.removeAttr('data-src');
        }
    });
}

function renderBinder(binder) {
    return new Promise(async (resolve) => {
    let extraImagesGalleryHtml = '';
    if (binder.extra_images && Array.isArray(binder.extra_images) && binder.extra_images.length > 0) {
        extraImagesGalleryHtml = `
            <div class="album-extra-gallery" style="margin-top: 20px; padding: 15px; background: rgba(0,0,0,0.25); border-radius: 12px; border: 1px solid rgba(255,255,255,0.08); width: 100%; box-sizing: border-box;">
                <div style="font-size: 0.85rem; font-weight: 800; color: var(--primary-color); margin-bottom: 10px; display: flex; align-items: center; gap: 8px;">
                    <i class="fas fa-images"></i> Imágenes Adicionales
                </div>
                <div style="display: flex; gap: 10px; overflow-x: auto; padding-bottom: 8px; -webkit-overflow-scrolling: touch; scrollbar-width: none;">
                    ${binder.extra_images.map(imgUrl => `
                        <div class="album-extra-thumb" style="flex: 0 0 90px; height: 120px; border-radius: 8px; overflow: hidden; border: 1px solid rgba(255,255,255,0.15); cursor: pointer; background: #000;">
                            <img src="${imgUrl}" style="width: 100%; height: 100%; object-fit: cover; transition: transform 0.2s;" onmouseenter="this.style.transform='scale(1.05)'" onmouseleave="this.style.transform='scale(1)'" onclick="openAlbumExtraImageModal('${imgUrl.replace(/'/g, "\\'")}')">
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    const $binderContainer = $(`
        <div class="public-album-item" id="binder-container-${binder.id}">
            <div class="public-album-header">
                <div class="public-album-header-content" style="flex-wrap: wrap; gap: 10px; justify-content: space-between;">
                    <span class="public-album-title-top">
                        <i class="fas fa-book"></i> ${binder.title}
                    </span>
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <button class="btn-share-item btn-share-top" onclick="openShareModal('${binder.title.replace(/'/g, "\\'")}', 'binders', '${binder.id}')" title="Compartir Binder">
                            <i class="fas fa-share-alt"></i>
                        </button>
                    </div>
                </div>
            </div>
            <div class="album-wrapper">
                <div id="binder-${binder.id}" class="album"></div>
            </div>
            ${extraImagesGalleryHtml}
            <div class="public-album-footer-title" style="text-align: center; margin-top: 15px; font-size: 1.5rem; font-weight: 800; color: var(--primary-color); text-transform: uppercase; letter-spacing: 1px; display: flex; justify-content: center; align-items: center; gap: 15px; flex-wrap: wrap;">
                <span>${binder.title}</span>
                <button class="btn-share-item btn-share-bottom" onclick="openShareModal('${binder.title.replace(/'/g, "\\'")}', 'binders', '${binder.id}')" title="Compartir Binder">
                    <i class="fas fa-share-alt"></i>
                </button>
            </div>
        </div>
    `);

    const $binderDiv = $binderContainer.find('.album');
    $('#binders-container').append($binderContainer);

    let { data: pages } = await _supabase
        .from('binder_pages')
        .select('*')
        .eq('binder_id', binder.id)
        .order('page_index', { ascending: true });

    if (!pages) pages = [];

    const coverImg = binder.cover_image_url;
    const coverColor = binder.cover_color || 'transparent';
    const coverStyle = 'style-cosmic';
    let pageCount = 1;

    if (coverImg) {
        $binderDiv.append(`<div class="page album-page cover-page" data-page-num="${pageCount}"><img src="${coverImg}"></div>`);
    } else {
        $binderDiv.append(`
            <div class="page album-page cover-page" data-page-num="${pageCount}">
                ${getCoverHtml(coverStyle, binder.title, coverColor)}
            </div>
        `);
    }

    let grandTotalBinder = 0;

    const pageIds = pages.map(p => p.id);
    let allSlots = [];
    if (pageIds.length > 0) {
        const { data: slotsData, error: slotsErr } = await _supabase
            .from('binder_card_slots')
            .select('*')
            .in('page_id', pageIds)
            .order('slot_index', { ascending: true });
        if (slotsErr) {
            console.warn("Error al cargar binder_card_slots:", slotsErr);
        }
        allSlots = slotsData || [];
    }

    for (const page of pages) {
        pageCount++;
        const $pageDiv = $(`<div class="page album-page" data-page-num="${pageCount}"></div>`);
        const gridLayout = binder.grid_layout || '3x3';
        const $grid = $(`<div class="grid-container grid-layout-${gridLayout}"></div>`);

        const slots = allSlots.filter(s => s.page_id === page.id);

        let numSlots = 9;
        if (gridLayout === '4x3') numSlots = 12;
        else if (gridLayout === '4x4') numSlots = 16;
        else if (gridLayout === '2x2') numSlots = 4;
        else if (gridLayout === '1x1') numSlots = 1;

        let pageTotal = 0;

        for (let i = 0; i < numSlots; i++) {
            const slotData = slots ? slots.find(s => s.slot_index === i) : null;
            const $slot = $('<div class="card-slot"></div>');

            if (slotData) {
                const cardPriceVal = parseFloat(slotData.price) || 0;
                pageTotal += cardPriceVal;
                grandTotalBinder += cardPriceVal;

                $slot.attr({
                    'data-id': slotData.id || '',
                    'data-full-img': slotData.image_url || '',
                    'data-name': slotData.name || '',
                    'data-page': pageCount,
                    'data-rarity': slotData.rarity || '',
                    'data-holo': slotData.holo_effect || '',
                    'data-mask': slotData.custom_mask_url || '',
                    'data-expansion': slotData.expansion || '',
                    'data-condition': slotData.condition || '',
                    'data-quantity': (slotData.quantity !== undefined && slotData.quantity !== null && slotData.quantity !== '') ? slotData.quantity : '1',
                    'data-price': slotData.price || '',
                    'data-language': slotData.language || '',
                    'data-edition': slotData.edition || '',
                    'data-description': slotData.description || '',
                    'data-extra-images': JSON.stringify(slotData.extra_images || [])
                });

                if (slotData.image_url) {
                    const cardAlt = slotData.name || 'Carta';
                    $slot.append(`<img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" data-src="${optImg(slotData.image_url, 400)}" class="tcg-card" alt="${cardAlt}" decoding="async">`);

                    if (slotData.price) {
                        $slot.append(`<div style="position: absolute; top: 3px; right: 3px; background: rgba(0, 255, 136, 0.9); color: #000; font-weight: 900; font-size: 10px; padding: 2px 5px; border-radius: 4px; box-shadow: 0 2px 4px rgba(0,0,0,0.5); z-index: 5;">$${slotData.price}</div>`);
                    }

                    const $zoomBtn = $('<div class="zoom-btn"><i class="fas fa-search-plus"></i></div>');
                    $zoomBtn.on('click', function(e) {
                        e.stopPropagation();
                        openCardModal($(this).closest('.card-slot'));
                    });
                    $slot.append($zoomBtn);

                    if (slotData.holo_effect && typeof window.applyFoilToElement === 'function') {
                        window.applyFoilToElement($slot, slotData.holo_effect, slotData.custom_mask_url);
                    }
                }
            }
            $grid.append($slot);
        }

        $pageDiv.append($grid).appendTo($binderDiv);
    }

    if (pages.length % 2 !== 0) {
        pageCount++;
        $binderDiv.append(`<div class="page album-page" data-page-num="${pageCount}"></div>`);
    }

    pageCount++;
    const backImg = binder.back_image_url;
    const backColor = binder.back_color || 'transparent';

    if (backImg) {
        $binderDiv.append(`<div class="page album-page cover-page" data-page-num="${pageCount}"><img src="${backImg}"></div>`);
    } else {
        $binderDiv.append(`
            <div class="page album-page cover-page" data-page-num="${pageCount}">
                <div class="textured-cover ${coverStyle}" style="background-color: ${backColor}"></div>
            </div>
        `);
    }

    let turnInitialized = false;

    const initTurn = () => {
        if (turnInitialized) return;
        turnInitialized = true;

        const isMobile = window.innerWidth <= 640;
        const { width, height } = getAlbumSize($binderContainer);

        $binderDiv.turn({
            width: width,
            height: height,
            autoCenter: false,
            noCenter: true,
            gradients: false,
            shadows: false,
            acceleration: true,
            display: 'double',
            elevation: 0,
            duration: 800,
            cornerSize: isMobile ? 50 : 100,
            when: {
                turning: function(e, page) {
                    $(this).addClass('is-turning');
                    loadPageImages($(this), page);
                    loadPageImages($(this), page + 1);
                    loadPageImages($(this), page + 2);
                    loadPageImages($(this), page + 3);
                },
                turned: function() {
                    $(this).removeClass('is-turning');
                }
            }
        });
        resolve();
    };

    // Pre-load first 4 pages
    loadPageImages($binderDiv, 1);
    loadPageImages($binderDiv, 2);
    loadPageImages($binderDiv, 3);
    loadPageImages($binderDiv, 4);

    const $initialImages = $binderDiv.find('img').filter(function() {
        return $(this).attr('src') && !$(this).attr('src').startsWith('data:image');
    });

    let loadedCount = 0;
    if ($initialImages.length === 0) setTimeout(initTurn, 150);
    else {
        $initialImages.on('load error', function() {
            loadedCount++;
            if (loadedCount >= $initialImages.length) setTimeout(initTurn, 200);
        });
        // Safety timeout
        setTimeout(initTurn, 3000);
    }

    // Si ya hay una búsqueda activa al terminar de cargar el binder, aplicarla
    const currentQuery = $('#search-input').val().trim();
    if (currentQuery) {
        setTimeout(() => { filterContent(currentQuery); }, 2000);
    }
    });
}

function renderAlbum(album) {
    return new Promise(async (resolve) => {
    let extraImagesGalleryHtml = '';
    if (album.extra_images && Array.isArray(album.extra_images) && album.extra_images.length > 0) {
        extraImagesGalleryHtml = `
            <div class="album-extra-gallery" style="margin-top: 20px; padding: 15px; background: rgba(0,0,0,0.25); border-radius: 12px; border: 1px solid rgba(255,255,255,0.08); width: 100%; box-sizing: border-box;">
                <div style="font-size: 0.85rem; font-weight: 800; color: var(--primary-color); margin-bottom: 10px; display: flex; align-items: center; gap: 8px;">
                    <i class="fas fa-images"></i> Imágenes Adicionales
                </div>
                <div style="display: flex; gap: 10px; overflow-x: auto; padding-bottom: 8px; -webkit-overflow-scrolling: touch; scrollbar-width: none;">
                    ${album.extra_images.map(imgUrl => `
                        <div class="album-extra-thumb" style="flex: 0 0 90px; height: 120px; border-radius: 8px; overflow: hidden; border: 1px solid rgba(255,255,255,0.15); cursor: pointer; background: #000;">
                            <img src="${imgUrl}" style="width: 100%; height: 100%; object-fit: cover; transition: transform 0.2s;" onmouseenter="this.style.transform='scale(1.05)'" onmouseleave="this.style.transform='scale(1)'" onclick="openAlbumExtraImageModal('${imgUrl.replace(/'/g, "\\'")}')">
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    const $albumContainer = $(`
        <div class="public-album-item" id="album-container-${album.id}">
            <div class="public-album-header">
                <div class="public-album-header-content">
                    <span class="public-album-title-top">
                        <i class="fas fa-book-open"></i> ${album.title}
                    </span>
                    <button class="btn-share-item btn-share-top" onclick="openShareModal('${album.title.replace(/'/g, "\\'")}', 'albums', '${album.id}')" title="Compartir Álbum">
                        <i class="fas fa-share-alt"></i>
                    </button>
                </div>
            </div>
            <div class="album-wrapper">
                <div id="album-${album.id}" class="album"></div>
            </div>
            ${extraImagesGalleryHtml}
            <div class="public-album-footer-title" style="text-align: center; margin-top: 15px; font-size: 1.5rem; font-weight: 800; color: var(--primary-color); text-transform: uppercase; letter-spacing: 1px;">
                <span>${album.title}</span>
                <button class="btn-share-item btn-share-bottom" onclick="openShareModal('${album.title.replace(/'/g, "\\'")}', 'albums', '${album.id}')" title="Compartir Álbum">
                    <i class="fas fa-share-alt"></i>
                </button>
            </div>
        </div>
    `);

    const $albumDiv = $albumContainer.find('.album');
    $('#albums-container').append($albumContainer);

    let { data: pages } = await _supabase
        .from('pages')
        .select('*')
        .eq('album_id', album.id)
        .order('page_index', { ascending: true });

    if (!pages) pages = [];

    const coverImg = album.cover_image_url;
    const coverColor = album.cover_color || 'transparent';
    const coverStyle = 'style-cosmic';
    let pageCount = 1;

    if (coverImg) {
        $albumDiv.append(`<div class="page album-page cover-page" data-page-num="${pageCount}"><img src="${coverImg}"></div>`);
    } else {
        $albumDiv.append(`
            <div class="page album-page cover-page" data-page-num="${pageCount}">
                ${getCoverHtml(coverStyle, album.title, coverColor)}
            </div>
        `);
    }

    for (const page of pages) {
        pageCount++;
        const $pageDiv = $(`<div class="page album-page" data-page-num="${pageCount}"></div>`);
        const gridLayout = album.grid_layout || '3x3';
        const $grid = $(`<div class="grid-container grid-layout-${gridLayout}"></div>`);

        const { data: slots } = await _supabase
            .from('card_slots')
            .select('*')
            .eq('page_id', page.id)
            .order('slot_index', { ascending: true });

        let numSlots = 9;
        if (gridLayout === '4x3') numSlots = 12;
        else if (gridLayout === '4x4') numSlots = 16;
        else if (gridLayout === '2x2') numSlots = 4;
        else if (gridLayout === '1x1') numSlots = 1;

        for (let i = 0; i < numSlots; i++) {
            const slotData = slots ? slots.find(s => s.slot_index === i) : null;
            const $slot = $('<div class="card-slot"></div>');

            if (slotData) {
                // El nombre de la carta se almacena como atributo data-name para búsquedas (invisible en UI)
                // data-page almacena el número de página para navegación directa
                $slot.attr({
                    'data-id': slotData.id || '',
                    'data-full-img': slotData.image_url || '',
                    'data-name': slotData.name || '',
                    'data-page': pageCount,
                    'data-rarity': slotData.rarity || '',
                    'data-holo': slotData.holo_effect || '',
                    'data-mask': slotData.custom_mask_url || '',
                    'data-expansion': slotData.expansion || '',
                    'data-condition': slotData.condition || '',
                    'data-quantity': slotData.quantity || '',
                    'data-price': slotData.price || '',
                    'data-language': slotData.language || '',
                    'data-edition': slotData.edition || '',
                    'data-description': slotData.description || '',
                    'data-extra-images': JSON.stringify(slotData.extra_images || [])
                });
                if (slotData.image_url) {
                    const cardAlt = slotData.name || 'Carta';
                    $slot.append(`<img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" data-src="${optImg(slotData.image_url, 400)}" class="tcg-card" alt="${cardAlt}" decoding="async">`);
                    const $zoomBtn = $('<div class="zoom-btn"><i class="fas fa-search-plus"></i></div>');

                    // Prioridad para móvil: el listener global captura el touchstart.
                    // Aquí manejamos el clic final para abrir el modal.
                    $zoomBtn.on('click', function(e) {
                        e.stopPropagation();
                        openCardModal($(this).closest('.card-slot'));
                    });

                    $slot.append($zoomBtn);

                    // Apply foil if enabled via L: prefix
                    if (slotData.holo_effect && slotData.holo_effect.startsWith('L:')) {
                        if (typeof applyFoilToElement === 'function') {
                            applyFoilToElement($slot, slotData.holo_effect, slotData.custom_mask_url);
                        }
                    }
                }
            }
            $grid.append($slot);
        }

        $pageDiv.append($grid).appendTo($albumDiv);
    }

    // Asegurarnos de que el álbum siempre termine con una contraportada independiente.
    // Para que la contraportada quede al final (lado izquierdo en double-page),
    // el total de páginas debe ser par.
    // Total = 1 (portada) + pages.length (internas) + [1 si hay relleno] + 1 (contraportada).
    // Si (1 + pages.length + 1) es impar (es decir, pages.length es impar), añadimos relleno.
    if (pages.length % 2 !== 0) {
        pageCount++;
        $albumDiv.append(`<div class="page album-page" data-page-num="${pageCount}"></div>`);
    }

    // Añadir contraportada siempre
    pageCount++;
    const backImg = album.back_image_url;
    const backColor = album.back_color || 'transparent';

    if (backImg) {
        $albumDiv.append(`<div class="page album-page cover-page" data-page-num="${pageCount}"><img src="${backImg}"></div>`);
    } else {
        $albumDiv.append(`
            <div class="page album-page cover-page" data-page-num="${pageCount}">
                <div class="textured-cover ${coverStyle}" style="background-color: ${backColor}"></div>
            </div>
        `);
    }

    const $images = $albumDiv.find('img');
    let loadedCount = 0;
    let turnInitialized = false;

    const initTurn = () => {
        if (turnInitialized) return;
        turnInitialized = true;

        const isMobile = window.innerWidth <= 640;
        const { width, height } = getAlbumSize($albumContainer);

        $albumDiv.turn({
            width: width,
            height: height,
            autoCenter: false,
            noCenter: true,
            gradients: false,
            acceleration: true,
            display: 'double',
            elevation: 50,
            duration: 800, // Duración equilibrada para rapidez y suavidad
            cornerSize: isMobile ? 50 : 100, // Menor área en móvil para evitar tirones accidentales
            when: {
                start: function(event, pageObject, corner) {
                    if (!corner && !isManualPageTurn) {
                        event.preventDefault();
                        return;
                    }
                },
                turning: function(e, page) {
                    $(this).addClass('is-turning');
                    // Pre-load images for the current, next and following pages
                    loadPageImages($(this), page);
                    loadPageImages($(this), page + 1);
                    loadPageImages($(this), page + 2);
                    loadPageImages($(this), page + 3);
                },
                turned: function() {
                    $(this).removeClass('is-turning');
                }
            }
        });
        resolve();
    };

    // Pre-load first 4 pages
    loadPageImages($albumDiv, 1);
    loadPageImages($albumDiv, 2);
    loadPageImages($albumDiv, 3);
    loadPageImages($albumDiv, 4);

    const $initialImages = $albumDiv.find('img').filter(function() {
        return $(this).attr('src') && !$(this).attr('src').startsWith('data:image');
    });

    if ($initialImages.length === 0) setTimeout(initTurn, 150);
    else {
        $initialImages.on('load error', function() {
            loadedCount++;
            if (loadedCount >= $initialImages.length) setTimeout(initTurn, 200);
        });
        // Safety timeout
        setTimeout(initTurn, 3000);
    }

    // Si ya hay una búsqueda activa al terminar de cargar el álbum, aplicarla
    const currentQuery = $('#search-input').val().trim();
    if (currentQuery) {
        setTimeout(() => { filterContent(currentQuery); }, 2000);
    }
    });
}

window.allPublicSealedProducts = [];
window.publicSealedToolbarBound = false;

function bindPublicSealedToolbarEvents() {
    if (window.publicSealedToolbarBound) return;
    window.publicSealedToolbarBound = true;

    $(document).on('click', '#btn-toggle-public-sealed-filters', function() {
        const $drawer = $('#public-sealed-toolbar-drawer');
        if ($drawer.is(':visible')) {
            $drawer.slideUp(200);
        } else {
            $drawer.css('display', 'flex').hide().slideDown(200);
        }
    });

    $('#public-sealed-search').on('input', function() {
        renderPublicSealedGrid();
    });

    $('#public-sealed-filter-tcg, #public-sealed-filter-stock, #public-sealed-sort').on('change', function() {
        renderPublicSealedGrid();
    });
}

function openPublicSealedModal(product) {
    const stockCount = product.stock !== undefined ? parseInt(product.stock) : (parseInt(product.quantity) || 1);
    const isOutOfStock = stockCount <= 0 || product.status === 'Agotado';
    const statusLabel = product.status || (isOutOfStock ? 'Agotado' : 'Disponible');
    const tcgLabel = (product.tcg || 'Otro').toUpperCase();
    const discountVal = (product.discount || '').toString().trim();

    const stockValCount = !isNaN(parseInt(product.stock)) ? parseInt(product.stock) : (!isNaN(parseInt(product.quantity)) ? parseInt(product.quantity) : 99);
    const perPersonLimitVal = (product.per_person_limit !== undefined && product.per_person_limit !== null && parseInt(product.per_person_limit) > 0) ? parseInt(product.per_person_limit) : 999;
    const maxStockAvailable = Math.min(Math.max(0, stockValCount), perPersonLimitVal);

    const parseNum = (val) => {
        if (!val) return 0;
        const clean = val.toString().replace(/[^0-9.,]/g, '').replace(',', '.');
        return parseFloat(clean) || 0;
    };

    const origPriceNum = parseNum(product.price);
    let hasPromo = false;
    let promoPriceFormatted = '';
    let origPriceFormatted = origPriceNum > 0 ? `$${Math.round(origPriceNum).toLocaleString('es-MX')}` : (product.price ? (product.price.toString().startsWith('$') ? product.price : `$${product.price}`) : 'Consultar');
    let pctBadgeText = '';
    let savingsBadgeText = '';

    if (discountVal && origPriceNum > 0) {
        let effectivePromo = origPriceNum;
        if (discountVal.includes('%')) {
            const pct = parseNum(discountVal);
            effectivePromo = Math.max(0, origPriceNum - ((origPriceNum * pct) / 100));
            pctBadgeText = `-${Math.round(pct)}%`;
            const savedAmt = origPriceNum - effectivePromo;
            savingsBadgeText = `Ahorras $${Math.round(savedAmt).toLocaleString('es-MX')}`;
        } else {
            const discNum = parseNum(discountVal);
            if (discNum < origPriceNum && discNum > (origPriceNum * 0.3)) {
                effectivePromo = discNum;
            } else if (discNum < origPriceNum) {
                effectivePromo = origPriceNum - discNum;
            } else {
                effectivePromo = discNum;
            }
            const savedAmt = origPriceNum - effectivePromo;
            if (savedAmt > 0) {
                const pct = Math.round((savedAmt / origPriceNum) * 100);
                pctBadgeText = `-${pct}%`;
                savingsBadgeText = `Ahorras $${Math.round(savedAmt).toLocaleString('es-MX')}`;
            }
        }

        if (effectivePromo < origPriceNum) {
            hasPromo = true;
            promoPriceFormatted = `$${Math.round(effectivePromo).toLocaleString('es-MX')}`;
        }
    }

    // Determine theme for popup adaptivity
    const bodyTheme = document.body.className || 'theme-dark';
    const isLightTheme = bodyTheme.includes('theme-light') || $('body').hasClass('theme-light');

    const modalBg = isLightTheme ? '#ffffff' : '#0f172a';
    const textColor = isLightTheme ? '#0f172a' : '#f8fafc';
    const subtextColor = isLightTheme ? '#64748b' : '#94a3b8';
    const boxBg = isLightTheme ? '#f8fafc' : '#1e293b';
    const boxBorder = isLightTheme ? '#e2e8f0' : '#334155';

    Swal.fire({
        title: '',
        html: `
            <div class="amazon-modal-container" style="text-align: left; font-family: 'Montserrat', sans-serif; color: ${textColor}; padding: 5px;">
                <!-- MODAL HEADER BAR -->
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
                    <span style="font-size: 0.78rem; font-weight: 800; color: #2563eb; background: #eff6ff; border: 1px solid #bfdbfe; padding: 4px 12px; border-radius: 20px;">
                        <i class="fas fa-layer-group"></i> ${tcgLabel}
                    </span>
                    <div style="display: flex; align-items: center; gap: 8px; margin-right: 45px;">
                        <button type="button" class="btn-share-modal-sealed" style="background: ${boxBg}; border: 1px solid ${boxBorder}; color: ${subtextColor}; width: 36px; height: 36px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s;" title="Compartir">
                            <i class="fas fa-share-alt"></i>
                        </button>
                    </div>
                </div>

                <!-- MAIN SPLIT LAYOUT -->
                <div class="amazon-modal-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px; align-items: start;">
                    <!-- LEFT COLUMN: IMAGE PREVIEW -->
                    <div style="background: ${boxBg}; border: 1px solid ${boxBorder}; border-radius: 16px; padding: 20px; text-align: center; position: relative; display: flex; align-items: center; justify-content: center; min-height: 280px;">
                        ${isOutOfStock ? '<div class="sealed-soldout-overlay">AGOTADO</div>' : ''}
                        <img src="${window.optImg(product.image_url, 700) || 'https://via.placeholder.com/300x200?text=Sin+Imagen'}" style="max-width: 100%; max-height: 280px; object-fit: contain; filter: drop-shadow(0 10px 20px rgba(0,0,0,0.15)); transition: transform 0.3s;" alt="${product.name}">
                    </div>

                    <!-- RIGHT COLUMN: PRODUCT DETAILS & BUY BOX -->
                    <div style="display: flex; flex-direction: column; gap: 14px;">
                        <h2 style="font-size: 1.35rem; font-weight: 900; color: ${textColor}; margin: 0; line-height: 1.3;">${product.name}</h2>

                        <hr style="border: none; border-top: 1px solid ${boxBorder}; margin: 2px 0;">

                        <!-- PRICE BOX (AMAZON STYLE HERO) -->
                        <div style="background: ${isLightTheme ? '#f0fdf4' : 'rgba(16, 185, 129, 0.08)'}; border: 1px solid ${isLightTheme ? '#a7f3d0' : 'rgba(16, 185, 129, 0.25)'}; padding: 14px 18px; border-radius: 14px;">
                            ${hasPromo ? `
                                <div style="display: flex; align-items: baseline; gap: 10px; margin-bottom: 4px;">
                                    <span style="font-size: 1.3rem; font-weight: 900; color: #cc0c39;">${pctBadgeText}</span>
                                    <span style="font-size: 2.2rem; font-weight: 900; color: ${textColor};">${promoPriceFormatted}</span>
                                </div>
                                <div style="font-size: 0.85rem; color: ${subtextColor}; margin-bottom: 6px;">
                                    Precio de lista: <span style="text-decoration: line-through; font-weight: 700;">${origPriceFormatted}</span>
                                </div>
                                <div>
                                    <span style="font-size: 0.78rem; font-weight: 800; color: #065f46; background: #d1fae5; padding: 4px 10px; border-radius: 6px; border: 1px solid #a7f3d0; display: inline-flex; align-items: center; gap: 5px;">
                                        <i class="fas fa-tag"></i> ${savingsBadgeText}
                                    </span>
                                </div>
                            ` : `
                                <div style="font-size: 2.2rem; font-weight: 900; color: ${textColor};">${origPriceFormatted}</div>
                            `}
                        </div>

                        <!-- STOCK STATUS & LIMIT -->
                        <div style="font-size: 0.88rem; font-weight: 800;">
                            ${isOutOfStock ? `
                                <span style="color: #dc2626;"><i class="fas fa-times-circle"></i> No disponible actualmente</span>
                            ` : `
                                <span style="color: #16a34a;"><i class="fas fa-check-circle"></i> En Stock (${stockCount} disponibles) ${perPersonLimitVal < 999 ? `<span style="font-size: 0.8rem; color: ${subtextColor}; font-weight: 600;">• Máx. ${perPersonLimitVal}/persona</span>` : ''}</span>
                            `}
                        </div>

                        <!-- DESCRIPTION FIELD -->
                        ${product.description ? `
                            <div style="background: ${boxBg}; border: 1px solid ${boxBorder}; padding: 12px 14px; border-radius: 12px;">
                                <div style="font-size: 0.72rem; font-weight: 900; color: #0284c7; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">DESCRIPCIÓN DEL PRODUCTO</div>
                                <div style="font-size: 0.88rem; color: ${subtextColor}; line-height: 1.5; white-space: pre-wrap;">${product.description}</div>
                            </div>
                        ` : ''}

                        <!-- BUY BOX ACTION ROW (QUANTITY + AMAZON YELLOW BUY BUTTON) -->
                        <div style="margin-top: 6px; display: flex; align-items: center; gap: 10px;">
                            ${!isOutOfStock ? `
                                <div class="amazon-modal-qty-box" style="display: flex; align-items: center; background: ${boxBg}; border: 1px solid ${boxBorder}; border-radius: 10px; padding: 3px; gap: 3px;">
                                    <button type="button" class="btn-qty-minus-modal" style="width: 34px; height: 34px; border-radius: 8px; border: 1px solid ${boxBorder}; background: ${isLightTheme ? '#fff' : '#0f172a'}; color: ${textColor}; font-weight: 800; font-size: 1.1rem; cursor: pointer;">-</button>
                                    <input type="number" id="modal-sealed-qty-input" value="1" min="1" max="${maxStockAvailable}" readonly style="width: 36px; height: 34px; text-align: center; background: transparent; color: ${textColor}; border: none; font-size: 1rem; font-weight: 800; pointer-events: none;">
                                    <button type="button" class="btn-qty-plus-modal" style="width: 34px; height: 34px; border-radius: 8px; border: 1px solid ${boxBorder}; background: ${isLightTheme ? '#fff' : '#0f172a'}; color: ${textColor}; font-weight: 800; font-size: 1.1rem; cursor: pointer;">+</button>
                                </div>
                            ` : ''}
                            <button type="button" id="btn-modal-sealed-add-cart" class="${isOutOfStock ? 'disabled' : ''}" ${isOutOfStock ? 'disabled' : ''} style="flex: 1; height: 46px; border-radius: 10px; font-weight: 800; font-size: 0.95rem; background: ${isOutOfStock ? '#cbd5e1' : '#ffd814'}; color: #0f172a; border: 1px solid ${isOutOfStock ? '#cbd5e1' : '#fcd200'}; cursor: ${isOutOfStock ? 'not-allowed' : 'pointer'}; display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 3px 8px rgba(0,0,0,0.12);">
                                <i class="fas fa-shopping-cart"></i>
                                <span>${isOutOfStock ? 'AGOTADO' : 'Agregar al carrito'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `,
        showConfirmButton: false,
        showCloseButton: true,
        background: modalBg,
        color: textColor,
        width: '780px',
        customClass: {
            popup: 'sealed-modal-popup-custom'
        },
        didOpen: (popup) => {
            const $popup = $(popup);
            const $qtyInput = $popup.find('#modal-sealed-qty-input');

            $popup.find('.btn-qty-minus-modal').on('click', () => {
                let cur = parseInt($qtyInput.val()) || 1;
                if (cur > 1) $qtyInput.val(cur - 1);
            });

            $popup.find('.btn-qty-plus-modal').on('click', () => {
                let cur = parseInt($qtyInput.val()) || 1;
                if (cur < maxStockAvailable) {
                    $qtyInput.val(cur + 1);
                } else {
                    if (stockValCount <= perPersonLimitVal) {
                        Swal.fire({ icon: 'info', title: 'Límite de Stock', text: `Solo hay ${stockValCount} unidad(es) disponibles en stock.`, toast: true, position: 'top-end', timer: 2000, showConfirmButton: false });
                    } else {
                        Swal.fire({ icon: 'info', title: 'Límite por Persona', text: `La tienda configuró un límite de ${perPersonLimitVal} unidad(es) por persona.`, toast: true, position: 'top-end', timer: 2000, showConfirmButton: false });
                    }
                }
            });

            $popup.find('.btn-share-modal-sealed').on('click', () => {
                openShareModal((product.name || ''), 'sealed', product.id);
            });

            $popup.find('#btn-modal-sealed-add-cart').on('click', () => {
                if (isOutOfStock) return;
                const qtyVal = parseInt($qtyInput.val()) || 1;
                Cart.add({
                    id: product.id,
                    name: product.name,
                    image_url: product.image_url,
                    price: product.price,
                    stock: stockValCount,
                    per_person_limit: perPersonLimitVal,
                    tcg: product.tcg,
                    description: product.description,
                    whatsapp_link: window.currentStoreContact ? window.currentStoreContact.whatsapp : null,
                    messenger_link: window.currentStoreContact ? window.currentStoreContact.messenger : null
                }, qtyVal);

                Swal.close();
                const cartUrl = `carrito.html?${window.currentStoreIdentifier ? 'store=' + encodeURIComponent(window.currentStoreIdentifier) : ''}`;
                Swal.fire({
                    title: '¡Añadido al Carrito!',
                    text: `Se agregaron ${qtyVal} unidad(es) de "${product.name}" a tu carrito.`,
                    icon: 'success',
                    showCancelButton: true,
                    confirmButtonText: '<i class="fas fa-shopping-cart"></i> Ver Carrito',
                    cancelButtonText: 'Seguir Comprando',
                    confirmButtonColor: '#00d2ff',
                    cancelButtonColor: '#475569',
                    background: '#0f172a',
                    color: '#fff'
                }).then((res) => {
                    if (res.isConfirmed) {
                        window.location.href = cartUrl;
                    }
                });
            });
        }
    });
}

window.renderPublicSealedGrid = renderPublicSealedGrid;
function renderPublicSealedGrid() {
    const $container = $('#sealed-container');
    $container.empty();

    const params = new URLSearchParams(window.location.search);
    const filterId = params.get('productId');

    if (filterId && window.allPublicSealedProducts && window.allPublicSealedProducts.length > 0) {
        $('<div class="focus-mode-exception" style="grid-column: 1/-1; margin-bottom: 20px; text-align: center;"><button class="btn btn-primary" onclick="clearShareFilters()"><i class="fas fa-th-list"></i> Ver Todos los Productos</button></div>').appendTo($container);
    }

    let products = [...(window.allPublicSealedProducts || [])];

    // Search query
    const searchQuery = $('#public-sealed-search').val() ? $('#public-sealed-search').val().trim().toLowerCase() : '';
    if (searchQuery) {
        products = products.filter(p => (p.name || '').toLowerCase().includes(searchQuery) || (p.description || '').toLowerCase().includes(searchQuery));
    }

    // TCG Filter
    const tcgVal = $('#public-sealed-filter-tcg').val() || 'all';
    if (tcgVal !== 'all') {
        products = products.filter(p => (p.tcg || '').toLowerCase() === tcgVal);
    }

    // Stock Filter
    const stockVal = $('#public-sealed-filter-stock').val() || 'all';
    if (stockVal === 'in_stock') {
        products = products.filter(p => (p.stock !== undefined ? parseInt(p.stock) : (parseInt(p.quantity) || 1)) > 0);
    } else if (stockVal === 'out_of_stock') {
        products = products.filter(p => (p.stock !== undefined ? parseInt(p.stock) : (parseInt(p.quantity) || 1)) <= 0);
    }

    // Sort
    const sortVal = $('#public-sealed-sort').val() || 'recent';
    products.sort((a, b) => {
        const priceA = parseFloat((a.price || "0").toString().replace(/[^0-9.,]/g, '').replace(',', '.')) || 0;
        const priceB = parseFloat((b.price || "0").toString().replace(/[^0-9.,]/g, '').replace(',', '.')) || 0;

        if (sortVal === 'price_desc') return priceB - priceA;
        if (sortVal === 'price_asc') return priceA - priceB;
        if (sortVal === 'name_asc') return (a.name || '').localeCompare(b.name || '');
        return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    });

    if (products.length === 0) {
        $container.html('<div class="empty" style="grid-column: 1/-1; padding: 60px; text-align: center; color: #aaa;">No se encontraron productos sellados con los filtros seleccionados.</div>');
        return;
    }

    products.forEach(product => {
        const stockCount = product.stock !== undefined ? parseInt(product.stock) : (parseInt(product.quantity) || 1);
        const isOutOfStock = stockCount <= 0 || product.status === 'Agotado';
        const statusLabel = product.status || (isOutOfStock ? 'AGOTADO' : 'DISPONIBLE');
        const tcgLabel = (product.tcg || 'Otro').toUpperCase();
        const discountVal = (product.discount || '').toString().trim();

        const stockValCount = !isNaN(parseInt(product.stock)) ? parseInt(product.stock) : (!isNaN(parseInt(product.quantity)) ? parseInt(product.quantity) : 99);
        const perPersonLimitVal = (product.per_person_limit !== undefined && product.per_person_limit !== null && parseInt(product.per_person_limit) > 0) ? parseInt(product.per_person_limit) : 999;
        const maxStockAvailable = Math.min(Math.max(0, stockValCount), perPersonLimitVal);

        const parseNum = (val) => {
            if (!val) return 0;
            const clean = val.toString().replace(/[^0-9.,]/g, '').replace(',', '.');
            return parseFloat(clean) || 0;
        };

        const origPriceNum = parseNum(product.price);
        let hasPromo = false;
        let promoPriceFormatted = '';
        let origPriceFormatted = origPriceNum > 0 ? `$${Math.round(origPriceNum).toLocaleString('es-MX')}` : (product.price ? (product.price.toString().startsWith('$') ? product.price : `$${product.price}`) : 'Consultar');
        let pctBadgeText = '';
        let savingsBadgeText = '';

        if (discountVal && origPriceNum > 0) {
            let effectivePromo = origPriceNum;
            if (discountVal.includes('%')) {
                const pct = parseNum(discountVal);
                effectivePromo = Math.max(0, origPriceNum - ((origPriceNum * pct) / 100));
                pctBadgeText = `-${Math.round(pct)}%`;
                const savedAmt = origPriceNum - effectivePromo;
                savingsBadgeText = `Ahorras $${Math.round(savedAmt).toLocaleString('es-MX')}`;
            } else {
                const discNum = parseNum(discountVal);
                if (discNum < origPriceNum && discNum > (origPriceNum * 0.3)) {
                    effectivePromo = discNum;
                } else if (discNum < origPriceNum) {
                    effectivePromo = origPriceNum - discNum;
                } else {
                    effectivePromo = discNum;
                }
                const savedAmt = origPriceNum - effectivePromo;
                if (savedAmt > 0) {
                    const pct = Math.round((savedAmt / origPriceNum) * 100);
                    pctBadgeText = `-${pct}%`;
                    savingsBadgeText = `Ahorras $${Math.round(savedAmt).toLocaleString('es-MX')}`;
                }
            }

            if (effectivePromo < origPriceNum) {
                hasPromo = true;
                promoPriceFormatted = `$${Math.round(effectivePromo).toLocaleString('es-MX')}`;
            }
        }

        const $item = $(`
                <div class="deck-public-item sealed-product-item amazon-sealed-card" id="product-item-${product.id}">
                    <div class="amazon-card-top">
                        <!-- BRAND & SHARE BAR -->
                        <div class="amazon-brand-bar">
                            <span class="amazon-tcg-tag"><i class="fas fa-layer-group"></i> ${tcgLabel}</span>
                            <button type="button" class="btn-share-sealed-single amazon-share-btn" title="Compartir">
                            <i class="fas fa-share-alt"></i>
                        </button>
                    </div>

                        <!-- PRODUCT IMAGE FRAME WITH FULL STAMP OVERLAY -->
                        <div class="amazon-image-frame">
                            ${isOutOfStock ? '<div class="sealed-soldout-overlay">AGOTADO</div>' : ''}
                            <img src="${window.optImg(product.image_url, 500) || 'https://via.placeholder.com/300x200?text=Sin+Imagen'}" alt="${product.name}" class="amazon-product-img">
                        </div>


                        <!-- TITLE & DESCRIPTION -->
                        <h3 class="amazon-product-title">${product.name}</h3>
                        ${product.description ? `<p class="amazon-product-desc">${product.description}</p>` : ''}
                </div>

                    <div class="amazon-card-bottom">
                        <!-- PRICE HERO BLOCK (AMAZON / MERCADO LIBRE STYLE) -->
                        <div class="amazon-price-box">
                        ${hasPromo ? `
                                <div class="amazon-price-promo-row">
                                    <span class="amazon-pct-badge">${pctBadgeText}</span>
                                    <span class="amazon-promo-price">${promoPriceFormatted}</span>
                            </div>
                                <div class="amazon-orig-price-row">
                                    <span class="amazon-list-price-lbl">Precio de lista:</span>
                                    <span class="amazon-orig-strikethrough">${origPriceFormatted}</span>
                                </div>
                                <div class="amazon-savings-row">
                                    <span class="amazon-savings-badge"><i class="fas fa-tag"></i> ${savingsBadgeText}</span>
                                </div>
                        ` : `
                                <div class="amazon-price-promo-row">
                                    <span class="amazon-promo-price amazon-regular-price">${origPriceFormatted}</span>
                                </div>
                        `}
                    </div>

                        <!-- STOCK AVAILABILITY STATUS -->
                        <div class="amazon-stock-status">
                            ${isOutOfStock ? `
                                <span class="amazon-stock-out"><i class="fas fa-times-circle"></i> No disponible actualmente</span>
                            ` : `
                                <span class="amazon-stock-in"><i class="fas fa-check-circle"></i> En Stock (${stockCount} disponibles) ${perPersonLimitVal < 999 ? `<span class="amazon-limit-info">• Máx. ${perPersonLimitVal}/persona</span>` : ''}</span>
                            `}
                        </div>

                        <!-- ACTION ROW: QTY & AMAZON BUY BUTTON -->
                        <div class="amazon-action-row">
                        ${!isOutOfStock ? `
                            <div class="amazon-qty-selector">
                            <button type="button" class="btn-qty-minus" aria-label="Restar">-</button>
                            <input type="number" class="sealed-qty-input" value="1" min="1" max="${maxStockAvailable}" readonly>
                            <button type="button" class="btn-qty-plus" aria-label="Sumar">+</button>
                        </div>
                        ` : ''}
                            <button type="button" class="btn-add-sealed-cart amazon-btn-buy ${isOutOfStock ? 'disabled' : ''}" ${isOutOfStock ? 'disabled' : ''}>
                                <i class="fas fa-shopping-cart"></i>
                                <span>${isOutOfStock ? 'AGOTADO' : 'Agregar al carrito'}</span>
                        </button>
                    </div>
                </div>
            </div>
        `);

        // Handle quantity buttons
        const $qtyInput = $item.find('.sealed-qty-input');
        const handleMinus = (e) => {
            e.preventDefault(); e.stopPropagation();
            let cur = parseInt($qtyInput.val()) || 1;
            if (cur > 1) $qtyInput.val(cur - 1);
        };
        const handlePlus = (e) => {
            e.preventDefault(); e.stopPropagation();
            let cur = parseInt($qtyInput.val()) || 1;
            if (cur < maxStockAvailable) {
                $qtyInput.val(cur + 1);
            } else {
                if (stockValCount <= perPersonLimitVal) {
                    Swal.fire({ icon: 'info', title: 'Límite de Stock', text: `Solo hay ${stockValCount} unidad(es) disponibles en stock.`, toast: true, position: 'top-end', timer: 2000, showConfirmButton: false });
                } else {
                    Swal.fire({ icon: 'info', title: 'Límite por Persona', text: `La tienda configuró un límite de ${perPersonLimitVal} unidad(es) por persona.`, toast: true, position: 'top-end', timer: 2000, showConfirmButton: false });
                }
            }
        };

        $item.find('.btn-qty-minus').on('click', handleMinus);
        $item.find('.btn-qty-plus').on('click', handlePlus);

        // Clicking image or card area opens detail modal
        $item.on('click', function(e) {
            if ($(e.target).closest('button, input, .btn-add-sealed-cart, .btn-share-sealed-single, .btn-qty-minus, .btn-qty-plus').length) return;
            openPublicSealedModal(product);
        });

        // Share button click
        const handleShare = (e) => {
            e.preventDefault();
            e.stopPropagation();
            openShareModal((product.name || ''), 'sealed', product.id);
        };
        $item.find('.btn-share-sealed-single').on('click', handleShare);

        // Add to cart button click
        const handleAddToCart = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (isOutOfStock) {
                Swal.fire({ icon: 'warning', title: 'Producto Agotado', text: 'No hay stock disponible para este producto.', toast: true, position: 'top-end', timer: 2000, showConfirmButton: false });
                return;
            }
            const qtyVal = parseInt($qtyInput.val()) || 1;
            Cart.add({
                id: product.id,
                name: product.name,
                image_url: product.image_url,
                price: product.price,
                tcg: product.tcg,
                description: product.description,
                whatsapp_link: window.currentStoreContact ? window.currentStoreContact.whatsapp : null,
                messenger_link: window.currentStoreContact ? window.currentStoreContact.messenger : null
            }, qtyVal);

            const cartUrl = `carrito.html?${window.currentStoreIdentifier ? 'store=' + encodeURIComponent(window.currentStoreIdentifier) : ''}`;
            Swal.fire({
                title: '¡Añadido al Carrito!',
                text: `Se agregaron ${qtyVal} unidad(es) de "${product.name}" a tu carrito.`,
                icon: 'success',
                showCancelButton: true,
                confirmButtonText: '<i class="fas fa-shopping-cart"></i> Ver Carrito',
                cancelButtonText: 'Seguir Comprando',
                confirmButtonColor: '#00d2ff',
                cancelButtonColor: '#475569',
                background: '#0f172a',
                color: '#fff'
            }).then((res) => {
                if (res.isConfirmed) {
                    window.location.href = cartUrl;
                }
            });
        };

        $item.find('.btn-add-sealed-cart').on('click', handleAddToCart);

        $container.append($item);
    });
}

function loadPublicSealed() {
    return new Promise(async (resolve) => {
    let userId = window.currentStoreId;
    if (!userId) {
        const identifier = window.currentStoreIdentifier;
        const user = await resolveUser(identifier);
        if (user) {
            userId = user.id;
            window.currentStoreId = userId;
        }
    }
    if (!userId) { resolve(); return; }

    bindPublicSealedToolbarEvents();
    $('#sealed-container').html('<div class="loading" style="padding: 60px; text-align: center; color: #00d2ff;"><i class="fas fa-circle-notch fa-spin fa-2x"></i><br><br>Cargando productos sellados...</div>');

    const params = new URLSearchParams(window.location.search);
    const filterId = params.get('productId');

    try {
        let query = _supabase
            .from('sealed_products')
            .select('*')
            .eq('user_id', userId)
            .eq('is_public', true)
            .order('created_at', { ascending: false });

        if (filterId) {
            query = query.eq('id', filterId);
        }

        const { data: products, error } = await query;

        if (error) throw error;

        window.allPublicSealedProducts = products || [];

        if (!products || products.length === 0) {
            $('#sealed-container').html('<div class="empty" style="padding: 60px; text-align: center; color: #888;">No hay productos sellados disponibles.</div>');
            return;
        }

        renderPublicSealedGrid();

    } catch (e) {
        console.error("Error loading sealed products:", e);
        $('#sealed-container').html('<div class="error" style="padding: 60px; text-align: center; color: #ff4757;">Error al cargar productos.</div>');
    } finally {
        resolve();
    }
    });
}

function loadPublicEvents() {
    return new Promise(async (resolve) => {
    let userId = window.currentStoreId;
    if (!userId) {
        const identifier = window.currentStoreIdentifier;

        const user = await resolveUser(identifier);
        if (user) {
            userId = user.id;
            window.currentStoreId = userId;
        }
    }
    if (!userId) { resolve(); return; }

    $('#events-container').html('<div class="loading">Cargando...</div>');

    const params = new URLSearchParams(window.location.search);
    const filterId = params.get('eventId');

    try {
        let query = _supabase.from('events').select('*').eq('user_id', userId).eq('is_public', true).order('event_date', { ascending: true });

        if (filterId) {
            query = query.eq('id', filterId);
        }

        const { data: events, error } = await query;

        if (error) throw error;

        if (!events || events.length === 0) {
            $('#events-container').html('<div class="empty">No hay eventos programados.</div>');
            return;
        }

        $('#events-container').empty();
        if (filterId && events && events.length > 0) {
            $('<div class="focus-mode-exception" style="grid-column: 1/-1; margin-bottom: 20px; text-align: center;"><button class="btn btn-primary" onclick="clearShareFilters()"><i class="fas fa-th-list"></i> Ver Todos los Eventos</button></div>').appendTo('#events-container');
        }
        events.forEach((item, index) => {
            const now = new Date();
            const eventDate = item.event_date ? new Date(item.event_date) : null;
            const isPast = eventDate && eventDate < now;
            const itemId = `event-${item.id}`;

            // Check if ending soon (within 2 days)
            let endingSoonHtml = "";
            if (eventDate && !isPast) {
                const diffTime = eventDate - now;
                const diffDays = diffTime / (1000 * 60 * 60 * 24);
                if (diffDays <= 2) {
                    endingSoonHtml = `<div class="ending-soon-warning"><i class="fas fa-exclamation-triangle"></i> Queda poco para que este evento termine</div>`;
                }
            }

            const typeClass = item.type ? `public-event-${item.type}` : 'public-event-informativo';
            const typeLabel = item.type ? item.type.charAt(0).toUpperCase() + item.type.slice(1) : 'Evento';

            const $card = $(`
                <div id="${itemId}" class="deck-public-item sealed-product-item public-event-card ${typeClass}"
                     style="${isPast ? 'opacity: 0.6; filter: grayscale(1);' : ''}; animation-delay: ${index * 0.1}s; position: relative;">
                    <button class="btn-share-item btn-share-floating" onclick="openShareModal('${item.name.replace(/'/g, "\\'")}', 'events', '${item.id}')" title="Compartir Evento">
                        <i class="fas fa-share-alt"></i>
                    </button>
                    ${item.image_url ? `
                    <div class="product-image-container">
                        <img src="${window.optImg(item.image_url, 500)}" class="sealed-product-img">
                    </div>
                    ` : ''}
                    <div class="event-content-wrapper" style="padding: 15px; flex: 1; display: flex; flex-direction: column;">
                        ${item.name ? `<h3 style="margin: 10px 0;">${item.name}</h3>` : ''}
                        ${item.event_date ? `
                        <div style="font-size: 0.85rem; color: #00d2ff; font-weight: bold; margin-bottom: 5px;">
                            <i class="fas fa-calendar-day"></i> ${eventDate.toLocaleString()}
                        </div>
                        ` : ''}
                        ${endingSoonHtml}
                        ${item.description ? `<p style="font-size: 0.85rem; color: #aaa; text-align: left; line-height: 1.5; margin-top: 10px;">${item.description}</p>` : ''}
                        ${isPast ? '<div style="color: #666; font-weight: bold; text-transform: uppercase; font-size: 0.8rem; margin-top: auto; padding-top: 15px;">Finalizado</div>' : ''}
                    </div>
                </div>
            `);
            $('#events-container').append($card);
        });
    } catch (e) {
        console.error(e);
        $('#events-container').html('<div class="error">Error al cargar la sección.</div>');
    } finally {
        resolve();
    }
    });
}


function loadPublicWishlist() {
    return new Promise(async (resolve) => {
    let userId = window.currentStoreId;

    if (!userId) {
        const identifier = window.currentStoreIdentifier;
        const user = await resolveUser(identifier);
        if (user) {
            userId = user.id;
            window.currentStoreId = userId;
        }
    }

    if (!userId) { resolve(); return; }

    const params = new URLSearchParams(window.location.search);
    if (params.has('slot') && !window.wishlistTabInitializedFromUrl) {
        window.currentWishlistTab = parseInt(params.get('slot')) || 0;
        window.wishlistTabInitializedFromUrl = true;
    }

    // Set correct active tab initially in UI
    $('.wishlist-tab').removeClass('active');
    $(`.wishlist-tab[data-index="${window.currentWishlistTab || 0}"]`).addClass('active');

    // Show/Hide owner controls
    const isOwner = window.currentUserId === window.currentStoreId;

    // Share button for current slot
    if (!$('#btn-share-wishlist').length) {
        $('<button id="btn-share-wishlist" class="btn btn-sm" style="border-radius: 50px; background: rgba(255,255,255,0.1); margin-right: 10px;"><i class="fas fa-share-alt"></i> Compartir Lista</button>')
            .insertAfter('#btn-owner-add-wishlist')
            .on('click', () => {
                const activeSlot = $('.wishlist-tab.active').data('index') || 0;
                window.openShareModal(`Wanted - Slot ${parseInt(activeSlot)+1}`, 'wishlist', activeSlot);
            });
    }

    if (isOwner) {
        // Double check UI tab active class matches window.currentWishlistTab for owner too
        $('.wishlist-tab').removeClass('active');
        $(`.wishlist-tab[data-index="${window.currentWishlistTab || 0}"]`).addClass('active');
        $('#btn-owner-add-wishlist').show();
        // Owners see all tabs
        $('.wishlist-tab').show();
    } else {
        $('#btn-owner-add-wishlist').hide();

        // Non-owners: only show tabs that have items
        try {
            const { data: slotCounts } = await _supabase
                .from('wishlist')
                .select('list_index')
                .eq('user_id', userId);

            const activeSlots = new Set((slotCounts || []).map(s => s.list_index));
            $('.wishlist-tab').each(function() {
                const idx = parseInt($(this).data('index'));
                if (activeSlots.has(idx)) $(this).show();
                else $(this).hide();
            });

            // If current tab is hidden, switch to first visible
            if (!activeSlots.has(window.currentWishlistTab || 0)) {
                const firstSlot = Array.from(activeSlots).sort((a,b) => a-b)[0];
                if (firstSlot !== undefined) {
                    window.currentWishlistTab = firstSlot;
                    $('.wishlist-tab').removeClass('active');
                    $(`.wishlist-tab[data-index="${firstSlot}"]`).addClass('active');
                }
            } else {
                // Ensure UI active class matches current tab
                $('.wishlist-tab').removeClass('active');
                $(`.wishlist-tab[data-index="${window.currentWishlistTab || 0}"]`).addClass('active');
            }
        } catch(e) { console.warn(e); }
    }

    $('#wishlist-container').removeClass('decks-grid').addClass('wishlist-grid');
    $('#wishlist-container').html('<div class="loading">Cargando lista de deseos...</div>');

    const filterId = params.get('wishlistId');

    try {
        const listIdx = window.currentWishlistTab || 0;
        let query = _supabase
            .from('wishlist')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (filterId) {
            query = query.eq('id', filterId);
        } else {
            query = query.eq('list_index', listIdx);
        }

        const { data: wishlist, error } = await query;

        let finalWishlist = wishlist;
        if (error) {
            // Reintentar sin filtro de list_index si falla (por si la columna no existe aún)
            const retry = await _supabase.from('wishlist').select('*').eq('user_id', userId).order('created_at', { ascending: false });
            if (retry.error) throw retry.error;
            finalWishlist = retry.data;
        }

        if (!finalWishlist || finalWishlist.length === 0) {
            $('#wishlist-container').html('<div class="empty">No se encontró el elemento o la lista está vacía.</div>');
            return;
        }

        $('#wishlist-container').empty();
        if (filterId && finalWishlist && finalWishlist.length > 0) {
            $('<div class="focus-mode-exception" style="grid-column: 1/-1; margin-bottom: 20px; text-align: center;"><button class="btn btn-primary" onclick="clearShareFilters()"><i class="fas fa-th-list"></i> Ver Lista Completa</button></div>').appendTo('#wishlist-container');
        }
        finalWishlist.forEach(item => {
            const $el = $(`
                <div class="wishlist-card-item card-slot" id="wishlist-item-${item.id}"
                     data-id="${item.id}"
                     data-name="${item.name}"
                     data-rarity="${item.rarity || '-'}"
                     data-notes="${item.notes || ''}"
                     data-quantity="${item.quantity || '1'}"
                     data-obtained="${item.obtained}"
                     data-holo="${item.holo_effect || ''}"
                     data-mask="${item.custom_mask_url || ''}"
                     data-3d="${item.use_3d !== false}"
                     data-show-foil="${item.show_foil_in_list || false}">
                    <h3>${item.name}</h3>
                    <div class="wishlist-image-container">
                        <img src="${window.optImg(item.image_url, 400)}" alt="${item.name}">
                    </div>
                    ${item.obtained ? '<div class="event-type-badge" style="background: #00ff88; color: #000; bottom: 5px; top: auto;">CONSEGUIDA</div>' : ''}
                    <div class="zoom-btn" style="display: flex; bottom: 5px; right: 5px; left: auto;"><i class="fas fa-search-plus"></i></div>
                </div>
            `);

            if (item.show_foil_in_list && item.holo_effect) {
                applyFoilToElement($el.find('.wishlist-image-container'), item.holo_effect, item.custom_mask_url);
            }

            $('#wishlist-container').append($el);
        });
    } catch (e) {
        console.error("Error loading wishlist:", e);
        $('#wishlist-container').html('<div class="error">Error al cargar los deseos.</div>');
    } finally {
        resolve();
    }
    });
}

$(document).on('click', '.btn-try-deck-inline', function(e) {
    e.preventDefault();
    e.stopPropagation();
    const deckId = $(this).data('deck-id');
    const isMobile = window.innerWidth <= 768 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    window.location.href = `${isMobile ? 'configDuelMobile.html' : 'configDuel.html'}?deckId=${deckId}`;
});

$(document).on('click', '.btn-toggle-deck-view', function() {
    const deckId = $(this).data('deck-id');
    const deck = (window.allPublicDecks || []).find(d => d.id == deckId);
    if (!deck) return;

    const deckName = deck.name || "Deck";

    // Fill modal with cards from deck data for better performance
    const $container = $('#deck-grid-container');
    $container.empty();
    $('#deck-list-title').text(deckName);

    (deck.deck_cards || []).forEach(card => {
        const obtained = card.obtained === false || card.obtained === 'false' ? 'false' : 'true';
        const showFoil = card.show_foil_in_list || false;
        const holo = card.holo_effect || '';
        const mask = card.custom_mask_url || '';
        const imgSrc = window.optimizeMediaUrl ? window.optimizeMediaUrl(card.image_url, 400, 400) : card.image_url;

        const $card = $(`
            <div class="grid-card-item card-slot"
                 data-obtained="${obtained}"
                 data-name="${card.name || ''}"
                 data-rarity="${card.rarity || ''}"
                 data-holo="${holo}"
                 data-mask="${mask}"
                 data-expansion="${card.expansion || ''}"
                 data-condition="${card.condition || ''}"
                 data-quantity="${card.quantity || '1'}"
                 data-price="${card.price || ''}"
                 data-show-foil="${showFoil}"
                 data-full-img="${card.image_url}">
                <img src="${imgSrc}" alt="${card.name || 'Carta'}" loading="lazy" decoding="async" />
                ${obtained === 'false' ? '<div class="event-type-badge" style="background: #ff4757; color: #fff; bottom: 5px; top: auto;">FALTANTE</div>' : ''}
            </div>
        `);

        // Foil is disabled in deck list/grid view to avoid performance issues (only activated inside the card modal)
        $container.append($card);
    });

    // Reset filters
    $('.deck-filter-tab').removeClass('active');
    $('.deck-filter-tab[data-filter="all"]').addClass('active');

    $('#deck-list-overlay').addClass('active');
    $('body').addClass('modal-open');
});

$(document).on('click', '.deck-filter-tab', function() {
    const filter = $(this).data('filter');
    $('.deck-filter-tab').removeClass('active');
    $(this).addClass('active');

    if (filter === 'all') {
        $('#deck-grid-container .grid-card-item').each(function() {
            this.style.removeProperty('display');
        });
    } else {
        $('#deck-grid-container .grid-card-item').each(function() {
            // Use .attr() to be explicit about the string comparison
            const obtained = $(this).attr('data-obtained');
            if (obtained === 'false') {
                this.style.removeProperty('display');
            } else {
                this.style.setProperty('display', 'none', 'important');
            }
        });
    }
});

// --- Auction Logic ---

let auctionTimers = {};
let currentPublicAuctionFilter = 'active';
window.activeAuctionsMap = {};

$(document).on('click', '#public-auction-tabs .tab-pill', function() {
    $('#public-auction-tabs .tab-pill').removeClass('active');
    $(this).addClass('active');
    currentPublicAuctionFilter = $(this).data('filter');
    loadPublicAuctions();
});

function loadPublicAuctions() {
    return new Promise(async (resolve) => {
        let userId = window.currentStoreId;
        if (!userId) {
            const identifier = window.currentStoreIdentifier;
            if (identifier) {
                const user = await resolveUser(identifier);
                if (user) userId = user.id;
            }
        }

        $('#auctions-container').html('<div class="loading">Cargando subastas...</div>').addClass('auction-grid');

        try {
            let query = _supabase
                .from('subastas')
                .select(`
                    *,
                    subastas_pujas (
                        amount,
                        bidder_name,
                        created_at
                    )
                `)
                .eq('is_live', true)
                .order('end_date', { ascending: true });

            if (userId) {
                query = query.eq('user_id', userId);
            }

            const { data: auctions, error } = await query;

            if (error) throw error;

            if (!auctions || auctions.length === 0) {
                $('#auctions-container').html('<div class="empty">No hay subastas en este momento.</div>');
                return;
            }

            // Populate global map for realtime updates
            auctions.forEach(a => {
                window.activeAuctionsMap[a.id] = a;
            });

            const now = new Date();
            const filteredAuctions = auctions.filter(auction => {
                const endDate = parseDateSafe(auction.end_date);
                const isEnded = endDate && now > endDate;
                return currentPublicAuctionFilter === 'active' ? !isEnded : isEnded;
            });

            $('#auctions-container').empty();

            if (filteredAuctions.length === 0) {
                const msg = currentPublicAuctionFilter === 'active' ? 'No hay subastas activas.' : 'No hay subastas finalizadas.';
                $('#auctions-container').html(`<div class="empty">${msg}</div>`);
                return;
            }

            filteredAuctions.forEach(auction => {
                renderAuctionCard(auction);
            });

            // --- Global Realtime Subscription ---
            if (window.globalAuctionChannel) {
                _supabase.removeChannel(window.globalAuctionChannel);
            }

            window.globalAuctionChannel = _supabase
                .channel('global-auctions-realtime')
                .on('postgres_changes', {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'subastas_pujas'
                }, payload => {
                    console.log("Nueva puja detectada globalmente (Realtime):", payload.new);
                    updateAuctionBidsUI(payload.new.subasta_id);
                })
                .on('postgres_changes', {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'subastas'
                }, payload => {
                    console.log("Subasta actualizada globalmente (Realtime):", payload.new);
                    window.activeAuctionsMap[payload.new.id] = payload.new;
                    if (window.currentAuctionId === payload.new.id) {
                        window.currentAuctionData = payload.new;
                    }
                    updateAuctionBidsUI(payload.new.id);
                    startAuctionTimer(payload.new);
                })
                .subscribe((status) => {
                    console.log("Estado de la conexión Realtime de Subastas:", status);
                    if (status === 'SUBSCRIBED') {
                        console.log("Realtime: Conectado y escuchando cambios.");
                        // Optional visual cue for developers/advanced users
                        $('#auctions-container').attr('data-realtime', 'active');
                    }
                    if (status === 'CHANNEL_ERROR') {
                        console.error("Error en el canal de Realtime. Verifica que Realtime esté habilitado para las tablas subastas y subastas_pujas.");
                    }
                });

        } catch (e) {
            console.error("Error loading auctions:", e);
            $('#auctions-container').html('<div class="error">Error al cargar subastas.</div>');
        } finally {
            resolve();
        }
    });
}

function renderAuctionCard(auction) {
    const bids = auction.subastas_pujas || [];
    bids.sort((a, b) => b.amount - a.amount);
    const topBid = bids.length > 0 ? bids[0] : null;
    const currentBid = topBid ? topBid.amount : auction.starting_bid;

    const isEnded = parseDateSafe(auction.end_date) < new Date();

    const $card = $(`
        <div class="auction-public-card ${isEnded ? 'status-ended' : ''}" id="auction-${auction.id}">
            <div class="auction-image-wrapper">
                <img src="${optImg(auction.image_url || 'https://via.placeholder.com/300x200?text=Sin+Imagen', 400)}" alt="${auction.nombre}">
                ${isEnded ? '<div class="status-ended-seal"></div>' : ''}
                <div class="auction-bid-badge winning-bid-badge">$${currentBid.toFixed(2)}</div>
            </div>
            <div class="auction-info-overlay">
                <h3 class="auction-title">${auction.nombre}</h3>
                <div class="auction-footer-info">
                    <div class="auction-timer-mini" id="timer-${auction.id}"><span class="timer-countdown">--:--:--</span></div>
                    <div class="auction-bidder-info">
                        <span class="bidder-name">${topBid ? topBid.bidder_name : 'Sin pujas'}</span>
                        <span class="bidder-amount">${topBid ? '$' + topBid.amount.toFixed(2) : ''}</span>
                    </div>
                </div>
            </div>
        </div>
    `);

    $card.on('click', () => {
        if (isDragging) return;
        openAuctionDetail(auction);
    });
    $('#auctions-container').append($card);

    startAuctionTimer(auction);
}

function startAuctionTimer(auction) {
    if (auctionTimers[auction.id]) clearInterval(auctionTimers[auction.id]);

    const endDate = parseDateSafe(auction.end_date);
    if (!endDate) return;
    const endDateTime = endDate.getTime();

    const update = () => {
        const now = new Date().getTime();
        const distance = endDateTime - now;

        const $miniTimer = $(`#timer-${auction.id} .timer-countdown`);
        const $modalTimer = (window.currentAuctionId === auction.id) ? $('#auction-modal-timer') : null;
        const $card = $(`#auction-${auction.id}`);

        if (distance < 0) {
            $miniTimer.text("FINALIZADA");
            if ($modalTimer) {
                $modalTimer.text("FINALIZADA");
                $modalTimer.removeClass('date-pulse');
            }
            $miniTimer.removeClass('date-pulse');
            $card.addClass('status-ended'); // Apply grayscale only when ended
            if ($card.find('.status-ended-seal').length === 0) {
                $card.find('.auction-image-wrapper').append('<div class="status-ended-seal"></div>');
            }
            $card.find('.auction-status-badge').removeClass('status-live').addClass('status-ended').text('Finalizada');
            $card.removeClass('auction-ending-soon auction-critical');
            if (window.currentAuctionId === auction.id) $('#auction-detail-modal').removeClass('auction-critical');
            clearInterval(auctionTimers[auction.id]);
            return;
        }

        if (distance > (24 * 60 * 60 * 1000)) {
            // More than 24 hours
            const options = { day: 'numeric', month: 'short' };
            const formattedDate = endDate.toLocaleDateString('es-ES', options);
            $miniTimer.text(`Termina el ${formattedDate}`).addClass('date-pulse');
            if ($modalTimer) $modalTimer.text(`Termina el ${formattedDate}`).addClass('date-pulse');
            $card.removeClass('auction-ending-soon auction-critical');
            if (window.currentAuctionId === auction.id) $('#auction-detail-modal').removeClass('auction-critical');
        } else {
            $miniTimer.removeClass('date-pulse');
            if ($modalTimer) $modalTimer.removeClass('date-pulse');
            // Less than 24 hours
            const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((distance % (1000 * 60)) / 1000);

            const timeStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            $miniTimer.html(`<span class="today-label">¡Termina Hoy!</span>${timeStr}`);
            if ($modalTimer) $modalTimer.html(`<span class="today-label">¡Termina Hoy!</span><span style="font-size: 1.5rem; display: block;">${timeStr}</span>`);

            if (distance < (1000 * 60)) { // 1 Minute
                $card.addClass('auction-critical');
                if (window.currentAuctionId === auction.id) {
                    $('#auction-detail-modal').addClass('auction-critical');
                }
            } else {
                $card.removeClass('auction-critical');
                if (window.currentAuctionId === auction.id) {
                    $('#auction-detail-modal').removeClass('auction-critical');
                }
            }

            if (distance < (1000 * 60 * 60)) { // 1 Hour
                $card.addClass('auction-ending-soon');
                if (window.currentAuctionId === auction.id) {
                    $('#auction-detail-modal').addClass('auction-ending-soon');
                }
            } else {
                $card.removeClass('auction-ending-soon');
                if (window.currentAuctionId === auction.id) {
                    $('#auction-detail-modal').removeClass('auction-ending-soon');
                }
            }

            // Bot Interaction (Only if view is auctions and distance is close to thresholds)
            if (window.botInstance && $('.nav-btn[data-view="auctions"]').hasClass('active')) {
                const minsLeft = Math.floor(distance / (1000 * 60));
                if (minsLeft === 59 && seconds === 0) {
                    window.botInstance.say(`¡Huy! Falta solo una hora para que termine la subasta de "${auction.nombre}". ¡No te quedes fuera!`, { duration: 10 });
                }
            }
        }
    };

    update();
    auctionTimers[auction.id] = setInterval(update, 1000);
}

async function openAuctionDetail(auction) {
    const $modal = $('#auction-detail-modal');
    $('#auction-modal-title').text(auction.nombre);
    $('#auction-modal-desc').text(auction.description || 'Sin descripción.');
    $('#auction-modal-rules').text(auction.rules || 'Reglas estándar de subasta.');
    $('#auction-modal-image').attr('src', auction.image_url);
    $('#auction-modal-start-bid').text(`$${auction.starting_bid.toFixed(2)}`);

    const bids = auction.subastas_pujas || [];
    bids.sort((a, b) => b.amount - a.amount);
    const topBid = bids.length > 0 ? bids[0] : null;
    const currentBid = topBid ? topBid.amount : auction.starting_bid;

    window.currentAuctionId = auction.id;
    window.currentAuctionData = auction;

    updateAuctionBidsUI(auction.id);

    // Setup Quick Bids
    const $quickContainer = $('#quick-bid-container');
    $quickContainer.empty();

    if (auction.increment_type === 'fixed') {
        const inc = auction.min_increment;
        [inc, inc * 2, inc * 5].forEach(val => {
            $quickContainer.append(`<button class="btn-bid-pill" onclick="quickBid(${val})">+$${val}</button>`);
        });
    } else {
        [5, 10, 20].forEach(val => {
            $quickContainer.append(`<button class="btn-bid-pill" onclick="quickBid(${val})">+$${val}</button>`);
        });
    }

    // Free Bid Enter Listener
    $('#input-bid-amount').off('keypress').on('keypress', function(e) {
        if (e.which === 13) placeAuctionBid();
    });

    $modal.addClass('active');
    $('body').addClass('modal-open');

    if (window.botInstance) {
        const isEnded = parseDateSafe(auction.end_date) < new Date();
        const msg = isEnded ?
            `Esta subasta ya terminó. ¡Felicidades al ganador!` :
            `La puja actual por ${auction.nombre} es de $${currentBid.toFixed(2)}. ¡Todavía tienes tiempo de participar!`;
        window.botInstance.say(msg);
    }
}

async function updateAuctionBidsUI(auctionId) {
    // 1. Fetch latest bids
    const { data: bids, error } = await _supabase
        .from('subastas_pujas')
        .select('*')
        .eq('subasta_id', auctionId)
        .order('amount', { ascending: false });

    if (error) return;

    // 2. Resolve metadata (fallback to fetch if not in map)
    let auctionData = window.activeAuctionsMap[auctionId] || (window.currentAuctionId === auctionId ? window.currentAuctionData : null);

    if (!auctionData) {
        console.log(`Metadata faltante para subasta ${auctionId}, re-intentando fetch...`);
        const { data: freshMetadata } = await _supabase
            .from('subastas')
            .select('*')
            .eq('id', auctionId)
            .single();
        if (freshMetadata) {
            window.activeAuctionsMap[auctionId] = freshMetadata;
            auctionData = freshMetadata;
        }
    }

    if (!auctionData) {
        console.error(`No se pudo resolver la metadata para la subasta ${auctionId}`);
        return;
    }

    const topBid = bids.length > 0 ? bids[0] : null;
    const currentBid = topBid ? topBid.amount : auctionData.starting_bid;
    const isEnded = parseDateSafe(auctionData.end_date) < new Date();

    // 3. Update modal UI (Independent of grid presence)
    if (window.currentAuctionId === auctionId) {
        $('#auction-modal-current-bid').text(`$${currentBid.toFixed(2)}`);

        // Full Bid History
        const $topList = $('#auction-top-bidders');
        $topList.empty();

        if (isEnded) {
            $('#bid-input-container').hide();
            if (bids.length > 0) {
                $('#auction-winner-display').show().css('opacity', '1').removeClass('status-ended');
                $('#auction-winner-name').text(bids[0].bidder_name);
                $('#auction-winner-amount').text(`Puja Ganadora: $${bids[0].amount.toFixed(2)}`);

                if (window.botInstance && window.lastAnnouncedWinnerAuctionId !== auctionId) {
                    window.botInstance.say(`¡Tenemos un ganador para "${auctionData.nombre}"! Felicidades a ${bids[0].bidder_name} por llevarse esta joya.`, { duration: 10 });
                    window.lastAnnouncedWinnerAuctionId = auctionId;
                }
            } else {
                $('#auction-winner-display').show().html('<h3 style="color: #666;">SUBASTA FINALIZADA</h3><p>No hubo pujas.</p>');
            }
            $('.btn-bid-pill, #input-bid-amount').prop('disabled', true).css('opacity', '0.5');
        } else {
            $('#bid-input-container').show();
            $('#auction-winner-display').hide();
            window.lastAnnouncedWinnerAuctionId = null;
            $('.btn-bid-pill, #input-bid-amount').prop('disabled', false).css('opacity', '1');
        }

        bids.forEach((bid, idx) => {
            const isWinning = idx === 0;
            const isSelf = window.currentUser && bid.bidder_id === window.currentUser.id;
            $topList.append(`
                <div class="bidder-item ${isWinning ? 'winner' : ''} ${isSelf ? 'self' : ''}">
                    <span class="bidder-name">${idx + 1}. ${bid.bidder_name} ${isWinning ? '<i class="fas fa-crown"></i>' : ''} ${isSelf ? '(Tú)' : ''}</span>
                    <span class="bid-amount">$${bid.amount.toFixed(2)}</span>
                </div>
            `);
        });
    }

    // 4. Update Grid Card UI (if visible)
    const $card = $(`#auction-${auctionId}`);
    if ($card.length) {
        $card.find('.auction-bid-badge').text(`$${currentBid.toFixed(2)}`);
        $card.find('.bidder-name').text(topBid ? topBid.bidder_name : 'Sin pujas');
        $card.find('.bidder-amount').text(topBid ? '$' + topBid.amount.toFixed(2) : '');

        if (isEnded) {
            $card.addClass('status-ended');
            if ($card.find('.status-ended-seal').length === 0) {
                $card.find('.auction-image-wrapper').append('<div class="status-ended-seal"></div>');
            }
        } else {
            $card.removeClass('status-ended');
            $card.find('.status-ended-seal').remove();
        }
    }
}

window.quickBid = function(amount) {
    const current = parseFloat($('#auction-modal-current-bid').text().replace('$', '')) || 0;
    $('#input-bid-amount').val(current + amount);
    placeAuctionBid();
};

async function placeAuctionBid() {
    if (!window.currentUser || !window.currentUser.id) {
        Swal.fire({
            title: '¿Quieres pujar?',
            text: 'Para participar en las subastas y llevarte las mejores cartas, primero debes formar parte de VikingTCG.',
            icon: 'info',
            showCancelButton: true,
            confirmButtonText: '¡Crear cuenta / Iniciar sesión!',
            cancelButtonText: 'Tal vez luego',
            confirmButtonColor: '#00d2ff',
            cancelButtonColor: '#333'
        }).then((result) => {
            if (result.isConfirmed) {
                window.location.href = 'index.html'; // Or 'admin.html' if that's the login page
            }
        });
        return;
    }

    // Check if user has WhatsApp and Messenger configured
    if (!window.currentUser.whatsapp_link || !window.currentUser.messenger_link) {
        Swal.fire({
            title: 'Perfil Incompleto',
            text: 'Para participar en subastas, primero debes registrar tu WhatsApp y Messenger en tu perfil.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Ir a mi Perfil',
            cancelButtonText: 'Después'
        }).then((result) => {
            if (result.isConfirmed) window.location.href = 'perfil.html';
        });
        return;
    }

    // Monthly Reset Logic and Limits
    const { data: limitData, error: rpcErr } = await _supabase.rpc('check_and_reset_auction_limits', { target_user_id: window.currentUser.id });

    if (rpcErr) {
        console.error("RPC Error:", rpcErr);
    } else if (limitData && limitData.length > 0) {
        const stats = limitData[0];
        window.currentUser.monthly_bid_count = stats.curr_bid_count;
        window.currentUser.monthly_created_count = stats.curr_created_count;
        window.currentUser.auction_reset_date = stats.reset_date;
    }

    let partLimit = (window.currentUser.role === 'premium') ? 150 : 50;
    if (['admin', 'admin_store', 'tienda'].includes(window.currentUser.role)) partLimit = 9999;

    if (window.currentUser.monthly_bid_count >= partLimit) {
        const resetDate = new Date(window.currentUser.auction_reset_date);
        const now = new Date();
        const diff = resetDate - now;

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

        Swal.fire({
            title: 'Límite Mensual Alcanzado',
            html: `Has alcanzado tu límite de <b>${partLimit}</b> subastas por mes.<br><br>Faltan <b>${days}d ${hours}h</b> para que se reinicie tu contador.`,
            icon: 'info'
        });
        return;
    }

    const bidAmount = parseFloat($('#input-bid-amount').val());
    if (isNaN(bidAmount)) {
        Swal.fire('Error', 'Por favor ingresa un monto válido.', 'error');
        return;
    }

    // --- Pre-check Concurrency: Fetch absolute latest bid ---
    Swal.fire({ title: 'Procesando puja...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });

    const { data: latestBids } = await _supabase
        .from('subastas_pujas')
        .select('amount')
        .eq('subasta_id', window.currentAuctionId)
        .order('amount', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(1);

    const latestBid = latestBids && latestBids.length > 0 ? latestBids[0].amount : window.currentAuctionData.starting_bid;

    if (bidAmount <= latestBid) {
        Swal.close();
        Swal.fire('Puja Superada', `Alguien más acaba de pujar $${latestBid.toFixed(2)}. Tu puja debe ser mayor.`, 'warning');
        updateAuctionBidsUI(window.currentAuctionId);
        return;
    }

    const minInc = window.currentAuctionData.min_increment || 1;
    if (window.currentAuctionData.increment_type === 'fixed' && (bidAmount - latestBid) < minInc) {
        Swal.close();
        Swal.fire('Error', `El incremento mínimo es de $${minInc}. La puja actual es $${latestBid.toFixed(2)}.`, 'error');
        updateAuctionBidsUI(window.currentAuctionId);
        return;
    }

    // Check if ended
    if (parseDateSafe(window.currentAuctionData.end_date) < new Date()) {
        Swal.close();
        Swal.fire('Subasta Finalizada', 'Lo sentimos, esta subasta ya ha terminado.', 'error');
        updateAuctionBidsUI(window.currentAuctionId);
        return;
    }

    const { error } = await _supabase.from('subastas_pujas').insert([{
        subasta_id: window.currentAuctionId,
        bidder_id: window.currentUser.id,
        bidder_name: window.currentUser.store_name || window.currentUser.username || 'Usuario',
        amount: bidAmount
    }]);

    Swal.close();
    if (error) {
        console.error("Error al registrar puja:", error);
        let errorMsg = error.message || '';
        if (error.code === '42501') {
            errorMsg = "Error de permisos (RLS). Por favor contacta al administrador o intenta re-iniciar sesión.";
        }
        Swal.fire('Error', 'No se pudo registrar tu puja: ' + errorMsg, 'error');
    } else {
        Swal.fire({ icon: 'success', title: 'Puja registrada', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500 });
        $('#input-bid-amount').val('');

        // Increment monthly bid count if it's the first bid by this user in this specific auction
        (async () => {
            const { data: prevBids } = await _supabase
                .from('subastas_pujas')
                .select('id')
                .eq('subasta_id', window.currentAuctionId)
                .eq('bidder_id', window.currentUser.id)
                .neq('amount', bidAmount); // Bids other than the one just inserted

            if (!prevBids || prevBids.length === 0) {
                const newCount = (window.currentUser.monthly_bid_count || 0) + 1;
                await _supabase.from('usuarios').update({ monthly_bid_count: newCount }).eq('id', window.currentUser.id);
                window.currentUser.monthly_bid_count = newCount;
            }
        })();

        // Actualización inmediata local
        updateAuctionBidsUI(window.currentAuctionId);

        if (window.botInstance) {
            window.botInstance.say(`¡Genial! Tu puja de $${bidAmount.toFixed(2)} ha sido registrada. ¡Ahora vas a la cabeza!`);
        }
    }
}

$('#close-auction-modal, #auction-detail-modal').click(function(e) {
    if (e.target === this || $(this).hasClass('close-btn')) {
        $('#auction-detail-modal').removeClass('active');
        $('body').removeClass('modal-open');
        window.currentAuctionId = null;
    }
});

$(document).on('click', '#close-deck-list, #deck-list-overlay', function(e) {
    if (e.target === this || $(this).attr('id') === 'close-deck-list') {
        $('#deck-list-overlay').removeClass('active');
        if (!$("#image-overlay").hasClass("active") && !$('#spirit-modal').hasClass('active')) {
            $('body').removeClass('modal-open');
        }
    }
});

// --- CLAIM LOGIC ---

let claimTimers = {};
window.activeClaimsMap = {};

function loadPublicClaims() {
    return new Promise(async (resolve) => {
        let userId = window.currentStoreId;
        if (!userId) {
            const identifier = window.currentStoreIdentifier;
            if (identifier) {
                const user = await resolveUser(identifier);
                if (user) userId = user.id;
            }
        }

        $('#claims-container').html('<div class="loading">Cargando claims...</div>').addClass('decks-grid');

        try {
            let query = _supabase
                .from('claims')
                .select('*')
                .order('created_at', { ascending: false });

            if (userId) {
                query = query.eq('user_id', userId);
            }

            const { data: claims, error } = await query;

            if (error) throw error;

            if (!claims || claims.length === 0) {
                $('#claims-container').html('<div class="empty">No hay claims en este momento.</div>');
                return;
            }

            // Populate global map
            claims.forEach(c => { window.activeClaimsMap[c.id] = c; });

            $('#claims-container').empty();

            claims.forEach(claim => {
                renderClaimCard(claim);
            });

            // Realtime subscription for claims
            if (window.globalClaimChannel) { _supabase.removeChannel(window.globalClaimChannel); }

            window.globalClaimChannel = _supabase
                .channel('global-claims-realtime')
                .on('postgres_changes', { event: '*', schema: 'public', table: 'claims' }, payload => {
                    console.log("Cambio detectado en claims (Realtime):", payload);
                    if (payload.eventType === 'DELETE') {
                        $(`#claim-${payload.old.id}`).fadeOut(300, function() { $(this).remove(); });
                        if (window.currentClaimId === payload.old.id) {
                            $('#claim-detail-modal').removeClass('active');
                            $('body').removeClass('modal-open');
                        }
                        delete window.activeClaimsMap[payload.old.id];
                        return;
                    }

                    const claimId = payload.new.id;
                    window.activeClaimsMap[claimId] = payload.new;

                    if (payload.eventType === 'INSERT') {
                        renderClaimCard(payload.new);
                    } else if (payload.eventType === 'UPDATE') {
                        updateClaimUI(claimId);
                    }
                })
                .subscribe();

        } catch (e) {
            console.error("Error loading claims:", e);
            $('#claims-container').html('<div class="error">Error al cargar claims.</div>');
        } finally {
            resolve();
        }
    });
}

function renderClaimCard(claim) {
    const isClaimed = claim.status === 'Reclamada';
    const firstImg = claim.image_urls && claim.image_urls.length > 0 ? claim.image_urls[0] : 'https://via.placeholder.com/300x200?text=Sin+Imagen';

    const $card = $(`
        <div class="claim-public-card" id="claim-${claim.id}">
            <div class="claim-image-wrapper">
                <img src="${firstImg}" alt="${claim.title}">
                ${isClaimed ? '<div class="claimed-stamp">RECLAMADO</div>' : ''}
                <div class="claim-price-badge">$${claim.price}</div>
            </div>
            <div class="claim-info-overlay">
                <h3 class="claim-title">${claim.title}</h3>
                <div class="claim-timer-mini" id="claim-timer-${claim.id}">
                    <i class="fas fa-clock"></i> <span class="timer-countdown">--:--:--</span>
                </div>
                ${isClaimed ? `<div class="claim-winner-info"><i class="fas fa-handshake"></i> Por: ${claim.winner_name}</div>` : ''}
            </div>
        </div>
    `);

    $card.on('click', () => {
        if (isDragging) return;
        openClaimDetail(claim);
    });
    $('#claims-container').append($card);

    startClaimTimer(claim);
}

function startClaimTimer(claim) {
    if (claimTimers[claim.id]) clearInterval(claimTimers[claim.id]);

    const endDate = claim.end_date ? new Date(claim.end_date) : null;
    const startDate = claim.start_date ? new Date(claim.start_date) : null;

    if (!endDate && !startDate) {
        $(`#claim-timer-${claim.id}`).hide();
        return;
    }

    const update = () => {
        const now = new Date().getTime();
        const $miniTimer = $(`#claim-timer-${claim.id} .timer-countdown`);
        const $modalTimer = (window.currentClaimId === claim.id) ? $('#claim-modal-timer') : null;

        if (startDate && now < startDate.getTime()) {
            const dist = startDate.getTime() - now;
            const hours = Math.floor(dist / (1000 * 60 * 60));
            const minutes = Math.floor((dist % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((dist % (1000 * 60)) / 1000);
            const str = `Inicia en ${hours.toString().padStart(2,'0')}:${minutes.toString().padStart(2,'0')}:${seconds.toString().padStart(2,'0')}`;
            $miniTimer.text(str).css('color', '#00d2ff');
            if ($modalTimer) $modalTimer.text(str).css('color', '#00d2ff');
            return;
        }

        if (endDate) {
            const distance = endDate.getTime() - now;
            if (distance < 0) {
                $miniTimer.text("FINALIZADO").css('color', '#666');
                if ($modalTimer) $modalTimer.text("FINALIZADO").css('color', '#666');
                clearInterval(claimTimers[claim.id]);
                return;
            }

            const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((distance % (1000 * 60)) / 1000);
            const timeStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

            $miniTimer.text(timeStr).css('color', '#ff4757');
            if ($modalTimer) $modalTimer.text(timeStr).css('color', '#ff4757');
        } else {
            $miniTimer.text("ACTIVO").css('color', '#00ff88');
            if ($modalTimer) $modalTimer.text("ACTIVO").css('color', '#00ff88');
        }
    };

    update();
    claimTimers[claim.id] = setInterval(update, 1000);
}

function updateClaimUI(claimId) {
    const claim = window.activeClaimsMap[claimId];
    if (!claim) return;

    const isClaimed = claim.status === 'Reclamada';
    const $card = $(`#claim-${claimId}`);

    if ($card.length) {
        if (isClaimed) {
            if ($card.find('.claimed-stamp').length === 0) {
                $card.find('.claim-image-wrapper').append('<div class="claimed-stamp">RECLAMADO</div>');
            }
            if ($card.find('.claim-winner-info').length === 0) {
                $card.find('.claim-info-overlay').append(`<div class="claim-winner-info"><i class="fas fa-handshake"></i> Por: ${claim.winner_name}</div>`);
            } else {
                $card.find('.claim-winner-info').html(`<i class="fas fa-handshake"></i> Por: ${claim.winner_name}`);
            }
        }
    }

    if (window.currentClaimId === claimId) {
        if (isClaimed) {
            $('#claim-action-container').hide();
            $('#claim-winner-display').show();
            $('#claim-winner-name').text(claim.winner_name);
            $('#claim-claimed-at').text('Reclamado el ' + new Date(claim.claimed_at).toLocaleString());
        } else {
            $('#claim-action-container').show();
            $('#claim-winner-display').hide();
        }
    }
}

async function openClaimDetail(claim) {
    window.currentClaimId = claim.id;
    const $modal = $('#claim-detail-modal');

    $('#claim-modal-title').text(claim.title);
    $('#claim-modal-desc').text(claim.description || 'Sin descripción.');
    $('#claim-modal-price').text(`$${claim.price}`);

    const $swiperWrapper = $('#claim-modal-images-container');
    $swiperWrapper.empty();
    (claim.image_urls || []).forEach(url => {
        $swiperWrapper.append(`<div class="swiper-slide"><img src="${url}" style="width:100%; height:100%; object-fit:contain;"></div>`);
    });

    if (window.claimSwiper) window.claimSwiper.destroy();
    window.claimSwiper = new Swiper('#claim-modal-images-swiper', {
        pagination: { el: '.swiper-pagination', clickable: true },
        navigation: true
    });

    updateClaimUI(claim.id);

    $('#btn-claim-now').off('click').on('click', () => handleClaimAction(claim.id));

    $modal.addClass('active');
    $('body').addClass('modal-open');
}

async function handleClaimAction(claimId) {
    if (!window.currentUser || !window.currentUser.id) {
        Swal.fire({
            title: '¿Quieres reclamar este producto?',
            text: 'Para participar y llevarte este producto, primero debes formar parte de VikingTCG.',
            icon: 'info',
            showCancelButton: true,
            confirmButtonText: '¡Entrar!',
            confirmButtonColor: '#00d2ff'
        }).then((result) => { if (result.isConfirmed) window.location.href = 'index.html'; });
        return;
    }

    const { isConfirmed } = await Swal.fire({
        title: '¿RECLAMAR AHORA?',
        text: 'Si eres el primero, el producto será tuyo.',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: '¡SÍ, LO QUIERO!',
        confirmButtonColor: '#00ff88'
    });

    if (!isConfirmed) return;

    Swal.fire({ title: 'Procesando...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });

    try {
        const claimantName = window.currentUser.store_name || window.currentUser.username || 'Usuario';
        const { data, error } = await _supabase.rpc('claim_product', {
            p_claim_id: claimId,
            p_claimant_id: window.currentUser.id,
            p_claimant_name: claimantName
        });

        if (error) throw error;

        if (data === true) {
            Swal.fire({
                title: '¡FELICIDADES!',
                text: 'Has reclamado el producto con éxito. El vendedor te contactará pronto.',
                icon: 'success',
                confirmButtonColor: '#00ff88'
            });
            if (window.botInstance) window.botInstance.say("¡Increíble! Fuiste el más rápido. El producto es tuyo.");
        } else {
            Swal.fire('¡Muy lento!', 'Alguien más reclamó este producto justo antes que tú.', 'error');
        }
    } catch (e) {
        console.error(e);
        Swal.fire('Error', 'No se pudo procesar el reclamo: ' + e.message, 'error');
    }
}

$(document).on('click', '#close-claim-modal-public, #claim-detail-modal', function(e) {
    // Check if clicked element is the background overlay, the "X" button, or an element within the "X" button
    const isCloseBtn = $(e.target).attr('id') === 'close-claim-modal-public' || $(e.target).closest('#close-claim-modal-public').length > 0;
    const isOverlay = e.target === this;

    if (isCloseBtn || isOverlay) {
        $('#claim-detail-modal').removeClass('active');
        $('body').removeClass('modal-open');
        window.currentClaimId = null;
    }
});

// Image zoom for public claim modal
$(document).on('click', '#claim-modal-images-container img', function() {
    const src = $(this).attr('src');
    if (!src) return;

    // Reuse existing image-overlay logic for zoom
    $('#expanded-image').attr('src', src);
    $('#card-3d-container').hide(); // Hide 3D container for simple image zoom
    $('#expanded-image').show();
    $('#visitor-card-info').hide();
    $('#btn-share-card-modal, #btn-add-to-cart, #wishlist-contact-buttons').hide();

    $('#image-overlay').addClass('active');
});

async function showGeneralEventDetails(id) {
    try {
        const { data: event, error } = await _supabase.from('events').select('*').eq('id', id).single();
        if (error) throw error;

        $('#ed-name').text(event.name);
        $('#ed-desc').text(event.description || 'Sin descripción.');
        if (event.image_url) {
            $('#ed-image').attr('src', event.image_url).show();
        } else {
            $('#ed-image').hide();
        }

        $('#event-details-overlay').addClass('active');
    } catch (e) {
        console.error(e);
        Swal.fire('Error', 'No se pudieron cargar los detalles del evento.', 'error');
    }
}

// --- PUBLIC INVESTMENTS ---

async function loadPublicInvestmentCategories() {
    return new Promise(async (resolve) => {
        let userId = window.currentStoreId;
        const identifier = window.currentStoreIdentifier || new URLSearchParams(window.location.search).get('id') || new URLSearchParams(window.location.search).get('store') || new URLSearchParams(window.location.search).get('user');

        if (!userId && identifier) {
            const user = await resolveUser(identifier);
            if (user) {
                userId = user.id;
                window.currentStoreId = userId;
            }
        }

        $('#public-investment-categories').show().html('<div class="loading">Cargando colecciones...</div>');
        $('#public-investment-cards').hide();
        $('#public-inv-header, #public-investment-tabs').hide();

        let query = _supabase
            .from('investment_categories')
            .select('*')
            .order('position', { ascending: true });

        if (userId) {
            query = query.eq('user_id', userId);
        }

        const { data: categories, error } = await query;

        if (error || !categories) {
            console.error("Error loading public investment categories:", error);
            $('#public-investment-categories').html('<div class="error">Error al cargar inversiones.</div>');
            resolve();
            return;
        }

        const publicCategories = categories.filter(cat => cat.is_public !== false);

        if (publicCategories.length === 0) {
            $('#public-investment-categories').html('<div class="empty">No hay colecciones de inversión públicas.</div>');
            resolve();
            return;
        }

        const $container = $('#public-investment-categories');
        $container.empty();

        publicCategories.forEach(cat => {
            const $card = $(`
                <div class="pub-inv-vault" data-id="${cat.id}">
                    <div class="pub-inv-vault-cover">
                        <div class="pub-inv-vault-cover-inner">
                            <i class="fas fa-book-open pub-inv-vault-icon"></i>
                        </div>
                    </div>
                    <div class="pub-inv-vault-body">
                        <h3 class="pub-inv-vault-name">${escapeHtml(cat.name)}</h3>
                        <div class="pub-inv-vault-meta">Colección</div>
                        <button type="button" class="pub-inv-vault-btn">Ver colección <i class="fas fa-arrow-right"></i></button>
                    </div>
                </div>
            `);
            $card.on('click', () => openPublicInvestmentCategory(cat));
            $container.append($card);
        });
        resolve();
    });
}

window.showPublicInvestmentCategories = function() {
    loadPublicInvestmentCategories();
};

let currentPublicInvCategory = null;
let currentPublicInvMode = 'album';
let publicInvCards = [];

async function openPublicInvestmentCategory(cat) {
    currentPublicInvCategory = cat;
    $('#public-inv-title').text(cat.name.toUpperCase());
    $('#public-inv-header, #public-investment-tabs').show();
    $('#public-investment-categories').hide();
    $('#public-investment-cards').show().html('<div class="loading">Cargando cartas...</div>');

    // Solo se piden las cartas públicas: las privadas no se descargan ni se
    // envían al navegador, así el link público no gasta ancho de banda de más
    // y las cartas se reacomodan sin huecos. El filtro del cliente se mantiene
    // como respaldo y `is.null` cubre filas antiguas sin el campo.
    const baseCardsQuery = () => _supabase
        .from('investment_cards')
        .select('*')
        .eq('category_id', cat.id)
        .order('position', { ascending: true });

    let { data: cards, error } = await baseCardsQuery().or('is_public.eq.true,is_public.is.null');
    if (error && /is_public/i.test(error.message || '')) {
        // Proyecto sin la migración D: se filtra en el cliente más abajo.
        ({ data: cards, error } = await baseCardsQuery());
    }

    if (error) {
        $('#public-investment-cards').html('<div class="error">Error al cargar cartas.</div>');
        return;
    }

    // Filter out private cards so public cards reflow gaplessly
    publicInvCards = (cards || []).filter(c => c.is_public !== false);
    renderPublicInvestmentCards();
}

$(document).on('click', '#public-investment-tabs .tab-pill', function() {
    $('#public-investment-tabs .tab-pill').removeClass('active');
    $(this).addClass('active');
    currentPublicInvMode = $(this).data('mode');
    renderPublicInvestmentCards();
});

function renderPublicInvestmentCards() {
    const $container = $('#public-investment-cards');
    $container.empty();

    if (publicInvCards.length === 0) {
        $container.html('<div class="empty">No hay cartas en esta colección.</div>');
        return;
    }

    // Reuse rendering functions if they are global, otherwise replicate logic
    // For simplicity in app.js, we'll replicate the core rendering logic
    if (currentPublicInvMode === 'album') {
        renderPublicInvAlbumMode($container);
    } else if (currentPublicInvMode === 'slide') {
        renderPublicInvSlideMode($container);
    } else {
        renderPublicInvListMode($container);
    }
}

// En el link público siempre se muestra el precio de venta (lo que el dueño
// pide por la carta). Solo si no hay precio de venta fijado se usa el de
// mercado como respaldo para no mostrar $0.00.
function publicInvSalePrice(card) {
    const sale = parseFloat(card && card.sale_price);
    if (Number.isFinite(sale) && sale > 0) return sale;
    const market = parseFloat(card && card.current_price);
    return Number.isFinite(market) && market > 0 ? market : 0;
}

function publicInvPriceLabel(card) {
    return `$${publicInvSalePrice(card).toFixed(2)}`;
}

function publicInvIsAvailable(card) {
    if (!card || card.is_available === false || card.is_sold === true) return false;
    // Stock 0 = agotado aunque el interruptor de disponibilidad siga encendido.
    const rawQty = card.quantity;
    if (rawQty === null || rawQty === undefined || rawQty === '') return true;
    const qty = parseInt(rawQty, 10);
    return !Number.isFinite(qty) || qty > 0;
}

function renderPublicInvAlbumMode($container) {
    $container.addClass('investment-album-layout').removeClass('investment-list-layout investment-slide-layout');

    const gridLayout = (currentPublicInvCategory && currentPublicInvCategory.grid_layout) ? currentPublicInvCategory.grid_layout : '3x3';
    let numSlots = 9;
    if (gridLayout === '4x3') numSlots = 12;
    else if (gridLayout === '4x4') numSlots = 16;
    else if (gridLayout === '2x2') numSlots = 4;
    else if (gridLayout === '1x1') numSlots = 1;

    $container.removeClass('inv-album-3x3 inv-album-4x3 inv-album-4x4 inv-album-2x2 inv-album-1x1').addClass(`inv-album-${gridLayout}`);

    // En escritorio se mantiene el tamaño de siempre. En móvil, los álbumes 4x3
    // (cartas muy pequeñas) aprovechan casi todo el ancho del contenedor para
    // agrandar la carta; el resto de layouts conserva el cálculo habitual.
    let width, height;
    ({ width, height } = typeof window.getAlbumSize === 'function' ? window.getAlbumSize($container) : { width: 600, height: 420 });
    if (window.innerWidth <= 768 && gridLayout === '4x3') {
        const containerWidth = $container.width() || $(window).width();
        width = Math.max(240, containerWidth - 2);
        height = Math.floor(width * (420 / 600));
    }

    const $albumWrapper = $(`<div class="album-wrapper" style="width: ${width}px; height: ${height}px;"><div class="album public-inv-album"></div></div>`);
    const $album = $albumWrapper.find('.album');
    $container.append($albumWrapper);

    const coverLabel = `
        <div class="pub-inv-cover-label">
            <i class="fas fa-book-open"></i>
            <span>${escapeHtml((currentPublicInvCategory && currentPublicInvCategory.name) || 'Colección')}</span>
        </div>`;

    $album.append(`
        <div class="page cover-page">
            <div class="textured-cover style-cosmic" style="background-color: #000000; width: 100%; height: 100%; border: none;"></div>
            ${coverLabel}
        </div>
    `);

    for (let i = 0; i < publicInvCards.length; i += numSlots) {
        const pageCards = publicInvCards.slice(i, i + numSlots);
        const $page = $('<div class="page album-page"></div>');
        const $grid = $(`<div class="grid-container grid-layout-${gridLayout}"></div>`);

        for (let j = 0; j < numSlots; j++) {
            const card = pageCards[j];
            const $slot = $('<div class="card-slot pub-inv-slot"></div>');
            if (card) {
                $slot.attr('data-id', card.id).css('cursor', 'pointer');
                const isUnavailable = !publicInvIsAvailable(card);
                const stampOverlay = isUnavailable ? `<div class="inv-stamp-unavailable">AGOTADO</div>` : '';

                $slot.append(`
                    <img src="${optImg(card.image_url, 400)}" class="tcg-card" alt="${escapeHtml(card.card_name || 'Carta')}">
                    ${stampOverlay}
                    <div class="pub-inv-slot-price">${publicInvPriceLabel(card)}</div>
                    <button type="button" class="zoom-btn pub-inv-slot-zoom" aria-label="Ver ${escapeHtml(card.card_name || 'carta')}"><i class="fas fa-search"></i></button>
                `);
                // La lupa abre el popup sin girar la hoja. En móvil turn.js gira la
                // hoja al tocar cualquier punto de la página, así que el toque de la
                // lupa se frena en fase de captura (app.js: protectedElements incluye
                // .zoom-btn) y además aquí se corta la propagación del click para que
                // no llegue al handler global de .card-slot.
                $slot.find('.pub-inv-slot-zoom').on('click', function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    e.stopImmediatePropagation();
                    openPublicInvestmentCardModal(card);
                }).on('mousedown touchstart pointerdown', function(e) {
                    e.stopPropagation();
                    e.stopImmediatePropagation();
                });
                if (card.show_foil && card.holo_effect && typeof window.applyFoilToElement === 'function') {
                    window.applyFoilToElement($slot, card.holo_effect, card.custom_mask_url);
                }
                $slot.on('click', function(e) {
                    e.stopPropagation();
                    e.preventDefault();
                    // En móvil, turn.js se queda con el toque del cuerpo de la carta
                    // (gira la hoja); el popup se abre solo con la lupa. Así el
                    // comportamiento es igual que en el binder privado.
                    if (window.innerWidth <= 768) return;
                    openPublicInvestmentCardModal(card);
                });
            }
            $grid.append($slot);
        }
        $page.append($grid);
        $album.append($page);
    }

    if ($album.find('.page').length % 2 !== 0) {
        $album.append('<div class="page album-page"></div>');
    }

    $album.append('<div class="page cover-page"><div class="textured-cover style-cosmic" style="background-color: #000000; width: 100%; height: 100%; border: none;"></div></div>');

    setTimeout(() => {
        $album.turn({
            width: width,
            height: height,
            autoCenter: false,
            noCenter: true,
            display: 'double',
            gradients: false,
            acceleration: true,
            elevation: 50,
            duration: 800
        });
    }, 100);
}

function renderPublicInvSlideMode($container) {
    $container.addClass('investment-slide-layout').removeClass('investment-list-layout investment-album-layout');
    const swiperId = `pub-inv-swiper-${Date.now()}`;
    const $swiper = $(`
        <div class="swiper ${swiperId} pub-inv-swiper">
            <div class="swiper-wrapper">
                ${publicInvCards.map(card => {
                    const isUnavailable = !publicInvIsAvailable(card);
                    const stampOverlay = isUnavailable ? `<div class="inv-stamp-unavailable">AGOTADO</div>` : '';
                    return `
                    <div class="swiper-slide pub-inv-slide" data-id="${card.id}"
                         data-show-foil="${card.show_foil}" data-holo="${card.holo_effect || ''}" data-mask="${card.custom_mask_url || ''}">
                        <div class="pub-inv-slide-media">
                            <img src="${optImg(card.image_url, 400)}" alt="${escapeHtml(card.card_name || 'Carta')}">
                            ${stampOverlay}
                        </div>
                        <div class="pub-inv-slide-body">
                            <h4>${escapeHtml(card.card_name || 'Carta')}</h4>
                            <p>${escapeHtml(card.set_name || '')}${card.rarity ? ' · ' + escapeHtml(card.rarity) : ''}</p>
                            <div class="pub-inv-slide-price">${publicInvPriceLabel(card)}</div>
                        </div>
                    </div>
                `}).join('')}
            </div>
        </div>
    `);
    $container.append($swiper);

    const swiper = new Swiper(`.${swiperId}`, {
        effect: "cards",
        grabCursor: true,
        centeredSlides: true,
        slidesPerView: 'auto',
        slideToClickedSlide: true,
        preventClicks: false
    });

    // Apply foil to slides
    $container.find('.swiper-slide').each(function(idx) {
        const card = publicInvCards[idx];
        if (card && card.show_foil && card.holo_effect && typeof window.applyFoilToElement === 'function') {
            window.applyFoilToElement($(this), card.holo_effect, card.custom_mask_url);
        }
    });

    let isSwiperDragging = false;
    $container.find('.swiper-slide').on('pointerdown touchstart', function() {
        isSwiperDragging = false;
    }).on('pointermove touchmove', function() {
        isSwiperDragging = true;
    }).on('click', function(e) {
        if (isSwiperDragging) return;
        e.stopPropagation();
        e.preventDefault();
        const cardId = $(this).attr('data-id');
        const card = publicInvCards.find(c => String(c.id) === String(cardId));
        if (card) {
            openPublicInvestmentCardModal(card);
        }
    });
}

function renderPublicInvListMode($container) {
    // Modo columnas: 6 por fila en PC y 3 por fila en móvil. La carta muestra
    // solo imagen, nombre, rareza (recortada si no cabe) y precio; el sello
    // AGOTADO va sobre la imagen. El popup con el resto de datos se abre al
    // tocar la carta.
    $container.addClass('investment-list-layout').removeClass('investment-slide-layout investment-album-layout');
    const $grid = $('<div class="pub-inv-grid"></div>');

    publicInvCards.forEach(card => {
        const isUnavailable = !publicInvIsAvailable(card);
        const stampOverlay = isUnavailable ? `<div class="inv-stamp-unavailable">AGOTADO</div>` : '';
        const rarity = (card.rarity || '').trim();
        const rarityHtml = rarity ? `<div class="pub-inv-grid-rarity">${escapeHtml(rarity)}</div>` : '';

        const $item = $(`
            <div class="pub-inv-grid-card" data-id="${card.id}" tabindex="0" role="button">
                <div class="pub-inv-grid-media">
                    <img src="${optImg(card.image_url, 400)}" alt="${escapeHtml(card.card_name || 'Carta')}" loading="lazy" decoding="async">
                    ${stampOverlay}
                </div>
                <div class="pub-inv-grid-body">
                    <div class="pub-inv-grid-name">${escapeHtml(card.card_name || 'Carta')}</div>
                    ${rarityHtml}
                    <div class="pub-inv-grid-price">${publicInvPriceLabel(card)}</div>
                </div>
            </div>
        `);
        if (card.show_foil && card.holo_effect && typeof window.applyFoilToElement === 'function') {
            window.applyFoilToElement($item.find('.pub-inv-grid-media'), card.holo_effect, card.custom_mask_url);
        }
        $item.on('click', function(e) {
            e.stopPropagation();
            e.preventDefault();
            openPublicInvestmentCardModal(card);
        }).on('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openPublicInvestmentCardModal(card);
            }
        });
        $grid.append($item);
    });
    $container.append($grid);
}

const publicInvZoomState = {
    images: [],
    index: 0,
    scale: 1,
    baseW: 0,
    baseH: 0,
    naturalW: 0,
    naturalH: 0,
    x: 0,
    y: 0,
    pointers: new Map(),
    drag: null,
    pinch: null,
    tap: null,
    lastTap: 0,
    lastTapX: 0,
    lastTapY: 0
};

function publicInvGalleryImages(card) {
    if (!card) return [];
    const extras = (Array.isArray(card.extra_images) ? card.extra_images : [])
        .filter(u => u && typeof u === 'string' && u.trim());
    return [card.image_url, ...extras].filter(u => u && typeof u === 'string' && u.trim());
}

function selectPublicInvImage(index) {
    const images = publicInvZoomState.images || [];
    if (!images.length) return;
    index = Math.max(0, Math.min(images.length - 1, index));
    publicInvZoomState.index = index;
    const url = images[index];
    $('#public-inv-modal-img').attr('src', window.optImg ? window.optImg(url, 800) : url);
    $('#public-inv-modal-extra-images .pub-inv-thumb')
        .removeClass('active')
        .eq(index)
        .addClass('active');
}

function openPublicInvZoom(index) {
    const images = publicInvZoomState.images || [];
    if (!images.length) return;
    publicInvZoomState.index = Math.max(0, Math.min(images.length - 1, index || 0));
    $('#public-inv-zoom').addClass('active').attr('aria-hidden', 'false');
    renderPublicInvZoomThumbs();
    loadPublicInvZoomImage();
}

function closePublicInvZoom() {
    $('#public-inv-zoom').removeClass('active').attr('aria-hidden', 'true');
    publicInvZoomState.pointers.clear();
    publicInvZoomState.drag = null;
    publicInvZoomState.pinch = null;
    publicInvZoomState.tap = null;
}

function navigatePublicInvZoom(direction) {
    const total = (publicInvZoomState.images || []).length;
    if (total <= 1) return;
    publicInvZoomState.index = (publicInvZoomState.index + direction + total) % total;
    loadPublicInvZoomImage();
}

function renderPublicInvZoomThumbs() {
    const $thumbs = $('#public-inv-zoom-thumbs');
    $thumbs.empty();
    const images = publicInvZoomState.images || [];
    if (images.length <= 1) {
        $thumbs.hide();
        return;
    }
    images.forEach((url, index) => {
        const src = window.optImg ? window.optImg(url, 120) : url;
        const $thumb = $(`<button type="button" class="pub-inv-zoom-thumb" aria-label="Ver imagen ${index + 1}"><img src="${src}" alt="" loading="lazy" decoding="async"></button>`);
        $thumb.on('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            publicInvZoomState.index = index;
            loadPublicInvZoomImage();
        });
        $thumbs.append($thumb);
    });
    $thumbs.show();
    updatePublicInvZoomThumbs();
}

function updatePublicInvZoomThumbs() {
    $('#public-inv-zoom-thumbs .pub-inv-zoom-thumb')
        .removeClass('active')
        .eq(publicInvZoomState.index)
        .addClass('active');
}

function updatePublicInvZoomNav() {
    const many = (publicInvZoomState.images || []).length > 1;
    $('#public-inv-zoom-prev, #public-inv-zoom-next').toggle(many);
}

function loadPublicInvZoomImage() {
    const url = publicInvZoomState.images[publicInvZoomState.index];
    if (!url) return;
    const img = document.getElementById('public-inv-zoom-img');
    publicInvZoomState.naturalW = 0;
    publicInvZoomState.naturalH = 0;
    img.style.opacity = '0';
    let handled = false;
    img.onload = function() {
        if (handled) return;
        handled = true;
        publicInvZoomState.naturalW = this.naturalWidth || 1;
        publicInvZoomState.naturalH = this.naturalHeight || 1;
        fitPublicInvZoomImage();
        this.style.opacity = '1';
    };
    img.src = window.optImg ? window.optImg(url, 1600) : url;
    if (img.complete && img.naturalWidth) {
        img.onload();
    }
    updatePublicInvZoomThumbs();
    updatePublicInvZoomNav();
}

function fitPublicInvZoomImage() {
    const stage = document.getElementById('public-inv-zoom-stage');
    const img = document.getElementById('public-inv-zoom-img');
    if (!stage || !img) return;
    const rect = stage.getBoundingClientRect();
    const nw = publicInvZoomState.naturalW;
    const nh = publicInvZoomState.naturalH;
    if (!nw || !nh || !rect.width || !rect.height) return;
    const fit = Math.min(rect.width / nw, rect.height / nh);
    publicInvZoomState.baseW = nw * fit;
    publicInvZoomState.baseH = nh * fit;
    publicInvZoomState.scale = 1;
    publicInvZoomState.x = (rect.width - publicInvZoomState.baseW) / 2;
    publicInvZoomState.y = (rect.height - publicInvZoomState.baseH) / 2;
    img.style.width = publicInvZoomState.baseW + 'px';
    img.style.height = publicInvZoomState.baseH + 'px';
    applyPublicInvZoomTransform();
}

function applyPublicInvZoomTransform() {
    const img = document.getElementById('public-inv-zoom-img');
    if (!img) return;
    img.style.transform = `translate(${publicInvZoomState.x}px, ${publicInvZoomState.y}px) scale(${publicInvZoomState.scale})`;
}

function clampPublicInvZoomPan() {
    const stage = document.getElementById('public-inv-zoom-stage');
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const width = publicInvZoomState.baseW * publicInvZoomState.scale;
    const height = publicInvZoomState.baseH * publicInvZoomState.scale;
    if (width <= rect.width) publicInvZoomState.x = (rect.width - width) / 2;
    else publicInvZoomState.x = Math.min(0, Math.max(rect.width - width, publicInvZoomState.x));
    if (height <= rect.height) publicInvZoomState.y = (rect.height - height) / 2;
    else publicInvZoomState.y = Math.min(0, Math.max(rect.height - height, publicInvZoomState.y));
}

function zoomPublicInvAt(newScale, px, py) {
    const state = publicInvZoomState;
    newScale = Math.max(1, Math.min(6, newScale));
    if (!state.baseW || newScale === state.scale) return;
    const imageX = (px - state.x) / state.scale;
    const imageY = (py - state.y) / state.scale;
    state.scale = newScale;
    state.x = px - imageX * newScale;
    state.y = py - imageY * newScale;
    clampPublicInvZoomPan();
    applyPublicInvZoomTransform();
}

function panPublicInvBy(dx, dy) {
    const state = publicInvZoomState;
    if (state.scale <= 1) return;
    state.x += dx;
    state.y += dy;
    clampPublicInvZoomPan();
    applyPublicInvZoomTransform();
}

function togglePublicInvZoomAt(clientX, clientY) {
    const stage = document.getElementById('public-inv-zoom-stage');
    if (!stage) return;
    if (publicInvZoomState.scale > 1.05) {
        fitPublicInvZoomImage();
        return;
    }
    const rect = stage.getBoundingClientRect();
    zoomPublicInvAt(2.5, clientX - rect.left, clientY - rect.top);
}

document.addEventListener('pointerdown', function(e) {
    const stage = e.target.closest ? e.target.closest('#public-inv-zoom-stage') : null;
    if (!stage) return;
    e.preventDefault();
    const state = publicInvZoomState;
    state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (state.pointers.size === 1) {
        state.drag = { x: e.clientX, y: e.clientY };
        state.tap = { time: Date.now(), x: e.clientX, y: e.clientY, moved: false };
        if (state.scale > 1) stage.classList.add('is-dragging');
    } else if (state.pointers.size === 2) {
        const points = Array.from(state.pointers.values());
        state.drag = null;
        state.pinch = {
            distance: Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y),
            scale: state.scale
        };
        stage.classList.add('is-dragging');
    }
}, { passive: false });

document.addEventListener('pointermove', function(e) {
    const state = publicInvZoomState;
    if (!state.pointers.has(e.pointerId)) return;
    e.preventDefault();
    state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (state.tap) {
        const dx = e.clientX - state.tap.x;
        const dy = e.clientY - state.tap.y;
        if (Math.hypot(dx, dy) > 10) state.tap.moved = true;
    }
    if (state.pointers.size === 2 && state.pinch) {
        const points = Array.from(state.pointers.values());
        const distance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
        if (state.pinch.distance > 0) {
            const stage = document.getElementById('public-inv-zoom-stage');
            const rect = stage.getBoundingClientRect();
            const midX = (points[0].x + points[1].x) / 2 - rect.left;
            const midY = (points[0].y + points[1].y) / 2 - rect.top;
            zoomPublicInvAt(state.pinch.scale * (distance / state.pinch.distance), midX, midY);
        }
    } else if (state.pointers.size === 1 && state.drag) {
        panPublicInvBy(e.clientX - state.drag.x, e.clientY - state.drag.y);
        state.drag.x = e.clientX;
        state.drag.y = e.clientY;
    }
}, { passive: false });

document.addEventListener('pointerup', function(e) {
    const state = publicInvZoomState;
    if (!state.pointers.has(e.pointerId)) return;
    state.pointers.delete(e.pointerId);
    if (state.pointers.size === 0) {
        const stage = document.getElementById('public-inv-zoom-stage');
        if (stage) stage.classList.remove('is-dragging');
        if (state.tap && !state.tap.moved && Date.now() - state.tap.time < 260) {
            const now = Date.now();
            const isDouble = now - state.lastTap < 320 &&
                Math.hypot(e.clientX - state.lastTapX, e.clientY - state.lastTapY) < 30;
            if (isDouble) {
                togglePublicInvZoomAt(e.clientX, e.clientY);
                state.lastTap = 0;
            } else {
                state.lastTap = now;
                state.lastTapX = e.clientX;
                state.lastTapY = e.clientY;
            }
        }
        state.drag = null;
        state.pinch = null;
        state.tap = null;
    } else if (state.pointers.size === 1) {
        const point = Array.from(state.pointers.values())[0];
        state.drag = { x: point.x, y: point.y };
        state.pinch = null;
        state.tap = null;
    }
});

document.addEventListener('pointercancel', function(e) {
    const state = publicInvZoomState;
    state.pointers.delete(e.pointerId);
    if (state.pointers.size === 0) {
        const stage = document.getElementById('public-inv-zoom-stage');
        if (stage) stage.classList.remove('is-dragging');
        state.drag = null;
        state.pinch = null;
        state.tap = null;
    }
});

document.addEventListener('wheel', function(e) {
    const stage = e.target.closest ? e.target.closest('#public-inv-zoom-stage') : null;
    if (!stage) return;
    e.preventDefault();
    const rect = stage.getBoundingClientRect();
    const factor = Math.exp(-e.deltaY * 0.0015);
    zoomPublicInvAt(publicInvZoomState.scale * factor, e.clientX - rect.left, e.clientY - rect.top);
}, { passive: false });

$(document).on('click.pubInvZoom', '#public-inv-zoom-close', function(e) {
    e.preventDefault();
    closePublicInvZoom();
});

$(document).on('click.pubInvZoom', '#public-inv-zoom', function(e) {
    if (e.target === this) closePublicInvZoom();
});

$(document).on('click.pubInvZoom', '#public-inv-zoom-prev', function(e) {
    e.preventDefault();
    e.stopPropagation();
    navigatePublicInvZoom(-1);
});

$(document).on('click.pubInvZoom', '#public-inv-zoom-next', function(e) {
    e.preventDefault();
    e.stopPropagation();
    navigatePublicInvZoom(1);
});

document.addEventListener('keydown', function(e) {
    if (!$('#public-inv-zoom').hasClass('active')) return;
    if (e.key === 'Escape') {
        e.preventDefault();
        closePublicInvZoom();
    } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        navigatePublicInvZoom(-1);
    } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        navigatePublicInvZoom(1);
    }
});

window.addEventListener('resize', function() {
    if (!$('#public-inv-zoom').hasClass('active')) return;
    if (publicInvZoomState.scale <= 1.01) {
        fitPublicInvZoomImage();
    } else {
        clampPublicInvZoomPan();
        applyPublicInvZoomTransform();
    }
});

function openPublicInvestmentCardModal(card) {
    if (!card) return;
    window.currentPublicInvCard = card;
    const galleryImages = publicInvGalleryImages(card);
    const mainImage = galleryImages.length
        ? (window.optImg ? window.optImg(galleryImages[0], 800) : galleryImages[0])
        : 'https://vikingtcg.xyz/favi.png';
    $('#public-inv-modal-img').attr('src', mainImage);

    const cardName = (card.card_name || '').trim();
    $('#public-inv-modal-title').text(cardName || 'Carta');

    // Solo se muestran los datos que el dueño llenó: si un campo está vacío se
    // oculta su bloque en vez de mostrar un texto de relleno.
    const setText = [card.set_name, card.set_number ? '#' + card.set_number : '']
        .map(v => (v || '').trim())
        .filter(Boolean)
        .join(' ');
    $('#public-inv-modal-set').text(setText).toggle(!!setText);

    $('#public-inv-modal-price').text(publicInvPriceLabel(card));

    const rarity = (card.rarity || '').trim();
    $('#public-inv-modal-rarity').text(rarity);
    $('#public-inv-modal-rarity-fact').toggle(!!rarity);

    const isAvailable = publicInvIsAvailable(card);
    const rawQty = card.quantity;
    const hasQty = rawQty !== null && rawQty !== undefined && rawQty !== ''
        && Number.isFinite(parseInt(rawQty, 10));
    const availableQty = hasQty ? Math.max(0, parseInt(rawQty, 10)) : 0;
    const maxQty = hasQty ? Math.max(1, availableQty) : 99;
    $('#public-inv-modal-qty').text(isAvailable ? availableQty : 0);
    $('#public-inv-modal-qty-fact').toggle(hasQty);

    $('#public-inv-modal-status')
        .text(isAvailable ? 'Disponible' : 'Agotado')
        .toggleClass('is-unavailable', !isAvailable);
    $('#public-inv-modal-status-fact').show();

    if (!isAvailable) {
        $('#public-inv-modal-stamp').html('<div class="inv-stamp-unavailable">AGOTADO</div>').show();
    } else {
        $('#public-inv-modal-stamp').empty().hide();
    }

    if (card.notes && card.notes.trim()) {
        $('#public-inv-modal-notes').text(card.notes);
        $('#public-inv-modal-notes-container').show();
    } else {
        $('#public-inv-modal-notes-container').hide();
    }

    // Quantity selector + add to cart
    const $qty = $('#pub-inv-qty-input');
    $qty.attr('max', maxQty).attr('min', 1).val(1);
    $('#btn-public-inv-add-cart')
        .prop('disabled', !isAvailable)
        .toggleClass('is-disabled', !isAvailable)
        .html(isAvailable ? '<i class="fas fa-cart-plus"></i> Agregar al carrito' : '<i class="fas fa-ban"></i> Agotado');

    // Images gallery: main image from the DB first; extras as thumbnails below.
    publicInvZoomState.images = galleryImages;
    publicInvZoomState.index = 0;

    const $extraContainer = $('#public-inv-modal-extra-images');
    $extraContainer.empty();
    if (galleryImages.length > 1) {
        galleryImages.forEach((imgUrl, idx) => {
            const thumbSrc = (window.optImg ? window.optImg(imgUrl, 120) : imgUrl);
            const $thumb = $(`<button type="button" class="pub-inv-thumb${idx === 0 ? ' active' : ''}" aria-label="Ver imagen ${idx + 1}"><img src="${thumbSrc}" alt="Vista ${idx + 1}" loading="lazy" decoding="async"></button>`);
            $thumb.on('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                selectPublicInvImage(idx);
            });
            $extraContainer.append($thumb);
        });
        $extraContainer.show();
    } else {
        $extraContainer.hide();
    }

    $('#public-inv-modal-img')
        .off('click.pubInvZoom')
        .on('click.pubInvZoom', function(e) {
            e.preventDefault();
            openPublicInvZoom(publicInvZoomState.index);
        });
    $('#public-inv-modal-zoom-btn')
        .toggle(galleryImages.length > 0)
        .off('click.pubInvZoom')
        .on('click.pubInvZoom', function(e) {
            e.preventDefault();
            e.stopPropagation();
            openPublicInvZoom(publicInvZoomState.index);
        });

    $('#public-inv-card-modal').addClass('active');
    $('body').addClass('modal-open');
}

$(document).on('click', '#pub-inv-qty-minus', function() {
    const $qty = $('#pub-inv-qty-input');
    let cur = parseInt($qty.val()) || 1;
    if (cur > 1) $qty.val(cur - 1);
});

$(document).on('click', '#pub-inv-qty-plus', function() {
    const $qty = $('#pub-inv-qty-input');
    const max = Math.max(1, parseInt($qty.attr('max')) || 1);
    let cur = parseInt($qty.val()) || 1;
    if (cur < max) $qty.val(cur + 1);
});

$(document).on('change input', '#pub-inv-qty-input', function() {
    const max = Math.max(1, parseInt($(this).attr('max')) || 1);
    let cur = parseInt($(this).val()) || 1;
    if (cur < 1) cur = 1;
    if (cur > max) cur = max;
    $(this).val(cur);
});

$(document).on('click', '#btn-public-inv-add-cart', function(e) {
    e.preventDefault();
    const card = window.currentPublicInvCard;
    if (!card || !publicInvIsAvailable(card)) return;
    const rawQty = card.quantity;
    const hasQty = rawQty !== null && rawQty !== undefined && rawQty !== ''
        && Number.isFinite(parseInt(rawQty, 10));
    const maxAvail = hasQty ? Math.max(1, parseInt(rawQty, 10)) : 99;
    const qty = Math.min(maxAvail, Math.max(1, parseInt($('#pub-inv-qty-input').val()) || 1));
    Cart.add({
        id: card.id,
        name: card.card_name || 'Carta',
        image_url: card.image_url || '',
        price: publicInvSalePrice(card).toFixed(2),
        rarity: card.rarity || '',
        expansion: card.set_name || '',
        quantity: maxAvail,
        type: 'investment',
        whatsapp_link: window.currentStoreContact ? window.currentStoreContact.whatsapp : null,
        messenger_link: window.currentStoreContact ? window.currentStoreContact.messenger : null
    }, qty);
    Swal.fire({
        title: '¡Añadido!',
        text: `Se agregó ${qty} copia(s) de ${card.card_name || 'la carta'} al carrito.`,
        icon: 'success',
        timer: 1600,
        showConfirmButton: false,
        toast: true,
        position: 'top-end'
    });
});

$(document).on('click', '#close-public-inv-card-modal', function() {
    $('#public-inv-card-modal').removeClass('active');
    $('body').removeClass('modal-open');
});

$(document).on('click', '#public-inv-card-modal', function(e) {
    if ($(e.target).is('#public-inv-card-modal')) {
        $('#public-inv-card-modal').removeClass('active');
        $('body').removeClass('modal-open');
    }
});

window.openAlbumExtraImageModal = function(imgUrl) {
    if (!imgUrl) return;
    Swal.fire({
        imageUrl: imgUrl,
        imageAlt: 'Imagen adicional del álbum',
        showConfirmButton: false,
        showCloseButton: true,
        background: '#0f172a',
        color: '#fff',
        customClass: {
            popup: 'custom-swal-zoom-popup',
            image: 'custom-swal-zoom-image'
        }
    });
};

function loadPublicLearnItems() {
    return new Promise(async (resolve) => {
        let userId = window.currentStoreId;
        const identifier = window.currentStoreIdentifier || new URLSearchParams(window.location.search).get('id') || new URLSearchParams(window.location.search).get('store') || new URLSearchParams(window.location.search).get('user');

        if (!userId && identifier) {
            const user = await resolveUser(identifier);
            if (user) {
                userId = user.id;
                window.currentStoreId = userId;
            }
        }

        if (!userId) {
            $('#learn-container').html('<div class="error" style="grid-column: 1/-1; padding: 40px; text-align: center;">Tienda o Usuario no encontrado.</div>');
            resolve();
            return;
        }

        $('#learn-container').html('<div class="loading" style="grid-column: 1/-1; padding: 60px; text-align: center; color: #38bdf8;"><i class="fas fa-circle-notch fa-spin fa-2x"></i><br><br>Cargando información...</div>');

        try {
            const { data: learnItems, error } = await _supabase
                .from('learn_items')
                .select('*')
                .eq('user_id', userId)
                .eq('is_public', true)
                .order('created_at', { ascending: false });

            if (error) throw error;

            if (!learnItems || learnItems.length === 0) {
                $('#learn-container').html('<div class="empty" style="grid-column: 1/-1; padding: 60px; text-align: center; color: #94a3b8;">Esta tienda aún no tiene información o guías públicas.</div>');
                resolve();
                return;
            }

            const $container = $('#learn-container');
            $container.empty();

            learnItems.forEach(item => {
                const itemType = (item.type || 'nota').toLowerCase();
                let typeLabel = 'General';
                let badgeColor = 'color: #38bdf8; background: rgba(56, 189, 248, 0.15); border-color: rgba(56, 189, 248, 0.3);';
                let titleText = escapeHtml(item.title || item.sheet_name || item.question || 'Registro');
                let bodyContent = '';

                if (itemType === 'qa') {
                    typeLabel = 'Q&A / FAQ';
                    badgeColor = 'color: #c084fc; background: rgba(168, 85, 247, 0.15); border-color: rgba(168, 85, 247, 0.3);';
                    bodyContent = `
                        <div style="margin-bottom: 8px;"><strong style="color: #38bdf8;">P:</strong> ${escapeHtml(item.question || item.title)}</div>
                        <div><strong style="color: #c084fc;">R:</strong> ${escapeHtml(item.answer || item.content)}</div>
                    `;
                } else if (itemType === 'sheet') {
                    typeLabel = 'Google Sheets';
                    badgeColor = 'color: #4ade80; background: rgba(34, 197, 94, 0.15); border-color: rgba(34, 197, 94, 0.3);';
                    bodyContent = `
                        <div style="margin-bottom: 10px;">${escapeHtml(item.content || '')}</div>
                        ${item.sheet_url ? `<a href="${escapeHtml(item.sheet_url)}" target="_blank" style="display: inline-flex; align-items: center; gap: 8px; color: #4ade80; background: rgba(34, 197, 94, 0.15); border: 1px solid rgba(34, 197, 94, 0.3); padding: 8px 14px; border-radius: 10px; font-size: 0.82rem; font-weight: 700; text-decoration: none;"><i class="fas fa-external-link-alt"></i> Abrir Google Sheets</a>` : ''}
                    `;
                } else if (itemType === 'file') {
                    typeLabel = 'Documento';
                    badgeColor = 'color: #fb923c; background: rgba(249, 115, 22, 0.15); border-color: rgba(249, 115, 22, 0.3);';
                    bodyContent = `<div>${escapeHtml(item.content || '')}</div>`;
                } else {
                    typeLabel = 'Nota / Guía';
                    badgeColor = 'color: #38bdf8; background: rgba(56, 189, 248, 0.15); border-color: rgba(56, 189, 248, 0.3);';
                    bodyContent = `<div>${escapeHtml(item.content)}</div>`;
                }

                const categoryLabel = item.category ? `<span style="font-size: 0.72rem; font-weight: 700; color: #94a3b8; background: rgba(255, 255, 255, 0.05); padding: 4px 10px; border-radius: 20px; border: 1px solid rgba(255, 255, 255, 0.1);">${escapeHtml(item.category)}</span>` : '';

                const $card = $(`
                    <div class="deck-public-item sealed-product-item" style="position: relative; padding: 22px; text-align: left; background: rgba(15, 23, 42, 0.7); border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 20px; backdrop-filter: blur(16px);">
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; gap: 8px; flex-wrap: wrap;">
                            <div style="display: flex; align-items: center; gap: 6px;">
                                <span style="font-size: 0.72rem; font-weight: 800; padding: 4px 12px; border-radius: 20px; border: 1px solid; text-transform: uppercase; ${badgeColor}">
                                    ${typeLabel}
                                </span>
                                ${categoryLabel}
                            </div>
                            <button class="btn-share-item btn-share-floating" onclick="openShareModal('${escapeHtml(titleText.replace(/'/g, "\\'"))}', 'learn', '${item.id}')" title="Compartir">
                                <i class="fas fa-share-alt"></i>
                            </button>
                        </div>
                        <h3 style="margin: 0 0 12px 0; font-size: 1.15rem; font-weight: 800; color: #f8fafc; line-height: 1.35;">${titleText}</h3>
                        <div style="font-size: 0.88rem; color: #cbd5e1; line-height: 1.6; white-space: pre-wrap; word-break: break-word;">${bodyContent}</div>
                        ${item.image_url ? `<img src="${optImg(item.image_url, 400)}" style="width: 100%; max-height: 250px; object-fit: cover; border-radius: 12px; border: 1px solid rgba(255, 255, 255, 0.1); margin-top: 14px;" alt="Imagen">` : ''}
                    </div>
                `);
                $container.append($card);
            });

        } catch (e) {
            console.error("Error al cargar learn_items públicos:", e);
            $('#learn-container').html('<div class="error" style="grid-column: 1/-1; padding: 40px; text-align: center; color: #ef4444;">Error al cargar información.</div>');
        } finally {
            resolve();
        }
    });
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

function getCoverHtml(style, title, color) {
    let styleClass = "style-cosmic";
    return `
        <div class="textured-cover ${styleClass}" style="background-color: ${color || '#1a1a1a'}">
        </div>
    `;
}

// --- Store Customization Rendering for Public Store Home Slots ---
function renderStoreCustomizationsOnPublic(data) {
    if (!data) return;
    const isMobile = window.innerWidth <= 768;
    const globalStyles = data.global_styles || {};
    const slotsConfig = data.slots_config || {};
    const gridData = (isMobile ? data.grid_mobile : data.grid_pc) || {};
    const publicGrid = gridData.public || {};

    const $menuGrid = $('.home-menu-grid');
    if (!$menuGrid.length) return;

    // Reorder public menu items, merging relative positions for any newly added items
    if (publicGrid.order && Array.isArray(publicGrid.order) && publicGrid.order.length > 0) {
        const domSlots = [];
        $('.home-menu-grid .home-menu-item').each(function() {
            const v = $(this).data('view');
            if (v) domSlots.push('public-' + v);
        });
        const domSet = new Set(domSlots);
        const effectiveOrder = publicGrid.order.filter(id => domSet.has(id));

        domSlots.forEach((id, idx) => {
            if (!effectiveOrder.includes(id)) {
                let insertIdx = -1;
                for (let i = idx - 1; i >= 0; i--) {
                    const prevPos = effectiveOrder.indexOf(domSlots[i]);
                    if (prevPos !== -1) {
                        insertIdx = prevPos + 1;
                        break;
                    }
                }
                if (insertIdx === -1) {
                    for (let i = idx + 1; i < domSlots.length; i++) {
                        const nextPos = effectiveOrder.indexOf(domSlots[i]);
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
            const viewName = slotId.replace('public-', '');
            const $item = $(`.home-menu-item[data-view="${viewName}"]`);
            if ($item.length) {
                $menuGrid.append($item);
            }
        });
    }

    // Posiciones explícitas del grid (las mismas que el editor). Así el link
    // público y la copia offline respetan el orden y el tamaño elegidos.
    const publicTileIds = [];
    $menuGrid.children('.home-menu-item').each(function() {
        const v = $(this).data('view');
        if (v) publicTileIds.push('public-' + v);
    });
    // Solo slots presentes en esta vista (evita reservar celdas fantasma).
    publicGrid.order = publicTileIds.slice();
    const useCustomLayout = window.hasCustomGridLayout ? window.hasCustomGridLayout(publicGrid) : false;
    const publicLayout = (useCustomLayout && window.resolveCustomGridLayout)
        ? window.resolveCustomGridLayout(publicGrid, publicTileIds, isMobile)
        : null;
    if (publicLayout && window.applyCustomGridContainer) {
        window.applyCustomGridContainer($menuGrid[0], publicLayout.cols);
    } else if ($menuGrid[0]) {
        $menuGrid[0].style.removeProperty('grid-template-columns');
        $menuGrid[0].style.removeProperty('grid-auto-flow');
    }

    // Apply styles, spans, and stickers to each public home slot
    if (window.__slotBgObserver) window.__slotBgObserver.disconnect();
    $('.home-menu-grid .home-menu-item').each(function() {
        const viewName = $(this).data('view');
        const slotId = `public-${viewName}`;
        const slotConfig = slotsConfig[slotId] || {};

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
            // El editor no pone mayusculas ni espacia las letras: si el dueno
            // personalizo el texto, el link publico se ve igual que el editor.
            $label.css({
                'text-transform': hasTextCustom ? 'none' : '',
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
        const span = publicGrid.spans && publicGrid.spans[slotId];
        const pos = publicLayout && publicLayout.positions ? publicLayout.positions[slotId] : null;
        let bgColSpan = 1;
        if (!publicLayout) {
            this.style.removeProperty('grid-column');
            this.style.removeProperty('grid-row');
        }
        if (pos && window.applyCustomGridPlacement) {
            bgColSpan = pos.col;
            window.applyCustomGridPlacement(this, pos);
        } else if (span) {
            const maxCols = window.tcgGridColumns ? window.tcgGridColumns(publicGrid, isMobile) : (isMobile ? 2 : 4);
            const col = Math.min(span.col || span.colSpan || 1, maxCols);
            const row = span.row || span.rowSpan || 1;
            bgColSpan = col;
            this.style.setProperty('grid-column', `span ${col}`, 'important');
            this.style.setProperty('grid-row', `span ${row}`, 'important');
        }

        // Nunca recortar el texto: mismo ajuste que en el editor. Va despues de
        // colocar el slot para medir su ancho definitivo. Si el dueno
        // personalizo el texto sin fijar tamano, se usa el mismo tamano base
        // que el editor (1.1rem) para que ambos se vean igual.
        if ($label.length && window.fitSlotLabelText) {
            const configuredPx = window.slotFontSizePx ? window.slotFontSizePx(fontSize) : 0;
            const editorBasePx = 1.1 * (parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16);
            window.fitSlotLabelText($label[0], this, {
                fontSize: configuredPx || (hasTextCustom ? editorBasePx : 0),
                useDataset: false
            });
        }

        // Background image (fills the slot, panned/zoomed by the owner)
        $(this).css({ position: 'relative', overflow: 'hidden' });
        $(this).find('.slot-bg-layer-public').remove();

        const bgImage = window.slotBackgroundForDevice
            ? window.slotBackgroundForDevice(slotConfig, isMobile)
            : slotConfig.background;
        if (bgImage && bgImage.url) {
            const bgWidth = window.slotBgWidth ? window.slotBgWidth(bgColSpan) : 800;
            const bgSrc = (window.optBg || window.optImg)(bgImage.url, bgWidth);
            const bgBlur = (Number(bgImage.zoom) || 1) < 1
                ? `<img class="slot-bg-blur-public" src="${bgSrc}" alt="" loading="lazy" decoding="async" aria-hidden="true" style="position:absolute;left:-10%;top:-10%;width:120%;height:120%;object-fit:cover;filter:blur(18px) brightness(0.6);transform:scale(1.05);pointer-events:none;">`
                : '';
            $(this).prepend(`
                <div class="slot-bg-layer-public" style="position:absolute;inset:0;overflow:hidden;z-index:0;pointer-events:none;">
                    ${bgBlur}
                    <img class="slot-bg-img-public" src="${bgSrc}" alt="" loading="lazy" decoding="async" style="position:absolute;left:0;top:0;max-width:none;max-height:none;opacity:0;transition:opacity .18s ease;pointer-events:none;">
                </div>
            `);
            const layerEl = $(this).find('.slot-bg-layer-public')[0];
            const imgEl = layerEl ? layerEl.querySelector('.slot-bg-img-public') : null;
            if (layerEl && imgEl && window.applySlotBgGeometry) {
                const apply = () => window.applySlotBgGeometry(layerEl, imgEl, bgImage);
                apply();
                if (imgEl.complete) apply();
                else imgEl.addEventListener('load', apply, { once: true });
                if (window.observeSlotBgLayer) window.observeSlotBgLayer(layerEl, () => bgImage);
            }
        }

        // Stickers (rendered with overflow: hidden clipping on slot)
        $(this).find('.slot-stickers-layer-public, .slot-custom-sticker').remove();

        const stickers = window.slotStickersForDevice
            ? window.slotStickersForDevice(slotConfig, isMobile)
            : (slotConfig.stickers || []);
        if (stickers.length > 0) {
            const $layer = $('<div class="slot-stickers-layer-public" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 5;"></div>');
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
    if (!window.__publicSlotLabelResizeBound) {
        window.__publicSlotLabelResizeBound = true;
        let resizeTimer = null;
        window.addEventListener('resize', () => {
            if (resizeTimer) clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                if (window.fitSlotLabelsIn) window.fitSlotLabelsIn($('.home-menu-grid')[0]);
            }, 120);
        });
    }
    if (window.refitSlotLabelsWhenFontsReady) {
        window.refitSlotLabelsWhenFontsReady(() => $('.home-menu-grid')[0]);
    }
}

async function applyStoreCustomizationsToPublic(storeUserId) {
    if (!storeUserId) return;
    // 1. Instant cache check from localStorage
    try {
        const cached = localStorage.getItem(`tcg_customization_${storeUserId}`);
        if (cached) {
            renderStoreCustomizationsOnPublic(JSON.parse(cached));
        }
    } catch (_) {}

    // 2. Fresh fetch from Supabase
    try {
        const { data, error } = await _supabase
            .from('store_customizations')
            .select('*')
            .eq('user_id', storeUserId)
            .maybeSingle();

        if (error || !data) return;

        // Update local cache with fresh data
        try {
            localStorage.setItem(`tcg_customization_${storeUserId}`, JSON.stringify(data));
        } catch (_) {}

        renderStoreCustomizationsOnPublic(data);
    } catch (err) {
        console.warn('Error applying store customizations to public view:', err);
    }
}

// Duel Simulator Engine

// JSON Playmat layouts for Yu-Gi-Oh and Pokémon TCG
// Scaled layout for a 1120x600 playmat board.
// Card Width: 80px, Height: 116px.
// Let's position things symmetrically and nicely.
const BOARD_LAYOUTS = {
    yugioh: [
        // Player 2 (Top Half, Mirrored) - Red/Pink Theme
        { id: "deck_2", name: "P2 Deck", player: 2, x: 50, y: 30, type: "deck" },
        { id: "grave_2", name: "P2 Cementerio", player: 2, x: 50, y: 160, type: "grave" },
        { id: "banished_2", name: "P2 Desterrado", player: 2, x: 160, y: 160, type: "banished" },
        { id: "extra_2", name: "P2 Extra", player: 2, x: 990, y: 30, type: "extra" },
        { id: "field_2", name: "P2 Campo", player: 2, x: 990, y: 160, type: "field" },
        { id: "monster_2_5", name: "P2 Monstruo 5", player: 2, x: 300, y: 160, type: "monster" },
        { id: "monster_2_4", name: "P2 Monstruo 4", player: 2, x: 410, y: 160, type: "monster" },
        { id: "monster_2_3", name: "P2 Monstruo 3", player: 2, x: 520, y: 160, type: "monster" },
        { id: "monster_2_2", name: "P2 Monstruo 2", player: 2, x: 630, y: 160, type: "monster" },
        { id: "monster_2_1", name: "P2 Monstruo 1", player: 2, x: 740, y: 160, type: "monster" },
        { id: "spell_2_5", name: "P2 Magia/Trampa 5", player: 2, x: 300, y: 30, type: "spell" },
        { id: "spell_2_4", name: "P2 Magia/Trampa 4", player: 2, x: 410, y: 30, type: "spell" },
        { id: "spell_2_3", name: "P2 Magia/Trampa 3", player: 2, x: 520, y: 30, type: "spell" },
        { id: "spell_2_2", name: "P2 Magia/Trampa 2", player: 2, x: 630, y: 30, type: "spell" },
        { id: "spell_2_1", name: "P2 Magia/Trampa 1", player: 2, x: 740, y: 30, type: "spell" },

        // Player 1 (Bottom Half) - Blue Theme
        { id: "extra_1", name: "P1 Extra", player: 1, x: 50, y: 450, type: "extra" },
        { id: "field_1", name: "P1 Campo", player: 1, x: 50, y: 320, type: "field" },
        { id: "banished_1", name: "P1 Desterrado", player: 1, x: 880, y: 320, type: "banished" },
        { id: "deck_1", name: "P1 Deck", player: 1, x: 990, y: 450, type: "deck" },
        { id: "grave_1", name: "P1 Cementerio", player: 1, x: 990, y: 320, type: "grave" },
        { id: "monster_1_1", name: "P1 Monstruo 1", player: 1, x: 300, y: 320, type: "monster" },
        { id: "monster_1_2", name: "P1 Monstruo 2", player: 1, x: 410, y: 320, type: "monster" },
        { id: "monster_1_3", name: "P1 Monstruo 3", player: 1, x: 520, y: 320, type: "monster" },
        { id: "monster_1_4", name: "P1 Monstruo 4", player: 1, x: 630, y: 320, type: "monster" },
        { id: "monster_1_5", name: "P1 Monstruo 5", player: 1, x: 740, y: 320, type: "monster" },
        { id: "spell_1_1", name: "P1 Magia/Trampa 1", player: 1, x: 300, y: 450, type: "spell" },
        { id: "spell_1_2", name: "P1 Magia/Trampa 2", player: 1, x: 410, y: 450, type: "spell" },
        { id: "spell_1_3", name: "P1 Magia/Trampa 3", player: 1, x: 520, y: 450, type: "spell" },
        { id: "spell_1_4", name: "P1 Magia/Trampa 4", player: 1, x: 630, y: 450, type: "spell" },
        { id: "spell_1_5", name: "P1 Magia/Trampa 5", player: 1, x: 740, y: 450, type: "spell" }
    ],
    yugioh_advanced: [
        // Player 2 (Top Half, Mirrored) - Red/Pink Theme
        { id: "deck_2", name: "P2 Deck", player: 2, x: 50, y: 6, type: "deck" },
        { id: "grave_2", name: "P2 Cementerio", player: 2, x: 50, y: 125, type: "grave" },
        { id: "banished_2", name: "P2 Desterrado", player: 2, x: 160, y: 125, type: "banished" },
        { id: "extra_2", name: "P2 Extra", player: 2, x: 990, y: 6, type: "extra" },
        { id: "field_2", name: "P2 Campo", player: 2, x: 990, y: 125, type: "field" },
        { id: "monster_2_5", name: "P2 Monstruo 5", player: 2, x: 300, y: 125, type: "monster" },
        { id: "monster_2_4", name: "P2 Monstruo 4", player: 2, x: 410, y: 125, type: "monster" },
        { id: "monster_2_3", name: "P2 Monstruo 3", player: 2, x: 520, y: 125, type: "monster" },
        { id: "monster_2_2", name: "P2 Monstruo 2", player: 2, x: 630, y: 125, type: "monster" },
        { id: "monster_2_1", name: "P2 Monstruo 1", player: 2, x: 740, y: 125, type: "monster" },
        { id: "spell_2_5", name: "P2 Péndulo Izq", player: 2, x: 300, y: 6, type: "spell" },
        { id: "spell_2_4", name: "P2 Magia/Trampa 4", player: 2, x: 410, y: 6, type: "spell" },
        { id: "spell_2_3", name: "P2 Magia/Trampa 3", player: 2, x: 520, y: 6, type: "spell" },
        { id: "spell_2_2", name: "P2 Magia/Trampa 2", player: 2, x: 630, y: 6, type: "spell" },
        { id: "spell_2_1", name: "P2 Péndulo Der", player: 2, x: 740, y: 6, type: "spell" },

        // Shared Extra Monster Zones placed in the middle
        { id: "extra_monster_2", name: "Extra Monstruo 2", player: 2, x: 410, y: 244, type: "monster" },
        { id: "extra_monster_1", name: "Extra Monstruo 1", player: 1, x: 630, y: 244, type: "monster" },

        // Player 1 (Bottom Half) - Blue Theme
        { id: "extra_1", name: "P1 Extra", player: 1, x: 50, y: 482, type: "extra" },
        { id: "field_1", name: "P1 Campo", player: 1, x: 50, y: 363, type: "field" },
        { id: "banished_1", name: "P1 Desterrado", player: 1, x: 880, y: 363, type: "banished" },
        { id: "deck_1", name: "P1 Deck", player: 1, x: 990, y: 482, type: "deck" },
        { id: "grave_1", name: "P1 Cementerio", player: 1, x: 990, y: 363, type: "grave" },
        { id: "monster_1_1", name: "P1 Monstruo 1", player: 1, x: 300, y: 363, type: "monster" },
        { id: "monster_1_2", name: "P1 Monstruo 2", player: 1, x: 410, y: 363, type: "monster" },
        { id: "monster_1_3", name: "P1 Monstruo 3", player: 1, x: 520, y: 363, type: "monster" },
        { id: "monster_1_4", name: "P1 Monstruo 4", player: 1, x: 630, y: 363, type: "monster" },
        { id: "monster_1_5", name: "P1 Monstruo 5", player: 1, x: 740, y: 363, type: "monster" },
        { id: "spell_1_1", name: "P1 Péndulo Izq", player: 1, x: 300, y: 482, type: "spell" },
        { id: "spell_1_2", name: "P1 Magia/Trampa 2", player: 1, x: 410, y: 482, type: "spell" },
        { id: "spell_1_3", name: "P1 Magia/Trampa 3", player: 1, x: 520, y: 482, type: "spell" },
        { id: "spell_1_4", name: "P1 Magia/Trampa 4", player: 1, x: 630, y: 482, type: "spell" },
        { id: "spell_1_5", name: "P1 Péndulo Der", player: 1, x: 740, y: 482, type: "spell" }
    ],
    pokemon: [
        // Player 2 (Top Half, Mirrored) - Red/Pink Theme
        { id: "deck_2", name: "P2 Deck", player: 2, x: 50, y: 30, type: "deck" },
        { id: "grave_2", name: "P2 Descarte", player: 2, x: 50, y: 160, type: "grave" },
        { id: "banished_2", name: "P2 Desterrado", player: 2, x: -95, y: 30, type: "banished" },
        { id: "active_2", name: "P2 Activo", player: 2, x: 590, y: 160, type: "active" },
        { id: "bench_2_5", name: "P2 Banca 5", player: 2, x: 350, y: 30, type: "bench" },
        { id: "bench_2_4", name: "P2 Banca 4", player: 2, x: 470, y: 30, type: "bench" },
        { id: "bench_2_3", name: "P2 Banca 3", player: 2, x: 590, y: 30, type: "bench" },
        { id: "bench_2_2", name: "P2 Banca 2", player: 2, x: 710, y: 30, type: "bench" },
        { id: "bench_2_1", name: "P2 Banca 1", player: 2, x: 830, y: 30, type: "bench" },
        { id: "prize_2_1", name: "P2 Premio 1", player: 2, x: 990, y: 160, type: "prize" },
        { id: "prize_2_2", name: "P2 Premio 2", player: 2, x: 990, y: 30, type: "prize" },
        { id: "prize_2_3", name: "P2 Premio 3", player: 2, x: 910, y: 160, type: "prize" },
        { id: "prize_2_4", name: "P2 Premio 4", player: 2, x: 910, y: 30, type: "prize" },
        { id: "prize_2_5", name: "P2 Premio 5", player: 2, x: 830, y: 160, type: "prize" },
        { id: "prize_2_6", name: "P2 Premio 6", player: 2, x: 830, y: 30, type: "prize" },

        // Player 1 (Bottom Half) - Blue Theme
        { id: "prize_1_1", name: "P1 Premio 1", player: 1, x: 50, y: 320, type: "prize" },
        { id: "prize_1_2", name: "P1 Premio 2", player: 1, x: 50, y: 450, type: "prize" },
        { id: "prize_1_3", name: "P1 Premio 3", player: 1, x: 130, y: 320, type: "prize" },
        { id: "prize_1_4", name: "P1 Premio 4", player: 1, x: 130, y: 450, type: "prize" },
        { id: "prize_1_5", name: "P1 Premio 5", player: 1, x: 210, y: 320, type: "prize" },
        { id: "prize_1_6", name: "P1 Premio 6", player: 1, x: 210, y: 450, type: "prize" },
        { id: "active_1", name: "P1 Activo", player: 1, x: 590, y: 320, type: "active" },
        { id: "bench_1_1", name: "P1 Banca 1", player: 1, x: 350, y: 450, type: "bench" },
        { id: "bench_1_2", name: "P1 Banca 2", player: 1, x: 470, y: 450, type: "bench" },
        { id: "bench_1_3", name: "P1 Banca 3", player: 1, x: 590, y: 450, type: "bench" },
        { id: "bench_1_4", name: "P1 Banca 4", player: 1, x: 710, y: 450, type: "bench" },
        { id: "bench_1_5", name: "P1 Banca 5", player: 1, x: 830, y: 450, type: "bench" },
        { id: "deck_1", name: "P1 Deck", player: 1, x: 990, y: 450, type: "deck" },
        { id: "grave_1", name: "P1 Descarte", player: 1, x: 990, y: 320, type: "grave" },
        { id: "banished_1", name: "P1 Desterrado", player: 1, x: 1135, y: 450, type: "banished" }
    ]
};

// High-Fidelity Mock card collection to preload if no custom "test" deck exists
// Contains explicit section definitions for Deck Division: Main and Extra. Side is omitted/ignored on load.
const HIGH_FIDELITY_MOCKS = [
    // Main deck cards
    { name: "Dragón Blanco de Ojos Azules", image_url: "https://images.ygoprodeck.com/images/cards/89631139.jpg", section: "Main" },
    { name: "Mago Oscuro", image_url: "https://images.ygoprodeck.com/images/cards/46986414.jpg", section: "Main" },
    { name: "Chica Maga Oscura", image_url: "https://images.ygoprodeck.com/images/cards/31755083.jpg", section: "Main" },
    { name: "Dragón Negro de Ojos Rojos", image_url: "https://images.ygoprodeck.com/images/cards/74677422.jpg", section: "Main" },
    { name: "Kuriboh", image_url: "https://images.ygoprodeck.com/images/cards/40640057.jpg", section: "Main" },
    { name: "Exodia el Prohibido", image_url: "https://images.ygoprodeck.com/images/cards/33396948.jpg", section: "Main" },
    { name: "Polimerización", image_url: "https://images.ygoprodeck.com/images/cards/24094653.jpg", section: "Main" },
    { name: "Fuerza de Espejo", image_url: "https://images.ygoprodeck.com/images/cards/44095762.jpg", section: "Main" },
    { name: "Tifón del Espacio Místico", image_url: "https://images.ygoprodeck.com/images/cards/5318639.jpg", section: "Main" },
    { name: "Olla de la Codicia", image_url: "https://images.ygoprodeck.com/images/cards/55144522.jpg", section: "Main" },

    // Extra deck cards
    { name: "Dragón de la Flama Espada", image_url: "https://images.ygoprodeck.com/images/cards/90884155.jpg", section: "Extra" },
    { name: "Mago de la Tempestad", image_url: "https://images.ygoprodeck.com/images/cards/20563450.jpg", section: "Extra" },
    { name: "Dragón de la Rosa Negra", image_url: "https://images.ygoprodeck.com/images/cards/73580471.jpg", section: "Extra" },

    // Side deck cards (Will be filtered out and ignored according to instructions)
    { name: " side deck placeholder (ignored)", image_url: "", section: "Side" }
];

// Application State
const stateParams = new URLSearchParams(window.location.search);
const state = {
    roomId: stateParams.get('room') || null,
    mode: stateParams.get('mode') || "practice",
    layout: stateParams.get('layout') || "yugioh",
    cards: [], // All active card instances currently in game
    decks: { player1: [], player2: [] }, // Raw decks selected
    deckSleeves: { player1: null, player2: null }, // Store selected sleeve URL for each player
    deckMats: { player1: null, player2: null }, // Store selected playmat URL for each player
    deckCoins: { player1: null, player2: null },   // Store selected coin URL for each player
    deckDice: { player1: null, player2: null },    // Store selected dice URL for each player
    deckCounters: { player1: null, player2: null }, // Store selected counter URL for each player
    deckCalculators: { player1: null, player2: null }, // Store selected calculator theme/URL
    deckTokens: { player1: null, player2: null }, // Store selected token card URL
    currentUser: null
};

// Active drag tracking
let dragCard = null;
let dragOffset = { x: 0, y: 0 };
let pendingDragElem = null;
let pendingCardObj = null;

// Global selection sets for batch transfers
let selectedHandCards = { player1: [], player2: [] };
let selectedPileCards = [];
let activePileModalType = ""; // "grave" or "banished"
let activePileModalPlayer = ""; // "player1" or "player2"
let dragStartCoords = { x: 0, y: 0 };
let dragStartTime = 0;
let activeMenuCard = null;
let activeMenuDeckPlayer = null; // tracking which player deck is clicked

// Targeting system state
let targetingCard = null;
let targetActionType = null; // "summon", "set", "defense"

// Page initialization
$(document).ready(async function() {
    initLayout();
    await checkUserSessionAndPreload();
    setupEventListeners();
});

// Targeting system state for Attach attachment process
let attachingCard = null;

// Targeting system state for XYZ summon process
let xyzCard = null;

// Configure Playmat Field Zones & Scale
function initLayout() {
    $("#dynamic-zones-container").empty();

    // Add central separator
    $("#dynamic-zones-container").append('<div class="playmat-divider"></div>');

    // DYNAMIC CARD BACK SETTING BASED ON THE SELECTED LAYOUT
    if (state.layout === "yugioh" || state.layout === "yugioh_advanced") {
        $("body").addClass("layout-yugioh").removeClass("layout-pokemon");
        document.body.style.setProperty('--card-back-url', "url('/img/bocabajo.jpg')");
    } else {
        $("body").addClass("layout-pokemon").removeClass("layout-yugioh");
        document.body.style.setProperty('--card-back-url', "url('/img/pokeBocaAbajo.jpg')");
    }

    const zones = BOARD_LAYOUTS[state.layout];

    $("#pile-counters-container").empty();
    zones.forEach(zone => {
        const playerClass = zone.player === 1 ? "zone-player-1" : "zone-player-2";
        const typeClass = `zone-type-${zone.type}`;

        let customClass = "";
        if (state.layout === "yugioh_advanced") {
            if (zone.id === "spell_1_1" || zone.id === "spell_2_5") {
                customClass = "zone-pendulum-blue";
            } else if (zone.id === "spell_1_5" || zone.id === "spell_2_1") {
                customClass = "zone-pendulum-red";
            } else if (zone.id === "extra_monster_1" || zone.id === "extra_monster_2") {
                customClass = "zone-extra-monster";
            }
        }

        const zoneHTML = `
            <div class="board-zone ${playerClass} ${typeClass} ${customClass}" id="zone-${zone.id}" style="left: ${zone.x}px; top: ${zone.y}px;" data-id="${zone.id}" data-player="${zone.player}">
                <div class="zone-label">${zone.name}</div>
                ${(zone.type === "deck" || zone.type === "grave" || zone.type === "extra" || zone.type === "banished") ? `<div class="zone-card-count" id="count-${zone.id}">0</div>` : ""}
            </div>
        `;
        $("#dynamic-zones-container").append(zoneHTML);

        // Render top-level floating count badge for piles
        if (zone.type === "deck" || zone.type === "grave" || zone.type === "extra" || zone.type === "banished") {
            const borderColor = zone.player === 1 ? 'var(--primary-color)' : 'var(--secondary-color)';
            const shadowColor = zone.player === 1 ? 'rgba(0, 210, 255, 0.4)' : 'rgba(255, 27, 107, 0.4)';
            const badgeHTML = `
                <div class="floating-zone-count" id="floating-count-${zone.id}" style="left: ${zone.x + 58}px; top: ${zone.y - 8}px; border-color: ${borderColor}; box-shadow: 0 0 10px ${shadowColor};">
                    0
                </div>
            `;
            $("#pile-counters-container").append(badgeHTML);
        }
    });

    renderAllCards();
}

// Fetch active user session or public/mock decks
async function checkUserSessionAndPreload() {
    try {
        const { data: { session } } = await _supabase.auth.getSession();
        if (session && session.user) {
            state.currentUser = session.user;
        }

        const params = new URLSearchParams(window.location.search);
        const deck1Id = params.get('deck1');
        const deck2Id = params.get('deck2');
        const userRole = params.get('role') || 'player1';

        if (state.mode === 'practice') {
            // Load deck1 (Player 1)
            if (deck1Id && deck1Id !== 'mock') {
                await fetchDeckCards(deck1Id, 'player1');
                instantiateDeck('player1');
            } else {
                state.decks['player1'] = [...HIGH_FIDELITY_MOCKS];
                instantiateDeck('player1');
            }

            // Load deck2 (Player 2)
            if (deck2Id && deck2Id !== 'mock') {
                await fetchDeckCards(deck2Id, 'player2');
                instantiateDeck('player2');
            } else {
                state.decks['player2'] = [...HIGH_FIDELITY_MOCKS];
                instantiateDeck('player2');
            }
        } else {
            // Multiplayer mode: only load the player's own deck based on their configured role
            if (userRole === 'player1') {
                if (deck1Id && deck1Id !== 'mock') {
                    await fetchDeckCards(deck1Id, 'player1');
                    instantiateDeck('player1');
                } else {
                    state.decks['player1'] = [...HIGH_FIDELITY_MOCKS];
                    instantiateDeck('player1');
                }
            } else if (userRole === 'player2') {
                if (deck2Id && deck2Id !== 'mock') {
                    await fetchDeckCards(deck2Id, 'player2');
                    instantiateDeck('player2');
                } else {
                    state.decks['player2'] = [...HIGH_FIDELITY_MOCKS];
                    instantiateDeck('player2');
                }
            }
        }
    } catch (err) {
        console.error("Error checking user session:", err);
        loadMockDecks();
    }
}

// Load Mock high-fidelity cards
function loadMockDecks() {
    state.decks["player1"] = [...HIGH_FIDELITY_MOCKS];
    state.decks["player2"] = [...HIGH_FIDELITY_MOCKS];
    instantiateDeck("player1");
    instantiateDeck("player2");
}


// En la copia sin conexión, un accesorio cuya imagen no se descargó no debe
// pintarse: el Service Worker devolvería un dorso genérico y taparía el dorso
// real de la carta. Se comprueba el almacén local y, si falta, se omite para
// que el juego use su valor por defecto (dorso del juego, contador normal...).
async function offlineSafeAccessory(raw, width, opts) {
    if (!raw) return null;
    const optAcc = window.optAccessoryValue || ((u) => u);
    if (!window.OFFLINE_MODE || !window.OfflineDB || !window.OfflineSync ||
        typeof window.OfflineSync.imageTarget !== 'function') {
        return optAcc(raw, width, opts);
    }

    const hasImage = async (url) => {
        if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) return true;
        try {
            const target = window.OfflineSync.imageTarget(url, 'optimized');
            if (await window.OfflineDB.hasImage(target.key)) return true;
            if (typeof caches !== 'undefined') {
                const cache = await caches.open('viking-offline-images-v1');
                if (await cache.match(target.key)) return true;
            }
            return false;
        } catch (e) {
            return true;
        }
    };

    const filter = async (value) => {
        if (typeof value === 'string') {
            const text = value.trim();
            if (text.startsWith('{') || text.startsWith('[')) {
                try {
                    const parsed = JSON.parse(text);
                    const filtered = await filter(parsed);
                    if (filtered == null) return null;
                    if (Array.isArray(filtered) && filtered.length === 0) return null;
                    if (!Array.isArray(filtered) && typeof filtered === 'object' && Object.keys(filtered).length === 0) return null;
                    return JSON.stringify(filtered);
                } catch (e) {
                    return value;
                }
            }
            return (await hasImage(value)) ? value : null;
        }
        if (Array.isArray(value)) {
            const out = [];
            for (const item of value) {
                const filtered = await filter(item);
                if (filtered != null) out.push(filtered);
            }
            return out;
        }
        if (value && typeof value === 'object') {
            const out = {};
            for (const key of Object.keys(value)) {
                const filtered = await filter(value[key]);
                if (filtered != null) out[key] = filtered;
            }
            // Una moneda necesita las dos caras: si solo se descargó una,
            // se usa en ambas en vez de dejar un src roto.
            if (out.heads && !out.tails) out.tails = out.heads;
            if (out.tails && !out.heads) out.heads = out.tails;
            if (out.cara && !out.cruz) out.cruz = out.cara;
            if (out.cruz && !out.cara) out.cara = out.cruz;
            return out;
        }
        return value;
    };

    const filtered = await filter(raw);
    if (filtered == null) return null;
    return optAcc(filtered, width, opts);
}

// Fetch raw card templates for selected deck
async function fetchDeckCards(deckId, playerKey) {
    try {
        const { data: cards, error } = await _supabase
            .from('deck_cards')
            .select('*')
            .eq('deck_id', deckId)
            .order('position', { ascending: true });

        if (error) throw error;
        state.decks[playerKey] = cards || [];

        // Fetch deck custom sleeve & mat metadata safely
        try {
            const { data: deckMeta, error: deckErr } = await _supabase
                .from('decks')
                .select('sleeves, mats, coin, dice, counters, calculator, token')
                .eq('id', deckId)
                .single();
            if (!deckErr && deckMeta) {
                // Se guardan ya optimizados: el sleeve se pinta como dorso de
                // cada carta, el playmat cubre medio tablero y moneda/dado se
                // ven pequeños. Así no se baja el original.
                state.deckSleeves[playerKey] = deckMeta.sleeves ? await offlineSafeAccessory(deckMeta.sleeves, 400) : null;
                state.deckMats[playerKey] = deckMeta.mats ? await offlineSafeAccessory(deckMeta.mats, 1200, { eco: true }) : null;
                state.deckCoins[playerKey] = deckMeta.coin ? await offlineSafeAccessory(deckMeta.coin, 300) : null;
                state.deckDice[playerKey] = deckMeta.dice ? await offlineSafeAccessory(deckMeta.dice, 300) : null;
                state.deckCounters[playerKey] = deckMeta.counters
                    ? (window.OFFLINE_MODE ? await offlineSafeAccessory(deckMeta.counters, 200) : deckMeta.counters)
                    : null;
                state.deckCalculators[playerKey] = deckMeta.calculator || null;
                state.deckTokens[playerKey] = deckMeta.token || null;

                // Apply half-playmats per player side
                if (typeof window.updateHalfPlaymats === 'function') {
                    window.updateHalfPlaymats();
                } else {
                    $("#playmat").css("background-image", "none");
                    if (state.deckMats.player1) {
                        $("#player-mat-p1").css("background-image", `url('${state.deckMats.player1}')`);
                    } else {
                        $("#player-mat-p1").css("background-image", "none");
                    }
                    if (state.deckMats.player2) {
                        $("#player-mat-p2").css("background-image", `url('${state.deckMats.player2}')`);
                    } else {
                        $("#player-mat-p2").css("background-image", "none");
                    }
                }

                // Update coin, dice and counter display in PC tools panel if player matches currentRole
                const myRole = (typeof currentRole !== 'undefined' && currentRole === 'player2') ? 'player2' : 'player1';
                if (playerKey === myRole && state.deckCoins[playerKey] && typeof window.updatePCCoinPanelDesign === 'function') {
                    window.updatePCCoinPanelDesign(state.deckCoins[playerKey]);
                }
                if (playerKey === myRole && state.deckDice[playerKey] && typeof window.updatePCDicePanelDesign === 'function') {
                    window.updatePCDicePanelDesign(state.deckDice[playerKey]);
                }
                if (playerKey === myRole && state.deckCounters[playerKey] && typeof window.updatePCCounterPanelDesign === 'function') {
                    window.updatePCCounterPanelDesign(state.deckCounters[playerKey]);
                }
            } else {
                state.deckSleeves[playerKey] = null;
                state.deckMats[playerKey] = null;
                state.deckCoins[playerKey] = null;
                state.deckDice[playerKey] = null;
            }
        } catch (metaE) {
            console.warn("Error fetching deck accessories, fallback:", metaE);
            state.deckSleeves[playerKey] = null;
            state.deckMats[playerKey] = null;
            state.deckCoins[playerKey] = null;
            state.deckDice[playerKey] = null;
        }
    } catch (err) {
        console.error("Error loading deck cards:", err);
    }
}

// Populate virtual card instances on board
// Partition: only "Main" section cards populate the Deck pile; "Extra" section cards populate the Extra Deck pile. "Side" cards are ignored.
function instantiateDeck(playerKey) {
    const deckCards = state.decks[playerKey];
    if (!deckCards || deckCards.length === 0) return;

    // Filter out previously loaded cards of this player from game cards
    state.cards = state.cards.filter(c => c.owner !== playerKey);

    const playerSuffix = playerKey === "player1" ? 1 : 2;

    // Initialize tokens array for this player
    if (!state.deckTokens) {
        state.deckTokens = { player1: [], player2: [] };
    }
    state.deckTokens[playerKey] = [];

    // Create virtual card instances with exact section mapping
    deckCards.forEach((c, index) => {
        const section = c.section || "Main";
        if (section === "Side") {
            // Ignore Side deck completely according to instructions
            return;
        }

        // Match Tokens or Token case-insensitively
        const normalizedSection = section.trim().toLowerCase();
        if (normalizedSection === "tokens" || normalizedSection === "token") {
            state.deckTokens[playerKey].push({
                name: c.name || "Token",
                imageUrl: c.image_url || "https://vikingtcg.xyz/favi.png",
                description: c.description || c.effect || c.desc || c.text || "Ficha Especial."
            });
            return;
        }

        let targetZone = `deck_${playerSuffix}`; // Default is Main Deck
        let isExtra = false;
        if (section === "Extra") {
            if (state.layout === "yugioh" || state.layout === "yugioh_advanced") {
                targetZone = `extra_${playerSuffix}`; // Extra Deck pile
                isExtra = true;
            } else {
                targetZone = `deck_${playerSuffix}`; // Force Main Deck for Pokémon
                isExtra = false;
            }
        }

        state.cards.push({
            instanceId: `card_${playerKey}_${Date.now()}_${index}_${Math.floor(Math.random() * 1000)}`,
            name: c.name || "Carta",
            imageUrl: c.image_url || "https://vikingtcg.xyz/favi.png",
            owner: playerKey,
            controller: playerKey,
            zone: targetZone,
            faceDown: true, // Initial pile cards are face down by default
            tapped: false,
            counters: 0,
            attachedTo: null, // Keep track of attached card instances (Energies, Tools, Xyz materials)
            x: 0,
            y: 0,
            z: index + 1,
            isExtra: isExtra,
            description: c.description || c.effect || c.desc || c.text || ""
        });
    });

    if (state.layout === "pokemon") {
        shuffleDeckSilent(playerKey);
    }

    renderAllCards();
}

function isYGOLayout(layout) {
    const l = layout || (typeof state !== 'undefined' ? state.layout : '');
    return l === "yugioh" || l === "yugioh_advanced" || l === "speed_rush";
}

function isYGOMonsterCard(card) {
    if (!isYGOLayout(state.layout)) return false;
    if (!card) return false;
    if (card.customAtkDef) return true;
    if (card.isNotMonster) return false;
    // Check if placed in monster zones
    if (card.zone && (card.zone.startsWith("monster_") || card.zone.startsWith("extra_monster_"))) {
        return true;
    }
    // Check if placed in spell/trap zones
    if (card.zone && card.zone.startsWith("spell_")) {
        return false;
    }
    return !card.isNotMonster;
}

function handleYGOPositionFlip(cardObj) {
    if (isYGOLayout(state.layout)) {
        if (isYGOMonsterCard(cardObj)) {
            if (!cardObj.faceDown) {
                // Boca arriba (ataque o defensa) -> pasa a defensa boca abajo
                cardObj.faceDown = true;
                cardObj.tapped = true;
            } else {
                // Defensa boca abajo -> pasa a defensa boca arriba
                cardObj.faceDown = false;
                cardObj.tapped = true;
            }
        } else {
            // Cartas mágicas, trampas, campo: dos estados (boca arriba / boca abajo)
            cardObj.faceDown = !cardObj.faceDown;
        }
    } else {
        cardObj.faceDown = !cardObj.faceDown;
    }
}

function handleYGOPositionTap(cardObj) {
    if (isYGOLayout(state.layout)) {
        if (isYGOMonsterCard(cardObj)) {
            if (cardObj.faceDown) {
                // En defensa boca abajo -> pasa a ataque boca arriba
                cardObj.faceDown = false;
                cardObj.tapped = false;
            } else if (!cardObj.tapped) {
                // En ataque boca arriba -> pasa a defensa boca arriba
                cardObj.faceDown = false;
                cardObj.tapped = true;
            } else {
                // En defensa boca arriba -> pasa a ataque boca arriba
                cardObj.faceDown = false;
                cardObj.tapped = false;
            }
        } else {
            // Cartas que no son monstruo (magias/trampas)
            cardObj.tapped = !cardObj.tapped;
        }
    } else {
        cardObj.tapped = !cardObj.tapped;
    }
}

function ensureMonsterAtkDefWidget(card) {
    if (!isYGOLayout(state.layout)) return;
    if (!card || card.faceDown || card.attachedTo) return;
    const isField = card.zone &&
                    !card.zone.startsWith("hand_") &&
                    !card.zone.startsWith("deck_") &&
                    !(card.zone.startsWith("extra_") && !card.zone.startsWith("extra_monster")) &&
                    !card.zone.startsWith("grave_") &&
                    !card.zone.startsWith("banished_") &&
                    !card.zone.startsWith("prize_");
    if (!isField) return;
    if (card.customAtkDef || card.isNotMonster || card.isFetchingAtkDef) return;

    card.isFetchingAtkDef = true;

    let cardId = null;
    if (card.imageUrl) {
        const idMatch = card.imageUrl.match(/\/cards\/(\d+)\./);
        if (idMatch) cardId = idMatch[1];
    }

    const apiUrl = cardId ?
        `https://db.ygoprodeck.com/api/v7/cardinfo.php?id=${cardId}` :
        `https://db.ygoprodeck.com/api/v7/cardinfo.php?fname=${encodeURIComponent(card.name)}`;

    fetch(apiUrl)
        .then(r => r.ok ? r.json() : null)
        .then(data => {
            card.isFetchingAtkDef = false;
            if (data && data.data && data.data.length > 0) {
                const matched = (cardId ? data.data[0] : (data.data.find(c => c.name.toLowerCase() === card.name.toLowerCase()) || data.data[0]));
                if (matched) {
                    const cardType = matched.type || "";
                    if (cardType.includes("Spell") || cardType.includes("Trap")) {
                        card.isNotMonster = true;
                    } else {
                        const atkVal = (matched.atk !== undefined && matched.atk !== null) ? String(matched.atk) : "?";
                        const defVal = (matched.def !== undefined && matched.def !== null) ? String(matched.def) : "?";
                        card.customAtkDef = { atk: atkVal, def: defVal };
                        if (typeof window.renderAllCards === "function") {
                            window.renderAllCards();
                        }
                    }
                } else {
                    card.isNotMonster = true;
                }
            } else {
                card.isNotMonster = true;
            }
        })
        .catch(() => {
            card.isFetchingAtkDef = false;
        });
}

// Multi-deck setup / Rendering
function isNonFieldZoneId(zone) {
    if (!zone) return true;
    return zone.startsWith("hand_") ||
           zone.startsWith("deck_") ||
           zone.startsWith("grave_") ||
           zone.startsWith("banished_") ||
           (zone.startsWith("extra_") && !zone.startsWith("extra_monster"));
}

let insideRenderAllCards = false;
function renderAllCards() {
    if (window.renderAllCards && window.renderAllCards !== renderAllCards && !insideRenderAllCards) {
        insideRenderAllCards = true;
        try {
            return window.renderAllCards.apply(this, arguments);
        } finally {
            insideRenderAllCards = false;
        }
    }
    // ENFORCE SANITIZATION RULES SECURELY
    state.cards.forEach(card => {
        ensureMonsterAtkDefWidget(card);

        // If attached, inherit zone of the parent card to stay logically in play
        if (card.attachedTo) {
            const parent = state.cards.find(c => c.instanceId === card.attachedTo);
            if (parent) {
                card.zone = parent.zone;
                card.faceDown = parent.faceDown;
            } else {
                card.attachedTo = null; // orphan cleanup
            }
        }

        const isNonFieldZone = card.zone.startsWith("hand_") ||
                              card.zone.startsWith("deck_") ||
                              card.zone.startsWith("grave_") ||
                              card.zone.startsWith("banished_") ||
                              (card.zone.startsWith("extra_") && !card.zone.startsWith("extra_monster"));

        if (isNonFieldZone) {
            card.counters = 0;
            card.placedCounters = [];
            card.placedPokeCounters = [];
            card.pokemonDamageCounters = [];
            delete card.customAtkDef;
            delete card.equippedTo;
        }

        // An equip link only exists while the equipped card is still on the field.
        if (card.equippedTo) {
            const equipTarget = state.cards.find(c => String(c.instanceId) === String(card.equippedTo));
            if (!equipTarget || isNonFieldZoneId(equipTarget.zone)) {
                delete card.equippedTo;
            }
        }

        // Rule 1: Hand cards are always face-up, upright, and not tilted
        if (card.zone.startsWith("hand_")) {
            card.faceDown = false;
            card.tapped = false;
            card.tiltAngle = 0;
            card.attachedTo = null; // attached cards returned to hand get detached
        }

        // Rule 2: Graveyard cards are always face-up, upright, and not tilted
        if (card.zone.startsWith("grave_")) {
            card.faceDown = false;
            card.tapped = false;
            card.tiltAngle = 0;
            card.attachedTo = null;
        }

        // Rule 3: Banished cards are always face-up, upright, and not tilted
        if (card.zone.startsWith("banished_")) {
            card.faceDown = false;
            card.tapped = false;
            card.tiltAngle = 0;
            card.attachedTo = null;
        }

        // Rule 4: Deck cards are always face-down, upright, and not tilted
        if (card.zone.startsWith("deck_")) {
            card.faceDown = true;
            card.tapped = false;
            card.tiltAngle = 0;
        }

        // Rule 5: In Pokémon, cards in grave or banished are face-up; field cards preserve their faceDown state (e.g. Invocar Set)
        if (state.layout === "pokemon") {
            if (card.zone.startsWith("grave_") || card.zone.startsWith("banished_")) {
                card.faceDown = false;
            }
        }
    });

    // Clear field and hand containers
    $("#field-cards-container").empty();
    $("#hand-p1").empty();
    $("#hand-p2").empty();

    // Reset zone stack trackers
    const zoneCounts = {};
    BOARD_LAYOUTS[state.layout].forEach(z => {
        zoneCounts[z.id] = 0;
    });

    // Sort cards by z-index
    state.cards.sort((a, b) => a.z - b.z);

    state.cards.forEach(card => {
        if (card.isDrawing) return; // Hide card during draw flight animation
        if (card.attachedTo) return; // Render cascades separately below parent!

        const isHand = card.zone.startsWith("hand_");

        // Count cards in piles
        const isPile = card.zone.startsWith("deck_") || card.zone.startsWith("grave_") || card.zone.startsWith("banished_") || (card.zone.startsWith("extra_") && !card.zone.startsWith("extra_monster"));
        if (isPile) {
            zoneCounts[card.zone] = (zoneCounts[card.zone] || 0) + 1;
        }

        // Render card (Including Hand and Field action overlays dynamically for interactive play)
        let handActionOverlayHTML = "";
        let fieldActionOverlayHTML = "";

        // Find count of cards attached to this parent
        const attachedCards = state.cards.filter(c => c.attachedTo === card.instanceId);
        const attachedCount = attachedCards.length;

        if (isHand) {
            handActionOverlayHTML = `
                <div class="hand-card-actions">
                    <button class="hand-action-btn btn-summon" data-instance-id="${card.instanceId}">Invocar</button>
                    ${(state.layout === 'yugioh' || state.layout === 'yugioh_advanced') ?
                        `<button class="hand-action-btn btn-set" data-instance-id="${card.instanceId}">Set/Flip</button>
                         <button class="hand-action-btn btn-defense" data-instance-id="${card.instanceId}">ATK/DEF</button>` :
                        (state.layout === 'pokemon' ?
                            `<button class="hand-action-btn btn-pokemon-set" data-instance-id="${card.instanceId}">Invocar Set</button>
                             <button class="hand-action-btn btn-activate" data-instance-id="${card.instanceId}">Activar</button>
                             <button class="hand-action-btn btn-pokemon-field" data-instance-id="${card.instanceId}">Field</button>` :
                            `<button class="hand-action-btn btn-set" data-instance-id="${card.instanceId}">Set/Flip</button>`
                        )
                    }
                    <button class="hand-action-btn btn-attach" data-instance-id="${card.instanceId}">Acoplar</button>
                    <button class="hand-action-btn btn-effect" data-instance-id="${card.instanceId}">Efecto</button>
                    <button class="hand-action-btn btn-grave" data-instance-id="${card.instanceId}">Cementerio</button>
                    <button class="hand-action-btn btn-banish" data-instance-id="${card.instanceId}">Remover</button>
                    <button class="hand-action-btn btn-deck" data-instance-id="${card.instanceId}">Deck</button>
                </div>
            `;
        } else if (!isPile) {
            // Cards on active playmat slots get a quick field action horizontal ribbon bar - Text only (No icons)
            const returnBtnLabel = card.isExtra ? "Deck" : "Mano";
            const isP2 = card.owner === "player2" || card.zone.endsWith("_2") || card.zone === "hand_2";
            const p2Class = isP2 ? "p2-card-actions" : "";
            const isFieldZone = card.zone === "field_1" || card.zone === "field_2" || card.zone === "stadium_1" || card.zone === "stadium_2";
            const fieldZoneClass = isFieldZone ? (card.zone === "field_1" ? "field-zone-right" : "field-zone-left") : "";
            const isPokeFieldCard = state.layout === "pokemon" && card.zone && (card.zone.startsWith("active_") || card.zone.startsWith("bench_"));
            const swapBtnHTML = isPokeFieldCard ? `<button class="field-action-btn btn-field-swap" data-instance-id="${card.instanceId}">Activo/Banca</button>` : "";
            fieldActionOverlayHTML = `
                <div class="field-card-actions ${p2Class} ${fieldZoneClass}">
                    <button class="field-action-btn btn-field-attack" data-instance-id="${card.instanceId}">Atacar</button>
                    <button class="field-action-btn btn-field-direct" data-instance-id="${card.instanceId}">Atk Directo</button>
                    <button class="field-action-btn btn-field-flip" data-instance-id="${card.instanceId}">Set/Flip</button>
                    <button class="field-action-btn btn-field-tap" data-instance-id="${card.instanceId}">ATK/DEF</button>
                    <button class="field-action-btn btn-field-control" data-instance-id="${card.instanceId}">Control</button>
                    <button class="field-action-btn btn-field-attach" data-instance-id="${card.instanceId}">Acoplar</button>
                    <button class="field-action-btn btn-field-flash" data-instance-id="${card.instanceId}">Efecto</button>
                    <button class="field-action-btn btn-field-return" data-instance-id="${card.instanceId}">${returnBtnLabel}</button>
                    ${swapBtnHTML}
                    <button class="field-action-btn btn-field-grave" data-instance-id="${card.instanceId}">Cementerio</button>
                    <button class="field-action-btn btn-field-banish" data-instance-id="${card.instanceId}">Remover</button>
                </div>
            `;
        }

        // Attached badge for visual tracking of quantity
        const attachedBadgeHTML = attachedCount > 0 ? `<div class="card-attached-badge">📎${attachedCount}</div>` : "";

        const zIndexStyle = isHand ? "" : `z-index: ${card.z};`;

        const sleeveUrl = (card.owner && state.deckSleeves && state.deckSleeves[card.owner]) ? state.deckSleeves[card.owner] : "";
        const sleeveStyle = sleeveUrl ? `--custom-sleeve: url('${sleeveUrl}');` : "";

        let revealFaceDownClass = "";
        if (card.faceDown && !isHand && !isPile) {
            const viewerRole = window.currentRole || "player1";
            if (state.mode === "practice") {
                revealFaceDownClass = "reveal-face-down";
            } else if (state.mode === "multiplayer" && card.owner === viewerRole) {
                revealFaceDownClass = "reveal-face-down";
            }
        }
        if (card.zone && card.zone.startsWith("prize_")) {
            revealFaceDownClass = "";
        }

        const cardHTML = `
            <div class="duel-card ${card.faceDown ? 'face-down' : ''} ${revealFaceDownClass} ${card.tapped ? 'tapped' : ''}"
                 id="${card.instanceId}"
                 data-instance-id="${card.instanceId}"
                 style="--tilt: ${card.tiltAngle || 0}deg; ${sleeveStyle} ${zIndexStyle}">
                <div class="card-img-wrapper">
                    <img src="${card.imageUrl}" alt="${card.name}">
                </div>
                ${(card.counters > 0 && (!card.placedCounters || card.placedCounters.length === 0)) ? `<div class="card-counter">${card.counters}</div>` : ""}
                ${attachedBadgeHTML}
                ${handActionOverlayHTML}
                ${fieldActionOverlayHTML}
            </div>
        `;

        if (isHand) {
            // Render inside Hand Tray
            const targetTray = card.zone === "hand_1" ? "#hand-p1" : "#hand-p2";
            $(targetTray).append(cardHTML);
        } else if (isPile) {
            // Stacked card at pile position (Only render top card or none, but with active count badge)
            // To make dragging pile top card interactive, we render only the TOP CARD of the deck/pile!
            const totalInPile = zoneCounts[card.zone];

            // Check if this card is indeed the top card in pile
            const cardsInThisZone = state.cards.filter(c => c.zone === card.zone);
            cardsInThisZone.sort((a, b) => {
                if (card.zone.startsWith("deck_")) {
                    return a.z - b.z;
                }
                return (a.movedToPileAt || 0) - (b.movedToPileAt || 0);
            });
            const topCard = cardsInThisZone[cardsInThisZone.length - 1];

            if (topCard && topCard.instanceId === card.instanceId) {
                $("#field-cards-container").append(cardHTML);
                // Position card at zone coordinates
                const zoneObj = BOARD_LAYOUTS[state.layout].find(z => z.id === card.zone);
                if (zoneObj) {
                    $(`#${card.instanceId}`).css({
                        left: `${zoneObj.x}px`,
                        top: `${zoneObj.y}px`
                    });
                }
            }
        } else {
            // Render freely on playmat
            $("#field-cards-container").append(cardHTML);

            // Determine position
            const zoneObj = BOARD_LAYOUTS[state.layout].find(z => z.id === card.zone);
            let finalX = card.x;
            let finalY = card.y;
            if (zoneObj) {
                finalX = zoneObj.x;
                finalY = zoneObj.y;
            }

            $(`#${card.instanceId}`).css({
                left: `${finalX}px`,
                top: `${finalY}px`
            });

            // RENDER ATTACHED CARDS UNDER THIS PARENT CARD AS A SLIGHT CASCADE
            const attachedCards = state.cards.filter(c => c.attachedTo === card.instanceId);
            attachedCards.sort((a, b) => {
                const aExtra = a.isExtra ? 1 : 0;
                const bExtra = b.isExtra ? 1 : 0;
                if (aExtra !== bExtra) {
                    return bExtra - aExtra; // 1 (Extra Deck) comes before 0 (Normal)
                }
                const aTime = a.attachedAt || 0;
                const bTime = b.attachedAt || 0;
                return bTime - aTime;
            });

            // SÓLO MOSTRAR HASTA LA TERCERA CARTA EN LA PILA (1 carta principal + máximo 2 acopladas visibles)
            // Las demás quedan ocultas en el tablero y accesibles al dar click a la carta / modal de acopladas
            const visibleAttachedCards = attachedCards.slice(0, 2);

            // Ajuste de perspectiva: en tablero rotado (perspectiva de Jugador 2), las cartas acopladas
            // deben orientarse hacia abajo (hacia el jugador 2) y no invertirse hacia arriba tipo espejo.
            const isRotated = !!window.isBoardRotated || $("body").hasClass("rotated-board");
            const cascadeDirection = isRotated ? -1 : 1;

            visibleAttachedCards.forEach((childCard, idx) => {
                const stepOffset = 14 * (idx + 1) * cascadeDirection;
                const childZ = card.z - 14 * (idx + 1); // Mantener orden bajo la principal

                const childSleeveUrl = (childCard.owner && state.deckSleeves && state.deckSleeves[childCard.owner]) ? state.deckSleeves[childCard.owner] : "";
                const childSleeveStyle = childSleeveUrl ? `--custom-sleeve: url('${childSleeveUrl}');` : "";

                let childRevealClass = "";
                if (childCard.faceDown) {
                    const viewerRole = window.currentRole || "player1";
                    if (state.mode === "practice") {
                        childRevealClass = "reveal-face-down";
                    } else if (state.mode === "multiplayer" && childCard.owner === viewerRole) {
                        childRevealClass = "reveal-face-down";
                    }
                }
                if (childCard.zone && childCard.zone.startsWith("prize_")) {
                    childRevealClass = "";
                }

                const childCardHTML = `
                    <div class="duel-card attached-card-cascade ${childCard.faceDown ? 'face-down' : ''} ${childRevealClass} ${childCard.tapped ? 'tapped' : ''}"
                         id="${childCard.instanceId}"
                         data-instance-id="${childCard.instanceId}"
                         data-parent-id="${card.instanceId}"
                         style="left: ${finalX + stepOffset}px; top: ${finalY + stepOffset}px; z-index: ${childZ}; --tilt: ${childCard.tiltAngle || 0}deg; ${childSleeveStyle}">
                        <div class="card-img-wrapper">
                            <img src="${childCard.imageUrl}" alt="${childCard.name}">
                        </div>
                    </div>
                `;
                $("#field-cards-container").append(childCardHTML);
            });
        }
    });

    // Update pile count labels on the playmat UI
    BOARD_LAYOUTS[state.layout].forEach(zone => {
        const count = zoneCounts[zone.id] || 0;
        $(`#count-${zone.id}`).text(count);

        // Update floating counters
        const $floatCount = $(`#floating-count-${zone.id}`);
        if ($floatCount.length) {
            $floatCount.text(count);
            if (count === 0) {
                $floatCount.css("opacity", "0.4");
            } else {
                $floatCount.css("opacity", "1");
            }
        }
    });

    // Check Pokemon Prize victory condition (from 6 prizes down to 0)
    checkPokemonPrizeVictory();

    bindCardDragEvents();
}

// Bind custom touch/mouse drag handlers on freshly rendered cards
function bindCardDragEvents() {
    const cards = $(".duel-card");

    // Hover preview update
    cards.off('mouseenter').on('mouseenter', function() {
        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (cardObj) {
            updatePreview(cardObj);
        }
    });

    // Event handlers for Hand Quick Actions
    $(".hand-action-btn").off("click").on("click", function(e) {
        e.preventDefault();
        e.stopPropagation();

        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (!cardObj) return;

        const playerSuffix = cardObj.owner === "player1" ? 1 : 2;

        if ($(this).hasClass("btn-summon")) {
            startGraphicalTargeting(cardObj, "summon");
        } else if ($(this).hasClass("btn-pokemon-set")) {
            startGraphicalTargeting(cardObj, "pokemon_set");
        } else if ($(this).hasClass("btn-set")) {
            startGraphicalTargeting(cardObj, "set");
        } else if ($(this).hasClass("btn-defense")) {
            startGraphicalTargeting(cardObj, "defense");
        } else if ($(this).hasClass("btn-attach")) {
            // Start Attachment Targeting mode
            startAttachmentTargeting(cardObj);
        } else if ($(this).hasClass("btn-effect")) {
            // Activar efecto desde la mano!
            cardObj.tapped = true;
            renderAllCards();

            setTimeout(() => {
                const $cardElem = $(`#${cardObj.instanceId}`);
                if ($cardElem.length) {
                    $cardElem.addClass("activating-flash");
                    setTimeout(() => {
                        $cardElem.removeClass("activating-flash");
                    }, 800);
                }
            }, 100);

            if (typeof sendGameAction === "function") {
                sendGameAction(`Activó el efecto de ${cardObj.name} desde la Mano`);
            }
        } else if ($(this).hasClass("btn-activate")) {
            // Pokémon "Activar" action path: drops card straight face-up next to the discard pile (grave)
            cardObj.zone = "field_free";
            cardObj.faceDown = false;
            cardObj.tapped = false;
            if (playerSuffix === 1) {
                cardObj.x = 870;
                cardObj.y = 320;
            } else {
                cardObj.x = 170;
                cardObj.y = 160;
            }
            renderAllCards();

            // Trigger activation glow flash
            setTimeout(() => {
                const $cardElem = $(`#${cardObj.instanceId}`);
                $cardElem.addClass("activating-flash");
                setTimeout(() => {
                    $cardElem.removeClass("activating-flash");
                }, 800);
            }, 100);

            Swal.fire({
                icon: 'success',
                title: 'Efecto Activado',
                text: `${cardObj.name} ha sido colocada en el campo de activación.`,
                toast: true,
                position: 'top-end',
                timer: 2000,
                showConfirmButton: false
            });
        } else if ($(this).hasClass("btn-pokemon-field")) {
            // Pokémon "Field" Stadium card action: places the card between active and prize cards
            cardObj.zone = "field_free";
            cardObj.faceDown = false;
            cardObj.tapped = false;
            if (playerSuffix === 1) {
                // Symmetrical slot on Player 1 between Active (x:590, y:320) and Prizes (x:50-210, y:320-450) -> e.g. x: 310, y: 320
                cardObj.x = 310;
                cardObj.y = 320;
            } else {
                // Symmetrical slot on Player 2 between Active (x:590, y:160) and Prizes (x:830-990, y:30-160) -> e.g. x: 730, y: 160
                cardObj.x = 730;
                cardObj.y = 160;
            }
            renderAllCards();

            setTimeout(() => {
                const $cardElem = $(`#${cardObj.instanceId}`);
                $cardElem.addClass("activating-flash");
                setTimeout(() => {
                    $cardElem.removeClass("activating-flash");
                }, 800);
            }, 100);

            Swal.fire({
                icon: 'success',
                title: 'Estadio Activado',
                text: `${cardObj.name} colocada como Estadio (Field).`,
                toast: true,
                position: 'top-end',
                timer: 2000,
                showConfirmButton: false
            });
        } else if ($(this).hasClass("btn-grave")) {
            cardObj.zone = `grave_${playerSuffix}`;
            cardObj.faceDown = false;
            cardObj.tapped = false;
            cardObj.movedToPileAt = Date.now() + Math.random();
            renderAllCards();
        } else if ($(this).hasClass("btn-deck")) {
            cardObj.zone = `deck_${playerSuffix}`;
            delete cardObj.movedToPileAt;
            cardObj.faceDown = true;
            cardObj.tapped = false;
            renderAllCards();

            Swal.fire({
                title: '¡Carta enviada al Deck!',
                html: `
                    <p style="margin-bottom: 15px; font-weight: 600;">Se ha enviado esta carta desde la Mano al Deck:</p>
                    <div style="display: flex; flex-direction: column; align-items: center; gap: 10px;">
                        <img src="${cardObj.imageUrl}" style="width: 150px; border-radius: 8px; box-shadow: 0 5px 15px rgba(0,0,0,0.5);" />
                        <h3 style="color: #00d2ff; font-family: 'Orbitron', sans-serif; font-size: 1.1rem; margin-top: 5px;">${cardObj.name}</h3>
                    </div>
                `,
                confirmButtonText: 'Entendido',
                confirmButtonColor: '#00d2ff'
            });
        } else if ($(this).hasClass("btn-banish")) {
            cardObj.zone = `banished_${playerSuffix}`;
            cardObj.faceDown = false;
            cardObj.tapped = false;
            cardObj.movedToPileAt = Date.now() + Math.random();
            renderAllCards();
        }
    });

    // Event handlers for Field Quick Actions (Overlays)
    $(".field-action-btn").off("click").on("click", function(e) {
        if ($(this).hasClass("btn-field-attack") || $(this).hasClass("btn-field-direct")) {
            // Let these bubble up to duel.html's attack handlers!
            return;
        }

        e.preventDefault();
        e.stopPropagation();

        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (!cardObj) return;

        const playerSuffix = cardObj.owner === "player1" ? 1 : 2;

        if ($(this).hasClass("btn-field-flip")) {
            handleYGOPositionFlip(cardObj);
            renderAllCards();
        } else if ($(this).hasClass("btn-field-tap")) {
            handleYGOPositionTap(cardObj);
            renderAllCards();
        } else if ($(this).hasClass("btn-field-control")) {
            // Swap controller ONLY, leave owner intact!
            cardObj.controller = cardObj.controller === "player1" ? "player2" : "player1";
            detachAllChildren(cardObj.instanceId);
            startGraphicalTargeting(cardObj, "summon");

            Swal.fire({
                icon: 'info',
                title: 'Control Cambiado',
                text: `Ahora controlas a ${cardObj.name}. Selecciona una zona para colocarla de tu lado.`,
                toast: true,
                position: 'top-end',
                timer: 2500,
                showConfirmButton: false
            });
        } else if ($(this).hasClass("btn-field-attach")) {
            startAttachmentTargeting(cardObj);
        } else if ($(this).hasClass("btn-field-flash")) {
            // Trigger beautiful temporary activation glow animation
            const $cardElem = $(`#${cardObj.instanceId}`);
            $cardElem.addClass("activating-flash");
            setTimeout(() => {
                $cardElem.removeClass("activating-flash");
            }, 800);
        } else if ($(this).hasClass("btn-field-return")) {
            detachAllChildren(cardObj.instanceId);
            const originalOwnerSuffix = cardObj.owner === "player1" ? 1 : 2;
            if (cardObj.isExtra) {
                // Return to original owner's Extra Deck face-down
                cardObj.zone = `extra_${originalOwnerSuffix}`;
                cardObj.faceDown = true;
                cardObj.tapped = false;
                cardObj.tiltAngle = 0;
            } else {
                // Return to original owner's Hand
                cardObj.zone = `hand_${originalOwnerSuffix}`;
                cardObj.faceDown = false;
                cardObj.tapped = false;
                cardObj.tiltAngle = 0;
            }
            cardObj.controller = cardObj.owner; // Reset controller back to owner
            cardObj.attachedTo = null; // detach on return
            renderAllCards();
        } else if ($(this).hasClass("btn-field-grave")) {
            const originalOwnerSuffix = cardObj.owner === "player1" ? 1 : 2;
            const pileId = `grave_${originalOwnerSuffix}`;
            sendAttachedCardsToPile(cardObj.instanceId, pileId);
            cardObj.zone = pileId;
            cardObj.controller = cardObj.owner; // Reset controller back to owner
            cardObj.faceDown = false;
            cardObj.tapped = false;
            cardObj.tiltAngle = 0;
            cardObj.attachedTo = null; // detach on discard
            renderAllCards();
        } else if ($(this).hasClass("btn-field-swap")) {
            startPokemonSwapTargeting(cardObj);
        } else if ($(this).hasClass("btn-field-banish")) {
            const originalOwnerSuffix = cardObj.owner === "player1" ? 1 : 2;
            const pileId = `banished_${originalOwnerSuffix}`;
            sendAttachedCardsToPile(cardObj.instanceId, pileId);
            cardObj.zone = pileId;
            cardObj.controller = cardObj.owner; // Reset controller back to owner
            cardObj.faceDown = false;
            cardObj.tapped = false;
            cardObj.tiltAngle = 0;
            cardObj.attachedTo = null; // detach on banish
            renderAllCards();
        }
    });

    // Click / Contextmenu on attached card cascade to open the Attached Cards Modal
    $(".attached-card-cascade").off("click contextmenu").on("click contextmenu", function(e) {
        e.preventDefault();
        e.stopPropagation();
        const parentId = $(this).data("parent-id");
        openAttachedCardsModal(parentId);
    });

    cards.off('mousedown touchstart').on('mousedown touchstart', function(e) {
        // Only left click (e.button === 0) or touch events should start card drag/interaction
        if (e.type === 'mousedown' && e.button !== 0) {
            return;
        }

        // If clicking on any quick-action button, menu, counter container or placed counter bead, do NOT drag or intercept card!
        if ($(e.target).closest('.hand-card-actions, .field-card-actions, .field-action-btn, .hand-action-btn, .card-counter-container, .placed-counter-bead, .pokemon-damage-badge, .ygo-counter-badge, .custom-atk-def-badge').length) {
            return;
        }

        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (!cardObj) return;

        // In multiplayer mode, block dragging and unauthorized interaction on opponent cards
        if (state.mode === "multiplayer") {
            const myRole = window.currentRole || "player1";
            const effectiveController = cardObj.controller || cardObj.owner || (cardObj.zone && cardObj.zone.endsWith('_1') ? 'player1' : (cardObj.zone && cardObj.zone.endsWith('_2') ? 'player2' : null));
            const isRivalCard = effectiveController && effectiveController !== myRole;

            if (isRivalCard) {
                // If attack targeting is active and clicking on rival card, let attack handler capture it
                if (typeof window.activeAttackSourceCard !== "undefined" && window.activeAttackSourceCard) {
                    return;
                }
                // Disallow dragging any rival card (hand, deck, field, extra)
                e.preventDefault();
                e.stopPropagation();
                updatePreview(cardObj);
                return;
            }
        }

        // If we are in attack targeting mode, bypass dragging and click handling in mousedown
        if (typeof window.activeAttackSourceCard !== "undefined" && window.activeAttackSourceCard) {
            return;
        }

        // If selecting-zone is active, allow capturing click for targeting on any field card (including attached cards)
        if ($("#playmat").hasClass("selecting-zone")) {
            e.preventDefault();
            e.stopPropagation();
            dragCard = $(this);
            dragStartCoords = getEventCoords(e);
            dragStartTime = Date.now();
            return;
        }

        // Prevent dragging attached cards, or deck cards that are NOT the top card of their deck pile
        if (cardObj.attachedTo) {
            return;
        }
        if (cardObj.zone.startsWith("deck_")) {
            const cardsInDeck = state.cards.filter(c => c.zone === cardObj.zone);
            cardsInDeck.sort((a, b) => a.z - b.z);
            const topCard = cardsInDeck[cardsInDeck.length - 1];
            if (!topCard || topCard.instanceId !== cardObj.instanceId) {
                return;
            }
        }

        e.preventDefault();
        e.stopPropagation();

        // Visual preview selection
        updatePreview(cardObj);

        // Store pending drag state without activating drag mode or modifying DOM/styles
        pendingDragElem = $(this);
        pendingCardObj = cardObj;
        dragCard = null;

        const pos = getEventCoords(e);
        dragStartCoords = { x: pos.x, y: pos.y };
        dragStartTime = Date.now();
    });
}

// Helper to resolve client touch vs mouse coords
function getEventCoords(e) {
    const oe = e.originalEvent || e;
    if (oe.touches && oe.touches.length > 0) {
        return { x: oe.touches[0].clientX, y: oe.touches[0].clientY, clientX: oe.touches[0].clientX, clientY: oe.touches[0].clientY };
    }
    if (oe.changedTouches && oe.changedTouches.length > 0) {
        return { x: oe.changedTouches[0].clientX, y: oe.changedTouches[0].clientY, clientX: oe.changedTouches[0].clientX, clientY: oe.changedTouches[0].clientY };
    }
    return { x: e.clientX || oe.clientX || 0, y: e.clientY || oe.clientY || 0, clientX: e.clientX || oe.clientX || 0, clientY: e.clientY || oe.clientY || 0 };
}

// Prevent default page scrolling on touch devices while dragging cards
window.addEventListener('touchmove', function(e) {
    if (typeof dragCard !== "undefined" && dragCard) {
        e.preventDefault();
    }
}, { passive: false });

// Global window event listeners for active drag tracking
$(window).on('mousemove touchmove', function(e) {
    if (!dragCard) {
        if (pendingDragElem && pendingCardObj) {
            const pos = getEventCoords(e);
            const dx = pos.x - dragStartCoords.x;
            const dy = pos.y - dragStartCoords.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            // Activate drag mode ONLY when mouse/touch movement exceeds 5px threshold!
            if (dist >= 5) {
                dragCard = pendingDragElem;
                pendingDragElem = null;
                const cardObj = pendingCardObj;
                pendingCardObj = null;

                dragCard.addClass("dragging").removeClass("snapping");

                // Bring to front physically on screen
                const maxZ = state.cards.length > 0 ? Math.max(...state.cards.map(c => c.z)) : 10;
                cardObj.z = maxZ + 1;
                dragCard.css("z-index", cardObj.z);

                const matOffset = $("#playmat").offset();
                const rect = $("#playmat")[0].getBoundingClientRect();
                const scale = rect.width / $("#playmat")[0].offsetWidth || 1;

                if (cardObj.zone.startsWith("hand_")) {
                    // Move element to playmat container to escape flex relative layout
                    $("#field-cards-container").append(dragCard);
                    let initialX, initialY;
                    if (window.isBoardRotated) {
                        initialX = (matOffset.left + rect.width - pos.x) / scale - 40;
                        initialY = (matOffset.top + rect.height - pos.y) / scale - 58;
                    } else {
                        initialX = (pos.x - matOffset.left) / scale - 40;
                        initialY = (pos.y - matOffset.top) / scale - 58;
                    }
                    dragCard.css({
                        position: "absolute",
                        width: "80px",
                        height: "116px",
                        left: `${initialX}px`,
                        top: `${initialY}px`,
                        margin: "0"
                    });
                    cardObj.x = initialX;
                    cardObj.y = initialY;
                    dragOffset.x = 40;
                    dragOffset.y = 58;
                } else {
                    const elemLeft = parseFloat(dragCard.css("left")) || 0;
                    const elemTop = parseFloat(dragCard.css("top")) || 0;
                    if (window.isBoardRotated) {
                        dragOffset.x = (matOffset.left + rect.width - pos.x) / scale - elemLeft;
                        dragOffset.y = (matOffset.top + rect.height - pos.y) / scale - elemTop;
                    } else {
                        dragOffset.x = (pos.x - matOffset.left) / scale - elemLeft;
                        dragOffset.y = (pos.y - matOffset.top) / scale - elemTop;
                    }
                }
            } else {
                return;
            }
        } else {
            return;
        }
    }

    e.preventDefault();

    const instId = dragCard.data("instance-id");
    const cardObj = state.cards.find(c => c.instanceId === instId);
    if (!cardObj) return;

    const pos = getEventCoords(e);
    const matOffset = $("#playmat").offset();
    const rect = $("#playmat")[0].getBoundingClientRect();
    const scale = rect.width / $("#playmat")[0].offsetWidth || 1;

    // Free movement boundaries relative to playmat container
    let x, y;
    if (window.isBoardRotated) {
        x = (matOffset.left + rect.width - pos.x) / scale - dragOffset.x;
        y = (matOffset.top + rect.height - pos.y) / scale - dragOffset.y;
    } else {
        x = (pos.x - matOffset.left) / scale - dragOffset.x;
        y = (pos.y - matOffset.top) / scale - dragOffset.y;
    }

    // Free movement across entire window/playmat container without artificial clamping
    cardObj.x = x;
    cardObj.y = y;

    // Apply immediate position overrides (bypassing smooth snaps during live movement)
    dragCard.css({
        left: `${x}px`,
        top: `${y}px`
    });

    // Check collision highlights against zones underneath the dragged card (center of 80x116 is +40, +58)
    const centerCoords = {
        x: x + 40,
        y: y + 58
    };

    $(".board-zone").removeClass("highlighted");
    const overlappingZone = findOverlappingZone(centerCoords);
    if (overlappingZone) {
        $(`#zone-${overlappingZone.id}`).addClass("highlighted");
    }
});

$(window).on('mouseup touchend', function(e) {
    if (!dragCard && !pendingDragElem) return;

    // If mouse/touch was released without exceeding drag distance threshold (simple click!)
    if (!dragCard && pendingDragElem) {
        const cardObj = pendingCardObj;
        const clickedElem = pendingDragElem;
        pendingDragElem = null;
        pendingCardObj = null;

        if (!cardObj) return;

        const endPos = getEventCoords(e);

        if ($("#playmat").hasClass("selecting-zone") || $("#playmat").hasClass("targeting-attack")) {
            const targetEl = clickedElem[0];
            if (targetEl) {
                const clickEvent = new MouseEvent('click', {
                    bubbles: true,
                    cancelable: true,
                    view: window
                });
                targetEl.dispatchEvent(clickEvent);
            }
            return;
        }

        // Check if hand multi-select mode is active for this card's zone
        const isHandCard = cardObj.zone.startsWith("hand_");
        if (isHandCard) {
            const playerKey = cardObj.zone === "hand_1" ? "player1" : "player2";
            const $toggle = $(`.hand-multi-select-toggle[data-player="${playerKey}"]`);
            if ($toggle.is(":checked")) {
                e.preventDefault();
                e.stopPropagation();
                const idx = selectedHandCards[playerKey].indexOf(cardObj.instanceId);
                if (idx > -1) {
                    selectedHandCards[playerKey].splice(idx, 1);
                    $(`#${cardObj.instanceId}`).removeClass("selected-for-batch");
                } else {
                    selectedHandCards[playerKey].push(cardObj.instanceId);
                    $(`#${cardObj.instanceId}`).addClass("selected-for-batch");
                }
                renderAllCards();
                return;
            }
            return;
        }

        // Check if card was in deck, grave, banished, or extra deck!
        if (cardObj.zone.startsWith("deck_")) {
            activeMenuDeckPlayer = cardObj.zone === "deck_1" ? "player1" : "player2";
            $("#card-menu").removeClass("active");
            $("#deck-menu").css({
                left: `${endPos.x || dragStartCoords.x}px`,
                top: `${endPos.y || dragStartCoords.y}px`
            }).addClass("active");
            return;
        }

        if (cardObj.zone.startsWith("extra_") && !cardObj.zone.startsWith("extra_monster")) {
            const playerKey = cardObj.zone === "extra_1" ? "player1" : "player2";
            openExtraDeckModal(playerKey);
            return;
        }

        if (cardObj.zone.startsWith("grave_")) {
            const playerKey = cardObj.zone === "grave_1" ? "player1" : "player2";
            openPileModal(playerKey, "grave");
            return;
        }

        if (cardObj.zone.startsWith("banished_")) {
            const playerKey = cardObj.zone === "banished_1" ? "player1" : "player2";
            openPileModal(playerKey, "banished");
            return;
        }

        // This is a click on a field card! Open options context menu
        const isField = !cardObj.zone.startsWith("hand_") && !cardObj.zone.startsWith("deck_") && !(cardObj.zone.startsWith("extra_") && !cardObj.zone.startsWith("extra_monster")) && !cardObj.zone.startsWith("grave_") && !cardObj.zone.startsWith("banished_");
        if (isField) {
            openCardContextMenu(cardObj, endPos.x || dragStartCoords.x, endPos.y || dragStartCoords.y);
            return;
        }

        return;
    }

    pendingDragElem = null;
    pendingCardObj = null;

    const instId = dragCard.data("instance-id");
    const cardObj = state.cards.find(c => c.instanceId === instId);
    if (!cardObj) {
        dragCard = null;
        return;
    }

    const endPos = getEventCoords(e);
    const dx = endPos.x - dragStartCoords.x;
    const dy = endPos.y - dragStartCoords.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const duration = Date.now() - dragStartTime;

    let isClick = (dist < 15 && duration < 500);

    dragCard.removeClass("dragging").addClass("snapping");
    $(".board-zone").removeClass("highlighted");

    if (isClick) {
        if ($("#playmat").hasClass("selecting-zone") || $("#playmat").hasClass("targeting-attack")) {
            // Manually dispatch a click event to trigger targeting click listeners (which were blocked by mousedown preventDefault)
            const targetEl = dragCard[0];
            dragCard = null;
            if (targetEl) {
                const clickEvent = new MouseEvent('click', {
                    bubbles: true,
                    cancelable: true,
                    view: window
                });
                targetEl.dispatchEvent(clickEvent);
            }
            return;
        }

        // Check if hand multi-select mode is active for this card's zone
        const isHandCard = cardObj.zone.startsWith("hand_");
        if (isHandCard) {
            const playerKey = cardObj.zone === "hand_1" ? "player1" : "player2";
            const $toggle = $(`.hand-multi-select-toggle[data-player="${playerKey}"]`);
            if ($toggle.is(":checked")) {
                e.preventDefault();
                e.stopPropagation();
                const idx = selectedHandCards[playerKey].indexOf(cardObj.instanceId);
                if (idx > -1) {
                    selectedHandCards[playerKey].splice(idx, 1);
                    $(`#${cardObj.instanceId}`).removeClass("selected-for-batch");
                } else {
                    selectedHandCards[playerKey].push(cardObj.instanceId);
                    $(`#${cardObj.instanceId}`).addClass("selected-for-batch");
                }
                dragCard = null; // Clean up drag state
                renderAllCards();
                return;
            }
        }

        // If card was in hand, re-render to put it back in hand container
        if (isHandCard) {
            dragCard = null;
            renderAllCards();
            return;
        }

        // Check if card was in deck, grave, banished, or extra deck!
        if (cardObj.zone.startsWith("deck_")) {
            dragCard = null;
            activeMenuDeckPlayer = cardObj.zone === "deck_1" ? "player1" : "player2";
            $("#card-menu").removeClass("active");
            $("#deck-menu").css({
                left: `${endPos.x || dragStartCoords.x}px`,
                top: `${endPos.y || dragStartCoords.y}px`
            }).addClass("active");
            renderAllCards();
            return;
        }

        if (cardObj.zone.startsWith("extra_") && !cardObj.zone.startsWith("extra_monster")) {
            dragCard = null;
            const playerKey = cardObj.zone === "extra_1" ? "player1" : "player2";
            openExtraDeckModal(playerKey);
            renderAllCards();
            return;
        }

        if (cardObj.zone.startsWith("grave_")) {
            dragCard = null;
            const playerKey = cardObj.zone === "grave_1" ? "player1" : "player2";
            openPileModal(playerKey, "grave");
            renderAllCards();
            return;
        }

        if (cardObj.zone.startsWith("banished_")) {
            dragCard = null;
            const playerKey = cardObj.zone === "banished_1" ? "player1" : "player2";
            openPileModal(playerKey, "banished");
            renderAllCards();
            return;
        }

        // This is a click!
        // Open options menu on top field card (never open list modal on top card)
        const isField = !cardObj.zone.startsWith("hand_") && !cardObj.zone.startsWith("deck_") && !(cardObj.zone.startsWith("extra_") && !cardObj.zone.startsWith("extra_monster")) && !cardObj.zone.startsWith("grave_") && !cardObj.zone.startsWith("banished_");
        if (isField) {
            openCardContextMenu(cardObj, endPos.x || dragStartCoords.x, endPos.y || dragStartCoords.y);
            dragCard = null;
            return;
        }
    } else {
        // Center point of dropped card
        const centerCoords = {
            x: cardObj.x + 40,
            y: cardObj.y + 58
        };

        // Determine target dropping destination (Zone, Hand tray, or Free Board float)
        const hoverZone = findOverlappingZone(centerCoords);
        let isOverP1Hand = checkHandTrayHover(e, "#hand-tray-p1");
        let isOverP2Hand = checkHandTrayHover(e, "#hand-tray-p2");

        // Check if dragged outside the board towards hand zones
        const playmatEl = $("#playmat")[0];
        if (playmatEl) {
            const pRect = playmatEl.getBoundingClientRect();
            // Dragged below playmat bottom -> P1 hand area
            if (endPos.y > pRect.bottom - 10) {
                isOverP1Hand = true;
            }
            // Dragged above playmat top -> P2 hand area
            if (endPos.y < pRect.top + 10) {
                isOverP2Hand = true;
            }
        }

        // Token specific check: delete if dragged out of active field
        if (cardObj.isToken) {
            if (isOverP1Hand || isOverP2Hand || (hoverZone && (hoverZone.id.startsWith("deck_") || (hoverZone.id.startsWith("extra_") && !hoverZone.id.startsWith("extra_monster")) || hoverZone.id.startsWith("grave_") || hoverZone.id.startsWith("banished_")))) {
                state.cards = state.cards.filter(c => c.instanceId !== cardObj.instanceId);
                if (typeof sendGameAction === "function") {
                    sendGameAction(`Desapareció Token: ${cardObj.name} al salir del campo`);
                }
                dragCard = null;
                renderAllCards();
                return;
            }
        }

        const oldZone = cardObj.zone;

        if (isOverP1Hand || isOverP2Hand) {
            // Determine target hand (if specifically dropped towards P1 or P2)
            let targetHandSuffix;
            if (isOverP1Hand && !isOverP2Hand) {
                targetHandSuffix = 1;
            } else if (isOverP2Hand && !isOverP1Hand) {
                targetHandSuffix = 2;
            } else {
                targetHandSuffix = cardObj.owner === "player1" ? 1 : 2;
            }
            cardObj.zone = `hand_${targetHandSuffix}`;
            cardObj.controller = targetHandSuffix === 1 ? "player1" : "player2";
            cardObj.faceDown = false;
            cardObj.tapped = false;
            cardObj.tiltAngle = 0;
            cardObj.attachedTo = null;
        } else if (hoverZone) {
            // If dropped on grave, banished, or deck pile, route to original owner's corresponding zone
            if (hoverZone.id.startsWith("grave_") || hoverZone.id.startsWith("banished_")) {
                const zonePrefix = hoverZone.id.split("_")[0]; // "grave" or "banished"
                const originalSuffix = cardObj.owner === "player1" ? 1 : 2;
                const targetPileId = `${zonePrefix}_${originalSuffix}`;
                sendAttachedCardsToPile(cardObj.instanceId, targetPileId);
                cardObj.movedToPileAt = Date.now() + Math.random();
                cardObj.zone = targetPileId;
                cardObj.controller = cardObj.owner; // Reset controller
                cardObj.faceDown = false;
                cardObj.tapped = false;
                cardObj.tiltAngle = 0;
            } else if (hoverZone.id.startsWith("deck_")) {
                const originalSuffix = cardObj.owner === "player1" ? 1 : 2;
                cardObj.zone = `deck_${originalSuffix}`;
                delete cardObj.movedToPileAt;
                cardObj.controller = cardObj.owner; // Reset controller
                cardObj.faceDown = true;
                cardObj.tapped = false;
                cardObj.tiltAngle = 0;
            } else {
                cardObj.zone = hoverZone.id;
                if (oldZone.startsWith("deck_")) {
                    cardObj.faceDown = false;
                }
            }
            cardObj.attachedTo = null; // Detach if dragged to a fresh board zone
            // Snap coordinates are mapped to zone centers automatically in render

            // Alert if dropped on deck from hand/grave/banish
            if (hoverZone.id.startsWith("deck_")) {
                const isFromGrave = oldZone.startsWith("grave_");
                const isFromBanish = oldZone.startsWith("banished_");
                const isFromHand = oldZone.startsWith("hand_");
                if (isFromGrave || isFromBanish || isFromHand) {
                    const sourceLabel = isFromGrave ? "el Cementerio" : (isFromBanish ? "el Desterrado" : "la Mano");
                    Swal.fire({
                        title: '¡Carta enviada al Deck!',
                        html: `
                            <p style="margin-bottom: 15px; font-weight: 600;">Se ha enviado esta carta desde ${sourceLabel} al Deck:</p>
                            <div style="display: flex; flex-direction: column; align-items: center; gap: 10px;">
                                <img src="${cardObj.imageUrl}" style="width: 150px; border-radius: 8px; box-shadow: 0 5px 15px rgba(0,0,0,0.5);" />
                                <h3 style="color: #00d2ff; font-family: 'Orbitron', sans-serif; font-size: 1.1rem; margin-top: 5px;">${cardObj.name}</h3>
                            </div>
                        `,
                        confirmButtonText: 'Entendido',
                        confirmButtonColor: '#00d2ff'
                    });
                }
            }
        } else {
            // Check if dropped directly on top of another field card to attach it!
            const droppedOnCard = findOverlappingCard(centerCoords, cardObj.instanceId);
            if (droppedOnCard) {
                // Flat-map transfer any cards already attached to cardObj
                state.cards.forEach(c => {
                    if (c.attachedTo === cardObj.instanceId) {
                        c.attachedTo = droppedOnCard.instanceId;
                    }
                });

                // Bring droppedOnCard to front so it is visually on top of everything
                const maxZ = state.cards.length > 0 ? Math.max(...state.cards.map(c => c.z)) : 10;
                droppedOnCard.z = maxZ + 1;

                cardObj.attachedTo = droppedOnCard.instanceId;
                cardObj.attachedAt = Date.now() + Math.random(); // tracking timestamp
                cardObj.zone = droppedOnCard.zone;
                if (oldZone.startsWith("deck_")) {
                    cardObj.faceDown = false;
                }

                Swal.fire({
                    icon: 'success',
                    title: 'Carta Acoplada',
                    text: `${cardObj.name} ha sido acoplada a ${droppedOnCard.name}.`,
                    toast: true,
                    position: 'top-end',
                    timer: 2000,
                    showConfirmButton: false
                });
            } else {
                // Card was dropped freely on field
                cardObj.zone = "field_free";
                if (oldZone.startsWith("deck_")) {
                    cardObj.faceDown = false;
                }
                cardObj.attachedTo = null; // Detach if dragged freely to the board background
            }
        }
    }

    dragCard = null;
    renderAllCards();
});

// Helper to find parent cards under coordinate
function findOverlappingCard(coords, excludeInstanceId) {
    // Only search active field/mat parent cards (no hand, no decks, no discarded)
    const candidates = state.cards.filter(c =>
        c.instanceId !== excludeInstanceId &&
        !c.attachedTo &&
        !c.zone.startsWith("hand_") &&
        !c.zone.startsWith("deck_") &&
        !(c.zone.startsWith("extra_") && !c.zone.startsWith("extra_monster")) &&
        !c.zone.startsWith("grave_") &&
        !c.zone.startsWith("banished_") &&
        !c.zone.startsWith("prize_")
    );

    for (let i = candidates.length - 1; i >= 0; i--) {
        const c = candidates[i];
        const $elem = $(`#${c.instanceId}`);
        if ($elem.length) {
            const offset = $elem.offset();
            const matOffset = $("#playmat").offset();
            const x = offset.left - matOffset.left;
            const y = offset.top - matOffset.top;

            if (coords.x >= x && coords.x <= x + 80 &&
                coords.y >= y && coords.y <= y + 116) {
                return c;
            }
        }
    }
    return null;
}

// Collision handler against zones
function findOverlappingZone(coords) {
    const zones = BOARD_LAYOUTS[state.layout];
    for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        // simple box overlaps adjusted for the new larger card size (80x116px)
        const width = 80;
        const height = 116;
        if (coords.x >= z.x && coords.x <= z.x + width &&
            coords.y >= z.y && coords.y <= z.y + height) {
            return z;
        }
    }
    return null;
}

// Collision helper against hands trays
function checkHandTrayHover(e, traySelector) {
    const tray = $(traySelector);
    if (!tray.length) return false;

    const coords = getEventCoords(e);
    const bufferY = 30;
    const bufferX = 30;

    const trayEl = tray[0];
    const rect = trayEl.getBoundingClientRect();
    if (coords.x >= rect.left - bufferX && coords.x <= rect.right + bufferX &&
        coords.y >= rect.top - bufferY && coords.y <= rect.bottom + bufferY) {
        return true;
    }

    const container = tray.find(".hand-cards-container");
    if (container.length) {
        const cRect = container[0].getBoundingClientRect();
        if (coords.x >= cRect.left - bufferX && coords.x <= cRect.right + bufferX &&
            coords.y >= cRect.top - bufferY && coords.y <= cRect.bottom + bufferY) {
            return true;
        }
    }

    const wrapper = tray.find(".hand-cards-wrapper");
    if (wrapper.length) {
        const wRect = wrapper[0].getBoundingClientRect();
        if (coords.x >= wRect.left - bufferX && coords.x <= wRect.right + bufferX &&
            coords.y >= wRect.top - bufferY && coords.y <= wRect.bottom + bufferY) {
            return true;
        }
    }

    return false;
}

// PSCT (Problem-Solving Card Text) formatting for the effect panel.
// Punctuation defines the parts, so no labels are added:
//   before ":"  -> condition / activation limit
//   between ":" and ";" -> cost / targets
//   after ";"   -> resolution
// Lines without ":" or ";" are continuous effects or summoning conditions.
function escapeCardText(value) {
    return String(value == null ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

const PSCT_CONDITION_LINE = /^(?:you can only|once per turn|once per duel|each of the following effects|during (?:the|your|each|either) .*?phase|if this card|when this card|while this card|this card must be|must (?:first )?be)/i;

// Pre-PSCT cards use "cost to resolution" instead of ":" and ";". Only split
// when the line starts with a payment verb and the word after "to" is a
// resolution verb, so "to the GY", "up to" or "equip only to" are not split.
const PSCT_OLD_COST = /^(?:discard|tribute|pay|banish|remove from play|send|return|release|destroy|select|target|equip|flip|change|reveal|look at)\b/i;
const PSCT_OLD_RES = /^(?:negate|destroy|special summon|summon|add|draw|inflict|gain|increase|decrease|return|banish|remove|send|take control|switch|flip|activate|set|place|reveal|look|discard|tribute|pay|make|change|reduce|double|halve|equip|attach|detach)\b/i;

function splitOldCostResolution(line) {
    if (!PSCT_OLD_COST.test(line)) return null;
    const re = /\s+to\s+/gi;
    let match;
    while ((match = re.exec(line)) !== null) {
        const resolution = line.slice(match.index + match[0].length);
        if (PSCT_OLD_RES.test(resolution)) {
            return { cost: line.slice(0, match.index), resolution };
        }
    }
    return null;
}

// Card names can contain ":" (e.g. "Number 39: Utopia"), so ignore punctuation
// inside quotes or brackets when looking for the PSCT separators.
function findPsctSeparator(line, separator) {
    let inQuotes = false;
    let depth = 0;
    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
            inQuotes = !inQuotes;
        } else if (!inQuotes && (ch === "(" || ch === "[")) {
            depth++;
        } else if (!inQuotes && (ch === ")" || ch === "]")) {
            depth = Math.max(0, depth - 1);
        } else if (!inQuotes && depth === 0 && ch === separator) {
            return i;
        }
    }
    return -1;
}

function psctSpan(kind, text) {
    const clean = String(text || "").trim();
    if (!clean) return "";
    return `<span class="psct-${kind}">${escapeCardText(clean)}</span>`;
}

function formatPsctLine(rawLine) {
    let line = String(rawLine || "").replace(/\s+$/, "");
    if (!line.trim()) return "";

    let bullet = "";
    if (/^[●•]/.test(line.trim())) {
        bullet = '<span class="psct-bullet-mark">●</span>';
        line = line.trim().replace(/^[●•]\s*/, "");
    }

    if (/^\[[^\]]+\]$/.test(line.trim())) {
        return `<span class="psct-line psct-label">${escapeCardText(line.trim())}</span>`;
    }

    const colon = findPsctSeparator(line, ":");
    const semi = findPsctSeparator(line, ";");
    let body = "";

    if (colon !== -1) {
        const condition = line.slice(0, colon);
        if (semi !== -1 && semi > colon) {
            const cost = line.slice(colon + 1, semi);
            const resolution = line.slice(semi + 1);
            body = `${psctSpan("cond", condition)}<span class="psct-punc">:</span> ${psctSpan("cost", cost)}<span class="psct-punc">;</span> ${psctSpan("res", resolution)}`;
        } else {
            body = `${psctSpan("cond", condition)}<span class="psct-punc">:</span> ${psctSpan("res", line.slice(colon + 1))}`;
        }
    } else if (semi !== -1) {
        body = `${psctSpan("cost", line.slice(0, semi))}<span class="psct-punc">;</span> ${psctSpan("res", line.slice(semi + 1))}`;
    } else {
        const oldStyle = splitOldCostResolution(line);
        if (oldStyle) {
            body = `${psctSpan("cost", oldStyle.cost)}<span class="psct-conn">to</span> ${psctSpan("res", oldStyle.resolution)}`;
        } else {
            const kind = PSCT_CONDITION_LINE.test(line.trim()) ? "cond" : "neutral";
            body = psctSpan(kind, line);
        }
    }

    return `<span class="psct-line${bullet ? " psct-bullet" : ""}">${bullet}${body}</span>`;
}

function formatCardEffectHtml(text) {
    return String(text == null ? "" : text)
        .replace(/\r\n?/g, "\n")
        .split("\n")
        .map(formatPsctLine)
        .filter(Boolean)
        .join("");
}

// The async effect lookup must only paint the card that is still in the
// preview; comparing against #detail-card-name never worked because that
// element does not exist in the duel view.
let currentPreviewCard = null;

function isPreviewingCard(card) {
    return !!currentPreviewCard && String(currentPreviewCard.instanceId) === String(card.instanceId);
}

function setCardEffectText(text, format) {
    const $desc = $("#detail-card-desc");
    if (format) {
        $desc.addClass("psct").html(formatCardEffectHtml(text));
    } else {
        $desc.removeClass("psct").text(text);
    }
}

// Helper to render card image and description in preview
function renderCardEffectInPreview(card) {
    currentPreviewCard = card;
    $("#detail-card-img").attr("src", card.imageUrl);
    $("#detail-card-name").text(card.name);
    let descText = card.desc || card.description || card.effect || card.text || "";
    if (!descText && card.name) {
        setCardEffectText("Cargando efecto...", false);

        if (state.layout === "pokemon") {
            // Pokémon card effect search using TCGdex (Spanish/English) & Pokemon TCG API
            const fetchPokemonDesc = async () => {
                try {
                    // Try TCGdex Spanish first
                    let r = await fetch(`https://api.tcgdex.net/v2/es/cards?name=${encodeURIComponent(card.name)}`);
                    let list = r.ok ? await r.json() : null;
                    if (!list || !list.length) {
                        r = await fetch(`https://api.tcgdex.net/v2/en/cards?name=${encodeURIComponent(card.name)}`);
                        list = r.ok ? await r.json() : null;
                    }
                    if (list && list.length > 0) {
                        const matchedSummary = list.find(c => c.name.toLowerCase() === card.name.toLowerCase()) || list[0];
                        if (matchedSummary && matchedSummary.id) {
                            const detailResp = await fetch(`https://api.tcgdex.net/v2/${r.url.includes('/es/') ? 'es' : 'en'}/cards/${matchedSummary.id}`);
                            if (detailResp.ok) {
                                const details = await detailResp.json();
                                let parts = [];
                                if (details.category) parts.push(`[${details.category}${details.stage ? ' - ' + details.stage : ''}${details.hp ? ' | HP ' + details.hp : ''}]`);
                                if (details.abilities && details.abilities.length) {
                                    details.abilities.forEach(ab => {
                                        parts.push(`【Habilidad: ${ab.name}】\n${ab.effect || ''}`);
                                    });
                                }
                                if (details.attacks && details.attacks.length) {
                                    details.attacks.forEach(atk => {
                                        const cost = atk.cost && atk.cost.length ? `[${atk.cost.join(', ')}] ` : '';
                                        const dmg = atk.damage ? ` (${atk.damage})` : '';
                                        parts.push(`【${cost}${atk.name}${dmg}】\n${atk.effect || ''}`.trim());
                                    });
                                }
                                if (details.description) {
                                    parts.push(details.description);
                                }
                                if (parts.length > 0) {
                                    const fullDesc = parts.join('\n\n');
                                    card.desc = fullDesc;
                                    if (isPreviewingCard(card)) {
                                        setCardEffectText(fullDesc, false);
                                    }
                                    return;
                                }
                            }
                        }
                    }

                    // Fallback to official Pokemon TCG API
                    const pkResp = await fetch(`https://api.pokemontcg.io/v2/cards?q=name:"${encodeURIComponent(card.name)}"&pageSize=1`, {
                        headers: { "User-Agent": "Mozilla/5.0" }
                    });
                    if (pkResp.ok) {
                        const pkData = await pkResp.json();
                        if (pkData && pkData.data && pkData.data.length > 0) {
                            const c = pkData.data[0];
                            let parts = [];
                            if (c.supertype) parts.push(`[${c.supertype}${c.subtypes ? ' - ' + c.subtypes.join(', ') : ''}${c.hp ? ' | HP ' + c.hp : ''}]`);
                            if (c.abilities && c.abilities.length) {
                                c.abilities.forEach(ab => {
                                    parts.push(`【Ability: ${ab.name}】\n${ab.text || ''}`);
                                });
                            }
                            if (c.attacks && c.attacks.length) {
                                c.attacks.forEach(atk => {
                                    const cost = atk.cost && atk.cost.length ? `[${atk.cost.join(', ')}] ` : '';
                                    const dmg = atk.damage ? ` (${atk.damage})` : '';
                                    parts.push(`【${cost}${atk.name}${dmg}】\n${atk.text || ''}`.trim());
                                });
                            }
                            if (c.rules && c.rules.length) {
                                parts.push(`【Rules】\n${c.rules.join('\n')}`);
                            }
                            if (parts.length > 0) {
                                const fullDesc = parts.join('\n\n');
                                card.desc = fullDesc;
                                if (isPreviewingCard(card)) {
                                    setCardEffectText(fullDesc, false);
                                }
                                return;
                            }
                        }
                    }

                    setCardEffectText("Efecto no disponible.", false);
                } catch(e) {
                    setCardEffectText("Efecto no disponible.", false);
                }
            };
            fetchPokemonDesc();
        } else {
            // Yu-Gi-Oh! card effect search via YGOPRODeck API
            fetch(`https://db.ygoprodeck.com/api/v7/cardinfo.php?fname=${encodeURIComponent(card.name)}`)
                .then(r => r.ok ? r.json() : null)
                .then(data => {
                    if (data && data.data && data.data.length > 0) {
                        const matched = data.data.find(c => c.name.toLowerCase() === card.name.toLowerCase()) || data.data[0];
                        if (matched && matched.desc) {
                            card.desc = matched.desc;
                            if (isPreviewingCard(card)) {
                                setCardEffectText(matched.desc, true);
                            }
                        } else {
                            setCardEffectText("Efecto no disponible.", false);
                        }
                    } else {
                        setCardEffectText("Efecto no disponible.", false);
                    }
                })
                .catch(() => {
                    setCardEffectText("Efecto no disponible.", false);
                });
        }
    } else {
        if (descText) {
            setCardEffectText(descText, !(typeof state !== "undefined" && state.layout === "pokemon"));
        } else {
            setCardEffectText("Sin efecto/descripción.", false);
        }
    }
}

// Side info detailed previewer
// SECURE ANTI-CHEAT preview system: masks details of face-down cards and deck piles
function updatePreview(card) {
    if (card.zone && card.zone.startsWith("prize_") && card.faceDown) {
        const defaultBack = (state.layout === "yugioh" || state.layout === "yugioh_advanced") ? "img/bocabajo.jpg" : "img/pokeBocaAbajo.jpg";
        const backImg = (card.owner && state.deckSleeves && state.deckSleeves[card.owner]) ? state.deckSleeves[card.owner] : defaultBack;
        $("#detail-card-img").attr("src", backImg);
        currentPreviewCard = null;
        $("#detail-card-name").text("Carta Boca Abajo");
        setCardEffectText("Detalles ocultos para evitar trampas.", false);
        return;
    }

    // Check if card is in Deck, Extra Deck (face down), or Prize zone (face down)
    const isExtraFaceUp = (card.zone.startsWith("extra_") && !card.zone.startsWith("extra_monster") && card.faceDown === false);
    const isHiddenPileCard = (card.zone.startsWith("deck_") || (card.zone.startsWith("extra_") && !card.zone.startsWith("extra_monster")) || card.zone.startsWith("prize_")) && !isExtraFaceUp;

    if (isHiddenPileCard) {
        const defaultBack = (state.layout === "yugioh" || state.layout === "yugioh_advanced") ? "img/bocabajo.jpg" : "img/pokeBocaAbajo.jpg";
        const backImg = (card.owner && state.deckSleeves && state.deckSleeves[card.owner]) ? state.deckSleeves[card.owner] : defaultBack;
        $("#detail-card-img").attr("src", backImg);
        currentPreviewCard = null;
        $("#detail-card-name").text("Carta Boca Abajo");
        setCardEffectText("Detalles ocultos para evitar trampas.", false);
        return;
    }

    if (state.mode === "practice") {
        renderCardEffectInPreview(card);
        return;
    }

    // Otherwise, multiplayer mode
    const currentRole = window.currentRole || "player1";
    const cardOwner = card.owner || (card.zone && card.zone.endsWith('_1') ? 'player1' : 'player2');
    const isMyCard = (cardOwner === currentRole);

    const isPile = card.zone.startsWith("deck_") || (card.zone.startsWith("extra_") && !card.zone.startsWith("extra_monster")) || card.zone.startsWith("prize_");
    let isFaceDown = card.faceDown;
    const isHand = card.zone && card.zone.startsWith("hand_");

    let canSee = false;
    if (isMyCard) {
        canSee = true;
    } else if (isHand) {
        canSee = Boolean(state.handRevealed && state.handRevealed[cardOwner]);
    } else if (!isPile && !isFaceDown) {
        canSee = true;
    } else if (card.zone.startsWith("extra_") && !card.faceDown) {
        canSee = true;
    }

    if (!canSee) {
        const defaultBack = (state.layout === "yugioh" || state.layout === "yugioh_advanced") ? "img/bocabajo.jpg" : "img/pokeBocaAbajo.jpg";
        const backImg = (card.owner && state.deckSleeves && state.deckSleeves[card.owner]) ? state.deckSleeves[card.owner] : defaultBack;
        $("#detail-card-img").attr("src", backImg);
        currentPreviewCard = null;
        $("#detail-card-name").text("Carta Boca Abajo");
        setCardEffectText("Detalles ocultos para evitar trampas.", false);
    } else {
        renderCardEffectInPreview(card);
    }
}

// Reusable card zoom viewer popup that respects anti-cheat masking rules
function viewCardZoom(card) {
    if (!card) return;

    let imgToZoom = card.imageUrl;
    let isMasked = false;

    if (card.zone && card.zone.startsWith("prize_") && card.faceDown) {
        const defaultBack = (state.layout === "yugioh" || state.layout === "yugioh_advanced") ? "img/bocabajo.jpg" : "img/pokeBocaAbajo.jpg";
        imgToZoom = (card.owner && state.deckSleeves && state.deckSleeves[card.owner]) ? state.deckSleeves[card.owner] : defaultBack;
        isMasked = true;
    } else if (state.mode !== "practice") {
        const currentRole = window.currentRole || "player1";
        const cardOwner = card.owner || (card.zone && card.zone.endsWith('_1') ? 'player1' : 'player2');
        const isMyCard = (cardOwner === currentRole);
        const isPile = card.zone.startsWith("deck_") || (card.zone.startsWith("extra_") && !card.zone.startsWith("extra_monster")) || card.zone.startsWith("prize_");
        let isFaceDown = card.faceDown;
        const isHand = card.zone && card.zone.startsWith("hand_");

        let canSee = false;
        if (isMyCard) {
            canSee = true;
        } else if (isHand) {
            canSee = Boolean(state.handRevealed && state.handRevealed[cardOwner]);
        } else if (!isPile && !isFaceDown) {
            canSee = true;
        } else if (card.zone.startsWith("extra_") && !card.faceDown) {
            canSee = true;
        }

        if (!canSee) {
            const defaultBack = (state.layout === "yugioh" || state.layout === "yugioh_advanced") ? "img/bocabajo.jpg" : "img/pokeBocaAbajo.jpg";
            imgToZoom = (card.owner && state.deckSleeves && state.deckSleeves[card.owner]) ? state.deckSleeves[card.owner] : defaultBack;
            isMasked = true;
        }
    }

    if (!imgToZoom) return;

    if (document.activeElement && typeof document.activeElement.blur === "function") {
        document.activeElement.blur();
    }

    Swal.fire({
        html: `
            <div style="display: flex; justify-content: center; align-items: center; padding: 5px;">
                <img src="${imgToZoom}" style="max-height: 82vh; max-width: 88vw; object-fit: contain; border-radius: 12px; box-shadow: 0 5px 25px rgba(0,0,0,0.6);" alt="Card Zoom">
            </div>
        `,
        showCloseButton: true,
        showConfirmButton: false,
        returnFocus: false,
        background: "#12181e",
        color: "#fff",
        backdrop: "rgba(0, 0, 0, 0.85)",
        width: "auto",
        willClose: () => {
            if (document.activeElement && typeof document.activeElement.blur === "function") {
                document.activeElement.blur();
            }
            $(".pile-card-container, .search-card-item, .extra-deck-card-container").each(function() {
                this.scrollTop = 0;
                this.scrollLeft = 0;
            });
        }
    });
}

// Shuffle deck piles silently without notification
function shuffleDeckSilent(playerKey) {
    const deckZone = playerKey === "player1" ? "deck_1" : "deck_2";
    const deckCards = state.cards.filter(c => c.zone === deckZone);

    if (deckCards.length === 0) {
        return;
    }

    // Fisher-Yates shuffle cards array and reset z indices & movedToPileAt timestamps
    for (let i = deckCards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = deckCards[i];
        deckCards[i] = deckCards[j];
        deckCards[j] = temp;
    }

    deckCards.forEach((card, index) => {
        delete card.movedToPileAt;
        card.z = index + 1;
    });
}

// Shuffle deck piles
let insideShuffleDeck = false;
function shuffleDeck(playerKey) {
    if (window.shuffleDeck && window.shuffleDeck !== shuffleDeck && !insideShuffleDeck) {
        insideShuffleDeck = true;
        try {
            return window.shuffleDeck.apply(this, arguments);
        } finally {
            insideShuffleDeck = false;
        }
    }
    shuffleDeckSilent(playerKey);
    renderAllCards();

    Swal.fire({
        icon: 'success',
        title: 'Barajado',
        text: `El deck ha sido barajado.`,
        toast: true,
        position: 'top-end',
        timer: 1500,
        showConfirmButton: false
    });
}

// Shuffle hand cards for specified player (player1 or player2)
function shuffleHand(playerKey) {
    const handZone = playerKey === "player1" ? "hand_1" : "hand_2";
    const handCards = state.cards.filter(c => c.zone === handZone);

    if (handCards.length === 0) {
        Swal.fire({
            icon: 'info',
            title: 'Mano Vacía',
            text: 'No tienes cartas en la mano para barajar.',
            toast: true,
            position: 'top-end',
            timer: 1800,
            showConfirmButton: false
        });
        return;
    }

    // Fisher-Yates shuffle cards array and re-assign sequential z indices
    for (let i = handCards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = handCards[i];
        handCards[i] = handCards[j];
        handCards[j] = temp;
    }

    const baseZ = state.cards.length + 10;
    handCards.forEach((card, index) => {
        card.z = baseZ + index;
    });

    renderAllCards();

    const pLabel = playerKey === "player1" ? "Jugador 1" : "Jugador 2";
    if (typeof sendGameAction === "function") {
        sendGameAction(`Barajó las cartas de su mano`);
    }

    Swal.fire({
        icon: 'success',
        title: 'Mano Barajada',
        text: `Las cartas de la mano de ${pLabel} han cambiado de posición.`,
        toast: true,
        position: 'top-end',
        timer: 1800,
        showConfirmButton: false
    });
}

// Mulligan action: dispatch all hand cards to chosen destination (deck, grave, banish)
function mulliganHand(playerKey, destination = "deck") {
    const handZone = playerKey === "player1" ? "hand_1" : "hand_2";
    const playerSuffix = playerKey === "player1" ? 1 : 2;
    const handCards = state.cards.filter(c => c.zone === handZone);

    if (handCards.length === 0) {
        Swal.fire({
            icon: 'info',
            title: 'Mano Vacía',
            text: 'No hay cartas en la mano para hacer Mulligan.',
            toast: true,
            position: 'top-end',
            timer: 1800,
            showConfirmButton: false
        });
        return;
    }

    // Special Pokémon 2-player multiplayer check for sending hand to Deck
    if (destination === "deck" && state.layout === "pokemon" && state.mode === "multiplayer") {
        if (typeof requestPokemonMulliganConfirmation === "function") {
            requestPokemonMulliganConfirmation(playerKey, handCards);
            return;
        }
    }

    executeMulliganDispatch(playerKey, destination, handCards);
}

function executeMulliganDispatch(playerKey, destination, handCards) {
    const playerSuffix = playerKey === "player1" ? 1 : 2;
    const count = handCards.length;

    if (destination === "grave") {
        const targetGraveZone = `grave_${playerSuffix}`;
        const maxZ = state.cards.length > 0 ? Math.max(...state.cards.map(c => c.z || 0)) : 10;
        handCards.forEach((cardObj, idx) => {
            cardObj.zone = targetGraveZone;
            cardObj.faceDown = false;
            cardObj.tapped = false;
            cardObj.attachedTo = null;
            cardObj.z = maxZ + idx + 1;
        });
        renderAllCards();
        if (typeof sendGameAction === "function") {
            sendGameAction(`Envió su mano (${count} cartas) al Cementerio/Descarte`);
        }
        Swal.fire({
            icon: 'success',
            title: 'Mano al Cementerio',
            text: `Se enviaron ${count} cartas al Cementerio/Descarte.`,
            toast: true,
            position: 'top-end',
            timer: 1800,
            showConfirmButton: false
        });
    } else if (destination === "banish") {
        const targetBanishZone = `banished_${playerSuffix}`;
        const maxZ = state.cards.length > 0 ? Math.max(...state.cards.map(c => c.z || 0)) : 10;
        handCards.forEach((cardObj, idx) => {
            cardObj.zone = targetBanishZone;
            cardObj.faceDown = false;
            cardObj.tapped = false;
            cardObj.attachedTo = null;
            cardObj.z = maxZ + idx + 1;
        });
        renderAllCards();
        if (typeof sendGameAction === "function") {
            sendGameAction(`Desterró su mano (${count} cartas) a la zona Banish`);
        }
        Swal.fire({
            icon: 'success',
            title: 'Mano a Banish',
            text: `Se desterraron ${count} cartas de la mano.`,
            toast: true,
            position: 'top-end',
            timer: 1800,
            showConfirmButton: false
        });
    } else {
        // Default destination: deck
        const targetDeckZone = `deck_${playerSuffix}`;
        handCards.forEach(cardObj => {
            cardObj.zone = targetDeckZone;
            delete cardObj.movedToPileAt;
            cardObj.faceDown = true;
            cardObj.tapped = false;
            cardObj.attachedTo = null;
        });
        shuffleDeckSilent(playerKey);
        renderAllCards();
        if (typeof sendGameAction === "function") {
            sendGameAction(`Realizó Mulligan: devolvió ${count} carta(s) de su mano al Deck y lo barajó`);
        }
        Swal.fire({
            icon: 'success',
            title: 'Mulligan Completado',
            text: `Se devolvieron ${count} cartas al Deck y se ha barajado.`,
            toast: true,
            position: 'top-end',
            timer: 1800,
            showConfirmButton: false
        });
    }
}

// Set up 6 face-down Prize Cards for Pokemon
let insideSetupPokemonPrizes = false;
function setupPokemonPrizes(playerKey) {
    if (window.setupPokemonPrizes && window.setupPokemonPrizes !== setupPokemonPrizes && !insideSetupPokemonPrizes) {
        insideSetupPokemonPrizes = true;
        try {
            return window.setupPokemonPrizes.apply(this, arguments);
        } finally {
            insideSetupPokemonPrizes = false;
        }
    }
    const playerSuffix = playerKey === "player1" ? 1 : 2;
    const deckZone = `deck_${playerSuffix}`;
    const prizePrefix = `prize_${playerSuffix}_`;

    // Validar si ya se colocaron los premios previamente en la partida
    if (!state.prizesAlreadyPlaced) state.prizesAlreadyPlaced = {};
    const existingPrizes = state.cards.filter(c => c.zone && c.zone.startsWith(prizePrefix));
    if (state.prizesAlreadyPlaced[playerKey] || existingPrizes.length > 0) {
        Swal.fire({
            icon: 'warning',
            title: 'Premios Ya Colocados',
            text: 'Solo se pueden colocar los 6 premios una sola vez al inicio de la partida.',
            toast: true,
            position: 'top-end',
            timer: 2500,
            showConfirmButton: false
        });
        return;
    }

    // Filter and sort deck cards descending by z-index (top cards first)
    const deckCards = state.cards
        .filter(c => c.zone === deckZone)
        .sort((a, b) => b.z - a.z);

    if (deckCards.length < 6) {
        Swal.fire({
            icon: 'error',
            title: 'Insuficientes cartas',
            text: `No hay suficientes cartas en el Deck para colocar los 6 Premios.`
        });
        return;
    }

    // Move top 6 cards to prize zones 1 to 6
    for (let i = 0; i < 6; i++) {
        const card = deckCards[i];
        card.zone = `${prizePrefix}${i + 1}`;
        card.faceDown = true; // Prize cards are always face-down
        card.tapped = false;
    }

    state.prizesAlreadyPlaced[playerKey] = true;
    state.hasHadPrizes = state.hasHadPrizes || {};
    state.hasHadPrizes[playerKey] = true;

    renderAllCards();

    Swal.fire({
        icon: 'success',
        title: 'Premios Colocados',
        text: `Se han colocado 6 cartas de Premio boca abajo.`,
        toast: true,
        position: 'top-end',
        timer: 2000,
        showConfirmButton: false
    });
}

// Draw cards from top deck with stunning flight motion animation
let insideDrawCards = false;
function drawCards(playerKey, count = 1) {
    if (window.drawCards && window.drawCards !== drawCards && !insideDrawCards) {
        insideDrawCards = true;
        try {
            return window.drawCards.apply(this, arguments);
        } finally {
            insideDrawCards = false;
        }
    }
    const deckZone = playerKey === "player1" ? "deck_1" : "deck_2";
    const targetHand = playerKey === "player1" ? "hand_1" : "hand_2";

    // Gather cards currently inside player's deck, sorted by stack depth (z-index)
    const deckCards = state.cards
        .filter(c => c.zone === deckZone)
        .sort((a, b) => b.z - a.z); // top card is largest z-index

    if (deckCards.length === 0) {
        return;
    }

    const drawCount = Math.min(count, deckCards.length);

    // Draw cards one by one
    for (let i = 0; i < drawCount; i++) {
        const card = deckCards[i];

        // Find zone coordinates directly from BOARD_LAYOUTS configuration
        const zoneObj = BOARD_LAYOUTS[state.layout].find(z => z.id === deckZone);
        if (zoneObj) {
            // Hide card during transition and immediately update the deck count label
            card.isDrawing = true;
            card.zone = targetHand;
            renderAllCards();

            // Spawn temporary flying card visual clone relative to #playmat
            const $flying = $('<div class="flying-card card-back"></div>');
            $flying.css({
                top: `${zoneObj.y}px`,
                left: `${zoneObj.x}px`,
                transform: 'scale(1) rotate(0deg)'
            });
            $('#playmat').append($flying);

            // Landing coordinates relative to #playmat
            const targetLeft = 450;
            const targetTop = playerKey === "player1" ? 580 : -100;

            // Trigger transition using requestAnimationFrame to ensure states are evaluated
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    $flying.css({
                        top: `${targetTop}px`,
                        left: `${targetLeft}px`,
                        transform: 'scale(1.1) rotate(360deg)'
                    });
                });
            });

            // After animation ends, remove clone, clear drawing state, and render inside hand tray
            setTimeout(() => {
                $flying.remove();
                card.isDrawing = false;
                card.faceDown = false; // Draw face up
                renderAllCards();
            }, 500);
        } else {
            // Fallback without animation
            card.zone = targetHand;
            card.faceDown = false;
            renderAllCards();
        }
    }
}

// Interactive Extra Deck viewer overlay and Summoning system
function openExtraDeckModal(playerKey) {
    const currentRole = window.currentRole || "player1";
    // In multiplayer 2-player mode, players CANNOT open or inspect rival Extra Deck
    if (state.mode === "multiplayer" && playerKey !== currentRole) {
        Swal.fire({
            icon: 'warning',
            title: 'Acceso Restringido',
            text: 'No puedes acceder ni interactuar con el Extra Deck del oponente.',
            toast: true,
            position: 'top-end',
            timer: 2000,
            showConfirmButton: false
        });
        return;
    }

    const extraZone = playerKey === "player1" ? "extra_1" : "extra_2";
    const extraCards = state.cards.filter(c => c.zone === extraZone);

    $("#extra-modal-title").text(`Extra Deck: ${playerKey === "player1" ? "P1" : "P2"}`);
    $("#extra-cards-grid").empty();

    if (extraCards.length === 0) {
        $("#extra-cards-grid").append('<p style="color: #999; grid-column: 1/-1; text-align: center;">No hay cartas en el Extra Deck.</p>');
    } else {
        const isMyExtraDeck = (playerKey === currentRole || state.mode === "practice");

        extraCards.forEach(card => {
            let imgToUse = card.imageUrl;
            let isMasked = false;

            if (state.mode !== "practice" && !isMyExtraDeck && card.faceDown) {
                isMasked = true;
                const defaultBack = (state.layout === "yugioh" || state.layout === "yugioh_advanced") ? "img/bocabajo.jpg" : "img/pokeBocaAbajo.jpg";
                imgToUse = (card.owner && state.deckSleeves && state.deckSleeves[card.owner]) ? state.deckSleeves[card.owner] : defaultBack;
            }

            const actionButtonsHTML = isMyExtraDeck ? `
                <button class="extra-card-action-btn btn-extra-summon" data-instance-id="${card.instanceId}">Invocar</button>
                ${(state.layout === 'yugioh' || state.layout === 'yugioh_advanced') ? `<button class="extra-card-action-btn btn-extra-defense" data-instance-id="${card.instanceId}">DEF</button>` : ''}
                <button class="extra-card-action-btn btn-extra-xyz" data-instance-id="${card.instanceId}" style="background: #ffd32d; color: black; box-shadow: 0 4px 10px rgba(255, 211, 45, 0.5);">XYZ</button>
                <button class="extra-card-action-btn btn-extra-view" data-instance-id="${card.instanceId}" style="background: rgba(0, 210, 255, 0.15); border: 1px solid #00d2ff; color: #00d2ff;">Ver carta</button>
            ` : (isMasked ? "" : `
                <button class="extra-card-action-btn btn-extra-view" data-instance-id="${card.instanceId}" style="background: rgba(0, 210, 255, 0.15); border: 1px solid #00d2ff; color: #00d2ff;">Ver carta</button>
            `);

            const cardHTML = `
                <div class="extra-deck-card-container" data-instance-id="${card.instanceId}">
                    <img src="${imgToUse}" alt="${card.name}">
                    <div class="extra-deck-card-hover-overlay" style="flex-direction: column; gap: 6px;">
                        ${actionButtonsHTML}
                    </div>
                </div>
            `;
            $("#extra-cards-grid").append(cardHTML);
        });
    }

    $("#extra-overlay").fadeIn(200).css("display", "flex");

    // Click Invocar button to start targeting mode on the field
    $(".btn-extra-summon").off("click").on("click", function() {
        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (cardObj) {
            $("#extra-overlay").fadeOut(200);
            startGraphicalTargeting(cardObj, "summon");
        }
    });

    // Click DEF button to start defense targeting mode on the field
    $(".btn-extra-defense").off("click").on("click", function() {
        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (cardObj) {
            $("#extra-overlay").fadeOut(200);
            startGraphicalTargeting(cardObj, "defense");
        }
    });

    // Click XYZ button to start XYZ targeting mode on the field
    $(".btn-extra-xyz").off("click").on("click", function() {
        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (cardObj) {
            $("#extra-overlay").fadeOut(200);
            startXYZTargeting(cardObj);
        }
    });

    // Click Ver carta button to zoom
    $(".btn-extra-view").off("click").on("click", function() {
        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (cardObj) {
            viewCardZoom(cardObj);
        }
    });
}

// Graphical zone selection mechanics
function startGraphicalTargeting(cardObj, actionType) {
    targetingCard = cardObj;
    targetActionType = actionType;

    // Display the guidance overlay
    $("#zone-picker-overlay").fadeIn(200).css("display", "flex");
    $("#playmat").addClass("selecting-zone");
    document.body.classList.add("zone-targeting");

    // Temporarily bind click event strictly to board zones
    $(".board-zone").off("click.targeting").on("click.targeting", function(e) {
        e.preventDefault();
        e.stopPropagation();

        const zoneId = $(this).data("id");
        const zoneObj = BOARD_LAYOUTS[state.layout].find(z => z.id === zoneId);

        // Execute the targeted action on the selected zone!
        if (targetingCard) {
            targetingCard.zone = zoneId;

            if (state.layout === "yugioh" || state.layout === "yugioh_advanced") {
                // Symmetrical placement rules for Yu-Gi-Oh!
                if (zoneObj && zoneObj.type === "monster") {
                    if (targetActionType === "set") {
                        targetingCard.faceDown = true;
                        targetingCard.tapped = true; // Monster set is rotated/defense
                    } else if (targetActionType === "defense") {
                        targetingCard.faceDown = false;
                        targetingCard.tapped = true; // Monster defense is face-up rotated
                    } else {
                        targetingCard.faceDown = false;
                        targetingCard.tapped = false; // Monster summon is upright
                    }
                } else if (zoneObj && (zoneObj.type === "spell" || zoneObj.type === "field")) {
                    if (targetActionType === "set") {
                        targetingCard.faceDown = true;
                        targetingCard.tapped = false; // Spell/Trap set is upright
                    } else {
                        targetingCard.faceDown = false;
                        targetingCard.tapped = false;
                    }
                } else {
                    // Default zone fallback
                    if (targetActionType === "summon") {
                        targetingCard.faceDown = false;
                        targetingCard.tapped = false;
                    } else if (targetActionType === "set") {
                        targetingCard.faceDown = true;
                        targetingCard.tapped = false;
                    } else if (targetActionType === "defense") {
                        targetingCard.faceDown = false;
                        targetingCard.tapped = true;
                    }
                }
            } else {
                // Pokémon placement rules (everything on the playmat is face-up except deck, prizes and pokemon_set)
                if (targetActionType === "pokemon_set") {
                    targetingCard.faceDown = true;
                    targetingCard.tapped = false;
                } else {
                    targetingCard.faceDown = false;
                    if (targetActionType === "defense") {
                        targetingCard.tapped = true;
                    } else {
                        targetingCard.tapped = false;
                    }
                }
            }

            renderAllCards();

            Swal.fire({
                icon: 'success',
                title: 'Carta Colocada',
                text: `${targetingCard.name} colocada en ${$(this).find('.zone-label').text() || zoneId}.`,
                toast: true,
                position: 'top-end',
                timer: 2000,
                showConfirmButton: false
            });
        }

        // Cleanup targeting state
        stopGraphicalTargeting();
    });

    // Let user cancel targeting mode by clicking anywhere else or pressing escape
    $(document).off("keydown.targeting").on("keydown.targeting", function(e) {
        if (e.key === "Escape") {
            stopGraphicalTargeting();
        }
    });
}

function stopGraphicalTargeting() {
    targetingCard = null;
    targetActionType = null;
    $("#zone-picker-overlay").fadeOut(150);
    $("#playmat").removeClass("selecting-zone");
    document.body.classList.remove("zone-targeting");
    $(".board-zone").off("click.targeting");
    $(document).off("keydown.targeting");
}

function startXYZTargeting(cardObj) {
    xyzCard = cardObj;

    // Display targeting instructions Toast
    $("#zone-picker-overlay").html(`
        <div class="zone-picker-toast" style="background: linear-gradient(135deg, #00d2ff, #ffd32d); box-shadow: 0 10px 30px rgba(0, 210, 255, 0.5);">
            <i class="fas fa-layer-group animate-pulse"></i> Elige una carta en el campo para colocar esta carta encima (XYZ)
        </div>
    `).fadeIn(200).css("display", "flex");

    $("#playmat").addClass("selecting-zone");
    document.body.classList.add("zone-targeting");

    const performXYZInvocation = function(targetCardObj) {
        if (!targetCardObj || !xyzCard) return;

        // If the clicked card is itself attached to another card, resolve to root parent
        let parentCardObj = targetCardObj;
        if (targetCardObj.attachedTo) {
            const rootParent = state.cards.find(c => c.instanceId === targetCardObj.attachedTo);
            if (rootParent) {
                parentCardObj = rootParent;
            }
        }

        // Bring xyzCard to front so it is visually on top of everything
        const maxZ = state.cards.length > 0 ? Math.max(...state.cards.map(c => c.z)) : 10;
        xyzCard.z = maxZ + 1;

        // Set xyzCard position and zone
        xyzCard.zone = parentCardObj.zone;
        xyzCard.x = parentCardObj.x;
        xyzCard.y = parentCardObj.y;
        xyzCard.faceDown = false;
        xyzCard.tapped = parentCardObj.tapped;
        xyzCard.isExtra = true;

        // Move all currently attached cards of target to the new parent (xyzCard)
        state.cards.forEach(c => {
            if (c.attachedTo === parentCardObj.instanceId) {
                c.attachedTo = xyzCard.instanceId;
            }
        });

        // Parent itself gets attached to xyzCard
        parentCardObj.attachedTo = xyzCard.instanceId;
        parentCardObj.attachedAt = Date.now() + Math.random();

        renderAllCards();

        Swal.fire({
            icon: 'success',
            title: 'Invocación XYZ',
            text: `${xyzCard.name} ha sido colocada encima de ${parentCardObj.name} (XYZ).`,
            toast: true,
            position: 'top-end',
            timer: 2000,
            showConfirmButton: false
        });

        stopXYZTargeting();
    };

    // Bind temporary click event to ALL visible field cards (including attached cascades) and board zones
    setTimeout(() => {
        $(".duel-card").off("click.xyz").on("click.xyz", function(e) {
            e.preventDefault();
            e.stopPropagation();

            const targetInstId = $(this).data("instance-id");
            const targetCardObj = state.cards.find(c => c.instanceId === targetInstId);
            if (targetCardObj) {
                performXYZInvocation(targetCardObj);
            }
        });

        $(".board-zone").off("click.xyz").on("click.xyz", function(e) {
            e.preventDefault();
            e.stopPropagation();

            const zoneId = $(this).data("id");
            const cardInZone = state.cards.find(c => c.zone === zoneId && !c.attachedTo);
            if (cardInZone) {
                performXYZInvocation(cardInZone);
            } else if (xyzCard) {
                xyzCard.zone = zoneId;
                xyzCard.faceDown = false;
                xyzCard.tapped = false;
                xyzCard.isExtra = true;
                const maxZ = state.cards.length > 0 ? Math.max(...state.cards.map(c => c.z)) : 10;
                xyzCard.z = maxZ + 1;
                renderAllCards();

                Swal.fire({
                    icon: 'success',
                    title: 'Invocación XYZ',
                    text: `${xyzCard.name} ha sido colocada en la zona seleccionada.`,
                    toast: true,
                    position: 'top-end',
                    timer: 2000,
                    showConfirmButton: false
                });

                stopXYZTargeting();
            }
        });
    }, 50);

    // Cancel on ESC
    $(document).off("keydown.xyz").on("keydown.xyz", function(e) {
        if (e.key === "Escape") {
            stopXYZTargeting();
        }
    });
}

function stopXYZTargeting() {
    xyzCard = null;
    $("#zone-picker-overlay").fadeOut(150).html(`
        <div class="zone-picker-toast">
            <i class="fas fa-bullseye animate-pulse"></i> Selecciona la zona del tablero para colocar la carta
        </div>
    `);
    $("#playmat").removeClass("selecting-zone");
    document.body.classList.remove("zone-targeting");
    $(".duel-card").off("click.xyz");
    $(".board-zone").off("click.xyz");
    $(document).off("keydown.xyz");
}

function detachAllChildren(parentId) {
    const parent = state.cards.find(c => c.instanceId === parentId);
    if (!parent) return;
    const playerSuffix = parent.owner === "player1" ? 1 : 2;
    const pileId = `grave_${playerSuffix}`;
    const children = state.cards
        .filter(c => c.attachedTo === parentId)
        .sort((a, b) => (a.attachedAt || 0) - (b.attachedAt || 0));
    const baseTime = Date.now();
    children.forEach((c, index) => {
        c.attachedTo = null;
        c.zone = pileId;
        c.faceDown = false;
        c.tapped = false;
        c.movedToPileAt = baseTime + index;
    });
}

function sendAttachedCardsToPile(parentId, pileId) {
    const parent = state.cards.find(c => c.instanceId === parentId);
    if (!parent) return;

    // Get all attached cards
    const attached = state.cards.filter(c => c.attachedTo === parentId);

    // Sort attached cards by attachedAt ascending (first attached first)
    attached.sort((a, b) => (a.attachedAt || 0) - (b.attachedAt || 0));

    // Assign timestamps to maintain perfect graveyard ordering: earlier attached -> older timestamp, parent -> absolute newest
    const baseTime = Date.now();
    attached.forEach((c, index) => {
        c.attachedTo = null;
        c.zone = pileId;
        c.faceDown = false;
        c.tapped = false;
        c.movedToPileAt = baseTime + index;
    });

    // Parent itself is newer than any child
    parent.movedToPileAt = baseTime + attached.length + 10;
}

function moveAllAttachedTo(parentId, targetType) {
    const parent = state.cards.find(c => c.instanceId === parentId);
    if (!parent) return;

    const attached = state.cards.filter(c => c.attachedTo === parentId);
    if (attached.length === 0) return;

    // En cementerio/removido el orden importa: sin marca de tiempo las cartas caían al fondo de la pila
    const toPile = targetType === "grave" || targetType === "banished";
    if (toPile) {
        attached.sort((a, b) => (a.attachedAt || 0) - (b.attachedAt || 0));
    }
    const baseTime = Date.now();

    attached.forEach((cardObj, index) => {
        cardObj.attachedTo = null;
        const playerSuffix = cardObj.owner === "player1" ? 1 : 2;

        if (targetType === "hand") {
            cardObj.zone = cardObj.owner === "player1" ? "hand_1" : "hand_2";
            cardObj.faceDown = false;
            cardObj.tapped = false;
        } else if (targetType === "grave") {
            cardObj.zone = `grave_${playerSuffix}`;
            cardObj.faceDown = false;
            cardObj.tapped = false;
            cardObj.movedToPileAt = baseTime + index;
        } else if (targetType === "banished") {
            cardObj.zone = `banished_${playerSuffix}`;
            cardObj.faceDown = false;
            cardObj.tapped = false;
            cardObj.movedToPileAt = baseTime + index;
        } else if (targetType === "deck") {
            cardObj.zone = `deck_${playerSuffix}`;
            delete cardObj.movedToPileAt;
            cardObj.faceDown = true;
            cardObj.tapped = false;
        }
    });

    renderAllCards();
    $("#attached-overlay").fadeOut(200);

    Swal.fire({
        icon: 'success',
        title: 'Cartas Enviadas',
        text: `Todas las cartas acopladas han sido enviadas.`,
        toast: true,
        position: 'top-end',
        timer: 2000,
        showConfirmButton: false
    });
}

// Interactive Attached Cards viewer overlay
function openAttachedCardsModal(parentId) {
    const parentCard = state.cards.find(c => c.instanceId === parentId);
    if (!parentCard) return;

    const attachedCards = state.cards.filter(c => c.attachedTo === parentId);
    attachedCards.sort((a, b) => {
        const aExtra = a.isExtra ? 1 : 0;
        const bExtra = b.isExtra ? 1 : 0;
        if (aExtra !== bExtra) {
            return bExtra - aExtra;
        }
        const aTime = a.attachedAt || 0;
        const bTime = b.attachedAt || 0;
        return bTime - aTime;
    });

    $("#attached-modal-title").text(`Cartas Acopladas a: ${parentCard.name}`);
    $("#attached-cards-grid").empty();

    // Store active parentId on the bulk buttons to read on click
    $("#bulk-to-hand").data("parent-id", parentId);
    $("#bulk-to-grave").data("parent-id", parentId);
    $("#bulk-to-banish").data("parent-id", parentId);
    $("#bulk-to-deck").data("parent-id", parentId);

    if (attachedCards.length === 0) {
        $("#attached-cards-grid").append('<p style="color: #999; grid-column: 1/-1; text-align: center;">No hay cartas acopladas.</p>');
        $(".attached-bulk-actions").hide();
    } else {
        $(".attached-bulk-actions").show();
        attachedCards.forEach(card => {
            const cardHTML = `
                <div class="pile-card-container" data-instance-id="${card.instanceId}">
                    <img src="${card.imageUrl}" alt="${card.name}">
                    <div class="pile-card-hover-overlay">
                        <div class="pile-card-menu">
                            <button class="pile-card-action-btn btn-attached-hand" data-instance-id="${card.instanceId}">Mano</button>
                            <button class="pile-card-action-btn btn-attached-grave" data-instance-id="${card.instanceId}">Grave</button>
                            <button class="pile-card-action-btn btn-attached-banish" data-instance-id="${card.instanceId}">Remover</button>
                            <button class="pile-card-action-btn btn-attached-deck" data-instance-id="${card.instanceId}">Deck</button>
                            <button class="pile-card-action-btn btn-attached-view" data-instance-id="${card.instanceId}">Ver carta</button>
                        </div>
                    </div>
                </div>
            `;
            $("#attached-cards-grid").append(cardHTML);
        });
    }

    $("#attached-overlay").fadeIn(200).css("display", "flex");

    // Click events inside results for individual cards
    $("#attached-cards-grid").off("click").on("click", ".pile-card-action-btn", function(e) {
        e.preventDefault();
        e.stopPropagation();

        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (!cardObj) return;

        if ($(this).hasClass("btn-attached-view")) {
            viewCardZoom(cardObj);
            return;
        }

        const playerSuffix = cardObj.owner === "player1" ? 1 : 2;

        cardObj.attachedTo = null; // Detach first!

        if ($(this).hasClass("btn-attached-hand")) {
            cardObj.zone = cardObj.owner === "player1" ? "hand_1" : "hand_2";
            cardObj.faceDown = false;
            cardObj.tapped = false;
        } else if ($(this).hasClass("btn-attached-grave")) {
            cardObj.zone = `grave_${playerSuffix}`;
            cardObj.faceDown = false;
            cardObj.tapped = false;
            cardObj.movedToPileAt = Date.now() + Math.random();
        } else if ($(this).hasClass("btn-attached-banish")) {
            cardObj.zone = `banished_${playerSuffix}`;
            cardObj.faceDown = false;
            cardObj.tapped = false;
            cardObj.movedToPileAt = Date.now() + Math.random();
        } else if ($(this).hasClass("btn-attached-deck")) {
            cardObj.zone = `deck_${playerSuffix}`;
            delete cardObj.movedToPileAt;
            cardObj.faceDown = true;
            cardObj.tapped = false;
        }

        renderAllCards();
        openAttachedCardsModal(parentId); // Refresh
    });
}

let equipSourceCard = null;

window.triggerEquipIndicator = function(cardObj) {
    if (!cardObj || typeof state === "undefined" || !state.cards) return;

    let equipGroupIds = new Set();

    // 1. If this card is equipping another card
    if (cardObj.equippedTo) {
        equipGroupIds.add(String(cardObj.instanceId));
        equipGroupIds.add(String(cardObj.equippedTo));
    }

    // 2. If this card has other cards equipped to it or shares the target monster
    state.cards.forEach(c => {
        if (c.equippedTo && String(c.equippedTo) === String(cardObj.instanceId)) {
            equipGroupIds.add(String(cardObj.instanceId));
            equipGroupIds.add(String(c.instanceId));
        }
        if (cardObj.equippedTo && c.equippedTo && String(c.equippedTo) === String(cardObj.equippedTo)) {
            equipGroupIds.add(String(c.instanceId));
        }
    });

    if (equipGroupIds.size > 0) {
        if (window.equipIndicatorTimers) {
            window.equipIndicatorTimers.forEach(t => clearTimeout(t));
        }
        window.equipIndicatorTimers = [];

        $(".equip-indicator-icon").remove();

        equipGroupIds.forEach(id => {
            const groupCard = state.cards.find(c => String(c.instanceId) === String(id));
            if (!groupCard || isNonFieldZoneId(groupCard.zone)) return;

            const $elem = $(`#${id}`);
            if ($elem.length) {
                const $icon = $('<img src="img/Equip.webp" class="equip-indicator-icon" alt="Equipped">');
                $elem.append($icon);

                const t1 = setTimeout(() => {
                    $icon.css('opacity', '0');
                    const t2 = setTimeout(() => {
                        $icon.remove();
                    }, 300);
                    if (window.equipIndicatorTimers) window.equipIndicatorTimers.push(t2);
                }, 4000);
                if (window.equipIndicatorTimers) window.equipIndicatorTimers.push(t1);
            }
        });
    }
};

function startEquipTargeting(cardObj) {
    equipSourceCard = cardObj;

    $("#zone-picker-overlay").html(`
        <div class="zone-picker-toast" style="background: linear-gradient(135deg, #00d2ff, #0072ff); box-shadow: 0 10px 30px rgba(0, 210, 255, 0.5);">
            <i class="fas fa-link animate-pulse"></i> Elige una carta en el campo para equipar esta carta
        </div>
    `).fadeIn(200).css("display", "flex");

    $("#playmat").addClass("selecting-zone");
    document.body.classList.add("zone-targeting");

    setTimeout(() => {
        $(".duel-card").not(`#${cardObj.instanceId}`).off("click.equip").on("click.equip", function(e) {
            e.preventDefault();
            e.stopPropagation();

            const targetInstId = $(this).data("instance-id") || $(this).attr("id");
            const targetCardObj = state.cards.find(c => c.instanceId === targetInstId);

            if (targetCardObj && equipSourceCard) {
                equipSourceCard.equippedTo = targetCardObj.instanceId;

                renderAllCards();

                Swal.fire({
                    icon: 'success',
                    title: 'Carta Equipada',
                    text: `${equipSourceCard.name} equipada a ${targetCardObj.name}.`,
                    toast: true,
                    position: 'top-end',
                    timer: 2000,
                    showConfirmButton: false
                });

                if (typeof window.triggerEquipIndicator === "function") {
                    window.triggerEquipIndicator(equipSourceCard);
                }
            }

            stopEquipTargeting();
        });
    }, 100);

    $(document).off("keydown.equip").on("keydown.equip", function(e) {
        if (e.key === "Escape") {
            stopEquipTargeting();
        }
    });
}

function stopEquipTargeting() {
    equipSourceCard = null;
    $("#zone-picker-overlay").fadeOut(200);
    $("#playmat").removeClass("selecting-zone");
    document.body.classList.remove("zone-targeting");
    $(".duel-card").off("click.equip");
    $(document).off("keydown.equip");
}

// Dynamic Graphical Attachment Targeting Mode
function startAttachmentTargeting(cardObj) {
    attachingCard = cardObj;

    // Display targeting instructions Toast
    $("#zone-picker-overlay").html(`
        <div class="zone-picker-toast" style="background: linear-gradient(135deg, #ffd32d, #ff5e13); box-shadow: 0 10px 30px rgba(255, 94, 19, 0.5);">
            <i class="fas fa-paperclip animate-pulse"></i> Elige una carta en el campo para acoplar esta carta
        </div>
    `).fadeIn(200).css("display", "flex");

    $("#playmat").addClass("selecting-zone");
    document.body.classList.add("zone-targeting");

    // Bind temporary click event exclusively to visible field parent cards
    setTimeout(() => {
        // Prevent clicking the attaching card itself
        $(".duel-card").not(`#${cardObj.instanceId}`).not(".attached-card-cascade").off("click.attach").on("click.attach", function(e) {
            e.preventDefault();
            e.stopPropagation();

            const targetInstId = $(this).data("instance-id");
            const parentCardObj = state.cards.find(c => c.instanceId === targetInstId);

            if (parentCardObj && attachingCard) {
                // Flat-map transfer any cards already attached to attachingCard
                state.cards.forEach(c => {
                    if (c.attachedTo === attachingCard.instanceId) {
                        c.attachedTo = parentCardObj.instanceId;
                    }
                });

                // Bring parentCardObj to front so it is visually on top of everything
                const maxZ = state.cards.length > 0 ? Math.max(...state.cards.map(c => c.z)) : 10;
                parentCardObj.z = maxZ + 1;

                attachingCard.attachedTo = parentCardObj.instanceId;
                attachingCard.attachedAt = Date.now() + Math.random(); // tracking timestamp
                attachingCard.zone = parentCardObj.zone;
                attachingCard.faceDown = parentCardObj.faceDown;

                renderAllCards();

                Swal.fire({
                    icon: 'success',
                    title: 'Carta Acoplada',
                    text: `${attachingCard.name} acoplada a ${parentCardObj.name}.`,
                    toast: true,
                    position: 'top-end',
                    timer: 2000,
                    showConfirmButton: false
                });
            }

            stopAttachmentTargeting();
        });
    }, 100);

    // Cancel on ESC
    $(document).off("keydown.attach").on("keydown.attach", function(e) {
        if (e.key === "Escape") {
            stopAttachmentTargeting();
        }
    });
}

function stopAttachmentTargeting() {
    attachingCard = null;
    $("#zone-picker-overlay").fadeOut(150).html(`
        <div class="zone-picker-toast">
            <i class="fas fa-bullseye animate-pulse"></i> Selecciona la zona del tablero para colocar la carta
        </div>
    `);
    $("#playmat").removeClass("selecting-zone");
    document.body.classList.remove("zone-targeting");
    $(".duel-card").off("click.attach");
    $(document).off("keydown.attach");
}

let activeSwapSourceCard = null;

function startPokemonSwapTargeting(cardObj) {
    activeSwapSourceCard = cardObj;

    // Close any open menus
    $("#card-menu").removeClass("active");

    // Display targeting instructions Toast
    $("#zone-picker-overlay").html(`
        <div class="zone-picker-toast" style="background: linear-gradient(135deg, #a855f7, #6366f1); box-shadow: 0 10px 30px rgba(99, 102, 241, 0.5); padding: 12px 24px; border-radius: 8px; font-weight: bold; color: #fff; display: flex; align-items: center; gap: 10px;">
            <i class="fas fa-exchange-alt animate-pulse"></i> Elige un Pokémon o zona (Activo/Banca) de tu lado para cambiar posición
        </div>
    `).fadeIn(200).css("display", "flex");

    $("#playmat").addClass("selecting-zone");
    document.body.classList.add("zone-targeting");

    // Bind click to zones and other cards
    setTimeout(() => {
        // Prevent clicking the same card
        $(".duel-card").not(`#${cardObj.instanceId}`).off("click.swap").on("click.swap", function(e) {
            e.preventDefault();
            e.stopPropagation();

            const targetInstId = $(this).data("instance-id");
            const targetCardObj = state.cards.find(c => c.instanceId === targetInstId);

            if (targetCardObj && activeSwapSourceCard) {
                const playerSuffix = activeSwapSourceCard.owner === "player1" ? 1 : 2;
                // We check if target is inside P1/P2 active or bench zones
                const targetZone = targetCardObj.zone;
                const isTargetValid = targetZone === `active_${playerSuffix}` || targetZone.startsWith(`bench_${playerSuffix}_`);

                if (isTargetValid) {
                    const tempZone = activeSwapSourceCard.zone;
                    activeSwapSourceCard.zone = targetZone;
                    targetCardObj.zone = tempZone;
                    renderAllCards();

                    Swal.fire({
                        icon: 'success',
                        title: 'Posición Cambiada',
                        text: `${activeSwapSourceCard.name} se intercambió con ${targetCardObj.name}.`,
                        toast: true,
                        position: 'top-end',
                        timer: 2000,
                        showConfirmButton: false
                    });
                } else {
                    Swal.fire({
                        icon: 'error',
                        title: 'Zona Inválida',
                        text: 'Solo puedes cambiar posición con Pokémon de tu lado (Activo/Banca).',
                        toast: true,
                        position: 'top-end',
                        timer: 2500,
                        showConfirmButton: false
                    });
                }
            }
            stopPokemonSwapTargeting();
        });

        // Click empty zone
        $(".board-zone").off("click.swap").on("click.swap", function(e) {
            e.preventDefault();
            e.stopPropagation();

            const zoneId = $(this).data("id");
            if (activeSwapSourceCard) {
                const playerSuffix = activeSwapSourceCard.owner === "player1" ? 1 : 2;
                const isTargetValid = zoneId === `active_${playerSuffix}` || zoneId.startsWith(`bench_${playerSuffix}_`);

                if (isTargetValid) {
                    activeSwapSourceCard.zone = zoneId;
                    renderAllCards();

                    Swal.fire({
                        icon: 'success',
                        title: 'Posición Cambiada',
                        text: `${activeSwapSourceCard.name} se movió a la zona seleccionada.`,
                        toast: true,
                        position: 'top-end',
                        timer: 2000,
                        showConfirmButton: false
                    });
                } else {
                    Swal.fire({
                        icon: 'error',
                        title: 'Zona Inválida',
                        text: 'Solo puedes mover el Pokémon a tu lado del campo (Activo/Banca).',
                        toast: true,
                        position: 'top-end',
                        timer: 2500,
                        showConfirmButton: false
                    });
                }
            }
            stopPokemonSwapTargeting();
        });
    }, 100);

    // Cancel on click outside cards/zones
    $(document).off("click.swap_cancel").on("click.swap_cancel", function(e) {
        if (!$(e.target).closest(".duel-card, .board-zone, .field-card-actions, #card-menu").length) {
            stopPokemonSwapTargeting();
        }
    });

    // Cancel on ESC
    $(document).off("keydown.swap").on("keydown.swap", function(e) {
        if (e.key === "Escape") {
            stopPokemonSwapTargeting();
        }
    });
}

function stopPokemonSwapTargeting() {
    activeSwapSourceCard = null;
    $("#zone-picker-overlay").fadeOut(150).html(`
        <div class="zone-picker-toast">
            <i class="fas fa-bullseye animate-pulse"></i> Selecciona la zona del tablero para colocar la carta
        </div>
    `);
    $("#playmat").removeClass("selecting-zone");
    document.body.classList.remove("zone-targeting");
    $(".duel-card").off("click.swap");
    $(".board-zone").off("click.swap");
    $(document).off("click.swap_cancel");
    $(document).off("keydown.swap");
}

// Search and extract from deck (UPGRADED WITH COMPREHENSIVE MULTI-ACTIONS)
function openSearchModal(playerKey) {
    if (state.mode !== "practice" && playerKey !== (window.currentRole || "player1")) {
        Swal.fire({
            title: 'Acceso Denegado',
            text: 'No puedes buscar en el Deck de tu oponente.',
            icon: 'error',
            background: '#121824',
            color: '#ffffff',
            confirmButtonColor: '#ff4757'
        });
        return;
    }

    const deckZone = playerKey === "player1" ? "deck_1" : "deck_2";
    const deckCards = state.cards.filter(c => c.zone === deckZone);

    $("#search-modal-title").text(`Buscando en: ${playerKey === "player1" ? "P1 Deck" : "P2 Deck"}`);
    $("#search-cards-grid").empty();

    if (deckCards.length === 0) {
        $("#search-cards-grid").append('<p style="color: #999; grid-column: 1/-1; text-align: center;">No hay cartas en el Deck.</p>');
    } else {
        deckCards.forEach(card => {
            const cardHTML = `
                <div class="pile-card-container" data-instance-id="${card.instanceId}">
                    <img src="${card.imageUrl}" alt="${card.name}">
                    <div class="pile-card-hover-overlay">
                        <div class="pile-card-menu">
                            <button class="pile-card-action-btn btn-search-hand" data-instance-id="${card.instanceId}">Mano</button>
                            <button class="pile-card-action-btn btn-search-summon" data-instance-id="${card.instanceId}">Invocar</button>
                            <button class="pile-card-action-btn btn-search-set" data-instance-id="${card.instanceId}">Set</button>
                            ${(state.layout === 'yugioh' || state.layout === 'yugioh_advanced') ? `<button class="pile-card-action-btn btn-search-defense" data-instance-id="${card.instanceId}">DEF</button>` : ''}
                                    <button class="pile-card-action-btn btn-search-attach" data-instance-id="${card.instanceId}">Acoplar</button>
                            <button class="pile-card-action-btn btn-search-grave" data-instance-id="${card.instanceId}">Grave</button>
                            <button class="pile-card-action-btn btn-search-banish" data-instance-id="${card.instanceId}">Remover</button>
                            <button class="pile-card-action-btn btn-search-view" data-instance-id="${card.instanceId}">Ver carta</button>
                        </div>
                    </div>
                </div>
            `;
            $("#search-cards-grid").append(cardHTML);
        });
    }

    $("#search-overlay").fadeIn(200).css("display", "flex");

    // Click events inside results
    $("#search-cards-grid").off("click").on("click", ".pile-card-action-btn", function(e) {
        e.preventDefault();
        e.stopPropagation();

        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (!cardObj) return;

        if ($(this).hasClass("btn-search-view")) {
            viewCardZoom(cardObj);
            return;
        }

        const pSuffix = cardObj.owner === "player1" ? 1 : 2;

        if ($(this).hasClass("btn-search-hand")) {
            $("#search-overlay").fadeOut(200);
            cardObj.zone = cardObj.owner === "player1" ? "hand_1" : "hand_2";
            cardObj.faceDown = false;
            cardObj.tapped = false;
            renderAllCards();

            // Symmetrical reveal to opponent
            Swal.fire({
                title: '¡Carta Revelada!',
                html: `
                    <p style="margin-bottom: 15px; font-weight: 600;">El jugador ha buscado y añadido esta carta a su mano:</p>
                    <div style="display: flex; flex-direction: column; align-items: center; gap: 10px;">
                        <img src="${cardObj.imageUrl}" style="width: 150px; border-radius: 8px; box-shadow: 0 5px 15px rgba(0,0,0,0.5);" />
                        <h3 style="color: #00d2ff; font-family: 'Orbitron', sans-serif; font-size: 1.1rem; margin-top: 5px;">${cardObj.name}</h3>
                    </div>
                `,
                confirmButtonText: 'Entendido',
                confirmButtonColor: '#00d2ff'
            });
        } else if ($(this).hasClass("btn-search-summon")) {
            $("#search-overlay").fadeOut(200);
            startGraphicalTargeting(cardObj, "summon");
        } else if ($(this).hasClass("btn-search-set")) {
            $("#search-overlay").fadeOut(200);
            startGraphicalTargeting(cardObj, "set");
        } else if ($(this).hasClass("btn-search-defense")) {
            $("#search-overlay").fadeOut(200);
            startGraphicalTargeting(cardObj, "defense");
        } else if ($(this).hasClass("btn-search-attach")) {
            $("#search-overlay").fadeOut(200);
            startAttachmentTargeting(cardObj);
        } else if ($(this).hasClass("btn-search-grave")) {
            cardObj.zone = `grave_${pSuffix}`;
            cardObj.faceDown = false;
            cardObj.tapped = false;
            cardObj.movedToPileAt = Date.now() + Math.random();
            renderAllCards();
            openSearchModal(playerKey); // refresh
        } else if ($(this).hasClass("btn-search-banish")) {
            cardObj.zone = `banished_${pSuffix}`;
            cardObj.faceDown = false;
            cardObj.tapped = false;
            cardObj.movedToPileAt = Date.now() + Math.random();
            renderAllCards();
            openSearchModal(playerKey); // refresh
        }
    });
}

// Open Graveyard or Banished Pile Modal Viewer
function openPileModal(playerKey, pileType) {
    activePileModalType = pileType;
    activePileModalPlayer = playerKey;
    selectedPileCards = [];
    $("#pile-multi-select-toggle").prop("checked", false);
    $("#pile-batch-actions").hide();
    $("#pile-overlay").removeClass("pile-multi-select-active");

    const playerSuffix = playerKey === "player1" ? 1 : 2;
    const zoneId = `${pileType}_${playerSuffix}`;
    const pileCards = state.cards.filter(c => c.zone === zoneId);

    // Sort pileCards descending by movedToPileAt so latest is displayed first
    pileCards.sort((a, b) => (b.movedToPileAt || 0) - (a.movedToPileAt || 0));

    // Dynamic titles depending on pileType and layout
    let title = "";
    if (pileType === "grave") {
        title = (state.layout === "yugioh" || state.layout === "yugioh_advanced") ? "Cementerio" : "Descarte";
    } else {
        title = (state.layout === "yugioh" || state.layout === "yugioh_advanced") ? "Desterrado" : "Mano de Premios / Removido";
    }

    $("#pile-modal-title").text(`${title} (${playerKey === "player1" ? "P1" : "P2"})`);
    $("#pile-cards-grid").empty();

    const currentRole = window.currentRole || "player1";
    const isRivalPile = (state.mode === "multiplayer" && playerKey !== currentRole);

    if (isRivalPile) {
        $("#pile-multi-select-toggle").closest(".pile-multi-select-wrapper").hide();
    } else {
        $("#pile-multi-select-toggle").closest(".pile-multi-select-wrapper").show();
    }

    if (pileCards.length === 0) {
        $("#pile-cards-grid").append('<p style="color: #999; grid-column: 1/-1; text-align: center;">No hay cartas aquí.</p>');
    } else {
        pileCards.forEach(card => {
            let menuButtonsHTML = "";
            if (isRivalPile) {
                // Rival pile in multiplayer: ONLY view and select
                menuButtonsHTML = `
                    <button class="pile-card-action-btn btn-pile-select" data-instance-id="${card.instanceId}">Seleccionar</button>
                    <button class="pile-card-action-btn btn-pile-view" data-instance-id="${card.instanceId}">Ver carta</button>
                `;
            } else {
                menuButtonsHTML = `
                    <button class="pile-card-action-btn btn-pile-summon" data-instance-id="${card.instanceId}">Invocar</button>
                    <button class="pile-card-action-btn btn-pile-set" data-instance-id="${card.instanceId}">Set</button>
                    ${(state.layout === 'yugioh' || state.layout === 'yugioh_advanced') ? `<button class="pile-card-action-btn btn-pile-defense" data-instance-id="${card.instanceId}">DEF</button>` : ''}
                    <button class="pile-card-action-btn btn-pile-attach" data-instance-id="${card.instanceId}">Acoplar</button>
                    <button class="pile-card-action-btn btn-pile-hand" data-instance-id="${card.instanceId}">Mano</button>
                    <button class="pile-card-action-btn btn-pile-deck" data-instance-id="${card.instanceId}">Deck</button>
                    ${pileType === 'grave' ?
                        `<button class="pile-card-action-btn btn-pile-banish" data-instance-id="${card.instanceId}">Remover</button>` :
                        `<button class="pile-card-action-btn btn-pile-grave" data-instance-id="${card.instanceId}">Cementerio</button>`
                    }
                    <button class="pile-card-action-btn btn-pile-effect" data-instance-id="${card.instanceId}">Efecto</button>
                    <button class="pile-card-action-btn btn-pile-to-extra" data-instance-id="${card.instanceId}">Extra Deck</button>
                    <button class="pile-card-action-btn btn-pile-pendulum" data-instance-id="${card.instanceId}">Péndulo</button>
                    <button class="pile-card-action-btn btn-pile-view" data-instance-id="${card.instanceId}">Ver carta</button>
                `;
            }

            const cardHTML = `
                <div class="pile-card-container" data-instance-id="${card.instanceId}">
                    <img src="${card.imageUrl}" alt="${card.name}">
                    <div class="pile-card-hover-overlay">
                        <div class="pile-card-menu">
                            ${menuButtonsHTML}
                        </div>
                    </div>
                </div>
            `;
            $("#pile-cards-grid").append(cardHTML);
        });
    }

    $("#pile-overlay").fadeIn(200).css("display", "flex");

    // Reset scroll positions on hover leave or click
    $(document).off("mouseleave.pile_reset", ".pile-card-container, .search-card-item, .extra-deck-card-container")
               .on("mouseleave.pile_reset", ".pile-card-container, .search-card-item, .extra-deck-card-container", function() {
        this.scrollTop = 0;
    });

    // Click events inside results
    $("#pile-cards-grid").off("click").on("click", ".pile-card-action-btn", function(e) {
        const container = this.closest(".pile-card-container");
        if (container) container.scrollTop = 0;
        e.preventDefault();
        e.stopPropagation();

        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (!cardObj) return;

        const pSuffix = cardObj.owner === "player1" ? 1 : 2;

        if ($(this).hasClass("btn-pile-select")) {
            // "Seleccionar" on pile card
            const $cardElem = $(`#${cardObj.instanceId}`);
            if ($cardElem.length) {
                $cardElem.addClass("activating-flash");
                setTimeout(() => $cardElem.removeClass("activating-flash"), 800);
            }
            if (typeof sendGameAction === "function") {
                sendGameAction(`Seleccionó la carta en ${pileType === 'grave' ? 'el Cementerio' : 'el Banish'}`, cardObj.name);
            }
            Swal.fire({
                icon: 'info',
                title: 'Carta Seleccionada',
                text: `Has seleccionado: ${cardObj.name}`,
                toast: true,
                position: 'top-end',
                timer: 2000,
                showConfirmButton: false
            });
            return;
        } else if ($(this).hasClass("btn-pile-summon")) {
            $("#pile-overlay").fadeOut(200);
            startGraphicalTargeting(cardObj, "summon");
        } else if ($(this).hasClass("btn-pile-set")) {
            $("#pile-overlay").fadeOut(200);
            startGraphicalTargeting(cardObj, "set");
        } else if ($(this).hasClass("btn-pile-defense")) {
            $("#pile-overlay").fadeOut(200);
            startGraphicalTargeting(cardObj, "defense");
        } else if ($(this).hasClass("btn-pile-attach")) {
            $("#pile-overlay").fadeOut(200);
            startAttachmentTargeting(cardObj);
        } else if ($(this).hasClass("btn-pile-hand")) {
            cardObj.zone = cardObj.owner === "player1" ? "hand_1" : "hand_2";
            cardObj.faceDown = false;
            cardObj.tapped = false;
            renderAllCards();
            openPileModal(playerKey, pileType); // refresh view

            const sourceLabel = pileType === "grave" ? "el Cementerio" : "el Desterrado";
            Swal.fire({
                title: '¡Carta añadida a la Mano!',
                html: `
                    <p style="margin-bottom: 15px; font-weight: 600;">Se ha añadido esta carta desde ${sourceLabel} a la Mano:</p>
                    <div style="display: flex; flex-direction: column; align-items: center; gap: 10px;">
                        <img src="${cardObj.imageUrl}" style="width: 150px; border-radius: 8px; box-shadow: 0 5px 15px rgba(0,0,0,0.5);" />
                        <h3 style="color: #00d2ff; font-family: 'Orbitron', sans-serif; font-size: 1.1rem; margin-top: 5px;">${cardObj.name}</h3>
                    </div>
                `,
                confirmButtonText: 'Entendido',
                confirmButtonColor: '#00d2ff'
            });
        } else if ($(this).hasClass("btn-pile-deck")) {
            cardObj.zone = `deck_${pSuffix}`;
            delete cardObj.movedToPileAt;
            cardObj.faceDown = true;
            cardObj.tapped = false;
            renderAllCards();
            openPileModal(playerKey, pileType); // refresh view

            const sourceLabel = pileType === "grave" ? "el Cementerio" : "el Desterrado";
            Swal.fire({
                title: '¡Carta enviada al Deck!',
                html: `
                    <p style="margin-bottom: 15px; font-weight: 600;">Se ha enviado esta carta desde ${sourceLabel} al Deck:</p>
                    <div style="display: flex; flex-direction: column; align-items: center; gap: 10px;">
                        <img src="${cardObj.imageUrl}" style="width: 150px; border-radius: 8px; box-shadow: 0 5px 15px rgba(0,0,0,0.5);" />
                        <h3 style="color: #00d2ff; font-family: 'Orbitron', sans-serif; font-size: 1.1rem; margin-top: 5px;">${cardObj.name}</h3>
                    </div>
                `,
                confirmButtonText: 'Entendido',
                confirmButtonColor: '#00d2ff'
            });
        } else if ($(this).hasClass("btn-pile-banish")) {
            cardObj.zone = `banished_${pSuffix}`;
            cardObj.faceDown = false;
            cardObj.tapped = false;
            cardObj.movedToPileAt = Date.now() + Math.random();
            renderAllCards();
            openPileModal(playerKey, pileType); // refresh view
        } else if ($(this).hasClass("btn-pile-grave")) {
            cardObj.zone = `grave_${pSuffix}`;
            cardObj.faceDown = false;
            cardObj.tapped = false;
            cardObj.movedToPileAt = Date.now() + Math.random();
            renderAllCards();
            openPileModal(playerKey, pileType); // refresh view
        } else if ($(this).hasClass("btn-pile-to-extra")) {
            cardObj.zone = `extra_${pSuffix}`;
            cardObj.faceDown = true;
            cardObj.tapped = false;
            renderAllCards();
            openPileModal(playerKey, pileType); // refresh view

            const sourceLabel = pileType === "grave" ? "el Cementerio" : "el Desterrado";
            Swal.fire({
                title: '¡Carta enviada al Extra Deck!',
                html: `
                    <p style="margin-bottom: 15px; font-weight: 600;">Se ha enviado esta carta desde ${sourceLabel} al Extra Deck:</p>
                    <div style="display: flex; flex-direction: column; align-items: center; gap: 10px;">
                        <img src="${cardObj.imageUrl}" style="width: 150px; border-radius: 8px; box-shadow: 0 5px 15px rgba(0,0,0,0.5);" />
                        <h3 style="color: #00d2ff; font-family: 'Orbitron', sans-serif; font-size: 1.1rem; margin-top: 5px;">${cardObj.name}</h3>
                    </div>
                `,
                confirmButtonText: 'Entendido',
                confirmButtonColor: '#00d2ff'
            });
        } else if ($(this).hasClass("btn-pile-pendulum")) {
            cardObj.zone = `extra_${pSuffix}`;
            cardObj.faceDown = false; // face up for pendulum!
            cardObj.tapped = false;
            renderAllCards();
            openPileModal(playerKey, pileType); // refresh view

            const sourceLabel = pileType === "grave" ? "el Cementerio" : "el Desterrado";
            Swal.fire({
                title: '¡Carta enviada como Péndulo!',
                html: `
                    <p style="margin-bottom: 15px; font-weight: 600;">Se ha enviado esta carta desde ${sourceLabel} al Extra Deck boca arriba (Péndulo):</p>
                    <div style="display: flex; flex-direction: column; align-items: center; gap: 10px;">
                        <img src="${cardObj.imageUrl}" style="width: 150px; border-radius: 8px; box-shadow: 0 5px 15px rgba(0,0,0,0.5);" />
                        <h3 style="color: #00d2ff; font-family: 'Orbitron', sans-serif; font-size: 1.1rem; margin-top: 5px;">${cardObj.name}</h3>
                    </div>
                `,
                confirmButtonText: 'Entendido',
                confirmButtonColor: '#00d2ff'
            });
        } else if ($(this).hasClass("btn-pile-view")) {
            viewCardZoom(cardObj);
        } else if ($(this).hasClass("btn-pile-effect")) {
            $("#pile-overlay").fadeOut(200);

            // Bring card to top of the pile on the playmat
            cardObj.movedToPileAt = Date.now();
            renderAllCards();

            // Trigger beautiful temporary activation glow animation on the playmat card element
            setTimeout(() => {
                const $cardElem = $(`#${cardObj.instanceId}`);
                if ($cardElem.length) {
                    $cardElem.addClass("activating-flash");
                    setTimeout(() => {
                        $cardElem.removeClass("activating-flash");
                    }, 800);
                }
            }, 100);

            if (typeof sendGameAction === "function") {
                const sourceLabel = pileType === "grave" ? "el Cementerio" : "el Desterrado";
                sendGameAction(`Activó el efecto de ${cardObj.name} desde ${sourceLabel}`);
            }
        }
    });
}

function setupEventListeners() {
    // Click listener for detailed preview magnifying glass zoom popup
    $("#btn-magnify-preview").click(function(e) {
        e.preventDefault();
        e.stopPropagation();
        const src = $("#detail-card-img").attr("src");
        if (!src || src.includes("placeholder") || src.includes("via.placeholder.com")) {
            return;
        }
        Swal.fire({
            html: `
                <div style="display: flex; justify-content: center; align-items: center; padding: 5px;">
                    <img src="${src}" style="max-height: 82vh; max-width: 88vw; object-fit: contain; border-radius: 12px; box-shadow: 0 5px 25px rgba(0,0,0,0.6);" alt="Card Zoom">
                </div>
            `,
            showCloseButton: true,
            showConfirmButton: false,
            background: "#12181e",
            color: "#fff",
            backdrop: "rgba(0, 0, 0, 0.85)",
            width: "auto"
        });
    });

    // Menu layout toggle
    $("#select-board-layout").change(async function() {
        state.layout = $(this).val();
        state.cards = [];
        await checkUserSessionAndPreload();
        initLayout();
    });

function openCardContextMenu(cardObj, clientX, clientY) {
    if (!cardObj) return;

    // If card is inside a deck zone, open the deck menu instead of card menu
    if (cardObj.zone.startsWith("deck_")) {
        const deckPlayer = cardObj.zone === "deck_1" ? "player1" : "player2";
        const currentRole = window.currentRole || "player1";
        if (state.mode === "multiplayer" && deckPlayer !== currentRole) {
            Swal.fire({
                icon: 'warning',
                title: 'Acceso Restringido',
                text: 'No puedes interactuar con el Deck del oponente.',
                toast: true,
                position: 'top-end',
                timer: 2000,
                showConfirmButton: false
            });
            return;
        }
        activeMenuDeckPlayer = deckPlayer;
        $("#card-menu").removeClass("active");
        $("#deck-menu").css({
            left: `${clientX}px`,
            top: `${clientY}px`
        }).addClass("active");
        return;
    }

    // If card is inside an extra deck zone, open the Extra Deck overlay instead
    if (cardObj.zone.startsWith("extra_") && !cardObj.zone.startsWith("extra_monster")) {
        const playerKey = cardObj.zone === "extra_1" ? "player1" : "player2";
        openExtraDeckModal(playerKey);
        return;
    }

    // If card is inside a graveyard zone, open the Graveyard Pile modal viewer instead
    if (cardObj.zone.startsWith("grave_")) {
        const playerKey = cardObj.zone === "grave_1" ? "player1" : "player2";
        openPileModal(playerKey, "grave");
        return;
    }

    // If card is inside a banished zone, open the Banished Pile modal viewer instead
    if (cardObj.zone.startsWith("banished_")) {
        const playerKey = cardObj.zone === "banished_1" ? "player1" : "player2";
        openPileModal(playerKey, "banished");
        return;
    }

    activeMenuCard = cardObj;
    $("#deck-menu").removeClass("active");

    // Dynamically toggle and adjust pokemon/yugioh menu items
    const isPokeFieldCard = cardObj.zone && (cardObj.zone.startsWith("active_") || cardObj.zone.startsWith("bench_"));
    if (state.layout === "pokemon" && isPokeFieldCard && !cardObj.isToken) {
        $("#menu-swap-active-bench").show();
    } else {
        $("#menu-swap-active-bench").hide();
    }

    if (state.layout === 'yugioh') {
        $("#menu-to-banish").html('<i class="fas fa-ban"></i> Enviar a Desterrado');
    } else {
        $("#menu-to-banish").html('<i class="fas fa-ban"></i> Enviar a Removido');
    }

    // Token specific menu items adjustment
    if (cardObj.isToken) {
        $("#menu-destroy-token").show();
        $("#menu-to-hand").hide();
        $("#menu-to-grave").hide();
        $("#menu-to-banish").hide();
        $("#menu-to-deck-top").hide();
        $("#menu-to-deck-bottom").hide();
        $("#menu-to-extra").hide();
        $("#menu-pendulum").hide();
        $("#menu-control").hide();
        $("#menu-detach").hide();
        $("#menu-equip-option").hide();
    } else {
        $("#menu-destroy-token").hide();
        $("#menu-to-hand").show();
        $("#menu-to-grave").show();
        $("#menu-to-banish").show();
        $("#menu-to-deck-top").show();
        $("#menu-to-deck-bottom").show();
        $("#menu-to-extra").show();
        $("#menu-pendulum").show();
        $("#menu-control").show();

        const isFieldCard = !cardObj.zone.startsWith("hand_") && !cardObj.zone.startsWith("deck_") && !(cardObj.zone.startsWith("extra_") && !cardObj.zone.startsWith("extra_monster")) && !cardObj.zone.startsWith("grave_") && !cardObj.zone.startsWith("banished_");
        if (isFieldCard) {
            $("#menu-equip-option").show();
        } else {
            $("#menu-equip-option").hide();
        }

        // Check if there are attached cards to show detach option
        const hasAttached = state.cards.some(c => c.attachedTo === cardObj.instanceId);
        if (hasAttached) {
            $("#menu-detach").show();
        } else {
            $("#menu-detach").hide();
        }
    }

    $("#card-menu").css({
        left: `${clientX}px`,
        top: `${clientY}px`
    }).addClass("active");
}

    // Right click context menu overrides on card items
    $(document).on("contextmenu", ".duel-card", function(e) {
        // If targeting mode is active, do not interrupt
        if ($("#playmat").hasClass("selecting-zone")) return;

        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (!cardObj) return;

        e.preventDefault();
        e.stopPropagation();

        openCardContextMenu(cardObj, e.clientX, e.clientY);
    });

    // Handle left click directly on a deck, extra deck, grave, or banished card to toggle correct overlays/menus
    $(document).on("click", ".duel-card", function(e) {
        if ($("#playmat").hasClass("selecting-zone")) return;

        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (!cardObj) return;

        if (cardObj.zone.startsWith("deck_")) {
            e.preventDefault();
            e.stopPropagation();
            activeMenuDeckPlayer = cardObj.zone === "deck_1" ? "player1" : "player2";
            $("#card-menu").removeClass("active");
            $("#deck-menu").css({
                left: `${e.clientX}px`,
                top: `${e.clientY}px`
            }).addClass("active");
        } else if (cardObj.zone.startsWith("extra_") && !cardObj.zone.startsWith("extra_monster")) {
            e.preventDefault();
            e.stopPropagation();
            const playerKey = cardObj.zone === "extra_1" ? "player1" : "player2";
            openExtraDeckModal(playerKey);
        } else if (cardObj.zone.startsWith("grave_")) {
            e.preventDefault();
            e.stopPropagation();
            const playerKey = cardObj.zone === "grave_1" ? "player1" : "player2";
            openPileModal(playerKey, "grave");
        } else if (cardObj.zone.startsWith("banished_")) {
            e.preventDefault();
            e.stopPropagation();
            const playerKey = cardObj.zone === "banished_1" ? "player1" : "player2";
            openPileModal(playerKey, "banished");
        }
    });

    // Left or Right click context menu on Deck Zone elements
    $(document).on("click contextmenu", ".board-zone.zone-type-deck", function(e) {
        if ($("#playmat").hasClass("selecting-zone")) return;
        e.preventDefault();
        e.stopPropagation();

        const zoneId = $(this).data("id");
        const deckPlayer = (zoneId === "zone-deck_1" || zoneId === "deck_1") ? "player1" : "player2";
        const currentRole = window.currentRole || "player1";

        // In multiplayer 2-player mode, do not open deck menu for rival's deck
        if (state.mode === "multiplayer" && deckPlayer !== currentRole) {
            Swal.fire({
                icon: 'warning',
                title: 'Acceso Restringido',
                text: 'No puedes interactuar con el Deck del oponente.',
                toast: true,
                position: 'top-end',
                timer: 2000,
                showConfirmButton: false
            });
            return;
        }

        activeMenuDeckPlayer = deckPlayer;

        $("#card-menu").removeClass("active");
        $("#deck-menu").css({
            left: `${e.clientX}px`,
            top: `${e.clientY}px`
        }).addClass("active");
    });

    // Left or Right click context menu on Extra Deck Zone elements
    $(document).on("click contextmenu", ".board-zone.zone-type-extra", function(e) {
        if ($("#playmat").hasClass("selecting-zone")) return;
        e.preventDefault();
        e.stopPropagation();

        const zoneId = $(this).data("id");
        const playerKey = zoneId === "zone-extra_1" || zoneId === "extra_1" ? "player1" : "player2";
        openExtraDeckModal(playerKey);
    });

    // Left or Right click context menu on Graveyard Zone elements
    $(document).on("click contextmenu", ".board-zone.zone-type-grave", function(e) {
        if ($("#playmat").hasClass("selecting-zone")) return;
        e.preventDefault();
        e.stopPropagation();

        const zoneId = $(this).data("id");
        const playerKey = zoneId === "zone-grave_1" || zoneId === "grave_1" ? "player1" : "player2";
        openPileModal(playerKey, "grave");
    });

    // Left or Right click context menu on Banished Zone elements
    $(document).on("click contextmenu", ".board-zone.zone-type-banished", function(e) {
        if ($("#playmat").hasClass("selecting-zone")) return;
        e.preventDefault();
        e.stopPropagation();

        const zoneId = $(this).data("id");
        const playerKey = zoneId === "zone-banished_1" || zoneId === "banished_1" ? "player1" : "player2";
        openPileModal(playerKey, "banished");
    });

    // Hide context menus on global left click
    $(document).on("click", function() {
        $("#card-menu").removeClass("active");
        $("#deck-menu").removeClass("active");
    });

    // Context Menu Detach handler
    $("#card-menu").append(`
        <div class="menu-item" id="menu-detach"><i class="fas fa-paperclip"></i> Desacoplar todo</div>
    `);

    $(document).on("click", "#menu-detach", function() {
        if (!activeMenuCard) return;
        let count = 0;
        state.cards.forEach(c => {
            if (c.attachedTo === activeMenuCard.instanceId) {
                c.attachedTo = null;
                c.zone = "field_free";
                count++;
            }
        });
        if (count > 0) {
            renderAllCards();
            Swal.fire({
                icon: 'info',
                title: 'Cartas Desacopladas',
                text: `Se han desacoplado ${count} cartas de ${activeMenuCard.name}.`,
                toast: true,
                position: 'top-end',
                timer: 2000,
                showConfirmButton: false
            });
        }
    });

    // Card Menu Action handlers
    $("#menu-flip").click(function() {
        if (!activeMenuCard) return;
        handleYGOPositionFlip(activeMenuCard);
        renderAllCards();
    });

    $("#menu-tap").click(function() {
        if (!activeMenuCard) return;
        handleYGOPositionTap(activeMenuCard);
        renderAllCards();
    });


    $(document).on("click", "#menu-equip-option", function() {
        if (!activeMenuCard) return;
        startEquipTargeting(activeMenuCard);
        $("#card-menu").removeClass("active");
    });

    $("#menu-to-hand").click(function() {
        if (!activeMenuCard) return;
        detachAllChildren(activeMenuCard.instanceId);
        activeMenuCard.zone = activeMenuCard.owner === "player1" ? "hand_1" : "hand_2";
        activeMenuCard.controller = activeMenuCard.owner; // Reset controller
        renderAllCards();
    });

    $("#menu-to-grave").click(function() {
        if (!activeMenuCard) return;
        const pileId = activeMenuCard.owner === "player1" ? "grave_1" : "grave_2";
        sendAttachedCardsToPile(activeMenuCard.instanceId, pileId);
        activeMenuCard.zone = pileId;
        activeMenuCard.controller = activeMenuCard.owner; // Reset controller
        activeMenuCard.faceDown = false; // face up in grave
        activeMenuCard.tapped = false;
        renderAllCards();
    });

    $(document).on("click", "#menu-destroy-token", function() {
        if (!activeMenuCard) return;
        const tokenName = activeMenuCard.name;

        // Remove from state.cards completely
        state.cards = state.cards.filter(c => c.instanceId !== activeMenuCard.instanceId);

        // Broadcast / Log the action
        if (typeof sendGameAction === "function") {
            sendGameAction(`Destruyó Token: 💥 ${tokenName}`);
        }

        $("#card-menu").removeClass("active");
        renderAllCards();
    });

    $("#menu-to-banish").click(function() {
        if (!activeMenuCard) return;
        const pileId = activeMenuCard.owner === "player1" ? "banished_1" : "banished_2";
        sendAttachedCardsToPile(activeMenuCard.instanceId, pileId);
        activeMenuCard.zone = pileId;
        activeMenuCard.controller = activeMenuCard.owner; // Reset controller
        activeMenuCard.faceDown = false;
        activeMenuCard.tapped = false;
        renderAllCards();
    });

    $("#menu-swap-active-bench").click(function() {
        if (!activeMenuCard) return;
        startPokemonSwapTargeting(activeMenuCard);
    });

    $("#menu-to-deck-top").click(function() {
        if (!activeMenuCard) return;
        detachAllChildren(activeMenuCard.instanceId);
        delete activeMenuCard.movedToPileAt;
        const oldZone = activeMenuCard.zone;
        const targetZone = activeMenuCard.owner === "player1" ? "deck_1" : "deck_2";
        activeMenuCard.zone = targetZone;
        activeMenuCard.controller = activeMenuCard.owner; // Reset controller
        activeMenuCard.faceDown = true;
        activeMenuCard.tapped = false;

        const zoneCards = state.cards.filter(c => c.zone === targetZone);
        const maxZ = zoneCards.length > 0 ? Math.max(...zoneCards.map(c => c.z)) : 1;
        activeMenuCard.z = maxZ + 1;

        renderAllCards();

        const isFromGrave = oldZone.startsWith("grave_");
        const isFromBanish = oldZone.startsWith("banished_");
        const isFromHand = oldZone.startsWith("hand_");
        const sourceLabel = isFromGrave ? "el Cementerio" : (isFromBanish ? "el Desterrado" : (isFromHand ? "la Mano" : "el Campo"));

        Swal.fire({
            title: '¡Carta enviada al Deck!',
            html: `
                <p style="margin-bottom: 15px; font-weight: 600;">Se ha enviado esta carta desde ${sourceLabel} al tope del Deck:</p>
                <div style="display: flex; flex-direction: column; align-items: center; gap: 10px;">
                    <img src="${activeMenuCard.imageUrl}" style="width: 150px; border-radius: 8px; box-shadow: 0 5px 15px rgba(0,0,0,0.5);" />
                    <h3 style="color: #00d2ff; font-family: 'Orbitron', sans-serif; font-size: 1.1rem; margin-top: 5px;">${activeMenuCard.name}</h3>
                </div>
            `,
            confirmButtonText: 'Entendido',
            confirmButtonColor: '#00d2ff'
        });
    });

    $("#menu-control").click(function() {
        if (!activeMenuCard) return;
        detachAllChildren(activeMenuCard.instanceId);
        // Swap controller ONLY, leave owner intact!
        activeMenuCard.controller = activeMenuCard.controller === "player1" ? "player2" : "player1";
        startGraphicalTargeting(activeMenuCard, "summon");

        Swal.fire({
            icon: 'info',
            title: 'Control Cambiado',
            text: `Ahora controlas a ${activeMenuCard.name}. Selecciona una zona para colocarla de tu lado.`,
            toast: true,
            position: 'top-end',
            timer: 2500,
            showConfirmButton: false
        });
    });

    $("#menu-to-deck-bottom").click(function() {
        if (!activeMenuCard) return;
        detachAllChildren(activeMenuCard.instanceId);
        delete activeMenuCard.movedToPileAt;
        const oldZone = activeMenuCard.zone;
        const targetZone = activeMenuCard.owner === "player1" ? "deck_1" : "deck_2";
        activeMenuCard.zone = targetZone;
        activeMenuCard.controller = activeMenuCard.owner; // Reset controller
        activeMenuCard.faceDown = true;
        activeMenuCard.tapped = false;

        const zoneCards = state.cards.filter(c => c.zone === targetZone);
        const minZ = zoneCards.length > 0 ? Math.min(...zoneCards.map(c => c.z)) : 1;
        activeMenuCard.z = minZ - 1;

        renderAllCards();

        const isFromGrave = oldZone.startsWith("grave_");
        const isFromBanish = oldZone.startsWith("banished_");
        const isFromHand = oldZone.startsWith("hand_");
        const sourceLabel = isFromGrave ? "el Cementerio" : (isFromBanish ? "el Desterrado" : (isFromHand ? "la Mano" : "el Campo"));

        Swal.fire({
            title: '¡Carta enviada al Deck!',
            html: `
                <p style="margin-bottom: 15px; font-weight: 600;">Se ha enviado esta carta desde ${sourceLabel} al fondo del Deck:</p>
                <div style="display: flex; flex-direction: column; align-items: center; gap: 10px;">
                    <img src="${activeMenuCard.imageUrl}" style="width: 150px; border-radius: 8px; box-shadow: 0 5px 15px rgba(0,0,0,0.5);" />
                    <h3 style="color: #00d2ff; font-family: 'Orbitron', sans-serif; font-size: 1.1rem; margin-top: 5px;">${activeMenuCard.name}</h3>
                </div>
            `,
            confirmButtonText: 'Entendido',
            confirmButtonColor: '#00d2ff'
        });
    });

    $("#menu-to-extra").click(function() {
        if (!activeMenuCard) return;
        const playerSuffix = activeMenuCard.owner === "player1" ? 1 : 2;
        detachAllChildren(activeMenuCard.instanceId);
        activeMenuCard.zone = `extra_${playerSuffix}`;
        activeMenuCard.faceDown = true;
        activeMenuCard.tapped = false;
        renderAllCards();
    });

    $("#menu-pendulum").click(function() {
        if (!activeMenuCard) return;
        const playerSuffix = activeMenuCard.owner === "player1" ? 1 : 2;
        detachAllChildren(activeMenuCard.instanceId);
        activeMenuCard.zone = `extra_${playerSuffix}`;
        activeMenuCard.faceDown = false; // face up!
        activeMenuCard.tapped = false;
        renderAllCards();
    });

    $("#menu-view-card").click(function() {
        if (!activeMenuCard) return;
        viewCardZoom(activeMenuCard);
    });

    $("#menu-effect").click(function() {
        if (!activeMenuCard) return;

        const cardObj = activeMenuCard;

        if (cardObj.zone.startsWith("hand_")) {
            cardObj.tapped = true;
            renderAllCards();

            setTimeout(() => {
                const $cardElem = $(`#${cardObj.instanceId}`);
                if ($cardElem.length) {
                    $cardElem.addClass("activating-flash");
                    setTimeout(() => {
                        $cardElem.removeClass("activating-flash");
                    }, 800);
                }
            }, 100);

            if (typeof sendGameAction === "function") {
                sendGameAction(`Activó el efecto de ${cardObj.name} desde la Mano`);
            }
        } else if (cardObj.zone.startsWith("grave_") || cardObj.zone.startsWith("banished_")) {
            cardObj.movedToPileAt = Date.now();
            renderAllCards();

            setTimeout(() => {
                const $cardElem = $(`#${cardObj.instanceId}`);
                if ($cardElem.length) {
                    $cardElem.addClass("activating-flash");
                    setTimeout(() => {
                        $cardElem.removeClass("activating-flash");
                    }, 800);
                }
            }, 100);

            if (typeof sendGameAction === "function") {
                const sourceLabel = cardObj.zone.startsWith("grave_") ? "el Cementerio" : "el Desterrado";
                sendGameAction(`Activó el efecto de ${cardObj.name} desde ${sourceLabel}`);
            }
        } else {
            // Field or other
            setTimeout(() => {
                const $cardElem = $(`#${cardObj.instanceId}`);
                if ($cardElem.length) {
                    $cardElem.addClass("activating-flash");
                    setTimeout(() => {
                        $cardElem.removeClass("activating-flash");
                    }, 800);
                }
            }, 100);

            if (typeof sendGameAction === "function") {
                sendGameAction(`Activó el efecto de ${cardObj.name}`);
            }
        }
    });

    // Helper to check if the clicked deck belongs to the current player or if in practice mode
    function isMyDeckOrPractice(playerKey) {
        if (state.mode === "practice") return true;
        return playerKey === (window.currentRole || "player1");
    }

    // Deck Menu Action handlers
    $("#deck-menu-draw").click(function() {
        if (!activeMenuDeckPlayer) return;
        if (!isMyDeckOrPractice(activeMenuDeckPlayer)) {
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'error',
                title: 'No puedes interactuar con el Deck del oponente',
                showConfirmButton: false,
                timer: 2000
            });
            return;
        }
        drawCards(activeMenuDeckPlayer, 1);
    });

    $("#deck-menu-draw-5").click(function() {
        if (!activeMenuDeckPlayer) return;
        if (!isMyDeckOrPractice(activeMenuDeckPlayer)) {
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'error',
                title: 'No puedes interactuar con el Deck del oponente',
                showConfirmButton: false,
                timer: 2000
            });
            return;
        }
        drawCards(activeMenuDeckPlayer, 5);
    });

    $("#deck-menu-show-top").click(async function() {
        if (!activeMenuDeckPlayer) return;
        if (!isMyDeckOrPractice(activeMenuDeckPlayer)) {
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'error',
                title: 'No puedes interactuar con el Deck del oponente',
                showConfirmButton: false,
                timer: 2000
            });
            return;
        }

        const { value: countStr } = await Swal.fire({
            title: 'Mostrar cartas del tope',
            input: 'number',
            inputLabel: 'Cantidad de cartas a mostrar',
            inputValue: 5,
            inputAttributes: {
                min: 1,
                step: 1
            },
            showCancelButton: true,
            confirmButtonText: 'Mostrar',
            cancelButtonText: 'Cancelar',
            background: '#121824',
            color: '#ffffff',
            confirmButtonColor: '#00d2ff',
            cancelButtonColor: '#ff4757'
        });

        if (countStr === undefined || countStr === null) return;
        const count = parseInt(countStr, 10);
        if (isNaN(count) || count <= 0) return;

        const playerKey = activeMenuDeckPlayer;
        const playerSuffix = playerKey === "player1" ? 1 : 2;
        const deckZone = playerKey === "player1" ? "deck_1" : "deck_2";
        const deckCards = state.cards
            .filter(c => c.zone === deckZone)
            .sort((a, b) => b.z - a.z);

        if (deckCards.length === 0) {
            Swal.fire({
                title: 'Deck vacío',
                text: 'No hay cartas en el Deck.',
                icon: 'warning',
                background: '#121824',
                color: '#ffffff',
                confirmButtonColor: '#00d2ff'
            });
            return;
        }

        const finalCount = Math.min(count, deckCards.length);
        const topCards = deckCards.slice(0, finalCount);

        let cardsHtml = topCards.map(card => `
            <div class="top-card-item" id="top-card-item-${card.instanceId}" style="display: flex; flex-direction: column; align-items: center; gap: 6px; width: 95px; background: rgba(255,255,255,0.02); padding: 6px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.05); box-sizing: border-box;">
                <img src="${card.imageUrl}" style="width: 80px; height: 116px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.1); box-shadow: 0 4px 8px rgba(0,0,0,0.5); object-fit: cover;" />
                <div style="font-size: 9px; color: #aaa; text-overflow: ellipsis; white-space: nowrap; overflow: hidden; width: 100%; text-align: center; font-weight: bold;" title="${card.name}">${card.name}</div>
                <div style="display: flex; flex-direction: column; gap: 3px; width: 100%;">
                    <button class="top-individual-btn btn-to-hand" data-id="${card.instanceId}" style="background: rgba(0, 210, 255, 0.15); border: 1px solid #00d2ff; color: #00d2ff; font-size: 9px; font-weight: bold; padding: 3px; border-radius: 4px; cursor: pointer; text-transform: uppercase;">Mano</button>
                    <button class="top-individual-btn btn-to-grave" data-id="${card.instanceId}" style="background: rgba(255, 71, 87, 0.15); border: 1px solid #ff4757; color: #ff4757; font-size: 9px; font-weight: bold; padding: 3px; border-radius: 4px; cursor: pointer; text-transform: uppercase;">Grave</button>
                    <button class="top-individual-btn btn-to-banish" data-id="${card.instanceId}" style="background: rgba(168, 85, 247, 0.15); border: 1px solid #a855f7; color: #a855f7; font-size: 9px; font-weight: bold; padding: 3px; border-radius: 4px; cursor: pointer; text-transform: uppercase;">Remover</button>
                    <button class="top-individual-btn btn-to-deck" data-id="${card.instanceId}" style="background: rgba(255, 255, 255, 0.15); border: 1px solid #ffffff; color: #ffffff; font-size: 9px; font-weight: bold; padding: 3px; border-radius: 4px; cursor: pointer; text-transform: uppercase;">A Deck</button>
                </div>
            </div>
        `).join('');

        const htmlContent = `
            <div class="bulk-switch-container" style="display: flex; align-items: center; justify-content: space-between; gap: 10px; background: rgba(255,255,255,0.05); padding: 8px 15px; border-radius: 6px; margin-bottom: 15px; border: 1px solid rgba(255,255,255,0.1); width: 100%; box-sizing: border-box;">
                <div style="font-size: 13px; color: #ccc; font-weight: bold; text-align: left;">Acción en lote (Enviar todo a):</div>
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                    <button id="top-bulk-hand" style="background: #00d2ff; border: none; color: #000; font-size: 11px; font-weight: bold; padding: 6px 12px; border-radius: 4px; cursor: pointer; transition: opacity 0.2s;">Mano</button>
                    <button id="top-bulk-grave" style="background: #ff4757; border: none; color: #fff; font-size: 11px; font-weight: bold; padding: 6px 12px; border-radius: 4px; cursor: pointer; transition: opacity 0.2s;">Cementerio</button>
                    <button id="top-bulk-banish" style="background: #a855f7; border: none; color: #fff; font-size: 11px; font-weight: bold; padding: 6px 12px; border-radius: 4px; cursor: pointer; transition: opacity 0.2s;">Remover</button>
                    <button id="top-bulk-deck" style="background: #ffffff; border: none; color: #000; font-size: 11px; font-weight: bold; padding: 6px 12px; border-radius: 4px; cursor: pointer; transition: opacity 0.2s;">A Deck</button>
                </div>
            </div>
            <div class="top-cards-grid" style="display: flex; flex-wrap: wrap; gap: 15px; justify-content: center; max-height: 400px; overflow-y: auto; padding: 10px; width: 100%; box-sizing: border-box;">
                ${cardsHtml}
            </div>
        `;

        Swal.fire({
            title: `Cartas del tope (${finalCount})`,
            html: htmlContent,
            background: '#121824',
            color: '#ffffff',
            width: '680px',
            showConfirmButton: false,
            showCloseButton: true,
            didOpen: () => {
                let activeCardsInPopup = [...topCards];

                function removeCardFromPopupDOM(id) {
                    $(`#top-card-item-${id}`).fadeOut(300, function() {
                        $(this).remove();
                        activeCardsInPopup = activeCardsInPopup.filter(c => c.instanceId !== id);
                        if (activeCardsInPopup.length === 0) {
                            Swal.close();
                        }
                    });
                }

                // Individual "Mano"
                $(".btn-to-hand").click(function() {
                    const id = $(this).data("id");
                    const cardObj = state.cards.find(c => c.instanceId === id);
                    if (!cardObj) return;

                    cardObj.zone = cardObj.owner === "player1" ? "hand_1" : "hand_2";
                    cardObj.faceDown = false;
                    cardObj.tapped = false;
                    renderAllCards();

                    if (typeof sendGameAction === "function") {
                        sendGameAction(`Añadió ${cardObj.name} a la Mano desde el tope del Deck`);
                    }

                    removeCardFromPopupDOM(id);
                });

                // Individual "Grave"
                $(".btn-to-grave").click(function() {
                    const id = $(this).data("id");
                    const cardObj = state.cards.find(c => c.instanceId === id);
                    if (!cardObj) return;

                    cardObj.zone = `grave_${playerSuffix}`;
                    cardObj.faceDown = false;
                    cardObj.tapped = false;
                    cardObj.movedToPileAt = Date.now() + Math.random();
                    renderAllCards();

                    if (typeof sendGameAction === "function") {
                        sendGameAction(`Envió ${cardObj.name} al Cementerio desde el tope del Deck`);
                    }

                    removeCardFromPopupDOM(id);
                });

                // Individual "Remover"
                $(".btn-to-banish").click(function() {
                    const id = $(this).data("id");
                    const cardObj = state.cards.find(c => c.instanceId === id);
                    if (!cardObj) return;

                    cardObj.zone = `banished_${playerSuffix}`;
                    cardObj.faceDown = false;
                    cardObj.tapped = false;
                    cardObj.movedToPileAt = Date.now() + Math.random();
                    renderAllCards();

                    if (typeof sendGameAction === "function") {
                        sendGameAction(`Envió ${cardObj.name} al Desterrado desde el tope del Deck`);
                    }

                    removeCardFromPopupDOM(id);
                });

                // Individual "A Deck" (re-insert into deck stack, face down)
                $(".btn-to-deck").click(function() {
                    const id = $(this).data("id");
                    const cardObj = state.cards.find(c => c.instanceId === id);
                    if (!cardObj) return;

                    cardObj.zone = `deck_${playerSuffix}`;
                    delete cardObj.movedToPileAt;
                    cardObj.faceDown = true;
                    cardObj.tapped = false;
                    renderAllCards();

                    if (typeof sendGameAction === "function") {
                        sendGameAction(`Reinsertó ${cardObj.name} al Deck`);
                    }

                    removeCardFromPopupDOM(id);
                });

                // Bulk "Mano"
                $("#top-bulk-hand").click(function() {
                    if (activeCardsInPopup.length === 0) return;
                    activeCardsInPopup.forEach(c => {
                        const cardObj = state.cards.find(card => card.instanceId === c.instanceId);
                        if (cardObj) {
                            cardObj.zone = cardObj.owner === "player1" ? "hand_1" : "hand_2";
                            cardObj.faceDown = false;
                            cardObj.tapped = false;
                        }
                    });
                    renderAllCards();

                    if (typeof sendGameAction === "function") {
                        sendGameAction(`Añadió ${activeCardsInPopup.length} cartas a la Mano desde el tope del Deck`);
                    }
                    Swal.close();
                });

                // Bulk "A Deck"
                $("#top-bulk-deck").click(function() {
                    if (activeCardsInPopup.length === 0) return;
                    activeCardsInPopup.forEach(c => {
                        const cardObj = state.cards.find(card => card.instanceId === c.instanceId);
                        if (cardObj) {
                            cardObj.zone = `deck_${playerSuffix}`;
                            delete cardObj.movedToPileAt;
                            cardObj.faceDown = true;
                            cardObj.tapped = false;
                        }
                    });
                    renderAllCards();

                    if (typeof sendGameAction === "function") {
                        sendGameAction(`Reinsertó ${activeCardsInPopup.length} cartas al Deck`);
                    }
                    Swal.close();
                });

                // Bulk "Grave"
                $("#top-bulk-grave").click(function() {
                    if (activeCardsInPopup.length === 0) return;
                    const baseTime = Date.now();
                    activeCardsInPopup.forEach((c, index) => {
                        const cardObj = state.cards.find(card => card.instanceId === c.instanceId);
                        if (cardObj) {
                            cardObj.zone = `grave_${playerSuffix}`;
                            cardObj.faceDown = false;
                            cardObj.tapped = false;
                            cardObj.movedToPileAt = baseTime + index;
                        }
                    });
                    renderAllCards();

                    if (typeof sendGameAction === "function") {
                        sendGameAction(`Envió ${activeCardsInPopup.length} cartas al Cementerio desde el tope del Deck`);
                    }
                    Swal.close();
                });

                // Bulk "Remover"
                $("#top-bulk-banish").click(function() {
                    if (activeCardsInPopup.length === 0) return;
                    const baseTime = Date.now();
                    activeCardsInPopup.forEach((c, index) => {
                        const cardObj = state.cards.find(card => card.instanceId === c.instanceId);
                        if (cardObj) {
                            cardObj.zone = `banished_${playerSuffix}`;
                            cardObj.faceDown = false;
                            cardObj.tapped = false;
                            cardObj.movedToPileAt = baseTime + index;
                        }
                    });
                    renderAllCards();

                    if (typeof sendGameAction === "function") {
                        sendGameAction(`Envió ${activeCardsInPopup.length} cartas al Desterrado desde el tope del Deck`);
                    }
                    Swal.close();
                });
            }
        });
    });

    $("#deck-menu-shuffle").click(function() {
        if (!activeMenuDeckPlayer) return;
        if (!isMyDeckOrPractice(activeMenuDeckPlayer)) {
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'error',
                title: 'No puedes interactuar con el Deck del oponente',
                showConfirmButton: false,
                timer: 2000
            });
            return;
        }
        shuffleDeck(activeMenuDeckPlayer);
    });

    $("#deck-menu-prizes").click(function() {
        if (!activeMenuDeckPlayer) return;
        if (!isMyDeckOrPractice(activeMenuDeckPlayer)) {
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'error',
                title: 'No puedes interactuar con el Deck del oponente',
                showConfirmButton: false,
                timer: 2000
            });
            return;
        }
        setupPokemonPrizes(activeMenuDeckPlayer);
    });

    $("#deck-menu-search").click(function() {
        if (activeMenuDeckPlayer) {
            openSearchModal(activeMenuDeckPlayer);
        }
    });

    $("#deck-menu-concede").click(function() {
        Swal.fire({
            title: '¿Rendirse?',
            text: 'Concedes el juego. El tablero se reiniciará.',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Sí, conceder',
            cancelButtonText: 'Cancelar'
        }).then((res) => {
            if (res.isConfirmed) {
                state.cards = [];
                checkUserSessionAndPreload();
            }
        });
    });

    // Modal Search Close
    $("#btn-close-search").click(function() {
        $("#search-overlay").fadeOut(200);
    });

    // Extra Deck Close
    $("#btn-close-extra").click(function() {
        $("#extra-overlay").fadeOut(200);
    });

    // Pile View Close
    $("#btn-close-pile").click(function() {
        $("#pile-overlay").fadeOut(200);
    });

    // Attached Cards Modal Close
    $("#btn-close-attached").click(function() {
        $("#attached-overlay").fadeOut(200);
    });

    // Bulk Attached Card Operations
    $("#bulk-to-hand").click(function() {
        const parentId = $(this).data("parent-id");
        moveAllAttachedTo(parentId, "hand");
    });
    $("#bulk-to-grave").click(function() {
        const parentId = $(this).data("parent-id");
        moveAllAttachedTo(parentId, "grave");
    });
    $("#bulk-to-banish").click(function() {
        const parentId = $(this).data("parent-id");
        moveAllAttachedTo(parentId, "banished");
    });
    $("#bulk-to-deck").click(function() {
        const parentId = $(this).data("parent-id");
        moveAllAttachedTo(parentId, "deck");
    });

    // Event bindings for Hand Shuffle and Mulligan buttons
    $(document).on("click", ".btn-hand-shuffle", function(e) {
        e.preventDefault();
        e.stopPropagation();
        const playerKey = $(this).data("player") || "player1";
        shuffleHand(playerKey);
    });

    let mulliganCloseTimer = null;
    const clearMulliganCloseTimer = function() {
        if (mulliganCloseTimer) {
            clearTimeout(mulliganCloseTimer);
            mulliganCloseTimer = null;
        }
    };

    $(document).on("click", ".btn-hand-mulligan", function(e) {
        e.preventDefault();
        e.stopPropagation();
        clearMulliganCloseTimer();
        const $wrapper = $(this).closest(".mulligan-dropdown-wrapper");
        $(".mulligan-dropdown-wrapper").not($wrapper).removeClass("open");
        // Keep the options open so they remain selectable after the click.
        $wrapper.addClass("open");
    });

    $(document).on("mouseenter", ".mulligan-dropdown-wrapper", function() {
        clearMulliganCloseTimer();
        $(this).addClass("open");
    });

    $(document).on("mouseleave", ".mulligan-dropdown-wrapper", function() {
        const $wrapper = $(this);
        clearMulliganCloseTimer();
        // Grace period: the menu only closes after the pointer really left Mulligan.
        mulliganCloseTimer = setTimeout(function() {
            $wrapper.removeClass("open");
        }, 900);
    });

    $(document).on("keydown", function(e) {
        if (e.key === "Escape") {
            clearMulliganCloseTimer();
            $(".mulligan-dropdown-wrapper").removeClass("open");
        }
    });

    $(document).on("click", ".mulligan-opt-btn", function(e) {
        e.preventDefault();
        e.stopPropagation();
        clearMulliganCloseTimer();
        const playerKey = $(this).data("player") || "player1";
        const dest = $(this).data("dest") || "deck";
        $(this).closest(".mulligan-dropdown-wrapper").removeClass("open");
        mulliganHand(playerKey, dest);
    });

    $(document).on("click", function(e) {
        if (!$(e.target).closest(".mulligan-dropdown-wrapper").length) {
            clearMulliganCloseTimer();
            $(".mulligan-dropdown-wrapper").removeClass("open");
        }
    });

    // Hand Multi-Select Toggle Handlers
    $(document).on("change", ".hand-multi-select-toggle", function() {
        const playerKey = $(this).data("player");
        const isChecked = $(this).is(":checked");
        const handTraySelector = playerKey === "player1" ? "#hand-tray-p1" : "#hand-tray-p2";
        const handSelector = playerKey === "player1" ? "#hand-p1" : "#hand-p2";
        const batchActionsSelector = playerKey === "player1" ? "#hand-batch-p1" : "#hand-batch-p2";

        if (isChecked) {
            $(handTraySelector).addClass("hand-multi-select-active");
            $(batchActionsSelector).css("display", "flex");
            selectedHandCards[playerKey] = [];
        } else {
            $(handTraySelector).removeClass("hand-multi-select-active");
            $(batchActionsSelector).hide();
            // Clear visual selection classes
            $(handSelector).find(".duel-card").removeClass("selected-for-batch");
            selectedHandCards[playerKey] = [];
        }
    });

    $(document).on("click", ".btn-batch-deck", function(e) {
        e.preventDefault();
        e.stopPropagation();
        const playerKey = $(this).data("player");
        const playerSuffix = playerKey === "player1" ? 1 : 2;
        const targetZone = `deck_${playerSuffix}`;
        const selectedIds = selectedHandCards[playerKey] || [];

        if (selectedIds.length === 0) {
            Swal.fire({
                icon: 'warning',
                title: 'Sin selección',
                text: 'Por favor selecciona al menos una carta de tu mano.',
                toast: true,
                position: 'top-end',
                timer: 2000,
                showConfirmButton: false
            });
            return;
        }

        const cardsToMove = [];
        selectedIds.forEach(id => {
            const cardObj = state.cards.find(c => c.instanceId === id);
            if (cardObj) {
                cardObj.zone = targetZone;
                delete cardObj.movedToPileAt;
                cardObj.faceDown = true;
                cardObj.tapped = false;
                cardsToMove.push(cardObj);
            }
        });

        // Clear selection
        selectedHandCards[playerKey] = [];
        $(`.hand-multi-select-toggle[data-player="${playerKey}"]`).prop("checked", false).trigger("change");
        renderAllCards();

        // Show single consolidated notification for all cards
        let cardsListHtml = cardsToMove.map(c => `
            <div style="text-align: center; margin: 5px;">
                <img src="${c.imageUrl}" style="width: 100px; border-radius: 6px; box-shadow: 0 3px 8px rgba(0,0,0,0.5);" />
                <p style="color: #00d2ff; font-size: 0.85rem; font-weight: bold; margin-top: 3px; max-width: 100px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${c.name}</p>
            </div>
        `).join('');

        Swal.fire({
            title: '¡Cartas enviadas al Deck!',
            html: `
                <p style="margin-bottom: 15px; font-weight: 600;">Se han enviado estas ${cardsToMove.length} cartas desde la Mano al Deck:</p>
                <div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; max-height: 300px; overflow-y: auto;">
                    ${cardsListHtml}
                </div>
            `,
            confirmButtonText: 'Entendido',
            confirmButtonColor: '#00d2ff'
        });
    });

    $(document).on("click", ".btn-batch-grave", function(e) {
        e.preventDefault();
        e.stopPropagation();
        const playerKey = $(this).data("player");
        const playerSuffix = playerKey === "player1" ? 1 : 2;
        const targetZone = `grave_${playerSuffix}`;
        const selectedIds = selectedHandCards[playerKey] || [];

        if (selectedIds.length === 0) {
            Swal.fire({
                icon: 'warning',
                title: 'Sin selección',
                text: 'Por favor selecciona al menos una carta de tu mano.',
                toast: true,
                position: 'top-end',
                timer: 2000,
                showConfirmButton: false
            });
            return;
        }

        const cardsToMove = [];
        selectedIds.forEach(id => {
            const cardObj = state.cards.find(c => c.instanceId === id);
            if (cardObj) {
                cardObj.zone = targetZone;
                cardObj.faceDown = false;
                cardObj.tapped = false;
                cardObj.movedToPileAt = Date.now() + Math.random();
                cardsToMove.push(cardObj);
            }
        });

        // Clear selection
        selectedHandCards[playerKey] = [];
        $(`.hand-multi-select-toggle[data-player="${playerKey}"]`).prop("checked", false).trigger("change");
        renderAllCards();

        // Show single consolidated notification for all cards
        let cardsListHtml = cardsToMove.map(c => `
            <div style="text-align: center; margin: 5px;">
                <img src="${c.imageUrl}" style="width: 100px; border-radius: 6px; box-shadow: 0 3px 8px rgba(0,0,0,0.5);" />
                <p style="color: #ff1b6b; font-size: 0.85rem; font-weight: bold; margin-top: 3px; max-width: 100px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${c.name}</p>
            </div>
        `).join('');

        const destLabel = (state.layout === "yugioh" || state.layout === "yugioh_advanced") ? "Cementerio" : "Descarte";
        Swal.fire({
            title: `¡Cartas enviadas al ${destLabel}!`,
            html: `
                <p style="margin-bottom: 15px; font-weight: 600;">Se han enviado estas ${cardsToMove.length} cartas desde la Mano al ${destLabel}:</p>
                <div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; max-height: 300px; overflow-y: auto;">
                    ${cardsListHtml}
                </div>
            `,
            confirmButtonText: 'Entendido',
            confirmButtonColor: '#ff1b6b'
        });
    });

    // Pile modal selection and batching
    $(document).on("change", "#pile-multi-select-toggle", function() {
        const isChecked = $(this).is(":checked");
        if (isChecked) {
            $("#pile-overlay").addClass("pile-multi-select-active");
            $("#pile-batch-actions").css("display", "flex");
            selectedPileCards = [];
        } else {
            $("#pile-overlay").removeClass("pile-multi-select-active");
            $("#pile-batch-actions").hide();
            $("#pile-cards-grid").find(".pile-card-container").removeClass("selected-for-batch");
            selectedPileCards = [];
        }
    });

    $(document).off("click", ".pile-card-container").on("click", ".pile-card-container", function(e) {
        if ($("#pile-multi-select-toggle").is(":checked")) {
            e.preventDefault();
            e.stopPropagation();
            const instId = $(this).data("instance-id");
            const idx = selectedPileCards.indexOf(instId);
            if (idx > -1) {
                selectedPileCards.splice(idx, 1);
                $(this).removeClass("selected-for-batch");
            } else {
                selectedPileCards.push(instId);
                $(this).addClass("selected-for-batch");
            }
        }
    });

    $(document).on("click", ".btn-pile-batch-deck", function(e) {
        e.preventDefault();
        e.stopPropagation();
        if (selectedPileCards.length === 0) {
            Swal.fire({
                icon: 'warning',
                title: 'Sin selección',
                text: 'Por favor selecciona al menos una carta.',
                toast: true,
                position: 'top-end',
                timer: 2000,
                showConfirmButton: false
            });
            return;
        }

        const playerSuffix = activePileModalPlayer === "player1" ? 1 : 2;
        const targetZone = `deck_${playerSuffix}`;
        const cardsToMove = [];

        selectedPileCards.forEach(id => {
            const cardObj = state.cards.find(c => c.instanceId === id);
            if (cardObj) {
                cardObj.zone = targetZone;
                delete cardObj.movedToPileAt;
                cardObj.faceDown = true;
                cardObj.tapped = false;
                cardsToMove.push(cardObj);
            }
        });

        // Hide overlay and clear selection
        $("#pile-overlay").fadeOut(200);
        selectedPileCards = [];
        renderAllCards();

        // Show single consolidated notification for all cards
        let cardsListHtml = cardsToMove.map(c => `
            <div style="text-align: center; margin: 5px;">
                <img src="${c.imageUrl}" style="width: 100px; border-radius: 6px; box-shadow: 0 3px 8px rgba(0,0,0,0.5);" />
                <p style="color: #00d2ff; font-size: 0.85rem; font-weight: bold; margin-top: 3px; max-width: 100px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${c.name}</p>
            </div>
        `).join('');

        const sourceLabel = activePileModalType === "grave" ? "el Cementerio" : "el Desterrado";
        Swal.fire({
            title: '¡Cartas enviadas al Deck!',
            html: `
                <p style="margin-bottom: 15px; font-weight: 600;">Se han enviado estas ${cardsToMove.length} cartas desde ${sourceLabel} al Deck:</p>
                <div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; max-height: 300px; overflow-y: auto;">
                    ${cardsListHtml}
                </div>
            `,
            confirmButtonText: 'Entendido',
            confirmButtonColor: '#00d2ff'
        });
    });

    $(document).on("click", ".btn-pile-batch-hand", function(e) {
        e.preventDefault();
        e.stopPropagation();
        if (selectedPileCards.length === 0) {
            Swal.fire({
                icon: 'warning',
                title: 'Sin selección',
                text: 'Por favor selecciona al menos una carta.',
                toast: true,
                position: 'top-end',
                timer: 2000,
                showConfirmButton: false
            });
            return;
        }

        const playerSuffix = activePileModalPlayer === "player1" ? 1 : 2;
        const targetZone = `hand_${playerSuffix}`;
        const cardsToMove = [];

        selectedPileCards.forEach(id => {
            const cardObj = state.cards.find(c => c.instanceId === id);
            if (cardObj) {
                cardObj.zone = targetZone;
                cardObj.faceDown = false;
                cardObj.tapped = false;
                cardsToMove.push(cardObj);
            }
        });

        // Hide overlay and clear selection
        $("#pile-overlay").fadeOut(200);
        selectedPileCards = [];
        renderAllCards();

        // Show single consolidated notification for all cards
        let cardsListHtml = cardsToMove.map(c => `
            <div style="text-align: center; margin: 5px;">
                <img src="${c.imageUrl}" style="width: 100px; border-radius: 6px; box-shadow: 0 3px 8px rgba(0,0,0,0.5);" />
                <p style="color: #00d2ff; font-size: 0.85rem; font-weight: bold; margin-top: 3px; max-width: 100px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${c.name}</p>
            </div>
        `).join('');

        const sourceLabel = activePileModalType === "grave" ? "el Cementerio" : "el Desterrado";
        Swal.fire({
            title: '¡Cartas añadidas a la Mano!',
            html: `
                <p style="margin-bottom: 15px; font-weight: 600;">Se han añadido estas ${cardsToMove.length} cartas desde ${sourceLabel} a la Mano:</p>
                <div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; max-height: 300px; overflow-y: auto;">
                    ${cardsListHtml}
                </div>
            `,
            confirmButtonText: 'Entendido',
            confirmButtonColor: '#00d2ff'
        });
    });
}

// Helper to evaluate Pokemon prize victory condition
function checkPokemonPrizeVictory() {
    if (state.layout !== "pokemon" || !state.hasHadPrizes) return;
    if (state.prizeVictoryAnnounced) return;

    ["player1", "player2"].forEach(playerKey => {
        if (state.hasHadPrizes[playerKey]) {
            const playerSuffix = playerKey === "player1" ? 1 : 2;
            const remainingPrizes = state.cards.filter(c => c.zone && c.zone.startsWith(`prize_${playerSuffix}_`)).length;
            if (remainingPrizes === 0) {
                state.prizeVictoryAnnounced = true;
                const winnerName = (typeof playerCustomNames !== "undefined" && playerCustomNames[playerKey]) ? playerCustomNames[playerKey] : (playerKey === "player1" ? "Jugador 1" : "Jugador 2");
                const victoryText = `¡${winnerName} ha tomado todos sus premios y GANA la partida!`;

                if (typeof appendGameLog === "function") {
                    appendGameLog('SYS', `<b>VICTORIA:</b> ${victoryText}`);
                }
                if (typeof sendGameAction === "function") {
                    sendGameAction(`¡Tomó todos sus premios y gana la partida!`, null, true);
                }
                if (typeof window.showSpiritThought === "function") {
                    window.showSpiritThought(playerSuffix, `¡Gané la partida! Tomé todos los premios`);
                }

                Swal.fire({
                    icon: 'success',
                    title: '¡VICTORIA EN PÓKEMON!',
                    html: `<b>${winnerName}</b> ha tomado sus 6 cartas de Premio y es el ganador del juego.`,
                    confirmButtonColor: '#ffcb05',
                    confirmButtonText: '¡Excelente!'
                });
            }
        }
    });
}

// Explicitly assign key functions to the window object to allow external wrapping and decoration
window.renderAllCards = renderAllCards;
window.drawCards = drawCards;
window.shuffleDeck = shuffleDeck;
window.setupPokemonPrizes = setupPokemonPrizes;

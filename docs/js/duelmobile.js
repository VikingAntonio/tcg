// Duel Simulator Engine

// Offline / Sandbox compatibility guard for Supabase when offline
if (typeof _supabase === 'undefined' || !_supabase) {
    window._supabase = {
        auth: {
            getSession: async () => ({ data: { session: null }, error: null })
        }
    };
}

// Fullscreen card zoom helper functions
window.getCardZoomImage = function(card) {
    if (!card) return "";
    if (card.zone && card.zone.startsWith("prize_") && card.faceDown) {
        const defaultBack = (state.layout === "pokemon") ? "img/pokeBocaAbajo.jpg" : "img/bocabajo.jpg";
        return (card.owner && state.deckSleeves && state.deckSleeves[card.owner]) ? state.deckSleeves[card.owner] : defaultBack;
    }

    const isExtraFaceUp = (card.zone && card.zone.startsWith("extra_") && !card.zone.startsWith("extra_monster") && card.faceDown === false);
    const isPile = card.zone && (card.zone.startsWith("deck_") || (card.zone.startsWith("extra_") && !card.zone.startsWith("extra_monster")) || card.zone.startsWith("prize_")) && !isExtraFaceUp;
    let isFaceDown = card.faceDown && card.zone && !card.zone.startsWith("hand_");

    let showAsBack = false;
    if (state.mode === 'practice') {
        // In practice mode, all non-prize cards are fully visible in Zoom
        showAsBack = false;
    } else {
        const viewerRole = window.currentRole || "player1";
        const isMyCard = (card.owner === viewerRole);
        if (isMyCard) {
            // Players can always view their own cards (zoom) in any zone/state
            showAsBack = false;
        } else {
            // For opponents' cards, hide them if they are in a pile or face-down
            showAsBack = isPile || isFaceDown;
        }
    }

    if (showAsBack) {
        const defaultBack = (state.layout === "pokemon") ? "img/pokeBocaAbajo.jpg" : "img/bocabajo.jpg";
        return (card.owner && state.deckSleeves && state.deckSleeves[card.owner]) ? state.deckSleeves[card.owner] : defaultBack;
    } else {
        return card.imageUrl;
    }
};

window.showCustomCardZoom = function(imageUrl, cardObj) {
    if (!imageUrl || imageUrl.includes("placeholder") || imageUrl.includes("via.placeholder.com")) {
        return;
    }
    // Collapse any mobile accessories sidebar first
    $(".duel-sidebar").removeClass("mobile-sidebar-active");

    $("#zoom-desc-overlay").hide();
    $("#custom-card-zoom-img").attr("src", imageUrl);

    let cardName = "";
    let cardDesc = "";

    if (cardObj && typeof cardObj === "object") {
        const isExtraFaceUp = (cardObj.zone && cardObj.zone.startsWith("extra_") && !cardObj.zone.startsWith("extra_monster") && cardObj.faceDown === false);
        const isPile = cardObj.zone && (cardObj.zone.startsWith("deck_") || (cardObj.zone.startsWith("extra_") && !cardObj.zone.startsWith("extra_monster")) || cardObj.zone.startsWith("prize_")) && !isExtraFaceUp;
        let isFaceDown = cardObj.faceDown && cardObj.zone && !cardObj.zone.startsWith("hand_");

        let showAsBack = false;
        if (state.mode !== 'practice') {
            const viewerRole = window.currentRole || "player1";
            const cardOwner = cardObj.owner || (cardObj.zone && cardObj.zone.endsWith('_1') ? 'player1' : 'player2');
            const isMyCard = (cardOwner === viewerRole);
            const isHand = cardObj.zone && cardObj.zone.startsWith("hand_");
            if (!isMyCard) {
                if (isHand) {
                    showAsBack = !Boolean(state.handRevealed && state.handRevealed[cardOwner]);
                } else {
                    showAsBack = isPile || isFaceDown;
                }
            }
        }

        if (showAsBack) {
            cardName = "Carta Boca Abajo";
            cardDesc = "Detalles ocultos para evitar trampas.";
        } else {
            cardName = cardObj.name || $("#detail-card-name").text() || "Detalles de Carta";
            cardDesc = cardObj.desc || cardObj.description || cardObj.effect || cardObj.text || "";
        }
    } else {
        cardName = $("#detail-card-name").text() || "Detalles de Carta";
        cardDesc = $("#detail-card-desc").text() || "Sin efecto/descripción.";
    }

    if (cardDesc === "Efecto no disponible." || cardDesc === "Sin efecto/descripción." || cardDesc === "Cargando efecto...") {
        cardDesc = "";
    }

    $("#zoom-overlay-card-name").text(cardName);
    if (!cardDesc && cardName && cardName !== "Carta Boca Abajo" && cardName !== "Detalles de Carta") {
        $("#zoom-overlay-card-desc").text("Cargando efecto...");
        fetch(`https://db.ygoprodeck.com/api/v7/cardinfo.php?fname=${encodeURIComponent(cardName)}`)
            .then(r => r.ok ? r.json() : null)
            .then(data => {
                if (data && data.data && data.data.length > 0) {
                    const matched = data.data.find(c => c.name.toLowerCase() === cardName.toLowerCase()) || data.data[0];
                    if (matched && matched.desc) {
                        if (cardObj && typeof cardObj === "object") cardObj.desc = matched.desc;
                        $("#zoom-overlay-card-desc").text(matched.desc);
                    } else {
                        $("#zoom-overlay-card-desc").text("Efecto no disponible.");
                    }
                } else {
                    $("#zoom-overlay-card-desc").text("Efecto no disponible.");
                }
            })
            .catch(() => {
                $("#zoom-overlay-card-desc").text("Efecto no disponible.");
            });
    } else {
        $("#zoom-overlay-card-desc").text(cardDesc || "Sin efecto/descripción.");
    }

    $("#custom-card-zoom-overlay").fadeIn(150).css("display", "flex");
};

// Bind custom card zoom overlay click handlers
$(document).ready(function() {
    $("#custom-card-zoom-overlay, #custom-card-zoom-close").click(function(e) {
        if (e.target.id === "custom-card-zoom-img" || $(e.target).closest("#btn-toggle-zoom-desc-overlay, #zoom-desc-overlay").length) {
            return;
        }
        $("#zoom-desc-overlay").hide();
        $("#custom-card-zoom-overlay").fadeOut(150);
    });

    $("#btn-toggle-zoom-desc-overlay").click(function(e) {
        e.preventDefault();
        e.stopPropagation();
        $("#zoom-desc-overlay").fadeToggle(150);
    });

    $("#zoom-desc-overlay").click(function(e) {
        e.preventDefault();
        e.stopPropagation();
        $(this).fadeOut(150);
    });
});

// Helper to check if current layout is a Yu-Gi-Oh! format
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
        { id: "spell_2_3", name: "P2 Magia/Trampa 3", player: 2, x: 430, y: 6, type: "spell" },
        { id: "spell_2_2", name: "P2 Magia/Trampa 2", player: 2, x: 550, y: 6, type: "spell" },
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
    ],
    speed_rush: [
        // Player 2 (Top Half, Mirrored) - Red/Pink Theme
        { id: "deck_2", name: "P2 Deck", player: 2, x: 50, y: 30, type: "deck" },
        { id: "grave_2", name: "P2 Cementerio", player: 2, x: 50, y: 160, type: "grave" },
        { id: "banished_2", name: "P2 Desterrado", player: 2, x: 160, y: 160, type: "banished" },
        { id: "extra_2", name: "P2 Extra", player: 2, x: 990, y: 30, type: "extra" },
        { id: "field_2", name: "P2 Campo", player: 2, x: 990, y: 160, type: "field" },
        { id: "monster_2_3", name: "P2 Monstruo 3", player: 2, x: 410, y: 160, type: "monster" },
        { id: "monster_2_2", name: "P2 Monstruo 2", player: 2, x: 520, y: 160, type: "monster" },
        { id: "monster_2_1", name: "P2 Monstruo 1", player: 2, x: 630, y: 160, type: "monster" },
        { id: "spell_2_3", name: "P2 Magia/Trampa 3", player: 2, x: 410, y: 30, type: "spell" },
        { id: "spell_2_2", name: "P2 Magia/Trampa 2", player: 2, x: 520, y: 30, type: "spell" },
        { id: "spell_2_1", name: "P2 Magia/Trampa 1", player: 2, x: 630, y: 30, type: "spell" },

        // Player 1 (Bottom Half) - Blue Theme
        { id: "extra_1", name: "P1 Extra", player: 1, x: 50, y: 450, type: "extra" },
        { id: "field_1", name: "P1 Campo", player: 1, x: 50, y: 320, type: "field" },
        { id: "banished_1", name: "P1 Desterrado", player: 1, x: 880, y: 320, type: "banished" },
        { id: "deck_1", name: "P1 Deck", player: 1, x: 990, y: 450, type: "deck" },
        { id: "grave_1", name: "P1 Cementerio", player: 1, x: 990, y: 320, type: "grave" },
        { id: "monster_1_1", name: "P1 Monstruo 1", player: 1, x: 410, y: 320, type: "monster" },
        { id: "monster_1_2", name: "P1 Monstruo 2", player: 1, x: 520, y: 320, type: "monster" },
        { id: "monster_1_3", name: "P1 Monstruo 3", player: 1, x: 630, y: 320, type: "monster" },
        { id: "spell_1_1", name: "P1 Magia/Trampa 1", player: 1, x: 410, y: 450, type: "spell" },
        { id: "spell_1_2", name: "P1 Magia/Trampa 2", player: 1, x: 520, y: 450, type: "spell" },
        { id: "spell_1_3", name: "P1 Magia/Trampa 3", player: 1, x: 630, y: 450, type: "spell" }
    ],
    one_piece: [
        // Player 2 (Top Half, Mirrored)
        { id: "deck_2", name: "P2 Mazo", player: 2, x: 50, y: 30, type: "deck" },
        { id: "grave_2", name: "P2 Trash", player: 2, x: 50, y: 160, type: "grave" },
        { id: "prize_2_1", name: "P2 Vidas", player: 2, x: 160, y: 30, type: "prize" },
        { id: "leader_2", name: "P2 Líder", player: 2, x: 520, y: 30, type: "active" },
        { id: "field_2", name: "P2 Escenario", player: 2, x: 630, y: 30, type: "field" },
        { id: "extra_2", name: "P2 Mazo DON!!", player: 2, x: 990, y: 30, type: "extra" },
        { id: "don_2", name: "P2 Área DON!!", player: 2, x: 990, y: 160, type: "spell" },
        { id: "char_2_5", name: "P2 Personaje 5", player: 2, x: 300, y: 160, type: "monster" },
        { id: "char_2_4", name: "P2 Personaje 4", player: 2, x: 410, y: 160, type: "monster" },
        { id: "char_2_3", name: "P2 Personaje 3", player: 2, x: 520, y: 160, type: "monster" },
        { id: "char_2_2", name: "P2 Personaje 2", player: 2, x: 630, y: 160, type: "monster" },
        { id: "char_2_1", name: "P2 Personaje 1", player: 2, x: 740, y: 160, type: "monster" },

        // Player 1 (Bottom Half)
        { id: "extra_1", name: "P1 Mazo DON!!", player: 1, x: 50, y: 450, type: "extra" },
        { id: "don_1", name: "P1 Área DON!!", player: 1, x: 50, y: 320, type: "spell" },
        { id: "prize_1_1", name: "P1 Vidas", player: 1, x: 160, y: 450, type: "prize" },
        { id: "leader_1", name: "P1 Líder", player: 1, x: 520, y: 450, type: "active" },
        { id: "field_1", name: "P1 Escenario", player: 1, x: 410, y: 450, type: "field" },
        { id: "deck_1", name: "P1 Mazo", player: 1, x: 990, y: 450, type: "deck" },
        { id: "grave_1", name: "P1 Trash", player: 1, x: 990, y: 320, type: "grave" },
        { id: "char_1_1", name: "P1 Personaje 1", player: 1, x: 300, y: 320, type: "monster" },
        { id: "char_1_2", name: "P1 Personaje 2", player: 1, x: 410, y: 320, type: "monster" },
        { id: "char_1_3", name: "P1 Personaje 3", player: 1, x: 520, y: 320, type: "monster" },
        { id: "char_1_4", name: "P1 Personaje 4", player: 1, x: 630, y: 320, type: "monster" },
        { id: "char_1_5", name: "P1 Personaje 5", player: 1, x: 740, y: 320, type: "monster" }
    ],
    digimon: [
        // Player 2 (Top Half, Mirrored)
        { id: "extra_2", name: "P2 Digi-Egg", player: 2, x: 50, y: 30, type: "extra" },
        { id: "hatch_2", name: "P2 Crianza", player: 2, x: 50, y: 160, type: "bench" },
        { id: "prize_2_1", name: "P2 Seguridad", player: 2, x: 160, y: 30, type: "prize" },
        { id: "battle_2_5", name: "P2 Área Batalla 5", player: 2, x: 300, y: 160, type: "monster" },
        { id: "battle_2_4", name: "P2 Área Batalla 4", player: 2, x: 410, y: 160, type: "monster" },
        { id: "battle_2_3", name: "P2 Área Batalla 3", player: 2, x: 520, y: 160, type: "monster" },
        { id: "battle_2_2", name: "P2 Área Batalla 2", player: 2, x: 630, y: 160, type: "monster" },
        { id: "battle_2_1", name: "P2 Área Batalla 1", player: 2, x: 740, y: 160, type: "monster" },
        { id: "option_2_5", name: "P2 Opciones 5", player: 2, x: 300, y: 30, type: "spell" },
        { id: "option_2_4", name: "P2 Opciones 4", player: 2, x: 410, y: 30, type: "spell" },
        { id: "option_2_3", name: "P2 Opciones 3", player: 2, x: 520, y: 30, type: "spell" },
        { id: "option_2_2", name: "P2 Opciones 2", player: 2, x: 630, y: 30, type: "spell" },
        { id: "option_2_1", name: "P2 Opciones 1", player: 2, x: 740, y: 30, type: "spell" },
        { id: "deck_2", name: "P2 Mazo", player: 2, x: 990, y: 30, type: "deck" },
        { id: "grave_2", name: "P2 Trash", player: 2, x: 990, y: 160, type: "grave" },

        // Player 1 (Bottom Half)
        { id: "extra_1", name: "P1 Digi-Egg", player: 1, x: 50, y: 450, type: "extra" },
        { id: "hatch_1", name: "P1 Crianza", player: 1, x: 50, y: 320, type: "bench" },
        { id: "prize_1_1", name: "P1 Seguridad", player: 1, x: 160, y: 450, type: "prize" },
        { id: "battle_1_1", name: "P1 Área Batalla 1", player: 1, x: 300, y: 320, type: "monster" },
        { id: "battle_1_2", name: "P1 Área Batalla 2", player: 1, x: 410, y: 320, type: "monster" },
        { id: "battle_1_3", name: "P1 Área Batalla 3", player: 1, x: 520, y: 320, type: "monster" },
        { id: "battle_1_4", name: "P1 Área Batalla 4", player: 1, x: 630, y: 320, type: "monster" },
        { id: "battle_1_5", name: "P1 Área Batalla 5", player: 1, x: 740, y: 320, type: "monster" },
        { id: "option_1_1", name: "P1 Opciones 1", player: 1, x: 300, y: 450, type: "spell" },
        { id: "option_1_2", name: "P1 Opciones 2", player: 1, x: 410, y: 450, type: "spell" },
        { id: "option_1_3", name: "P1 Opciones 3", player: 1, x: 520, y: 450, type: "spell" },
        { id: "option_1_4", name: "P1 Opciones 4", player: 1, x: 630, y: 450, type: "spell" },
        { id: "option_1_5", name: "P1 Opciones 5", player: 1, x: 740, y: 450, type: "spell" },
        { id: "deck_1", name: "P1 Mazo", player: 1, x: 990, y: 450, type: "deck" },
        { id: "grave_1", name: "P1 Trash", player: 1, x: 990, y: 320, type: "grave" }
    ],
    naruto: [
        // Player 2 (Top Half, Mirrored)
        { id: "deck_2", name: "P2 Mazo", player: 2, x: 50, y: 30, type: "deck" },
        { id: "grave_2", name: "P2 Cementerio", player: 2, x: 50, y: 160, type: "grave" },
        { id: "banished_2", name: "P2 Exilio", player: 2, x: 160, y: 160, type: "banished" },
        { id: "ninja_2_5", name: "P2 Ninja 5", player: 2, x: 300, y: 160, type: "monster" },
        { id: "ninja_2_4", name: "P2 Ninja 4", player: 2, x: 410, y: 160, type: "monster" },
        { id: "ninja_2_3", name: "P2 Ninja 3", player: 2, x: 520, y: 160, type: "monster" },
        { id: "ninja_2_2", name: "P2 Ninja 2", player: 2, x: 630, y: 160, type: "monster" },
        { id: "ninja_2_1", name: "P2 Ninja 1", player: 2, x: 740, y: 160, type: "monster" },
        { id: "chakra_2_5", name: "P2 Chakra/Soporte 5", player: 2, x: 300, y: 30, type: "spell" },
        { id: "chakra_2_4", name: "P2 Chakra/Soporte 4", player: 2, x: 410, y: 30, type: "spell" },
        { id: "chakra_2_3", name: "P2 Chakra/Soporte 3", player: 2, x: 520, y: 30, type: "spell" },
        { id: "chakra_2_2", name: "P2 Chakra/Soporte 2", player: 2, x: 630, y: 30, type: "spell" },
        { id: "chakra_2_1", name: "P2 Chakra/Soporte 1", player: 2, x: 740, y: 30, type: "spell" },
        { id: "active_2", name: "P2 Aldea/Líder", player: 2, x: 990, y: 160, type: "active" },
        { id: "extra_2", name: "P2 Mazo Extra", player: 2, x: 990, y: 30, type: "extra" },

        // Player 1 (Bottom Half)
        { id: "extra_1", name: "P1 Mazo Extra", player: 1, x: 50, y: 450, type: "extra" },
        { id: "active_1", name: "P1 Aldea/Líder", player: 1, x: 50, y: 320, type: "active" },
        { id: "banished_1", name: "P1 Exilio", player: 1, x: 880, y: 320, type: "banished" },
        { id: "ninja_1_1", name: "P1 Ninja 1", player: 1, x: 300, y: 320, type: "monster" },
        { id: "ninja_1_2", name: "P1 Ninja 2", player: 1, x: 410, y: 320, type: "monster" },
        { id: "ninja_1_3", name: "P1 Ninja 3", player: 1, x: 520, y: 320, type: "monster" },
        { id: "ninja_1_4", name: "P1 Ninja 4", player: 1, x: 630, y: 320, type: "monster" },
        { id: "ninja_1_5", name: "P1 Ninja 5", player: 1, x: 740, y: 320, type: "monster" },
        { id: "chakra_1_1", name: "P1 Chakra/Soporte 1", player: 1, x: 300, y: 450, type: "spell" },
        { id: "chakra_1_2", name: "P1 Chakra/Soporte 2", player: 1, x: 410, y: 450, type: "spell" },
        { id: "chakra_1_3", name: "P1 Chakra/Soporte 3", player: 1, x: 520, y: 450, type: "spell" },
        { id: "chakra_1_4", name: "P1 Chakra/Soporte 4", player: 1, x: 630, y: 450, type: "spell" },
        { id: "chakra_1_5", name: "P1 Chakra/Soporte 5", player: 1, x: 740, y: 450, type: "spell" },
        { id: "grave_1", name: "P1 Cementerio", player: 1, x: 990, y: 320, type: "grave" },
        { id: "deck_1", name: "P1 Mazo", player: 1, x: 990, y: 450, type: "deck" }
    ],
    magic_commander: [
        // Player 2 (Top Half, Mirrored)
        { id: "deck_2", name: "P2 Biblioteca", player: 2, x: 50, y: 30, type: "deck" },
        { id: "grave_2", name: "P2 Cementerio", player: 2, x: 50, y: 160, type: "grave" },
        { id: "banished_2", name: "P2 Exilio", player: 2, x: 160, y: 160, type: "banished" },
        { id: "creature_2_5", name: "P2 Criatura 5", player: 2, x: 300, y: 160, type: "monster" },
        { id: "creature_2_4", name: "P2 Criatura 4", player: 2, x: 410, y: 160, type: "monster" },
        { id: "creature_2_3", name: "P2 Criatura 3", player: 2, x: 520, y: 160, type: "monster" },
        { id: "creature_2_2", name: "P2 Criatura 2", player: 2, x: 630, y: 160, type: "monster" },
        { id: "creature_2_1", name: "P2 Criatura 1", player: 2, x: 740, y: 160, type: "monster" },
        { id: "land_2_5", name: "P2 Tierras/Permanentes 5", player: 2, x: 300, y: 30, type: "spell" },
        { id: "land_2_4", name: "P2 Tierras/Permanentes 4", player: 2, x: 410, y: 30, type: "spell" },
        { id: "land_2_3", name: "P2 Tierras/Permanentes 3", player: 2, x: 520, y: 30, type: "spell" },
        { id: "land_2_2", name: "P2 Tierras/Permanentes 2", player: 2, x: 630, y: 30, type: "spell" },
        { id: "land_2_1", name: "P2 Tierras/Permanentes 1", player: 2, x: 740, y: 30, type: "spell" },
        { id: "active_2", name: "P2 Permanentes", player: 2, x: 990, y: 160, type: "active" },
        { id: "extra_2", name: "P2 Comandante", player: 2, x: 990, y: 30, type: "extra" },

        // Player 1 (Bottom Half)
        { id: "extra_1", name: "P1 Comandante", player: 1, x: 50, y: 450, type: "extra" },
        { id: "active_1", name: "P1 Permanentes", player: 1, x: 50, y: 320, type: "active" },
        { id: "banished_1", name: "P1 Exilio", player: 1, x: 880, y: 320, type: "banished" },
        { id: "creature_1_1", name: "P1 Criatura 1", player: 1, x: 300, y: 320, type: "monster" },
        { id: "creature_1_2", name: "P1 Criatura 2", player: 1, x: 410, y: 320, type: "monster" },
        { id: "creature_1_3", name: "P1 Criatura 3", player: 1, x: 520, y: 320, type: "monster" },
        { id: "creature_1_4", name: "P1 Criatura 4", player: 1, x: 630, y: 320, type: "monster" },
        { id: "creature_1_5", name: "P1 Criatura 5", player: 1, x: 740, y: 320, type: "monster" },
        { id: "land_1_1", name: "P1 Tierras/Permanentes 1", player: 1, x: 300, y: 450, type: "spell" },
        { id: "land_1_2", name: "P1 Tierras/Permanentes 2", player: 1, x: 410, y: 450, type: "spell" },
        { id: "land_1_3", name: "P1 Tierras/Permanentes 3", player: 1, x: 520, y: 450, type: "spell" },
        { id: "land_1_4", name: "P1 Tierras/Permanentes 4", player: 1, x: 630, y: 450, type: "spell" },
        { id: "land_1_5", name: "P1 Tierras/Permanentes 5", player: 1, x: 740, y: 450, type: "spell" },
        { id: "grave_1", name: "P1 Cementerio", player: 1, x: 990, y: 320, type: "grave" },
        { id: "deck_1", name: "P1 Biblioteca", player: 1, x: 990, y: 450, type: "deck" }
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
    $(document).on('click', '#btn-toggle-accessories', function(e) {
        e.preventDefault();
        $('#accessories-collapsible-panel').slideToggle(200);
    });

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
    if (state.layout === "pokemon") {
        $("body").addClass("layout-pokemon").removeClass("layout-yugioh");
        document.body.style.setProperty('--card-back-url', "url('/img/pokeBocaAbajo.jpg')");
    } else if (isYGOLayout(state.layout)) {
        $("body").addClass("layout-yugioh").removeClass("layout-pokemon");
        document.body.style.setProperty('--card-back-url', "url('/img/bocabajo.jpg')");
    } else {
        $("body").removeClass("layout-yugioh").removeClass("layout-pokemon");
        document.body.style.setProperty('--card-back-url', "url('/img/bocabajo.jpg')");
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
                state.deckSleeves[playerKey] = deckMeta.sleeves ? await offlineSafeAccessory(deckMeta.sleeves, 400) : null;
                state.deckMats[playerKey] = deckMeta.mats ? await offlineSafeAccessory(deckMeta.mats, 1200, { eco: true }) : null;
                state.deckCoins[playerKey] = deckMeta.coin ? await offlineSafeAccessory(deckMeta.coin, 300) : null;
                state.deckDice[playerKey] = deckMeta.dice ? await offlineSafeAccessory(deckMeta.dice, 300) : null;
                state.deckCounters[playerKey] = deckMeta.counters
                    ? (window.OFFLINE_MODE ? await offlineSafeAccessory(deckMeta.counters, 200) : deckMeta.counters)
                    : null;
                state.deckCalculators[playerKey] = deckMeta.calculator || null;
                state.deckTokens[playerKey] = deckMeta.token || null;

                // Apply player1's custom mat to the playmat background
                if (playerKey === 'player1' && state.deckMats[playerKey]) {
                    $("#playmat").css({
                        "background-image": `url('${state.deckMats[playerKey]}')`,
                        "background-size": "cover",
                        "background-position": "center"
                    });
                }

                // Update coin, dice and counter display in mobile tools panel if player matches currentRole
                const myRole = (typeof currentRole !== 'undefined' && currentRole === 'player2') ? 'player2' : 'player1';
                if (playerKey === myRole && state.deckCoins[playerKey]) {
                    updateMobileCoinPanelDesign(state.deckCoins[playerKey]);
                }
                if (playerKey === myRole && state.deckDice[playerKey] && typeof updateMobileDicePanelDesign === 'function') {
                    updateMobileDicePanelDesign(state.deckDice[playerKey]);
                }
                if (playerKey === myRole && state.deckCounters[playerKey]) {
                    updateMobileCounterPanelDesign(state.deckCounters[playerKey]);
                }
            } else {
                state.deckSleeves[playerKey] = null;
                state.deckMats[playerKey] = null;
                state.deckCoins[playerKey] = null;
                state.deckDice[playerKey] = null;
                state.deckCounters[playerKey] = null;
                state.deckCalculators[playerKey] = null;
                state.deckTokens[playerKey] = null;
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
            if (isYGOLayout(state.layout)) {
                targetZone = `extra_${playerSuffix}`; // Extra Deck pile
                isExtra = true;
            } else {
                targetZone = `deck_${playerSuffix}`; // Force Main Deck for non-YGO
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

// Multi-deck setup / Rendering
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

        // Clear counters and custom ATK/DEF if card is not on field
        const isFieldCard = card.zone === "field_free" ||
                            card.zone.startsWith("monster_") ||
                            card.zone.startsWith("spell_") ||
                            card.zone.startsWith("field_") ||
                            card.zone.startsWith("pendulum_") ||
                            card.zone.startsWith("stadium_") ||
                            card.zone.startsWith("extra_monster_") ||
                            card.zone.startsWith("active_") ||
                            card.zone.startsWith("bench_");

        if (!isFieldCard) {
            delete card.customAtkDef;
            card.counters = 0;
            if (card.pokemonDamageCounters) card.pokemonDamageCounters = [];
        }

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

        // Rule 1: Hand cards are always face-up
        if (card.zone.startsWith("hand_")) {
            card.faceDown = false;
            card.attachedTo = null; // attached cards returned to hand get detached
        }

        // Rule 2: In Pokémon, cards in grave or banished are face-up; field cards preserve their faceDown state (e.g. Invocar Set)
        if (state.layout === "pokemon") {
            if (card.zone.startsWith("grave_") || card.zone.startsWith("banished_")) {
                card.faceDown = false;
            }
        }
    });

    // Set of active rendered card element IDs in this frame
    const activeRenderedIds = new Set();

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

        // Find count of cards attached to this parent
        const attachedCards = state.cards.filter(c => c.attachedTo === card.instanceId);
        const attachedCount = attachedCards.length;

        // Sleeve and styling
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

        // Determine target container and positioning
        let targetContainer = null;
        let posX = card.x;
        let posY = card.y;

        if (isHand) {
            targetContainer = card.zone === "hand_1" ? "#hand-p1" : "#hand-p2";
        } else if (isPile) {
            const cardsInThisZone = state.cards.filter(c => c.zone === card.zone);
            cardsInThisZone.sort((a, b) => {
                if (card.zone.startsWith("deck_")) {
                    return a.z - b.z;
                }
                return (a.movedToPileAt || 0) - (b.movedToPileAt || 0);
            });
            const topCard = cardsInThisZone[cardsInThisZone.length - 1];

            if (topCard && topCard.instanceId === card.instanceId) {
                targetContainer = "#field-cards-container";
                const zoneObj = BOARD_LAYOUTS[state.layout].find(z => z.id === card.zone);
                if (zoneObj) {
                    posX = zoneObj.x;
                    posY = zoneObj.y;
                }
            } else {
                return; // Not top card in pile
            }
        } else {
            targetContainer = "#field-cards-container";
            const zoneObj = BOARD_LAYOUTS[state.layout].find(z => z.id === card.zone);
            if (zoneObj) {
                posX = zoneObj.x;
                posY = zoneObj.y;
            }
        }

        if (!targetContainer) return;

        activeRenderedIds.add(card.instanceId);

        // Build overlays HTML strings if needed
        let handActionOverlayHTML = "";
        let fieldActionOverlayHTML = "";
        if (isHand) {
            handActionOverlayHTML = `
                <div class="hand-card-actions">
                    <button class="hand-action-btn btn-summon" data-instance-id="${card.instanceId}">Invocar</button>
                    ${state.layout === 'pokemon' ?
                        `<button class="hand-action-btn btn-pokemon-set" data-instance-id="${card.instanceId}">Invocar Set</button>
                         <button class="hand-action-btn btn-activate" data-instance-id="${card.instanceId}">Activar</button>
                         <button class="hand-action-btn btn-pokemon-field" data-instance-id="${card.instanceId}">Field</button>` :
                        `<button class="hand-action-btn btn-defense" data-instance-id="${card.instanceId}">Invoc. Def.</button>
                         <button class="hand-action-btn btn-set" data-instance-id="${card.instanceId}">Set</button>`
                    }
                    <button class="hand-action-btn btn-attach" data-instance-id="${card.instanceId}">Acoplar</button>
                    <button class="hand-action-btn btn-grave" data-instance-id="${card.instanceId}">Cementerio</button>
                    <button class="hand-action-btn btn-banish" data-instance-id="${card.instanceId}">Remover</button>
                    <button class="hand-action-btn btn-deck" data-instance-id="${card.instanceId}">Deck</button>
                </div>
            `;
        } else if (!isPile) {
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
                    <button class="field-action-btn btn-field-flip" data-instance-id="${card.instanceId}">Voltear</button>
                    <button class="field-action-btn btn-field-tap" data-instance-id="${card.instanceId}">Girar</button>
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

        const attachedBadgeHTML = attachedCount > 0 ? `<div class="card-attached-badge">📎${attachedCount}</div>` : "";
        const counterHTML = card.counters > 0 ? `<div class="card-counter">${card.counters}</div>` : "";

        // DOM reconciliation: update existing card element in-place to eliminate flickering
        const $existing = $(document.getElementById(card.instanceId));
        if ($existing.length > 0 && !$existing.hasClass("attached-card-cascade")) {
            const isDraggingThisCard = typeof dragCard !== "undefined" && dragCard && dragCard[0] === $existing[0];

            if (!isDraggingThisCard) {
                const currentParent = $existing.parent();
                const $targetElem = $(targetContainer);
                if (currentParent[0] !== $targetElem[0]) {
                    $existing.appendTo($targetElem);
                }
            }

            $existing.toggleClass("face-down", !!card.faceDown);
            $existing.toggleClass("tapped", !!card.tapped);
            $existing.toggleClass("reveal-face-down", revealFaceDownClass !== "");

            const $img = $existing.find(".card-img-wrapper img");
            if ($img.length && $img.attr("src") !== card.imageUrl) {
                $img.attr("src", card.imageUrl);
            }

            if (!isDraggingThisCard) {
                const cssObj = {
                    "--tilt": `${card.tiltAngle || 0}deg`
                };
                if (!isHand) {
                    cssObj.left = `${posX}px`;
                    cssObj.top = `${posY}px`;
                    cssObj["z-index"] = card.z;
                } else {
                    cssObj.left = "";
                    cssObj.top = "";
                    cssObj.position = "";
                    cssObj["z-index"] = "";
                }
                if (sleeveUrl) {
                    $existing[0].style.setProperty("--custom-sleeve", `url('${sleeveUrl}')`);
                } else {
                    $existing[0].style.removeProperty("--custom-sleeve");
                }
                $existing.css(cssObj);
            }

            $existing.find(".card-counter").remove();
            if (counterHTML) $existing.append(counterHTML);

            $existing.find(".card-attached-badge").remove();
            if (attachedBadgeHTML) $existing.append(attachedBadgeHTML);

            $existing.find(".hand-card-actions").remove();
            if (handActionOverlayHTML) $existing.append(handActionOverlayHTML);

            $existing.find(".field-card-actions").remove();
            if (fieldActionOverlayHTML) $existing.append(fieldActionOverlayHTML);

        } else {
            if ($existing.hasClass("attached-card-cascade")) {
                $existing.remove();
            }
            const zIndexStyle = isHand ? "" : `z-index: ${card.z};`;
            const cardHTML = `
                <div class="duel-card ${card.faceDown ? 'face-down' : ''} ${revealFaceDownClass} ${card.tapped ? 'tapped' : ''}"
                     id="${card.instanceId}"
                     data-instance-id="${card.instanceId}"
                     style="--tilt: ${card.tiltAngle || 0}deg; ${sleeveStyle} ${zIndexStyle}">
                    <div class="card-img-wrapper">
                        <img src="${card.imageUrl}" alt="${card.name}">
                    </div>
                    ${counterHTML}
                    ${attachedBadgeHTML}
                    ${handActionOverlayHTML}
                    ${fieldActionOverlayHTML}
                </div>
            `;
            $(targetContainer).append(cardHTML);

            if (!isHand) {
                $(`#${card.instanceId}`).css({
                    left: `${posX}px`,
                    top: `${posY}px`
                });
            }
        }

        // RENDER ATTACHED CARDS UNDER THIS PARENT CARD AS A SLIGHT CASCADE
        if (!isHand && !isPile) {
            const attachedCards = state.cards.filter(c => c.attachedTo === card.instanceId);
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

            // SÓLO MOSTRAR HASTA LA TERCERA CARTA EN LA PILA (1 carta principal + máximo 2 acopladas visibles)
            // Las demás quedan ocultas en el tablero y accesibles al dar click a la carta / modal de acopladas
            const visibleAttachedCards = attachedCards.slice(0, 2);

            // Ajuste de perspectiva: en tablero rotado (perspectiva de Jugador 2), las cartas acopladas
            // deben orientarse hacia abajo (hacia el jugador 2) y no invertirse hacia arriba tipo espejo.
            const isRotated = !!window.isBoardRotated || $("body").hasClass("rotated-board");
            const cascadeDirection = isRotated ? -1 : 1;

            visibleAttachedCards.forEach((childCard, idx) => {
                const stepOffset = 14 * (idx + 1) * cascadeDirection;
                const childZ = card.z - 14 * (idx + 1);

                activeRenderedIds.add(childCard.instanceId);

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

                const childX = posX + stepOffset;
                const childY = posY + stepOffset;

                const $childElem = $(document.getElementById(childCard.instanceId));
                if ($childElem.length > 0 && $childElem.hasClass("attached-card-cascade")) {
                    $childElem.toggleClass("face-down", !!childCard.faceDown);
                    $childElem.toggleClass("tapped", !!childCard.tapped);
                    $childElem.toggleClass("reveal-face-down", childRevealClass !== "");
                    $childElem.attr("data-parent-id", card.instanceId);

                    const $img = $childElem.find(".card-img-wrapper img");
                    if ($img.length && $img.attr("src") !== childCard.imageUrl) {
                        $img.attr("src", childCard.imageUrl);
                    }

                    $childElem.css({
                        left: `${childX}px`,
                        top: `${childY}px`,
                        "z-index": childZ,
                        "--tilt": `${childCard.tiltAngle || 0}deg`
                    });
                } else {
                    if ($childElem.length > 0) $childElem.remove();

                    const childCardHTML = `
                        <div class="duel-card attached-card-cascade ${childCard.faceDown ? 'face-down' : ''} ${childRevealClass} ${childCard.tapped ? 'tapped' : ''}"
                             id="${childCard.instanceId}"
                             data-instance-id="${childCard.instanceId}"
                             data-parent-id="${card.instanceId}"
                             style="left: ${childX}px; top: ${childY}px; z-index: ${childZ}; --tilt: ${childCard.tiltAngle || 0}deg; ${childSleeveStyle}">
                            <div class="card-img-wrapper">
                                <img src="${childCard.imageUrl}" alt="${childCard.name}">
                            </div>
                        </div>
                    `;
                    $("#field-cards-container").append(childCardHTML);
                }
            });
        }
    });

    // Remove any orphan card elements from DOM that are no longer active
    $(".duel-card").each(function() {
        const id = this.id;
        if (id && !activeRenderedIds.has(id)) {
            if (typeof dragCard === "undefined" || !dragCard || dragCard[0] !== this) {
                $(this).remove();
            }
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
        } else if ($(this).hasClass("btn-defense")) {
            startGraphicalTargeting(cardObj, "defense");
        } else if ($(this).hasClass("btn-set")) {
            startGraphicalTargeting(cardObj, "set");
        } else if ($(this).hasClass("btn-attach")) {
            // Start Attachment Targeting mode
            startAttachmentTargeting(cardObj);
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
            } else {
                // Return to original owner's Hand
                cardObj.zone = `hand_${originalOwnerSuffix}`;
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
            cardObj.attachedTo = null; // detach on banish
            renderAllCards();
        }
    });

    // Click / Contextmenu on attached card cascade to open the Attached Cards Modal
    $(".attached-card-cascade").off("click contextmenu mousedown").on("click contextmenu mousedown", function(e) {
        e.preventDefault();
        e.stopPropagation();
        const parentId = $(this).data("parent-id");
        openAttachedCardsModal(parentId);
    });

    cards.off('mousedown touchstart').on('mousedown touchstart', function(e) {
        // If clicking on any quick-action button, menu, or counter container, do NOT drag or intercept!
        if ($(e.target).closest('.hand-card-actions, .field-card-actions, .field-action-btn, .hand-action-btn, .card-counter-container').length) {
            return;
        }

        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (!cardObj) return;

        // In multiplayer mode, block dragging and unauthorized interaction on opponent cards
        if (state.mode === "multiplayer") {
            const myRole = window.currentRole || (typeof currentRole !== "undefined" ? currentRole : "player1");
            const effectiveController = cardObj.controller || cardObj.owner || (cardObj.zone && cardObj.zone.endsWith('_1') ? 'player1' : (cardObj.zone && cardObj.zone.endsWith('_2') ? 'player2' : null));
            const isRivalCard = effectiveController && effectiveController !== myRole;

            if (isRivalCard) {
                if (typeof window.activeAttackSourceCard !== "undefined" && window.activeAttackSourceCard) {
                    return;
                }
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

        // Prevent dragging attached cards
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

        dragCard = $(this);
        dragCard.addClass("dragging").removeClass("snapping");

        // Bring to front physically on screen
        const maxZ = state.cards.length > 0 ? Math.max(...state.cards.map(c => c.z)) : 10;
        cardObj.z = maxZ + 1;
        dragCard.css("z-index", cardObj.z);

        const pos = getEventCoords(e);
        const cardOffset = $(this).offset();
        const matOffset = $("#playmat").offset();
        const rect = $("#playmat")[0].getBoundingClientRect();
        const scale = rect.width / $("#playmat")[0].offsetWidth || 1;

        // Physical position of the card inside the playmat coordinates (unscaled)
        const elemLeft = parseFloat($(this).css("left")) || ((cardOffset.left - matOffset.left) / scale);
        const elemTop = parseFloat($(this).css("top")) || ((cardOffset.top - matOffset.top) / scale);

        // Calculate offset in internal coordinates relative to mouse/touch position
        if (window.isBoardRotated) {
            dragOffset.x = (matOffset.left + rect.width - pos.x) / scale - elemLeft;
            dragOffset.y = (matOffset.top + rect.height - pos.y) / scale - elemTop;
        } else {
            dragOffset.x = (pos.x - matOffset.left) / scale - elemLeft;
            dragOffset.y = (pos.y - matOffset.top) / scale - elemTop;
        }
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

// Global window event listeners for active drag tracking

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

    // Check main tray rect
    const trayEl = tray[0];
    const rect = trayEl.getBoundingClientRect();
    if (coords.x >= rect.left - bufferX && coords.x <= rect.right + bufferX &&
        coords.y >= rect.top - bufferY && coords.y <= rect.bottom + bufferY) {
        return true;
    }

    // Check hand container inside tray
    const container = tray.find(".hand-cards-container");
    if (container.length) {
        const cRect = container[0].getBoundingClientRect();
        if (coords.x >= cRect.left - bufferX && coords.x <= cRect.right + bufferX &&
            coords.y >= cRect.top - bufferY && coords.y <= cRect.bottom + bufferY) {
            return true;
        }
    }

    // Check wrapper inside tray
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

// Resolve which hand (1 or 2) a released card should snap into, based on the
// pointer position. Returns 0 when the drop is not over a hand.
// The mobile layout floats the hands on top of the board, so the old tray-rect
// detection (plus a 30px buffer) flagged most of the board as "hand" and lifted
// cards the user meant to drop on the board. A card now snaps to a hand only
// when the pointer is released beyond the board edge (below -> Player 1, above
// -> Player 2) or over the visible hand cards. A board zone under the pointer
// wins over the hand, so cards dropped on the board stay on the board.
function resolveHandDropTarget(endPos, overBoardZone) {
    const playmatEl = $("#playmat")[0];
    if (playmatEl) {
        const pRect = playmatEl.getBoundingClientRect();
        if (endPos.y > pRect.bottom) return 1;
        if (endPos.y < pRect.top) return 2;
    }

    if (overBoardZone) return 0;

    const hands = [["#hand-p1", 1], ["#hand-p2", 2]];
    for (let h = 0; h < hands.length; h++) {
        const cards = document.querySelectorAll(hands[h][0] + " .duel-card");
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (let i = 0; i < cards.length; i++) {
            const r = cards[i].getBoundingClientRect();
            if (!r.width || !r.height) continue;
            minX = Math.min(minX, r.left);
            minY = Math.min(minY, r.top);
            maxX = Math.max(maxX, r.right);
            maxY = Math.max(maxY, r.bottom);
        }
        if (minX === Infinity) continue;
        if (endPos.x >= minX && endPos.x <= maxX && endPos.y >= minY && endPos.y <= maxY) {
            return hands[h][1];
        }
    }
    return 0;
}

// Helper to render card image and description in preview
function renderCardEffectInPreview(card) {
    $("#detail-card-img").attr("src", card.imageUrl);
    $("#detail-card-name").text(card.name);
    let descText = card.desc || card.description || card.effect || card.text || "";
    if (!descText && card.name) {
        $("#detail-card-desc").text("Cargando efecto...");

        if (state.layout === "pokemon") {
            // Pokémon card effect search using TCGdex (Spanish/English) & Pokemon TCG API
            const fetchPokemonDesc = async () => {
                try {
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
                                    if ($("#detail-card-name").text() === card.name) {
                                        $("#detail-card-desc").text(fullDesc);
                                    }
                                    return;
                                }
                            }
                        }
                    }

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
                                if ($("#detail-card-name").text() === card.name) {
                                    $("#detail-card-desc").text(fullDesc);
                                }
                                return;
                            }
                        }
                    }

                    $("#detail-card-desc").text("Efecto no disponible.");
                } catch(e) {
                    $("#detail-card-desc").text("Efecto no disponible.");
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
                            if ($("#detail-card-name").text() === card.name) {
                                $("#detail-card-desc").text(matched.desc);
                            }
                        } else {
                            $("#detail-card-desc").text("Efecto no disponible.");
                        }
                    } else {
                        $("#detail-card-desc").text("Efecto no disponible.");
                    }
                })
                .catch(() => {
                    $("#detail-card-desc").text("Efecto no disponible.");
                });
        }
    } else {
        $("#detail-card-desc").text(descText || "Sin efecto/descripción.");
    }
}

// Side info detailed previewer
// SECURE ANTI-CHEAT preview system: masks details of face-down cards and deck piles
function updatePreview(card) {
    if (card.zone && card.zone.startsWith("prize_") && card.faceDown) {
        const defaultBack = (state.layout === "pokemon") ? "img/pokeBocaAbajo.jpg" : "img/bocabajo.jpg";
        const backImg = (card.owner && state.deckSleeves && state.deckSleeves[card.owner]) ? state.deckSleeves[card.owner] : defaultBack;
        $("#detail-card-img").attr("src", backImg);
        $("#detail-card-name").text("Carta Boca Abajo");
        $("#detail-card-desc").text("Detalles ocultos para evitar trampas.");
        return;
    }

    // Face-up Pendulum cards in the Extra Deck can be previewed by anyone
    const isExtraFaceUp = (card.zone.startsWith("extra_") && !card.zone.startsWith("extra_monster") && card.faceDown === false);
    const isPile = (card.zone.startsWith("deck_") || (card.zone.startsWith("extra_") && !card.zone.startsWith("extra_monster")) || card.zone.startsWith("prize_")) && !isExtraFaceUp;
    let isFaceDown = card.faceDown && !card.zone.startsWith("hand_");

    // Seteadas de mi lado (player1) en el campo se pueden ver en el preview
    if (isFaceDown && card.owner === "player1" && !isPile) {
        isFaceDown = false;
    }

    if (isPile || isFaceDown) {
        const defaultBack = (state.layout === "pokemon") ? "img/pokeBocaAbajo.jpg" : "img/bocabajo.jpg";
        const backImg = (card.owner && state.deckSleeves && state.deckSleeves[card.owner]) ? state.deckSleeves[card.owner] : defaultBack;
        $("#detail-card-img").attr("src", backImg);
        $("#detail-card-name").text("Carta Boca Abajo");
        $("#detail-card-desc").text("Detalles ocultos para evitar trampas.");
    } else {
        renderCardEffectInPreview(card);
    }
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

    // Reorder DOM elements inside the hand container to match the shuffled order
    const handContainerSelector = playerKey === "player1" ? "#hand-p1" : "#hand-p2";
    const $container = $(handContainerSelector);
    if ($container.length) {
        handCards.forEach(card => {
            const el = document.getElementById(card.instanceId);
            if (el && el.parentNode === $container[0]) {
                $container[0].appendChild(el);
            }
        });
    }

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
    const myRole = window.currentRole || (typeof currentRole !== "undefined" ? currentRole : "player1");
    // In multiplayer 2-player mode, players CANNOT open or inspect rival Extra Deck
    if (state.mode === "multiplayer" && playerKey !== myRole) {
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
        const isOwner = (playerKey === (typeof currentRole !== "undefined" ? currentRole : "player1"));
        extraCards.forEach(card => {
            // Anti-cheat: mask image if the card is face-down and viewer is NOT the owner of the Extra Deck (always bypass in Practice Mode so both players' Extra Decks are fully visible face-up in the list modal)
            const showBack = (card.faceDown !== false) && !isOwner && (state.mode !== "practice");
            const defaultBack = (state.layout === "pokemon") ? "img/pokeBocaAbajo.jpg" : "img/bocabajo.jpg";
            const backImg = (card.owner && state.deckSleeves && state.deckSleeves[card.owner]) ? state.deckSleeves[card.owner] : defaultBack;
            const imgSrc = showBack ? backImg : card.imageUrl;

            const cardHTML = `
                <div class="extra-deck-card-container" data-instance-id="${card.instanceId}">
                    <img src="${imgSrc}" alt="${card.name}">
                    <div class="extra-deck-card-hover-overlay" style="flex-direction: column; gap: 6px;">
                        <button class="extra-card-action-btn btn-extra-summon" data-instance-id="${card.instanceId}">Invocar</button>
                        <button class="extra-card-action-btn btn-extra-defense" data-instance-id="${card.instanceId}">Invocar en defensa</button>
                        <button class="extra-card-action-btn btn-extra-xyz" data-instance-id="${card.instanceId}" style="background: #ffd32d; color: black; box-shadow: 0 4px 10px rgba(255, 211, 45, 0.5);">XYZ</button>
                        <button class="extra-card-action-btn btn-extra-zoom" data-instance-id="${card.instanceId}">Ver carta</button>
                    </div>
                </div>
            `;
            $("#extra-cards-grid").append(cardHTML);
        });
    }

    $("#extra-overlay").fadeIn(200).css("display", "flex");

    // Click Invocar button to start targeting mode on the field (Delegated for loop cloning support)
    $("#extra-cards-grid").off("click").on("click", ".btn-extra-summon", function(e) {
        e.preventDefault();
        e.stopPropagation();
        const container = $(this).closest(".extra-deck-card-container");
        if (!container.hasClass("active-menu")) {
            $(".pile-card-container, .extra-deck-card-container, .search-card-item").removeClass("active-menu");
            container.addClass("active-menu");
            return;
        }
        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (cardObj) {
            $("#extra-overlay").fadeOut(200);
            startGraphicalTargeting(cardObj, "summon");
        }
    });

    // Click Invocar en defensa button to start defense targeting mode
    $("#extra-cards-grid").on("click", ".btn-extra-defense", function(e) {
        e.preventDefault();
        e.stopPropagation();
        const container = $(this).closest(".extra-deck-card-container");
        if (!container.hasClass("active-menu")) {
            $(".pile-card-container, .extra-deck-card-container, .search-card-item").removeClass("active-menu");
            container.addClass("active-menu");
            return;
        }
        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (cardObj) {
            $("#extra-overlay").fadeOut(200);
            startGraphicalTargeting(cardObj, "defense");
        }
    });

    // Click zoom button to view card details (Delegated for loop cloning support)
    $("#extra-cards-grid").on("click", ".btn-extra-zoom", function(e) {
        e.preventDefault();
        e.stopPropagation();
        const container = $(this).closest(".extra-deck-card-container");
        if (!container.hasClass("active-menu")) {
            $(".pile-card-container, .extra-deck-card-container, .search-card-item").removeClass("active-menu");
            container.addClass("active-menu");
            return;
        }
        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (cardObj) {
            const zoomUrl = window.getCardZoomImage(cardObj);
            window.showCustomCardZoom(zoomUrl, cardObj);
        }
    });

    // Click XYZ button to start XYZ targeting mode on the field (Delegated for loop cloning support)
    $("#extra-cards-grid").on("click", ".btn-extra-xyz", function(e) {
        e.preventDefault();
        e.stopPropagation();
        const container = $(this).closest(".extra-deck-card-container");
        if (!container.hasClass("active-menu")) {
            $(".pile-card-container, .extra-deck-card-container, .search-card-item").removeClass("active-menu");
            container.addClass("active-menu");
            return;
        }
        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (cardObj) {
            $("#extra-overlay").fadeOut(200);
            startXYZTargeting(cardObj);
        }
    });
}

// Graphical zone selection mechanics
function startGraphicalTargeting(cardObj, actionType) {
    targetingCard = cardObj;
    targetActionType = actionType;

    // Display the guidance overlay
    if (actionType !== "set") {
        $("#zone-picker-overlay").fadeIn(200).css("display", "flex");
    }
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

            const isMonsterZone = (zoneObj && zoneObj.type === "monster") || (zoneId && (zoneId.startsWith("monster_") || zoneId.startsWith("extra_monster_") || zoneId.startsWith("char_") || zoneId.startsWith("ninja_") || zoneId.startsWith("creature_") || zoneId.startsWith("battle_")));

            if (isYGOLayout(state.layout)) {
                // Symmetrical placement rules for Yu-Gi-Oh!
                if (targetActionType === "set") {
                    targetingCard.faceDown = true;
                    targetingCard.tapped = isMonsterZone ? true : false; // Monster set is rotated/horizontal, Spell/Trap set is upright
                } else if (targetActionType === "defense") {
                    targetingCard.faceDown = false;
                    targetingCard.tapped = true; // Defense mode is rotated/horizontal, face-up
                } else {
                    targetingCard.faceDown = false;
                    targetingCard.tapped = false; // Summon mode is upright, face-up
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

            if (targetActionType !== "set") {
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

    // Bind temporary click event exclusively to visible field parent cards
    setTimeout(() => {
        // Prevent clicking any card that is currently attached
        $(".duel-card").not(".attached-card-cascade").off("click.xyz").on("click.xyz", function(e) {
            e.preventDefault();
            e.stopPropagation();

            const targetInstId = $(this).data("instance-id");
            const parentCardObj = state.cards.find(c => c.instanceId === targetInstId);

            if (parentCardObj && xyzCard) {
                // Bring xyzCard to front so it is visually on top of everything
                const maxZ = state.cards.length > 0 ? Math.max(...state.cards.map(c => c.z)) : 10;
                xyzCard.z = maxZ + 1;

                // target/parentCardObj becomes attached to the new xyzCard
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
            }

            stopXYZTargeting();
        });
    }, 100);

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
                            <button class="pile-card-action-btn btn-attached-extra" data-instance-id="${card.instanceId}">Extra Deck</button>
                            <button class="pile-card-action-btn btn-attached-pendulum" data-instance-id="${card.instanceId}">Péndulo</button>
                            <button class="pile-card-action-btn btn-attached-zoom" data-instance-id="${card.instanceId}">Ver carta</button>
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

        const container = $(this).closest(".pile-card-container, .extra-deck-card-container, .search-card-item");
        if (!container.hasClass("active-menu")) {
            $(".pile-card-container, .extra-deck-card-container, .search-card-item").removeClass("active-menu");
            container.addClass("active-menu");
            return;
        }

        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (!cardObj) return;

        const playerSuffix = cardObj.owner === "player1" ? 1 : 2;

        if ($(this).hasClass("btn-attached-zoom")) {
            const zoomUrl = window.getCardZoomImage(cardObj);
            window.showCustomCardZoom(zoomUrl, cardObj);
            return;
        }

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
        } else if ($(this).hasClass("btn-attached-extra")) {
            cardObj.zone = `extra_${playerSuffix}`;
            cardObj.faceDown = true;
            cardObj.tapped = false;
            if (typeof sendGameAction === "function") {
                sendGameAction(`Desacopló y envió al Extra Deck: 📁 ${cardObj.name}`);
            }
        } else if ($(this).hasClass("btn-attached-pendulum")) {
            cardObj.zone = `extra_${playerSuffix}`;
            cardObj.faceDown = false;
            cardObj.tapped = false;
            if (typeof sendGameAction === "function") {
                sendGameAction(`Desacopló y envió al Extra Deck (Péndulo Boca Arriba): 🌟 ${cardObj.name}`);
            }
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
                            <button class="pile-card-action-btn btn-search-defense" data-instance-id="${card.instanceId}">Invocar en defensa</button>
                            <button class="pile-card-action-btn btn-search-set" data-instance-id="${card.instanceId}">Set</button>
                                    <button class="pile-card-action-btn btn-search-attach" data-instance-id="${card.instanceId}">Acoplar</button>
                            <button class="pile-card-action-btn btn-search-grave" data-instance-id="${card.instanceId}">Grave</button>
                            <button class="pile-card-action-btn btn-search-banish" data-instance-id="${card.instanceId}">Remover</button>
                            <button class="pile-card-action-btn btn-search-extra" data-instance-id="${card.instanceId}">Extra Deck</button>
                            <button class="pile-card-action-btn btn-search-pendulum" data-instance-id="${card.instanceId}">Péndulo</button>
                            <button class="pile-card-action-btn btn-search-zoom" data-instance-id="${card.instanceId}">Ver carta</button>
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

        const container = $(this).closest(".pile-card-container, .extra-deck-card-container, .search-card-item");
        if (!container.hasClass("active-menu")) {
            $(".pile-card-container, .extra-deck-card-container, .search-card-item").removeClass("active-menu");
            container.addClass("active-menu");
            return;
        }

        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (!cardObj) return;

        const pSuffix = cardObj.owner === "player1" ? 1 : 2;

        if ($(this).hasClass("btn-search-zoom")) {
            const zoomUrl = window.getCardZoomImage(cardObj);
            window.showCustomCardZoom(zoomUrl, cardObj);
            return;
        }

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
        } else if ($(this).hasClass("btn-search-defense")) {
            $("#search-overlay").fadeOut(200);
            startGraphicalTargeting(cardObj, "defense");
        } else if ($(this).hasClass("btn-search-set")) {
            $("#search-overlay").fadeOut(200);
            startGraphicalTargeting(cardObj, "set");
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
        } else if ($(this).hasClass("btn-search-extra")) {
            cardObj.zone = `extra_${pSuffix}`;
            cardObj.faceDown = true;
            cardObj.tapped = false;
            renderAllCards();
            openSearchModal(playerKey); // refresh
            if (typeof sendGameAction === "function") {
                sendGameAction(`Buscó y envió al Extra Deck: 📁 ${cardObj.name}`);
            }
        } else if ($(this).hasClass("btn-search-pendulum")) {
            cardObj.zone = `extra_${pSuffix}`;
            cardObj.faceDown = false;
            cardObj.tapped = false;
            renderAllCards();
            openSearchModal(playerKey); // refresh
            if (typeof sendGameAction === "function") {
                sendGameAction(`Buscó y envió al Extra Deck (Péndulo Boca Arriba): 🌟 ${cardObj.name}`);
            }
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
        if (isYGOLayout(state.layout)) {
            title = "Cementerio";
        } else {
            title = "Descarte / Trash";
        }
    } else {
        if (isYGOLayout(state.layout)) {
            title = "Desterrado";
        } else if (state.layout === "pokemon") {
            title = "Mano de Premios / Removido";
        } else {
            title = "Exilio / Desterrado";
        }
    }

    $("#pile-modal-title").text(`${title} (${playerKey === "player1" ? "P1" : "P2"})`);
    $("#pile-cards-grid").empty();

    const myRole = window.currentRole || (typeof currentRole !== "undefined" ? currentRole : "player1");
    const isRivalPile = (state.mode === "multiplayer" && playerKey !== myRole);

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
                    <button class="pile-card-action-btn btn-pile-zoom" data-instance-id="${card.instanceId}">Ver carta</button>
                `;
            } else {
                menuButtonsHTML = `
                    <button class="pile-card-action-btn btn-pile-summon" data-instance-id="${card.instanceId}">Invocar</button>
                    <button class="pile-card-action-btn btn-pile-defense" data-instance-id="${card.instanceId}">Invocar en defensa</button>
                    <button class="pile-card-action-btn btn-pile-set" data-instance-id="${card.instanceId}">Set</button>
                    <button class="pile-card-action-btn btn-pile-attach" data-instance-id="${card.instanceId}">Acoplar</button>
                    <button class="pile-card-action-btn btn-pile-hand" data-instance-id="${card.instanceId}">Mano</button>
                    <button class="pile-card-action-btn btn-pile-deck" data-instance-id="${card.instanceId}">Deck</button>
                    ${pileType === 'grave' ?
                        `<button class="pile-card-action-btn btn-pile-banish" data-instance-id="${card.instanceId}">Remover</button>` :
                        `<button class="pile-card-action-btn btn-pile-grave" data-instance-id="${card.instanceId}">Cementerio</button>`
                    }
                    <button class="pile-card-action-btn btn-pile-extra" data-instance-id="${card.instanceId}">Extra Deck</button>
                    <button class="pile-card-action-btn btn-pile-pendulum" data-instance-id="${card.instanceId}">Péndulo</button>
                    <button class="pile-card-action-btn btn-pile-effect" data-instance-id="${card.instanceId}">Efecto</button>
                    <button class="pile-card-action-btn btn-pile-zoom" data-instance-id="${card.instanceId}">Ver carta</button>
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

    // Click events inside results
    $("#pile-cards-grid").off("click").on("click", ".pile-card-action-btn", function(e) {
        e.preventDefault();
        e.stopPropagation();

        const container = $(this).closest(".pile-card-container, .extra-deck-card-container, .search-card-item");
        if (!container.hasClass("active-menu")) {
            $(".pile-card-container, .extra-deck-card-container, .search-card-item").removeClass("active-menu");
            container.addClass("active-menu");
            return;
        }

        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (!cardObj) return;

        const pSuffix = cardObj.owner === "player1" ? 1 : 2;

        if ($(this).hasClass("btn-pile-zoom")) {
            const zoomUrl = window.getCardZoomImage(cardObj);
            window.showCustomCardZoom(zoomUrl, cardObj);
            return;
        }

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
        } else if ($(this).hasClass("btn-pile-defense")) {
            $("#pile-overlay").fadeOut(200);
            startGraphicalTargeting(cardObj, "defense");
        } else if ($(this).hasClass("btn-pile-set")) {
            $("#pile-overlay").fadeOut(200);
            startGraphicalTargeting(cardObj, "set");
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
        } else if ($(this).hasClass("btn-pile-extra")) {
            cardObj.zone = `extra_${pSuffix}`;
            cardObj.faceDown = true;
            cardObj.tapped = false;
            cardObj.attachedTo = null;
            renderAllCards();
            openPileModal(playerKey, pileType); // refresh view
            if (typeof sendGameAction === "function") {
                sendGameAction(`Envió al Extra Deck: 📁 ${cardObj.name}`);
            }
        } else if ($(this).hasClass("btn-pile-pendulum")) {
            cardObj.zone = `extra_${pSuffix}`;
            cardObj.faceDown = false;
            cardObj.tapped = false;
            cardObj.attachedTo = null;
            renderAllCards();
            openPileModal(playerKey, pileType); // refresh view
            if (typeof sendGameAction === "function") {
                sendGameAction(`Envió al Extra Deck (Péndulo Boca Arriba): 🌟 ${cardObj.name}`);
            }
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
        window.showCustomCardZoom(src);
    });


    // Menu layout toggle
    $("#select-board-layout").change(async function() {
        state.layout = $(this).val();
        state.cards = [];
        await checkUserSessionAndPreload();
        initLayout();
    });

    $("#btn-reset-game").click(function() {
        Swal.fire({
            title: '¿Limpiar Tablero?',
            text: 'Se eliminarán todas las cartas y se recargarán los decks iniciales.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, reiniciar',
            cancelButtonText: 'Cancelar'
        }).then((res) => {
            if (res.isConfirmed) {
                state.cards = [];
                checkUserSessionAndPreload();
            }
        });
    });

    // Right click context menu overrides on card items
    $(document).on("contextmenu", ".duel-card", function(e) {
        // If targeting mode is active, do not interrupt
        if ($("#playmat").hasClass("selecting-zone")) return;

        const instId = $(this).data("instance-id");
        const cardObj = state.cards.find(c => c.instanceId === instId);
        if (!cardObj) return;

        if (cardObj.attachedTo) {
            e.preventDefault();
            e.stopPropagation();
            openAttachedCardsModal(cardObj.attachedTo);
            return;
        }

        // If card is inside a deck zone, open the deck menu instead of card menu
        if (cardObj.zone.startsWith("deck_")) {
            e.preventDefault();
            e.stopPropagation();
            const deckPlayer = cardObj.zone === "deck_1" ? "player1" : "player2";
            const myRole = window.currentRole || (typeof currentRole !== "undefined" ? currentRole : "player1");
            if (state.mode === "multiplayer" && deckPlayer !== myRole) {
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
            const clamped = (window.clampMenuCoords) ? window.clampMenuCoords(e.clientX, e.clientY, "#deck-menu") : { x: e.clientX - 185, y: e.clientY };
            $("#deck-menu").css({
                left: `${clamped.x}px`,
                top: `${clamped.y}px`
            }).addClass("active");
            return;
        }

        // If card is inside an extra deck zone, open the Extra Deck overlay instead
        if (cardObj.zone.startsWith("extra_") && !cardObj.zone.startsWith("extra_monster")) {
            e.preventDefault();
            e.stopPropagation();
            const playerKey = cardObj.zone === "extra_1" ? "player1" : "player2";
            openExtraDeckModal(playerKey);
            return;
        }

        // If card is inside a graveyard zone, open the Graveyard Pile modal viewer instead
        if (cardObj.zone.startsWith("grave_")) {
            e.preventDefault();
            e.stopPropagation();
            const playerKey = cardObj.zone === "grave_1" ? "player1" : "player2";
            openPileModal(playerKey, "grave");
            return;
        }

        // If card is inside a banished zone, open the Banished Pile modal viewer instead
        if (cardObj.zone.startsWith("banished_")) {
            e.preventDefault();
            e.stopPropagation();
            const playerKey = cardObj.zone === "banished_1" ? "player1" : "player2";
            openPileModal(playerKey, "banished");
            return;
        }

        e.preventDefault();
        e.stopPropagation();
        activeMenuCard = cardObj;
        $("#deck-menu").removeClass("active");

        if (window.updateCardMenuOptions) {
            window.updateCardMenuOptions(cardObj);
        }

        const clamped = (window.clampMenuCoords) ? window.clampMenuCoords(e.clientX, e.clientY, "#card-menu") : { x: e.clientX, y: e.clientY };
        $("#card-menu").css({
            left: `${clamped.x}px`,
            top: `${clamped.y}px`
        }).addClass("active");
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
            const clamped = (window.clampMenuCoords) ? window.clampMenuCoords(e.clientX, e.clientY, "#deck-menu") : { x: e.clientX - 140, y: e.clientY };
            $("#deck-menu").css({
                left: `${clamped.x}px`,
                top: `${clamped.y}px`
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
        activeMenuDeckPlayer = zoneId === "zone-deck_1" || zoneId === "deck_1" ? "player1" : "player2";

        $("#card-menu").removeClass("active");
        const clamped = (window.clampMenuCoords) ? window.clampMenuCoords(e.clientX, e.clientY, "#deck-menu") : { x: e.clientX - 140, y: e.clientY };
        $("#deck-menu").css({
            left: `${clamped.x}px`,
            top: `${clamped.y}px`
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

    // New Menu Action handlers for Hand/Acoplar/View
    $(document).on("click", "#menu-view-card-detail", function() {
        if (!activeMenuCard) return;
        $("#card-menu").removeClass("active");
        const zoomUrl = window.getCardZoomImage(activeMenuCard);
        window.showCustomCardZoom(zoomUrl, activeMenuCard);
    });

    $(document).on("click", "#menu-summon", function() {
        if (!activeMenuCard) return;
        $("#card-menu").removeClass("active");
        startGraphicalTargeting(activeMenuCard, "summon");
    });

    $(document).on("click", "#menu-defense", function() {
        if (!activeMenuCard) return;
        $("#card-menu").removeClass("active");
        startGraphicalTargeting(activeMenuCard, "defense");
    });

    $(document).on("click", "#menu-set", function() {
        if (!activeMenuCard) return;
        $("#card-menu").removeClass("active");
        startGraphicalTargeting(activeMenuCard, "set");
    });

    $(document).on("click", "#menu-activate", function() {
        if (!activeMenuCard) return;
        $("#card-menu").removeClass("active");
        activeMenuCard.zone = "field_free";
        activeMenuCard.faceDown = false;
        activeMenuCard.tapped = false;

        const playerSuffix = activeMenuCard.owner === "player1" ? 1 : 2;
        if (playerSuffix === 1) {
            activeMenuCard.x = 870;
            activeMenuCard.y = 320;
        } else {
            activeMenuCard.x = 170;
            activeMenuCard.y = 160;
        }

        renderAllCards();
    });

    $("#menu-to-extra").click(function() {
        if (!activeMenuCard) return;
        const playerSuffix = activeMenuCard.owner === "player1" ? 1 : 2;
        detachAllChildren(activeMenuCard.instanceId);
        activeMenuCard.zone = `extra_${playerSuffix}`;
        activeMenuCard.faceDown = true;
        activeMenuCard.tapped = false;
        $("#card-menu").removeClass("active");
        renderAllCards();
        if (typeof sendGameAction === "function") {
            sendGameAction(`Envió al Extra Deck: 📁 ${activeMenuCard.name}`);
        }
    });

    $("#menu-pendulum").click(function() {
        if (!activeMenuCard) return;
        const playerSuffix = activeMenuCard.owner === "player1" ? 1 : 2;
        detachAllChildren(activeMenuCard.instanceId);
        activeMenuCard.zone = `extra_${playerSuffix}`;
        activeMenuCard.faceDown = false; // face up!
        activeMenuCard.tapped = false;
        $("#card-menu").removeClass("active");
        renderAllCards();
        if (typeof sendGameAction === "function") {
            sendGameAction(`Envió al Extra Deck (Péndulo Boca Arriba): 🌟 ${activeMenuCard.name}`);
        }
    });

    $(document).on("click", "#menu-equip-option", function() {
        if (!activeMenuCard) return;
        $("#card-menu").removeClass("active");
        startEquipTargeting(activeMenuCard);
    });

    $(document).on("click", "#menu-attach-option", function() {
        if (!activeMenuCard) return;
        $("#card-menu").removeClass("active");
        startAttachmentTargeting(activeMenuCard);
    });

    $(document).on("click", "#menu-view-attached", function() {
        if (!activeMenuCard) return;
        $("#card-menu").removeClass("active");
        openAttachedCardsModal(activeMenuCard.instanceId);
    });

    // Card Menu Action handlers
    $("#menu-trigger-effect").click(function() {
        if (!activeMenuCard) return;
        const cardObj = activeMenuCard;
        $("#card-menu").removeClass("active");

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
            sendGameAction(`Activó el efecto de ${cardObj.name}`);
        }
    });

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

    $("#menu-add-counter").click(function() {
        if (!activeMenuCard) return;
        const pKey = (typeof currentRole !== 'undefined' && currentRole === 'player2') ? 'player2' : 'player1';
        if (!activeMenuCard.placedCounters) activeMenuCard.placedCounters = [];
        activeMenuCard.placedCounters.push({
            id: `cnt_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
            player: pKey,
            design: (state.deckCounters && state.deckCounters[pKey]) || null
        });
        activeMenuCard.counters = activeMenuCard.placedCounters.length;
        renderAllCards();
    });

    $("#menu-sub-counter").click(function() {
        if (!activeMenuCard) return;
        if (activeMenuCard.placedCounters && activeMenuCard.placedCounters.length > 0) {
            activeMenuCard.placedCounters.pop();
            activeMenuCard.counters = activeMenuCard.placedCounters.length;
        } else {
            activeMenuCard.counters = Math.max(0, (activeMenuCard.counters || 0) - 1);
        }
        renderAllCards();
    });

    $("#menu-sub-counter").click(function() {
        if (!activeMenuCard) return;
        activeMenuCard.counters = Math.max(0, activeMenuCard.counters - 1);
        renderAllCards();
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

    // Deck Menu Action handlers
    $("#deck-menu-draw").click(function() {
        if (activeMenuDeckPlayer) {
            drawCards(activeMenuDeckPlayer, 1);
        }
    });

    $("#deck-menu-draw-5").click(function() {
        if (activeMenuDeckPlayer) {
            drawCards(activeMenuDeckPlayer, 5);
        }
    });

    $("#deck-menu-show-top").click(async function() {
        if (!activeMenuDeckPlayer) return;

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
        if (activeMenuDeckPlayer) {
            shuffleDeck(activeMenuDeckPlayer);
        }
    });

    $("#deck-menu-prizes").click(function() {
        if (activeMenuDeckPlayer) {
            setupPokemonPrizes(activeMenuDeckPlayer);
        }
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

        const destLabel = isYGOLayout(state.layout) ? "Cementerio" : "Descarte";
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

    $(document).off("click.pile_batch_select", ".pile-card-container").on("click.pile_batch_select", ".pile-card-container", function(e) {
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


/* ==========================================================================
   EXTRACTED INLINE SCRIPTS FROM DUELMOBILE.HTML
   ========================================================================== */

// 1. Supabase real-time channel monkey-patch & sync guard

        $(document).ready(function() {
            // 1. Initialize State & Room Connection
            const params = new URLSearchParams(window.location.search);
            state.mode = params.get('mode') || 'practice';
            state.layout = params.get('layout') || 'yugioh';

            // Custom Game State Variables for turn, phase, life points and privacy
            state.activeTurn = 'player1'; // 'player1' or 'player2'
            state.activePhase = 'DP'; // 'DP', 'SP', 'M1', 'BP', 'M2', 'EP'
            state.lp = { player1: 8000, player2: 8000 };
            state.turnActionTaken = false; // Disable flashing of End Turn button once gameplay action is done
            state.handRevealed = { player1: false, player2: false };

            // Helper to get default card back based on layout
            function getDefaultCardBack() {
                return (state.layout === 'yugioh' || state.layout === 'yugioh_advanced') ? 'img/bocabajo.jpg' : 'img/pokeBocaAbajo.jpg';
            }

            // Universal Card Privacy check for multiplayer mode
            function isCardPrivateForOpponent(card, viewerRole) {
                if (state.mode !== 'multiplayer') return false;
                const cardOwner = card.owner || (card.zone && card.zone.endsWith('_1') ? 'player1' : 'player2');
                if (cardOwner === viewerRole) return false;

                const zone = card.zone || '';
                if (zone.startsWith('deck_')) return true;
                if (zone.startsWith('extra_') && !zone.startsWith('extra_monster')) {
                    if (card.faceDown !== false) return true;
                }
                if (zone.startsWith('hand_')) {
                    if (state.handRevealed && state.handRevealed[cardOwner]) {
                        return false;
                    }
                    return true;
                }
                if (zone.startsWith('prize_')) return true;
                if (card.faceDown) return true;
                return false;
            }

            // Sanitizer: prepares state.cards payload for broadcast so opponent never gets private details
            function prepareSanitizedCardsForBroadcast(cardsList) {
                if (state.mode !== 'multiplayer') return cardsList;
                const myRole = currentRole || 'player1';
                const opponentRole = myRole === 'player1' ? 'player2' : 'player1';

                return cardsList.map(card => {
                    if (isCardPrivateForOpponent(card, opponentRole)) {
                        const defaultBack = getDefaultCardBack();
                        const sleeve = (card.owner && state.deckSleeves && state.deckSleeves[card.owner]) ? state.deckSleeves[card.owner] : defaultBack;
                        return {
                            ...card,
                            name: "Carta Oculta",
                            imageUrl: sleeve,
                            desc: "",
                            description: "",
                            effect: "",
                            text: "",
                            customAtkDef: null,
                            isPrivateMasked: true
                        };
                    }
                    return card;
                });
            }

            // Helper to hide/show features depending on selected layout
            function updateLayoutFeatureVisibility() {
                if (isYGOLayout(state.layout)) {
                    // Show phases, turn indicator, and show LP counters
                    $("#phases-container").show();
                    $("#turn-display").show();
                    $("#lp-counter-p1").show();
                    $("#lp-counter-p2").show();
                } else {
                    // Hide phases, turn indicator, and hide LP counters (Pokémon layout has no phases or LP counters)
                    $("#phases-container").hide();
                    $("#turn-display").hide();
                    $("#lp-counter-p1").hide();
                    $("#lp-counter-p2").hide();
                }
                updateTurnUI();
            }

            let currentRole = params.get('role') || "player1"; // default to URL param
            window.currentRole = currentRole;
            let roomId = params.get('room');
            if (!roomId) {
                roomId = 'R' + Math.floor(10000 + Math.random() * 90000);
                params.set('room', roomId);
                window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
            }
            state.roomId = roomId;
            $("#display-room-id").text(roomId);

            // Fetch username for chat and logs
            let myUsername = "Jugador";
            async function fetchMyUsername() {
                try {
                    const { data: { session } } = await _supabase.auth.getSession();
                    if (session && session.user) {
                        const { data: userData } = await _supabase
                            .from('usuarios')
                            .select('username')
                            .eq('id', session.user.id)
                            .maybeSingle();
                        if (userData && userData.username) {
                            myUsername = userData.username;
                        } else {
                            myUsername = session.user.email.split('@')[0];
                        }
                    } else {
                        myUsername = currentRole === "player1" ? "Jugador 1" : "Jugador 2";
                    }
                } catch (e) {
                    console.error("Error fetching username:", e);
                }
            }

            // Lock role and config UI in multiplayer mode
            if (state.mode === "multiplayer") {
                $(".role-btn").removeClass("active").css("pointer-events", "none");
                $(`#btn-role-${currentRole}`).addClass("active");
                $(".role-btn").click(function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                });

                // Display the "Mostrar mano" button ONLY for the current player's hand tray
                const myHandBtn = currentRole === "player1" ? "#btn-reveal-hand-p1" : "#btn-reveal-hand-p2";
                $(myHandBtn).show();
            } else {
                // Apply initial active role in practice mode
                $(".role-btn").removeClass("active");
                $(`#btn-role-${currentRole}`).addClass("active");
            }

            // Sync helper to broadcast sanitized card state immediately
            window.syncCardsImmediately = function() {
                if (state.mode === "multiplayer" && typeof commChannel !== "undefined" && commChannel && typeof commChannel.send === "function") {
                    try {
                        commChannel.send({
                            type: 'broadcast',
                            event: 'card_sync',
                            payload: { cards: prepareSanitizedCardsForBroadcast(state.cards) }
                        });
                    } catch (e) {
                        console.warn("Could not sync cards immediately:", e);
                    }
                }
            };

            // Toggle "Mostrar mano" / "Ocultar mano"
            $(".btn-hand-reveal").click(function(e) {
                e.preventDefault();
                e.stopPropagation();
                const player = $(this).data("player");
                if (state.mode !== "multiplayer" || player !== currentRole) return;

                if (!state.handRevealed) state.handRevealed = { player1: false, player2: false };
                const isNowRevealed = !state.handRevealed[player];
                state.handRevealed[player] = isNowRevealed;

                const $btn = $(this);
                if (isNowRevealed) {
                    $btn.text("Ocultar mano").css({
                        "background": "rgba(0, 255, 136, 0.25)",
                        "border": "1px solid #00ff88",
                        "color": "#00ff88",
                        "font-weight": "bold"
                    });
                    sendGameAction("Mostró su mano al oponente");
                } else {
                    $btn.text("Mostrar mano").css({
                        "background": "",
                        "border": "",
                        "color": "",
                        "font-weight": ""
                    });
                    sendGameAction("Ocultó su mano");
                }

                try {
                    if (typeof commChannel !== "undefined" && commChannel && typeof commChannel.send === "function") {
                        commChannel.send({
                            type: 'broadcast',
                            event: 'hand_reveal_sync',
                            payload: { player: currentRole, revealed: isNowRevealed }
                        });
                    }
                } catch (err) {
                    console.warn("Could not broadcast hand reveal:", err);
                }

                window.syncCardsImmediately();
                window.renderAllCards();
            });

            // Copy room id
            $("#btn-copy-room").click(function() {
                const idToCopy = state.roomId || roomId;
                navigator.clipboard.writeText(idToCopy);
                Swal.fire({
                    icon: 'success',
                    title: '¡ID de Sala Copiado!',
                    text: idToCopy,
                    toast: true,
                    position: 'top-end',
                    timer: 2000,
                    showConfirmButton: false
                });
            });

            // If creating multiplayer room as player1 (host), show room ID popup
            if (state.mode === "multiplayer" && currentRole === "player1") {
                Swal.fire({
                    title: 'Comparte el ID de sala',
                    text: 'para que otro jugador pueda entrar',
                    html: `
                        <p style="margin-bottom: 12px; color: #aaa;">para que otro jugador pueda entrar</p>
                        <div style="display: flex; align-items: center; justify-content: center; gap: 10px; background: rgba(0, 210, 255, 0.1); border: 1.5px solid var(--primary-color, #00d2ff); border-radius: 8px; padding: 12px 18px;">
                            <span style="font-family: 'Orbitron', sans-serif; font-size: 1.6rem; font-weight: 900; color: #00d2ff; letter-spacing: 2px;">${roomId}</span>
                            <button type="button" id="btn-swal-copy-id" style="background: var(--primary-color, #00d2ff); border: none; color: #000; font-weight: bold; border-radius: 6px; padding: 6px 12px; cursor: pointer; display: flex; align-items: center; gap: 5px;">
                                <i class="fas fa-copy"></i> Copiar
                            </button>
                        </div>
                    `,
                    background: '#12181e',
                    color: '#fff',
                    showConfirmButton: false,
                    showCloseButton: true,
                    didOpen: () => {
                        const copyBtn = document.getElementById('btn-swal-copy-id');
                        if (copyBtn) {
                            copyBtn.addEventListener('click', () => {
                                navigator.clipboard.writeText(roomId);
                                copyBtn.innerHTML = '<i class="fas fa-check"></i> ¡Copiado!';
                                setTimeout(() => {
                                    copyBtn.innerHTML = '<i class="fas fa-copy"></i> Copiar';
                                }, 2000);
                            });
                        }
                    }
                });
            }

            // 2. Setup Supabase Realtime Channel
            const commChannel = _supabase.channel(`room:${roomId}`);

            // 3. Role Picker Logic (only active in practice mode)
            $(".role-btn").click(function() {
                if (state.mode === "multiplayer") return;
                $(".role-btn").removeClass("active");
                $(this).addClass("active");
                currentRole = $(this).data("role");
                window.currentRole = currentRole;

                // Visual feedback of my own role changes
                appendSystemMsg(`Te has conectado como ${currentRole === 'player1' ? 'Jugador 1' : 'Jugador 2'}`);
            });

            // 4. Game Log & Chat append utilities
            function appendGameLog(player, action, cardName, username) {
                const now = new Date();
                const timeStr = now.toTimeString().split(' ')[0];
                const playerClass = player === "player1" ? "p1-log" : (player === "player2" ? "p2-log" : "sys-log");

                const displayPrefix = username || (player === "player1" ? "P1" : (player === "player2" ? "P2" : "SYS"));

                // Escaping variables strictly for perfect XSS safety
                const escapedAction = action; // Actions are hardcoded strings, completely safe
                const escapedCardName = escapeHtml(cardName);

                let text = `<b>[${displayPrefix}]</b> ${escapedAction}`;
                if (escapedCardName) {
                    text += ` (<i>${escapedCardName}</i>)`;
                }

                const logHTML = `
                    <div class="log-entry ${playerClass}">
                        <span class="log-time">${timeStr}</span> ${text}
                    </div>
                `;

                const $box = $("#game-log-box");
                $box.append(logHTML);
                $box.scrollTop($box[0].scrollHeight);
            }

            function appendChatMessage(player, message, username) {
                const playerClass = player === "player1" ? "p1-msg" : "p2-msg";
                const displayPrefix = username || (player === "player1" ? "Jugador 1" : "Jugador 2");

                const chatHTML = `
                    <div class="chat-message ${playerClass}">
                        <div class="message-header">${displayPrefix}</div>
                        <div>${escapeHtml(message)}</div>
                    </div>
                `;

                const $box = $("#chat-msg-box");
                $box.append(chatHTML);
                $box.scrollTop($box[0].scrollHeight);
            }

            function appendSystemMsg(message) {
                const chatHTML = `
                    <div class="chat-message system-msg">
                        <div>${escapeHtml(message)}</div>
                    </div>
                `;
                const $box = $("#chat-msg-box");
                $box.append(chatHTML);
                $box.scrollTop($box[0].scrollHeight);
            }

            function escapeHtml(text) {
                if (!text) return "";
                return String(text)
                    .replace(/&/g, "&amp;")
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;")
                    .replace(/"/g, "&quot;")
                    .replace(/'/g, "&#039;");
            }

            // Helper to sanitize action and cardName for chat & game log so private cards are never leaked
            function sanitizeLogAction(action, cardName) {
                if (state.mode !== 'multiplayer') return { action, cardName };

                let cleanAction = action;
                let cleanCardName = cardName;

                const isPrivateAction = /boca abajo|set|robó|mano desde|añadió .* mano|reinsertó .* deck/i.test(action);
                if (isPrivateAction) {
                    cleanCardName = null;
                }

                cleanAction = cleanAction.replace(/Añadió .+ a la Mano desde el tope del Deck/i, "Añadió una carta a la Mano desde el tope del Deck");
                cleanAction = cleanAction.replace(/Reinsertó .+ al Deck/i, "Reinsertó una carta al Deck");
                cleanAction = cleanAction.replace(/Buscó y envió al Extra Deck: 📁 .+/i, "Buscó y envió una carta al Extra Deck");
                cleanAction = cleanAction.replace(/Desacopló y envió al Extra Deck: 📁 .+/i, "Desacopló y envió una carta al Extra Deck");
                cleanAction = cleanAction.replace(/Envió al Extra Deck: 📁 .+/i, "Envió una carta al Extra Deck");

                return { action: cleanAction, cardName: cleanCardName };
            }

            // 5. Broadcast helper functions with crash safety guards for practice mode
            function sendGameAction(action, cardName, isImportant = false) {
                const sanitized = sanitizeLogAction(action, cardName);
                const actionData = { player: currentRole, action: sanitized.action, cardName: sanitized.cardName, isImportant, username: myUsername };

                // Append locally
                appendGameLog(currentRole, sanitized.action, sanitized.cardName, myUsername);

                // Send via realtime safely
                try {
                    if (typeof commChannel !== "undefined" && commChannel && typeof commChannel.send === "function") {
                        commChannel.send({
                            type: 'broadcast',
                            event: 'game_action',
                            payload: actionData
                        });
                    }
                } catch (e) {
                    console.warn("Could not broadcast action:", e);
                }
            }

            function sendChatMessage(message) {
                const chatData = { player: currentRole, message, username: myUsername };

                // Append locally
                appendChatMessage(currentRole, message, myUsername);

                // Send via realtime safely
                try {
                    if (typeof commChannel !== "undefined" && commChannel && typeof commChannel.send === "function") {
                        commChannel.send({
                            type: 'broadcast',
                            event: 'chat_msg',
                            payload: chatData
                        });
                    }
                } catch (e) {
                    console.warn("Could not broadcast chat:", e);
                }
            }

            function sendOpponentResponse(response) {
                const responseData = { player: currentRole, response, username: myUsername };

                // Append locally
                appendGameLog(currentRole, `Responde a la acción anterior: <b>${escapeHtml(response)}</b>`, null, myUsername);

                // Send via realtime safely
                try {
                    if (typeof commChannel !== "undefined" && commChannel && typeof commChannel.send === "function") {
                        commChannel.send({
                            type: 'broadcast',
                            event: 'opponent_response',
                            payload: responseData
                        });
                    }
                } catch (e) {
                    console.warn("Could not broadcast response:", e);
                }
            }

            // 6. Action and Chat bindings
            $("#btn-send-chat").click(function() {
                const msg = $("#chat-input").val().trim();
                if (msg) {
                    sendChatMessage(msg);
                    $("#chat-input").val("");
                }
            });

            $("#chat-input").keypress(function(e) {
                if (e.which === 13) { // Enter key
                    $("#btn-send-chat").click();
                }
            });

            // Quick Response Buttons
            $(".quick-btn").click(function() {
                const msg = $(this).data("msg");
                sendChatMessage(msg);
            });

            // Interactive response prompt button click handlers
            $(".response-prompt-btn").click(function() {
                const resp = $(this).data("response");
                sendOpponentResponse(resp);
                $("#pending-response-box").slideUp(150);
            });

            // Attack tracking state
            state.attacks = []; // { attackerId, targetId, isDirect }

            // Helper to render all active attack arrows, neon glow and badges
            window.drawAttackArrows = function() {
                const $overlay = $("#attack-arrows-overlay");
                $overlay.find(".active-attack-element").remove();

                // Clear any existing badges and glowing classes
                $(".attack-text-badge, .attack-direct-badge").remove();
                $(".duel-card").removeClass("card-is-attacker card-under-attack");

                const isCardOnField = (card) => {
                    if (!card) return false;
                    const z = card.zone;
                    if (!z) return false;
                    if (z.startsWith("hand_") || z.startsWith("deck_") || (z.startsWith("extra_") && !z.startsWith("extra_monster")) || z.startsWith("grave_") || z.startsWith("banished_")) {
                        return false;
                    }
                    return true;
                };

                // Filter out attacks where cards left the active field
                state.attacks = state.attacks.filter(atk => {
                    const attackerObj = state.cards.find(c => c.instanceId === atk.attackerId);
                    if (!attackerObj || !isCardOnField(attackerObj)) return false;
                    if (!atk.isDirect) {
                        const targetObj = state.cards.find(c => c.instanceId === atk.targetId);
                        if (!targetObj || !isCardOnField(targetObj)) return false;
                    }
                    return true;
                });

                state.attacks.forEach(atk => {
                    const attackerObj = state.cards.find(c => c.instanceId === atk.attackerId);
                    if (!attackerObj) return;

                    // Calculate exact mathematical center in unscaled 1120x600 coordinates
                    let startX = 0, startY = 0;
                    const zoneObj = BOARD_LAYOUTS[state.layout].find(z => z.id === attackerObj.zone);
                    let finalX = attackerObj.x;
                    let finalY = attackerObj.y;
                    if (zoneObj) {
                        finalX = zoneObj.x;
                        finalY = zoneObj.y;
                    }
                    startX = finalX + 40;
                    startY = finalY + 58;

                    // Add attacker neon class and badge if element is loaded on field
                    const $atkEl = $(`#${attackerObj.instanceId}`);
                    if ($atkEl.length) {
                        $atkEl.addClass("card-is-attacker");
                        $atkEl.append(`<div class="attack-text-badge">⚔️ Atacante</div>`);
                    }

                    let endX = 0, endY = 0;
                    if (atk.isDirect) {
                        // Direct attack target coordinate goes directly to top/bottom of playmat depending on controller
                        endX = startX;
                        endY = attackerObj.controller === "player1" ? 30 : 570;

                        // Add a beautiful direct attack badge floating on the screen
                        const badgeLeft = startX;
                        const badgeTop = attackerObj.controller === "player1" ? startY - 100 : startY + 60;
                        $("#playmat").append(`
                            <div class="attack-direct-badge" style="left: ${badgeLeft - 80}px; top: ${badgeTop}px;">
                                💥 Ataque Directo
                            </div>
                        `);
                    } else {
                        const targetObj = state.cards.find(c => c.instanceId === atk.targetId);
                        if (!targetObj) return;

                        const tZoneObj = BOARD_LAYOUTS[state.layout].find(z => z.id === targetObj.zone);
                        let finalTX = targetObj.x;
                        let finalTY = targetObj.y;
                        if (tZoneObj) {
                            finalTX = tZoneObj.x;
                            finalTY = tZoneObj.y;
                        }
                        endX = finalTX + 40;
                        endY = finalTY + 58;

                        const $tgtEl = $(`#${targetObj.instanceId}`);
                        if ($tgtEl.length) {
                            // Add defender neon class and badge
                            $tgtEl.addClass("card-under-attack");
                            $tgtEl.append(`<div class="attack-text-badge defender">🎯 Atacando</div>`);
                        }
                    }

                    // Calculate arrow angle to render the arrowhead properly
                    const angle = Math.atan2(endY - startY, endX - startX);
                    const arrowSize = 16;

                    const headX1 = endX - arrowSize * Math.cos(angle - Math.PI / 6);
                    const headY1 = endY - arrowSize * Math.sin(angle - Math.PI / 6);
                    const headX2 = endX - arrowSize * Math.cos(angle + Math.PI / 6);
                    const headY2 = endY - arrowSize * Math.sin(angle + Math.PI / 6);

                    // Dynamic colors based on controller: Cyan (#00d2ff) for Player 1, Pink (#ff1b6b) for Player 2
                    const strokeColor = attackerObj.controller === "player1" ? "#00d2ff" : "#ff1b6b";

                    // Create path and polygon SVG elements using the CORRECT SVG namespace
                    const svgNamespace = "http://www.w3.org/2000/svg";

                    const path = document.createElementNS(svgNamespace, "path");
                    path.setAttribute("class", "attack-line active-attack-element");
                    path.setAttribute("d", `M ${startX} ${startY} L ${endX} ${endY}`);
                    path.setAttribute("stroke", strokeColor);
                    path.setAttribute("fill", "none");

                    const head = document.createElementNS(svgNamespace, "polygon");
                    head.setAttribute("class", "attack-head active-attack-element");
                    head.setAttribute("points", `${endX},${endY} ${headX1},${headY1} ${headX2},${headY2}`);
                    head.setAttribute("fill", strokeColor);

                    $overlay[0].appendChild(path);
                    $overlay[0].appendChild(head);
                });
            };

            // Trigger arrow redraw anytime cards are rendered or updated
            const oldRenderAllCards = window.renderAllCards;
            window.renderAllCards = function() {
                oldRenderAllCards.apply(this, arguments);
                if (typeof window.drawAttackArrows === "function") {
                    window.drawAttackArrows();
                }
            };

            // 7. Subscribe to Broadcast channel events
            commChannel
                .on('broadcast', { event: 'attack_sync' }, ({ payload }) => {
                    const incomingAttacks = payload.attacks || [];
                    if (incomingAttacks.length === 0) {
                        state.attacks = [];
                        if (typeof window.drawAttackArrows === "function") {
                            window.drawAttackArrows();
                        }
                        return;
                    }

                    incomingAttacks.forEach(incomingAtk => {
                        const exists = state.attacks.some(atk => atk.attackerId === incomingAtk.attackerId && atk.targetId === incomingAtk.targetId && atk.isDirect === incomingAtk.isDirect);
                        if (!exists) {
                            state.attacks.push(incomingAtk);
                        }
                    });
                    if (typeof window.drawAttackArrows === "function") {
                        window.drawAttackArrows();
                    }
                })
                .on('broadcast', { event: 'game_action' }, ({ payload }) => {
                    appendGameLog(payload.player, payload.action, payload.cardName, payload.username);

                    // Show real-time attack alert warning to opponent
                    if (payload.action.startsWith("Declaró ataque") || payload.action.startsWith("Declaró Ataque Directo")) {
                        if (payload.player !== currentRole) {
                            Swal.fire({
                                icon: 'warning',
                                title: '¡BAJO ATAQUE!',
                                html: `<div style="font-family: 'Montserrat', sans-serif;"><span style="color: #ff1b6b; font-weight: 800;">${payload.username}</span> está declarando un ataque:<br><br><b style="font-size: 1.05rem; color: #ff8c00;">${payload.action}</b></div>`,
                                background: '#0a0508',
                                color: '#fff',
                                confirmButtonText: '⚡ Responder / Cadena',
                                cancelButtonText: 'OK',
                                showCancelButton: true,
                                confirmButtonColor: '#ff1b6b',
                                cancelButtonColor: '#222',
                                customClass: {
                                    popup: 'cyber-swal'
                                }
                            }).then((res) => {
                                if (res.isConfirmed) {
                                    // Slide down the response options bar instantly
                                    $("#pending-response-box").slideDown(150);
                                }
                            });
                        }
                    }

                    // Show response options to rival if action is marked important and sent by the other player
                    if (payload.isImportant && payload.player !== currentRole) {
                        $("#pending-response-box").slideDown(150);
                    }
                })
                .on('broadcast', { event: 'chat_msg' }, ({ payload }) => {
                    appendChatMessage(payload.player, payload.message, payload.username);
                })
                .on('broadcast', { event: 'opponent_response' }, ({ payload }) => {
                    appendGameLog(payload.player, `Responde a la acción anterior: <b>${escapeHtml(payload.response)}</b>`, null, payload.username);
                    // Clear flashing prompt if it was resolved
                    if (payload.player !== currentRole) {
                        $("#pending-response-box").slideUp(150);
                    }
                })
                .on('broadcast', { event: 'player_joined' }, ({ payload }) => {
                    const joinedRole = payload.role === "player1" ? "Jugador 1" : "Jugador 2";
                    appendSystemMsg(`${payload.username} se ha unido como ${joinedRole}`);

                    // If we are already connected, broadcast our current cards and turn state to the newcomer
                    if (payload.role !== currentRole) {
                        try {
                            if (typeof commChannel !== "undefined" && commChannel && typeof commChannel.send === "function") {
                                commChannel.send({
                                    type: 'broadcast',
                                    event: 'card_sync',
                                    payload: { cards: prepareSanitizedCardsForBroadcast(state.cards) }
                                });
                                // Send active turn state
                                commChannel.send({
                                    type: 'broadcast',
                                    event: 'turn_state_sync',
                                    payload: {
                                        activeTurn: state.activeTurn,
                                        activePhase: state.activePhase,
                                        lp: state.lp
                                    }
                                });
                            }
                        } catch (e) {
                            console.warn("Could not sync with newcomer:", e);
                        }
                    }
                })
                .on('broadcast', { event: 'card_sync' }, ({ payload }) => {
                    window.isIncomingSync = true;
                    try {
                        const myRole = currentRole || 'player1';
                        payload.cards.forEach(remoteCard => {
                            const localCard = state.cards.find(c => c.instanceId === remoteCard.instanceId);
                            if (localCard) {
                                localCard.x = remoteCard.x;
                                localCard.y = remoteCard.y;
                                localCard.z = remoteCard.z;
                                localCard.zone = remoteCard.zone;
                                localCard.faceDown = remoteCard.faceDown;
                                localCard.tapped = remoteCard.tapped;
                                localCard.counters = remoteCard.counters;
                                localCard.pokemonDamageCounters = remoteCard.pokemonDamageCounters;
                                localCard.placedCounters = remoteCard.placedCounters;
                                localCard.attachedTo = remoteCard.attachedTo;
                                localCard.controller = remoteCard.controller;
                                localCard.isExtra = remoteCard.isExtra;
                                localCard.tiltAngle = remoteCard.tiltAngle;
                                localCard.attachedAt = remoteCard.attachedAt;

                                const cardOwner = localCard.owner || (localCard.zone && localCard.zone.endsWith('_1') ? 'player1' : 'player2');
                                if (cardOwner !== myRole) {
                                    if (!remoteCard.isPrivateMasked) {
                                        localCard.name = remoteCard.name;
                                        localCard.imageUrl = remoteCard.imageUrl;
                                        if (remoteCard.desc !== undefined) localCard.desc = remoteCard.desc;
                                        if (remoteCard.description !== undefined) localCard.description = remoteCard.description;
                                        if (remoteCard.customAtkDef !== undefined) localCard.customAtkDef = remoteCard.customAtkDef;
                                    } else {
                                        // Masked back to private
                                        localCard.name = remoteCard.name;
                                        localCard.imageUrl = remoteCard.imageUrl;
                                        localCard.desc = "";
                                        localCard.description = "";
                                        delete localCard.customAtkDef;
                                    }
                                }
                            } else {
                                state.cards.push(remoteCard);
                            }
                        });
                        window.renderAllCards();
                    } finally {
                        window.isIncomingSync = false;
                    }
                })
                .on('broadcast', { event: 'turn_state_sync' }, ({ payload }) => {
                    state.activeTurn = payload.activeTurn;
                    state.activePhase = payload.activePhase;
                    state.lp = payload.lp;
                    state.turnActionTaken = payload.turnActionTaken || false;
                    updateTurnUI();
                    if (typeof window.renderAccessoryResultsInPanel === "function") {
                        window.renderAccessoryResultsInPanel();
                    }
                })
                .on('broadcast', { event: 'dice_coin_sync' }, ({ payload }) => {
                    if (!payload || !payload.type) return;
                    if (payload.type === 'dice') {
                        if (typeof window.executeCinematicDiceRoll === 'function') {
                            window.executeCinematicDiceRoll(payload.turnPlayer || 'player1', payload.result, false);
                        }
                    } else if (payload.type === 'coin') {
                        if (typeof window.executeCinematicCoinFlip === 'function') {
                            window.executeCinematicCoinFlip(payload.turnPlayer || 'player1', payload.result, false);
                        }
                    }
                })
                .on('broadcast', { event: 'hand_reveal_sync' }, ({ payload }) => {
                    if (!payload || !payload.player) return;
                    if (!state.handRevealed) state.handRevealed = { player1: false, player2: false };
                    state.handRevealed[payload.player] = !!payload.revealed;

                    if (!payload.revealed) {
                        const targetPlayer = payload.player;
                        const defaultBack = (state.layout === "yugioh" || state.layout === "yugioh_advanced") ? "img/bocabajo.jpg" : "img/pokeBocaAbajo.jpg";
                        const sleeve = (state.deckSleeves && state.deckSleeves[targetPlayer]) ? state.deckSleeves[targetPlayer] : defaultBack;
                        state.cards.forEach(card => {
                            const cardOwner = card.owner || (card.zone && card.zone.endsWith('_1') ? 'player1' : 'player2');
                            if (cardOwner === targetPlayer && card.zone && card.zone.startsWith('hand_')) {
                                card.imageUrl = sleeve;
                                card.name = "Carta Oculta";
                                card.desc = "";
                                card.description = "";
                                delete card.customAtkDef;
                            }
                        });
                    }

                    window.renderAllCards();

                    if (payload.player === currentRole && typeof window.syncCardsImmediately === "function") {
                        window.syncCardsImmediately();
                    }
                })
                .subscribe(async (status) => {
                    if (status === 'SUBSCRIBED') {
                        await fetchMyUsername();
                        appendSystemMsg(`Conectado a la sala: ${roomId}`);

                        // Send player_joined event to let the other player know
                        try {
                            if (typeof commChannel !== "undefined" && commChannel && typeof commChannel.send === "function") {
                                commChannel.send({
                                    type: 'broadcast',
                                    event: 'player_joined',
                                    payload: { role: currentRole, username: myUsername }
                                });
                            }
                        } catch (e) {
                            console.warn("Could not notify joining:", e);
                        }
                    }
                });

            // UI updater for state variables
            function updateTurnUI() {
                // Update turn indicator text & style
                const $turnDisplay = $("#turn-display");
                if (state.activeTurn === 'player1') {
                    $turnDisplay.text("P1").removeClass("p2-turn").addClass("p1-turn");
                } else {
                    $turnDisplay.text("P2").removeClass("p1-turn").addClass("p2-turn");
                }

                // Update phase button active state
                $(".phase-btn").removeClass("active");
                $(`.phase-btn[data-phase="${state.activePhase}"]`).addClass("active");

                // Animated LP transition (Anime-style ticker with gain/loss class)
                function animateLPCounter(elementId, startValue, endValue, animClass = '', duration = 800) {
                    const $el = $(elementId);
                    const startTime = performance.now();

                    if (animClass) {
                        $el.removeClass('lp-adding lp-subtracting').addClass(animClass);
                    }

                    function update(currentTime) {
                        const elapsed = currentTime - startTime;
                        const progress = Math.min(elapsed / duration, 1);

                        // Linear interpolation or ease-out
                        const currentValue = Math.floor(startValue + (endValue - startValue) * progress);
                        $el.text(currentValue);

                        if (progress < 1) {
                            requestAnimationFrame(update);
                        } else {
                            $el.text(endValue);
                            if (animClass) {
                                setTimeout(() => {
                                    $el.removeClass(animClass);
                                }, 1200);
                            }
                        }
                    }
                    requestAnimationFrame(update);
                }

                window.animateLPCounter = animateLPCounter;

                // Update LP Displays with anime-style counting animations
                const currentP1Disp = parseInt($("#lp-display-p1").text()) || 0;
                if (currentP1Disp !== state.lp.player1 && currentP1Disp !== 0) {
                    animateLPCounter("#lp-display-p1", currentP1Disp, state.lp.player1);
                } else {
                    $("#lp-display-p1").text(state.lp.player1);
                }

                const currentP2Disp = parseInt($("#lp-display-p2").text()) || 0;
                if (currentP2Disp !== state.lp.player2 && currentP2Disp !== 0) {
                    animateLPCounter("#lp-display-p2", currentP2Disp, state.lp.player2);
                } else {
                    $("#lp-display-p2").text(state.lp.player2);
                }

                // End Turn Blinking Logic:
                const $endTurnBtn = $("#btn-end-turn");
                $endTurnBtn.removeClass("flashing");

                // Do not flash if the current player has performed any gameplay actions this turn
                if (!state.turnActionTaken) {
                    if (isYGOLayout(state.layout)) {
                        // Blinks if the turn player has selected EP (End Phase), indicating the rival should click it
                        if (state.activePhase === 'EP') {
                            // The player who is NOT active should see the button flashing
                            // Or if in single player practice mode, let it flash to prompt the transition
                            $endTurnBtn.addClass("flashing");
                        }
                    } else {
                        // For Pokemon, it just blinks until the rival/player touches it to swap turns
                        $endTurnBtn.addClass("flashing");
                    }
                }
            }

            // Hook layout change menu changes
            $("#select-board-layout").on("change", function() {
                // Read from menu option to align state
                state.layout = $(this).val();
                updateLayoutFeatureVisibility();
            });

            // Initial feature check
            updateLayoutFeatureVisibility();

            // Intercept renderAllCards to apply layout specific styles for the accessories panel
            const baseUpdateLayoutFeatureVisibility = updateLayoutFeatureVisibility;
            updateLayoutFeatureVisibility = function() {
                baseUpdateLayoutFeatureVisibility();
                if (isYGOLayout(state.layout)) {
                    $(".ygo-only-tool").show();
                    $(".pokemon-only-tool").hide();
                    $(".counter-section-title").text("Contadores YGO");
                    $("#menu-to-banish").html('<i class="fas fa-ban"></i> Enviar a Desterrado');
                } else {
                    $(".ygo-only-tool").hide();
                    if (state.layout === 'pokemon') {
                        $(".pokemon-only-tool").show();
                        $(".counter-section-title").text("Daño Pokémon");
                    } else {
                        $(".pokemon-only-tool").hide();
                    }
                    $("#menu-to-banish").html('<i class="fas fa-ban"></i> Enviar a Removido');
                }
            };
            updateLayoutFeatureVisibility();

            // Estado persistente de resultados de moneda y dado
            window.duelLastCoinResult = window.duelLastCoinResult || null;
            window.duelLastDiceResult = window.duelLastDiceResult || null;

            // Actualizar diseño de la moneda en el panel de herramientas móviles (100% 2D)
            window.updateMobileCoinPanelDesign = function(coinVal) {
                if (!coinVal) return;
                const $coinBtn = $(".coin-action-btn");
                if (!$coinBtn.length) return;

                let headsImg = coinVal;
                let tailsImg = coinVal;
                if (typeof coinVal === 'string' && coinVal.startsWith('{') && coinVal.includes('}')) {
                    try {
                        const parsed = JSON.parse(coinVal);
                        headsImg = parsed.heads || parsed.cara || headsImg;
                        tailsImg = parsed.tails || parsed.cruz || tailsImg;
                    } catch (_) {}
                }
                $coinBtn.html(`
                    <div class="coin-inner" style="width: 100%; height: 100%; position: relative; transform-style: preserve-3d; transition: transform 0.6s;">
                        <div class="coin-front" style="position: absolute; width: 100%; height: 100%; backface-visibility: hidden; border-radius: 50%; overflow: hidden; background: transparent; border: 2px solid #ffd700;">
                            <img src="${headsImg}" style="width: 100%; height: 100%; object-fit: contain; display: block;" onerror="this.style.display='none'">
                        </div>
                        <div class="coin-back" style="position: absolute; width: 100%; height: 100%; backface-visibility: hidden; transform: rotateY(180deg); border-radius: 50%; overflow: hidden; background: transparent; border: 2px solid #ffd700;">
                            <img src="${tailsImg}" style="width: 100%; height: 100%; object-fit: contain; display: block;" onerror="this.style.display='none'">
                        </div>
                    </div>
                `);
            };

            // Actualizar diseño del dado en el panel de herramientas móviles (100% 2D)
            window.updateMobileDicePanelDesign = function(diceVal) {
                if (!diceVal) return;
                const $diceBtn = $(".dice-action-btn");
                if (!$diceBtn.length) return;

                let diceFaceImg = diceVal;
                if (typeof diceVal === 'string' && diceVal.startsWith('{') && diceVal.includes('}')) {
                    try {
                        const parsed = JSON.parse(diceVal);
                        const curRes = window.duelLastDiceResult || '1';
                        diceFaceImg = parsed[curRes] || parsed['1'] || Object.values(parsed)[0] || diceFaceImg;
                    } catch (_) {}
                }

                if (diceFaceImg && (diceFaceImg.startsWith('http') || diceFaceImg.startsWith('data:') || diceFaceImg.startsWith('img/'))) {
                    $diceBtn.html(`<img src="${diceFaceImg}" style="width: 100%; height: 100%; object-fit: contain; border-radius: 8px; display: block;" onerror="this.style.display='none'">`);
                    $diceBtn.css({ "padding": "0", "overflow": "hidden" });
                } else {
                    $diceBtn.text(window.duelLastDiceResult || "1");
                }
            };

            // Actualizar diseño del contador en el panel de herramientas móviles (100% 2D)
            window.updateMobileCounterPanelDesign = function(counterVal) {
                const list = window.optimizeDeckCounters ? window.optimizeDeckCounters(counterVal) : (counterVal ? [counterVal] : []);
                const $container = $("#ygo-counters-container-mobile");
                if (!$container.length) return;

                if (list.length === 0) {
                    $container.html(`
                        <div class="counter-source ygo-counter-source" draggable="true" style="cursor: grab; display: inline-flex; flex-direction: column; align-items: center; justify-content: center; width: 42px; height: 42px; border-radius: 50%; background: radial-gradient(circle, #ffeaa7 0%, #fdcb6e 60%, #e17055 100%); border: 2px solid #fff; box-shadow: 0 0 8px rgba(253, 203, 110, 0.8); color: #2d3436; font-weight: bold; font-size: 1rem;">
                            1
                        </div>
                    `);
                    return;
                }

                let html = '';
                list.forEach((url, idx) => {
                    html += `
                        <div class="counter-source ygo-counter-source has-custom-img" draggable="true" data-design="${escapeHtml(url)}" style="cursor: grab; display: inline-flex; flex-direction: column; align-items: center; justify-content: center; width: 42px; height: 42px; background-image: url('${url}'); background-size: contain; background-repeat: no-repeat; background-position: center; border: none !important; border-radius: 0 !important; box-shadow: none !important; color: #fff; font-weight: bold; font-size: 1rem; text-shadow: 0 0 4px #000, 0 0 6px #000, 1px 1px 2px #000; filter: drop-shadow(0 2px 5px rgba(0,0,0,0.9));" title="Contador ${idx + 1}">
                            1
                        </div>
                    `;
                });
                $container.html(html);
            };

            window.renderAccessoryResultsInPanel = function() {
                const turnPlayer = (typeof currentRole !== 'undefined' && currentRole === 'player2') ? 'player2' : 'player1';
                const customDice = (state.deckDice && state.deckDice[turnPlayer]) ? state.deckDice[turnPlayer] : null;

                if (window.duelLastDiceResult !== null) {
                    if (customDice) {
                        window.updateMobileDicePanelDesign(customDice);
                    } else {
                        $(".dice-action-btn").text(window.duelLastDiceResult);
                    }
                }
                if (window.duelLastCoinResult !== null) {
                    if (window.duelLastCoinResult === "Cara") {
                        $(".coin-action-btn").find(".coin-inner").css("transform", "rotateY(0deg)");
                    } else if (window.duelLastCoinResult === "Cruz") {
                        $(".coin-action-btn").find(".coin-inner").css("transform", "rotateY(180deg)");
                    }
                }
            };

            // Ejecutor cinemático de animación de dado móvil (100% 2D con imágenes)
            window.executeCinematicDiceRoll = function(turnPlayer, rollResult, shouldBroadcast = true) {
                const playerSuffix = (turnPlayer === "player1" ? "P1" : "P2");
                const customDice = (state.deckDice && state.deckDice[turnPlayer]) ? state.deckDice[turnPlayer] : null;

                if (shouldBroadcast) {
                    sendGameAction(`[${playerSuffix}] Está lanzando un dado...`);
                    try {
                        if (typeof commChannel !== "undefined" && commChannel && typeof commChannel.send === "function") {
                            commChannel.send({
                                type: 'broadcast',
                                event: 'dice_coin_sync',
                                payload: { type: 'dice', turnPlayer: turnPlayer, result: rollResult }
                            });
                        }
                    } catch (e) {
                        console.warn("Could not broadcast dice sync:", e);
                    }
                }

                // Close mobile accessories panel immediately so user sees the toss animation
                $('#accessories-collapsible-panel').fadeOut(150);

                const $overlay = $("#duel-toss-overlay");
                const $title = $("#duel-toss-title");
                const $stage = $("#duel-toss-stage");
                const $resultText = $("#duel-toss-result-text");

                $title.text(`[${playerSuffix}] Lanzamiento de Dado`);
                $resultText.css({ opacity: 0, transform: "scale(0.6)" }).text("");
                $stage.empty();

                const rollDuration = 1800; // Roll duration before stopping

                if (customDice) {
                    let diceFaceImg = customDice;
                    let parsedDiceFaces = null;
                    if (typeof customDice === 'string' && customDice.startsWith('{') && customDice.includes('}')) {
                        try {
                            parsedDiceFaces = JSON.parse(customDice);
                            diceFaceImg = parsedDiceFaces[rollResult] || parsedDiceFaces['1'] || diceFaceImg;
                        } catch (_) {}
                    }
                    $stage.html(`
                        <div id="toss-dice-2d" style="width: 120px; height: 120px; border-radius: 16px; overflow: hidden; box-shadow: 0 0 25px rgba(0,210,255,0.6); display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.5); border: 2px solid #00d2ff; animation: diceRollAnimation 1.2s infinite ease-in-out;">
                            <img id="toss-dice-img" src="${diceFaceImg}" style="width: 100%; height: 100%; object-fit: contain;">
                        </div>
                    `);
                    if (parsedDiceFaces) {
                        const diceKeys = Object.keys(parsedDiceFaces);
                        let flipCount = 0;
                        const diceCycleInterval = setInterval(() => {
                            flipCount++;
                            const randKey = diceKeys[flipCount % diceKeys.length];
                            if (parsedDiceFaces[randKey]) {
                                $("#toss-dice-img").attr("src", parsedDiceFaces[randKey]);
                            }
                        }, 120);
                        setTimeout(() => {
                            clearInterval(diceCycleInterval);
                            const finalFace = parsedDiceFaces[rollResult] || diceFaceImg;
                            $("#toss-dice-img").attr("src", finalFace);
                            $("#toss-dice-2d").css({ "animation": "none", "transform": "scale(1.08)" });
                        }, rollDuration);
                    } else {
                        setTimeout(() => {
                            $("#toss-dice-2d").css({ "animation": "none", "transform": "scale(1.08)" });
                        }, rollDuration);
                    }
                } else {
                    $stage.html(`
                        <div id="toss-dice-default" style="width: 100px; height: 100px; border-radius: 16px; background: radial-gradient(circle at center, rgba(0, 210, 255, 0.4) 0%, rgba(10, 15, 22, 0.95) 100%); border: 3px solid #00d2ff; display: flex; align-items: center; justify-content: center; font-family: 'Orbitron', sans-serif; font-size: 3rem; font-weight: 900; color: #00d2ff; box-shadow: 0 0 30px rgba(0,210,255,0.7); animation: diceRollAnimation 1.2s infinite ease-in-out;">
                            1
                        </div>
                    `);
                    let tempVal = 1;
                    const numInterval = setInterval(() => {
                        tempVal = (tempVal % 6) + 1;
                        $("#toss-dice-default").text(tempVal);
                    }, 80);
                    setTimeout(() => {
                        clearInterval(numInterval);
                        $("#toss-dice-default").css("animation", "none").text(rollResult);
                    }, rollDuration);
                }

                $overlay.fadeIn(200).css("display", "flex");

                // Reveal result only when the dice stops spinning
                setTimeout(() => {
                    $resultText.text(`Resultado: ${rollResult}`).css({ opacity: 1, transform: "scale(1.15)" });
                    if (shouldBroadcast) {
                        sendGameAction(`[${playerSuffix}] Lanzó un dado y obtuvo: 🎲 ${rollResult}`);
                    }
                }, rollDuration + 50);

                // Hold result for 2 seconds after stopping before closing overlay and persisting result to panel
                setTimeout(() => {
                    window.duelLastDiceResult = rollResult;
                    window.renderAccessoryResultsInPanel();
                    $overlay.fadeOut(250);
                }, rollDuration + 2050);
            };

            // Ejecutor cinemático de animación de moneda móvil (100% 2D con imágenes)
            window.executeCinematicCoinFlip = function(turnPlayer, coinResult, shouldBroadcast = true) {
                const playerSuffix = (turnPlayer === "player1" ? "P1" : "P2");
                const customCoin = (state.deckCoins && state.deckCoins[turnPlayer]) ? state.deckCoins[turnPlayer] : null;

                if (shouldBroadcast) {
                    sendGameAction(`[${playerSuffix}] Está lanzando una moneda...`);
                    try {
                        if (typeof commChannel !== "undefined" && commChannel && typeof commChannel.send === "function") {
                            commChannel.send({
                                type: 'broadcast',
                                event: 'dice_coin_sync',
                                payload: { type: 'coin', turnPlayer: turnPlayer, result: coinResult }
                            });
                        }
                    } catch (e) {
                        console.warn("Could not broadcast coin sync:", e);
                    }
                }

                // Close mobile accessories panel immediately so user sees the toss animation
                $('#accessories-collapsible-panel').fadeOut(150);

                const $overlay = $("#duel-toss-overlay");
                const $title = $("#duel-toss-title");
                const $stage = $("#duel-toss-stage");
                const $resultText = $("#duel-toss-result-text");

                $title.text(`[${playerSuffix}] Lanzamiento de Moneda`);
                $resultText.css({ opacity: 0, transform: "scale(0.6)" }).text("");
                $stage.empty();

                const flipDuration = 1800; // Flip duration before stopping

                if (customCoin) {
                    let headsImg = customCoin;
                    let tailsImg = customCoin;
                    if (typeof customCoin === 'string' && customCoin.startsWith('{') && customCoin.includes('}')) {
                        try {
                            const parsed = JSON.parse(customCoin);
                            headsImg = parsed.heads || parsed.cara || headsImg;
                            tailsImg = parsed.tails || parsed.cruz || tailsImg;
                        } catch (_) {}
                    }
                    $stage.html(`
                        <div id="toss-coin-2d" class="tcg-coin" style="width: 130px; height: 130px; perspective: 1000px;">
                            <div class="coin-inner" style="width: 100%; height: 100%; position: relative; transform-style: preserve-3d; animation: coinFlipAnimation 1.2s infinite ease-in-out;">
                                <div class="coin-front" style="position: absolute; width: 100%; height: 100%; backface-visibility: hidden; border-radius: 50%; overflow: hidden; border: 3px solid #ffd700; box-shadow: 0 0 25px rgba(255,215,0,0.6); background: transparent;">
                                    <img src="${headsImg}" style="width: 100%; height: 100%; object-fit: contain;">
                                </div>
                                <div class="coin-back" style="position: absolute; width: 100%; height: 100%; backface-visibility: hidden; transform: rotateY(180deg); border-radius: 50%; overflow: hidden; border: 3px solid #ffd700; box-shadow: 0 0 25px rgba(255,215,0,0.6); background: transparent;">
                                    <img src="${tailsImg}" style="width: 100%; height: 100%; object-fit: contain;">
                                </div>
                            </div>
                        </div>
                    `);
                    setTimeout(() => {
                        const finalAngle = (coinResult === "Cara") ? "rotateY(0deg)" : "rotateY(180deg)";
                        $("#toss-coin-2d .coin-inner").css({ "animation": "none", "transform": finalAngle });
                    }, flipDuration);
                } else {
                    $stage.html(`
                        <div class="tcg-coin flipping" style="width: 120px; height: 120px;">
                            <div class="coin-inner" style="animation: coinFlipAnimation 1.2s infinite ease-in-out;">
                                <div class="coin-front" style="font-size: 1.3rem;">Cara</div>
                                <div class="coin-back" style="font-size: 1.3rem;">Cruz</div>
                            </div>
                        </div>
                    `);
                    setTimeout(() => {
                        const finalAngle = (coinResult === "Cara") ? "rotateY(0deg)" : "rotateY(180deg)";
                        $(".coin-inner").css({ "animation": "none", "transform": finalAngle });
                    }, flipDuration);
                }

                $overlay.fadeIn(200).css("display", "flex");

                // Reveal result only when the coin stops spinning
                setTimeout(() => {
                    $resultText.text(`Resultado: ${coinResult}`).css({ opacity: 1, transform: "scale(1.15)" });
                    if (shouldBroadcast) {
                        sendGameAction(`[${playerSuffix}] Lanzó una moneda y obtuvo: 🪙 ${coinResult}`);
                    }
                }, flipDuration + 50);

                // Hold result for 2 seconds after stopping before closing overlay and persisting result to panel
                setTimeout(() => {
                    window.duelLastCoinResult = coinResult;
                    window.renderAccessoryResultsInPanel();
                    $overlay.fadeOut(250);
                }, flipDuration + 2050);
            };

            // 1. Dice Roll Logic (50% / uniforme 1 a 6)
            $(".dice-action-btn").click(function() {
                if ($("#duel-toss-overlay").is(":visible")) return;
                const turnPlayer = state.activeTurn || "player1";
                const calculatedRoll = Math.floor(Math.random() * 6) + 1;
                window.executeCinematicDiceRoll(turnPlayer, calculatedRoll, true);
            });

            // 2. Coin Flip Logic (50% Cara / 50% Cruz)
            $(".coin-action-btn").click(function() {
                if ($("#duel-toss-overlay").is(":visible")) return;
                const turnPlayer = state.activeTurn || "player1";
                const isHeads = Math.random() < 0.5;
                const calculatedCoin = isHeads ? "Cara" : "Cruz";
                window.executeCinematicCoinFlip(turnPlayer, calculatedCoin, true);
            });

            // 3. Spawning Token Cards with Selective Zone Placing (Yu-Gi-Oh!)
            $(".token-action-btn").click(function() {
                // Collapse the mobile sidebar panel to clearly view the popup and the playmat
                $(".duel-sidebar").removeClass("mobile-sidebar-active");

                const turnPlayerKey = state.activeTurn || "player1";
                const pSuffix = turnPlayerKey === "player1" ? 1 : 2;

                const userTokens = state.deckTokens && state.deckTokens[turnPlayerKey] ? state.deckTokens[turnPlayerKey] : null;

                let availableTokens = [];
                if (Array.isArray(userTokens) && userTokens.length > 0) {
                    availableTokens = userTokens;
                } else if (typeof userTokens === 'string' && userTokens.trim() !== '') {
                    availableTokens = [
                        { name: "Token Personalizado", imageUrl: userTokens, description: "Token Seleccionado del Deck." }
                    ];
                } else {
                    availableTokens = [
                        { name: "Ficha de Monstruo (Token)", imageUrl: "img/token.png", description: "Ficha Especial." }
                    ];
                }

                function spawnTokenWithAction(token, actionType) {
                    const isDefense = actionType === "defense";
                    const newTokenObj = {
                        instanceId: `token_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
                        name: token.name || "Token",
                        imageUrl: token.imageUrl || token.image_url || "img/token.png",
                        owner: turnPlayerKey,
                        controller: turnPlayerKey,
                        zone: `monster_${pSuffix}_3`, // placeholder
                        faceDown: false,
                        tapped: isDefense,
                        counters: 0,
                        attachedTo: null,
                        x: 430,
                        y: pSuffix === 1 ? 320 : 160,
                        z: state.cards.length + 10,
                        isExtra: false,
                        isToken: true,
                        description: token.description || token.effect || "Ficha Especial."
                    };

                    state.cards.push(newTokenObj);

                    setTimeout(() => {
                        startGraphicalTargeting(newTokenObj, actionType);
                        sendGameAction(`Está invocando de forma especial un Token (${isDefense ? 'Defensa' : 'Ataque'}): 🌟 ${token.name}`);
                    }, 200);
                }

                let tokensHtml = '<div style="display: flex; flex-wrap: wrap; gap: 15px; justify-content: center; max-height: 380px; overflow-y: auto; padding: 10px 5px;">';
                availableTokens.forEach((t, idx) => {
                    const imgUrl = t.imageUrl || t.image_url || "img/token.png";
                    tokensHtml += `
                        <div class="extra-deck-card-container token-popup-container" data-token-idx="${idx}">
                            <img src="${imgUrl}" alt="${t.name || 'Token'}">
                            <div class="extra-deck-card-hover-overlay" style="flex-direction: column; gap: 8px;">
                                <button class="extra-card-action-btn btn-token-spawn-summon" data-token-idx="${idx}" style="background: #ffd32d; color: #000;">Invocar</button>
                                <button class="extra-card-action-btn btn-token-spawn-def" data-token-idx="${idx}" style="background: #2ec4b6; color: #fff;">Defensa</button>
                            </div>
                        </div>
                    `;
                });
                tokensHtml += '</div>';

                const turnTitle = turnPlayerKey === "player1" ? "Tokens (Jugador 1)" : "Tokens (Jugador 2)";

                Swal.fire({
                    title: turnTitle,
                    html: tokensHtml,
                    showConfirmButton: false,
                    showCancelButton: true,
                    cancelButtonText: 'Cerrar',
                    cancelButtonColor: '#ff4a4a',
                    background: '#12181e',
                    color: '#fff',
                    didOpen: () => {
                        $(".token-popup-container").off("click").on("click", function(e) {
                            if ($(e.target).closest(".btn-token-spawn-summon, .btn-token-spawn-def").length) {
                                return;
                            }
                            e.preventDefault();
                            e.stopPropagation();
                            if ($(this).hasClass("active-menu")) {
                                $(this).removeClass("active-menu");
                            } else {
                                $(".token-popup-container").removeClass("active-menu");
                                $(this).addClass("active-menu");
                            }
                        });

                        $(".btn-token-spawn-summon").off("click").on("click", function(e) {
                            e.preventDefault();
                            e.stopPropagation();
                            const container = $(this).closest(".token-popup-container");
                            if (!container.hasClass("active-menu")) {
                                $(".token-popup-container").removeClass("active-menu");
                                container.addClass("active-menu");
                                return;
                            }
                            const idx = $(this).data("token-idx");
                            const selectedToken = availableTokens[idx];
                            if (selectedToken) {
                                Swal.close();
                                spawnTokenWithAction(selectedToken, "summon");
                            }
                        });

                        $(".btn-token-spawn-def").off("click").on("click", function(e) {
                            e.preventDefault();
                            e.stopPropagation();
                            const container = $(this).closest(".token-popup-container");
                            if (!container.hasClass("active-menu")) {
                                $(".token-popup-container").removeClass("active-menu");
                                container.addClass("active-menu");
                                return;
                            }
                            const idx = $(this).data("token-idx");
                            const selectedToken = availableTokens[idx];
                            if (selectedToken) {
                                Swal.close();
                                spawnTokenWithAction(selectedToken, "defense");
                            }
                        });
                    }
                });
            });

            // 4. Custom Drag-and-Drop Counter Handlers
            let activeCounterDragVal = null; // null for YGO, integer (10, 20... 100) for Pokémon, or object for CUSTOM_ATK_DEF / REMOVE_ATK_DEF

            $(document).on("dragstart", ".counter-source, .custom-atk-def-source, .custom-atk-def-badge", function(e) {
                $(".duel-sidebar").removeClass("mobile-sidebar-active");
                $("#accessories-collapsible-panel").fadeOut(150);
                if ($(this).hasClass("custom-atk-def-source")) {
                    const $parent = $(this).closest(".accessories-section");
                    const atk = parseInt($parent.find(".custom-atk-input").val()) || 0;
                    const def = parseInt($parent.find(".custom-def-input").val()) || 0;
                    activeCounterDragVal = { type: "CUSTOM_ATK_DEF", atk: atk, def: def };
                    if (e.originalEvent.dataTransfer) {
                        e.originalEvent.dataTransfer.setData("text/plain", "custom_atk_def");
                    }
                } else if ($(this).hasClass("custom-atk-def-badge")) {
                    const instId = $(this).data("instance-id");
                    activeCounterDragVal = { type: "REMOVE_ATK_DEF", cardInstanceId: instId };
                    if (e.originalEvent.dataTransfer) {
                        e.originalEvent.dataTransfer.setData("text/plain", "remove_atk_def");
                    }
                } else {
                    // Determine counter type
                    if ($(this).hasClass("ygo-placed-counter")) {
                        const instId = $(this).data("instance-id");
                        const cPlayer = $(this).data("player") || 'player1';
                        activeCounterDragVal = { type: "MOVE_YGO_COUNTER", cardInstanceId: instId, player: cPlayer };
                    } else if ($(this).hasClass("ygo-counter-source")) {
                        const pKey = (typeof currentRole !== 'undefined' && currentRole === 'player2') ? 'player2' : 'player1';
                        let customImg = $(this).attr("data-design") || null;
                        if (!customImg) {
                            const raw = (state.deckCounters && state.deckCounters[pKey]) ? state.deckCounters[pKey] : null;
                            const parsed = window.optimizeDeckCounters ? window.optimizeDeckCounters(raw) : (raw ? [raw] : []);
                            customImg = parsed.length > 0 ? parsed[0] : null;
                        }
                        activeCounterDragVal = { type: "YGO", player: pKey, design: customImg };
                    } else {
                        activeCounterDragVal = parseInt($(this).data("val"));
                    }

                    // Keep clone image invisible or custom
                    if (e.originalEvent.dataTransfer) {
                        e.originalEvent.dataTransfer.setData("text/plain", "counter");
                    }
                }
            });

            // Allow drop targets
            $(document).on("dragover", ".duel-card", function(e) {
                e.preventDefault();
            });

            $(document).on("dragover", "#playmat, body", function(e) {
                e.preventDefault();
            });

            $(document).on("drop", "#playmat, body", function(e) {
                if (activeCounterDragVal && activeCounterDragVal.type === "REMOVE_ATK_DEF") {
                    e.preventDefault();
                    const oldCard = state.cards.find(c => c.instanceId === activeCounterDragVal.cardInstanceId);
                    if (oldCard) {
                        delete oldCard.customAtkDef;
                        sendGameAction(`Quitó ATK/DEF personalizado de ${oldCard.name}`);
                        window.renderAllCards();
                    }
                    activeCounterDragVal = null;
                } else if (activeCounterDragVal && activeCounterDragVal.type === "MOVE_YGO_COUNTER") {
                    e.preventDefault();
                    const targetEl = document.elementFromPoint(e.clientX || (e.originalEvent && e.originalEvent.clientX), e.clientY || (e.originalEvent && e.originalEvent.clientY));
                    const droppedOnCard = $(targetEl).closest(".duel-card");
                    const sourceCard = state.cards.find(c => c.instanceId === activeCounterDragVal.cardInstanceId);

                    if (sourceCard && (!droppedOnCard.length || droppedOnCard.data("instance-id") !== sourceCard.instanceId)) {
                        if (droppedOnCard.length) {
                            const targetInstId = droppedOnCard.data("instance-id");
                            const targetCard = state.cards.find(c => c.instanceId === targetInstId);
                            if (targetCard) {
                                let movedItem = null;
                                if (sourceCard.placedCounters && sourceCard.placedCounters.length > 0) {
                                    movedItem = sourceCard.placedCounters.pop();
                                    sourceCard.counters = sourceCard.placedCounters.length;
                                } else {
                                    sourceCard.counters = Math.max(0, (sourceCard.counters || 0) - 1);
                                }
                                if (!targetCard.placedCounters) targetCard.placedCounters = [];
                                targetCard.placedCounters.push({
                                    id: movedItem?.id || `cnt_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
                                    player: movedItem?.player || activeCounterDragVal.player || 'player1',
                                    design: movedItem?.design || (state.deckCounters && state.deckCounters[movedItem?.player || 'player1']) || null
                                });
                                targetCard.counters = targetCard.placedCounters.length;
                                sendGameAction(`Movió 1 contador de ${sourceCard.name} a ${targetCard.name}`);
                            }
                        } else {
                            if (sourceCard.placedCounters && sourceCard.placedCounters.length > 0) {
                                sourceCard.placedCounters.pop();
                                sourceCard.counters = sourceCard.placedCounters.length;
                            } else {
                                sourceCard.counters = Math.max(0, (sourceCard.counters || 0) - 1);
                            }
                            sendGameAction(`Quitó 1 contador de ${sourceCard.name} (Restante: ${sourceCard.counters})`);
                        }
                        window.renderAllCards();
                    }
                    activeCounterDragVal = null;
                }
            });

            $(document).on("drop", ".duel-card", function(e) {
                e.preventDefault();
                e.stopPropagation();

                const instId = $(this).data("instance-id");
                const cardObj = state.cards.find(c => c.instanceId === instId);
                if (!cardObj) return;

                if (activeCounterDragVal && activeCounterDragVal.type === "CUSTOM_ATK_DEF") {
                    cardObj.customAtkDef = {
                        atk: activeCounterDragVal.atk,
                        def: activeCounterDragVal.def
                    };
                    sendGameAction(`Colocó ATK/DEF personalizado en ${cardObj.name} (ATK: ${cardObj.customAtkDef.atk} / DEF: ${cardObj.customAtkDef.def})`);
                } else if (activeCounterDragVal && activeCounterDragVal.type === "REMOVE_ATK_DEF") {
                    const oldCard = state.cards.find(c => c.instanceId === activeCounterDragVal.cardInstanceId);
                    if (oldCard && oldCard.instanceId !== cardObj.instanceId) {
                        cardObj.customAtkDef = { ...oldCard.customAtkDef };
                        delete oldCard.customAtkDef;
                        sendGameAction(`Movió ATK/DEF personalizado de ${oldCard.name} a ${cardObj.name}`);
                    }
                } else if (activeCounterDragVal === "YGO" || (activeCounterDragVal && activeCounterDragVal.type === "YGO")) {
                    if (!isYGOLayout(state.layout)) return;
                    if (!cardObj.placedCounters) cardObj.placedCounters = [];
                    const pKey = activeCounterDragVal.player || ((typeof currentRole !== 'undefined' && currentRole === 'player2') ? 'player2' : 'player1');
                    const customImg = activeCounterDragVal.design !== undefined ? activeCounterDragVal.design : ((state.deckCounters && state.deckCounters[pKey]) ? state.deckCounters[pKey] : null);
                    cardObj.placedCounters.push({
                        id: `cnt_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
                        player: pKey,
                        design: customImg
                    });
                    cardObj.counters = cardObj.placedCounters.length;
                    sendGameAction(`Colocó un contador en ${cardObj.name} (Total: ${cardObj.counters})`);
                } else if (typeof activeCounterDragVal === "number") {
                    if (state.layout !== 'pokemon') return;
                    if (!cardObj.pokemonDamageCounters) {
                        cardObj.pokemonDamageCounters = [];
                    }
                    cardObj.pokemonDamageCounters.push(activeCounterDragVal);

                    // Sum counters for overall Pokémon tracking
                    const totalDmg = cardObj.pokemonDamageCounters.reduce((a, b) => a + b, 0);
                    sendGameAction(`Agregó contador de daño de ${activeCounterDragVal} a ${cardObj.name} (Daño total: ${totalDmg})`);
                }

                window.renderAllCards();
                activeCounterDragVal = null;
            });

            // Fallback touch-friendly manual drag handler for mobiles
            let activeTouchDragSource = null;
            let $activeTouchDragClone = null;

            $(document).on("touchstart", ".counter-source, .custom-atk-def-source, .custom-atk-def-badge", function(e) {
                $(".duel-sidebar").removeClass("mobile-sidebar-active");
                $("#accessories-collapsible-panel").fadeOut(150);
                activeTouchDragSource = $(this);
                if (activeTouchDragSource.hasClass("custom-atk-def-source")) {
                    const $parent = activeTouchDragSource.closest(".accessories-section");
                    const atk = parseInt($parent.find(".custom-atk-input").val()) || 0;
                    const def = parseInt($parent.find(".custom-def-input").val()) || 0;
                    activeCounterDragVal = { type: "CUSTOM_ATK_DEF", atk: atk, def: def };
                } else if (activeTouchDragSource.hasClass("custom-atk-def-badge")) {
                    const instId = activeTouchDragSource.data("instance-id");
                    activeCounterDragVal = { type: "REMOVE_ATK_DEF", cardInstanceId: instId };
                } else if (activeTouchDragSource.hasClass("ygo-placed-counter")) {
                    const instId = activeTouchDragSource.data("instance-id");
                    const cPlayer = activeTouchDragSource.data("player") || 'player1';
                    activeCounterDragVal = { type: "MOVE_YGO_COUNTER", cardInstanceId: instId, player: cPlayer };
                } else {
                    const isYGO = activeTouchDragSource.hasClass("ygo-counter-source");
                    if (isYGO) {
                        const pKey = (typeof currentRole !== 'undefined' && currentRole === 'player2') ? 'player2' : 'player1';
                        let customImg = activeTouchDragSource.attr("data-design") || null;
                        if (!customImg) {
                            const raw = (state.deckCounters && state.deckCounters[pKey]) ? state.deckCounters[pKey] : null;
                            const parsed = window.optimizeDeckCounters ? window.optimizeDeckCounters(raw) : (raw ? [raw] : []);
                            customImg = parsed.length > 0 ? parsed[0] : null;
                        }
                        activeCounterDragVal = { type: "YGO", player: pKey, design: customImg };
                    } else {
                        activeCounterDragVal = parseInt(activeTouchDragSource.data("val"));
                    }
                }

                const coords = getEventCoords(e);
                $activeTouchDragClone = activeTouchDragSource.clone()
                    .addClass("dragging-counter-clone")
                    .css({
                        left: `${coords.x}px`,
                        top: `${coords.y}px`,
                        position: 'absolute',
                        pointerEvents: 'none',
                        zIndex: 1000000
                    })
                    .appendTo("body");
            });

            $(document).on("touchmove", function(e) {
                if (!$activeTouchDragClone) return;
                const coords = getEventCoords(e);
                $activeTouchDragClone.css({
                    left: `${coords.x}px`,
                    top: `${coords.y}px`
                });
            });

            $(document).on("touchend", function(e) {
                if (!$activeTouchDragClone) return;

                const coords = getEventCoords(e);
                $activeTouchDragClone.remove();
                $activeTouchDragClone = null;

                // Find element under touch point
                const targetEl = document.elementFromPoint(coords.clientX || coords.x, coords.clientY || coords.y);
                const cardElem = $(targetEl).closest(".duel-card");

                if (cardElem.length) {
                    const instId = cardElem.data("instance-id");
                    const cardObj = state.cards.find(c => c.instanceId === instId);
                    if (cardObj) {
                        if (activeCounterDragVal && activeCounterDragVal.type === "CUSTOM_ATK_DEF") {
                            cardObj.customAtkDef = {
                                atk: activeCounterDragVal.atk,
                                def: activeCounterDragVal.def
                            };
                            sendGameAction(`Colocó ATK/DEF personalizado en ${cardObj.name} (ATK: ${cardObj.customAtkDef.atk} / DEF: ${cardObj.customAtkDef.def})`);
                        } else if (activeCounterDragVal && activeCounterDragVal.type === "REMOVE_ATK_DEF") {
                            const oldCard = state.cards.find(c => c.instanceId === activeCounterDragVal.cardInstanceId);
                            if (oldCard && oldCard.instanceId !== cardObj.instanceId) {
                                cardObj.customAtkDef = { ...oldCard.customAtkDef };
                                delete oldCard.customAtkDef;
                                sendGameAction(`Movió ATK/DEF personalizado de ${oldCard.name} a ${cardObj.name}`);
                            }
                        } else if (activeCounterDragVal && activeCounterDragVal.type === "MOVE_YGO_COUNTER") {
                            const sourceCard = state.cards.find(c => c.instanceId === activeCounterDragVal.cardInstanceId);
                            if (sourceCard && sourceCard.instanceId !== cardObj.instanceId) {
                                let movedItem = null;
                                if (sourceCard.placedCounters && sourceCard.placedCounters.length > 0) {
                                    movedItem = sourceCard.placedCounters.pop();
                                    sourceCard.counters = sourceCard.placedCounters.length;
                                } else {
                                    sourceCard.counters = Math.max(0, (sourceCard.counters || 0) - 1);
                                }
                                if (!cardObj.placedCounters) cardObj.placedCounters = [];
                                cardObj.placedCounters.push({
                                    id: movedItem?.id || `cnt_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
                                    player: movedItem?.player || activeCounterDragVal.player || 'player1',
                                    design: movedItem?.design || (state.deckCounters && state.deckCounters[movedItem?.player || 'player1']) || null
                                });
                                cardObj.counters = cardObj.placedCounters.length;
                                sendGameAction(`Movió 1 contador de ${sourceCard.name} a ${cardObj.name}`);
                            }
                        } else if (activeCounterDragVal === "YGO" || (activeCounterDragVal && activeCounterDragVal.type === "YGO")) {
                            if (isYGOLayout(state.layout)) {
                                if (!cardObj.placedCounters) cardObj.placedCounters = [];
                                const pKey = activeCounterDragVal.player || ((typeof currentRole !== 'undefined' && currentRole === 'player2') ? 'player2' : 'player1');
                                const customImg = activeCounterDragVal.design !== undefined ? activeCounterDragVal.design : ((state.deckCounters && state.deckCounters[pKey]) ? state.deckCounters[pKey] : null);
                                cardObj.placedCounters.push({
                                    id: `cnt_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
                                    player: pKey,
                                    design: customImg
                                });
                                cardObj.counters = cardObj.placedCounters.length;
                                sendGameAction(`Colocó un contador en ${cardObj.name} (Total: ${cardObj.counters})`);
                            }
                        } else if (typeof activeCounterDragVal === "number") {
                            if (state.layout === 'pokemon') {
                                if (!cardObj.pokemonDamageCounters) {
                                    cardObj.pokemonDamageCounters = [];
                                }
                                cardObj.pokemonDamageCounters.push(activeCounterDragVal);
                                const totalDmg = cardObj.pokemonDamageCounters.reduce((a, b) => a + b, 0);
                                sendGameAction(`Agregó contador de daño de ${activeCounterDragVal} a ${cardObj.name} (Daño total: ${totalDmg})`);
                            }
                        }
                        window.renderAllCards();
                    }
                } else {
                    // Touch dropped outside any card
                    if (activeCounterDragVal && activeCounterDragVal.type === "REMOVE_ATK_DEF") {
                        const oldCard = state.cards.find(c => c.instanceId === activeCounterDragVal.cardInstanceId);
                        if (oldCard) {
                            delete oldCard.customAtkDef;
                            sendGameAction(`Quitó ATK/DEF personalizado de ${oldCard.name}`);
                            window.renderAllCards();
                        }
                    } else if (activeCounterDragVal && activeCounterDragVal.type === "MOVE_YGO_COUNTER") {
                        const sourceCard = state.cards.find(c => c.instanceId === activeCounterDragVal.cardInstanceId);
                        if (sourceCard) {
                            sourceCard.counters = Math.max(0, (sourceCard.counters || 0) - 1);
                            sendGameAction(`Quitó 1 contador de ${sourceCard.name} (Restante: ${sourceCard.counters})`);
                            window.renderAllCards();
                        }
                    }
                }

                activeTouchDragSource = null;
                activeCounterDragVal = null;
            });

            // Override original renderAllCards to draw our stacked counters overlay cleanly
            const baseRenderAllCards = window.renderAllCards;
            window.renderAllCards = function() {
                baseRenderAllCards();

                // Inject Custom Counters
                state.cards.forEach(card => {
                    const $card = $(`#${card.instanceId}`);
                    if (!$card.length) return;

                    // Remove legacy single counter badge if needed, but we keep it safe.
                    // Instead, let's inject a beautiful clean stacked indicator overlay.
                    $card.find(".card-counter-container").remove();
                    $card.find(".counter-tooltip").remove();

                    const styleOverride = card.counterPosition
                        ? `style="left: ${card.counterPosition.left}px; top: ${card.counterPosition.top}px; bottom: auto; transform: none;"`
                        : "";

                    if (isYGOLayout(state.layout)) {
                        if (!card.placedCounters) card.placedCounters = [];
                        if (typeof card.counters !== 'undefined' && card.placedCounters.length !== card.counters) {
                            while (card.placedCounters.length < card.counters) {
                                const pK = (typeof currentRole !== 'undefined' && currentRole === 'player2') ? 'player2' : 'player1';
                                card.placedCounters.push({
                                    id: `cnt_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
                                    player: pK,
                                    design: (state.deckCounters && state.deckCounters[pK]) || null
                                });
                            }
                            while (card.placedCounters.length > card.counters) {
                                card.placedCounters.pop();
                            }
                        }
                        card.counters = card.placedCounters.length;

                        // Group per player
                        const mGroups = {};
                        card.placedCounters.forEach(cnt => {
                            const pKey = cnt.player || 'player1';
                            if (!mGroups[pKey]) {
                                mGroups[pKey] = {
                                    player: pKey,
                                    count: 0,
                                    design: cnt.design || (state.deckCounters && state.deckCounters[pKey]) || null
                                };
                            }
                            mGroups[pKey].count++;
                        });

                        const mGroupKeys = Object.keys(mGroups);
                        if (mGroupKeys.length === 1) {
                            const g = mGroups[mGroupKeys[0]];
                            const customStyle = g.design
                                ? `background-image: url('${g.design}'); background-size: contain; background-repeat: no-repeat; background-position: center; border: none; text-shadow: 0 0 4px #000, 0 0 6px #000, 1px 1px 2px #000; color: #fff; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.85)); border-radius: 0;`
                                : `background: radial-gradient(circle, #ffeaa7 0%, #fdcb6e 60%, #e17055 100%); border: 2px solid #fff; color: #2d3436; border-radius: 50%;`;
                            $card.append(`
                                <div class="card-counter-badge counter-source ygo-placed-counter" data-instance-id="${card.instanceId}" data-player="${g.player}" draggable="true" style="position: absolute; top: -6px; right: -6px; width: 26px; height: 26px; font-weight: bold; font-size: 0.8rem; display: flex; align-items: center; justify-content: center; z-index: 100; cursor: grab; user-select: none; ${customStyle}" title="Total: ${g.count}">
                                    ${g.count}
                                </div>
                            `);
                        } else if (mGroupKeys.length > 1) {
                            mGroupKeys.forEach((pKey, gIdx) => {
                                const g = mGroups[pKey];
                                const customStyle = g.design
                                    ? `background-image: url('${g.design}'); background-size: contain; background-repeat: no-repeat; background-position: center; border: none; text-shadow: 0 0 4px #000, 0 0 6px #000, 1px 1px 2px #000; color: #fff; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.85)); border-radius: 0;`
                                    : (pKey === 'player1' ? 'background: linear-gradient(135deg, #00d2ff, #0055ff); border: 2px solid #fff; color: #fff; border-radius: 50%;' : 'background: linear-gradient(135deg, #ff1b6b, #9333ea); border: 2px solid #fff; color: #fff; border-radius: 50%;');
                                const rightOffset = -6 - (gIdx * 30);
                                $card.append(`
                                    <div class="card-counter-badge counter-source ygo-placed-counter" data-instance-id="${card.instanceId}" data-player="${g.player}" draggable="true" style="position: absolute; top: -6px; right: ${rightOffset}px; width: 26px; height: 26px; font-weight: bold; font-size: 0.8rem; display: flex; align-items: center; justify-content: center; z-index: 100; cursor: grab; user-select: none; ${customStyle}" title="Total ${pKey === 'player1' ? 'J1' : 'J2'}: ${g.count}">
                                        ${g.count}
                                    </div>
                                `);
                            });
                        }
                    } else {
                        // Pokémon Layout damage counters
                        const dmgArray = card.pokemonDamageCounters || [];
                        if (dmgArray.length > 0) {
                            let beadsHtml = "";
                            const totalDmg = dmgArray.reduce((a, b) => a + b, 0);
                            const visibleBeadsCount = Math.min(dmgArray.length, 4);

                            for (let i = 0; i < visibleBeadsCount; i++) {
                                const val = dmgArray[i];
                                let colorClass = "dmg-10";
                                if (val >= 50 && val < 80) colorClass = "dmg-50";
                                else if (val >= 80) colorClass = "dmg-80";

                                beadsHtml += `<div class="stacked-counter-bead poke-bead ${colorClass}" style="transform: translateX(${i * -4}px) translateY(${i * -2}px); z-index: ${10 - i};" data-idx="${i}">${val}</div>`;
                            }

                            // Inject visible damage total badge on top left of the card in addition to details
                            $card.append(`
                                <div class="pokemon-damage-badge">${totalDmg}</div>
                                <div class="card-counter-container" data-instance-id="${card.instanceId}" ${styleOverride}>
                                    ${beadsHtml}
                                    <div class="counter-tooltip">Daño Total: ${totalDmg}</div>
                                </div>
                            `);
                        }
                    }

                    // Render Custom ATK/DEF Badge if set (only for main cards, not attached cards)
                    $card.find(".custom-atk-def-badge").remove();
                    if (card.customAtkDef && !card.faceDown && !card.attachedTo && !$card.hasClass("attached-card-cascade")) {
                        $card.append(`
                            <div class="custom-atk-def-badge" draggable="true" data-instance-id="${card.instanceId}">
                                <span>ATK: <span class="atk-val">${card.customAtkDef.atk}</span></span>
                                <span>DEF: <span class="def-val">${card.customAtkDef.def}</span></span>
                            </div>
                        `);
                    }
                });
            };

            // Custom Keypad helper function for ATK/DEF
            function openCustomAtkDefKeypadModal(initialAtk, initialDef, titleText, onConfirm, showDeleteOption, onDelete) {
                let activeField = "atk";
                let currentAtk = initialAtk !== undefined && initialAtk !== null ? String(initialAtk) : "";
                let currentDef = initialDef !== undefined && initialDef !== null ? String(initialDef) : "";

                function updateDisplay() {
                    $("#keypad-atk-val").text(currentAtk || "0");
                    $("#keypad-def-val").text(currentDef || "0");
                    if (activeField === "atk") {
                        $("#keypad-atk-box").css({"border-color": "#ff4a4a", "background": "#3a2530"});
                        $("#keypad-def-box").css({"border-color": "#4f5f73", "background": "#2a3540"});
                    } else {
                        $("#keypad-atk-box").css({"border-color": "#4f5f73", "background": "#2a3540"});
                        $("#keypad-def-box").css({"border-color": "#00d2ff", "background": "#1e374d"});
                    }
                }

                const deleteBtnHtml = showDeleteOption ? `<button id="keypad-btn-delete" type="button" class="swal2-deny swal2-styled" style="background-color: #ff4a4a;">Eliminar</button>` : '';

                Swal.fire({
                    title: titleText || 'Ajustar ATK/DEF',
                    html: `
                        <div style="display: flex; gap: 15px; justify-content: center; margin-bottom: 15px;">
                            <div id="keypad-atk-box" style="flex: 1; padding: 10px; border: 2px solid #ff4a4a; border-radius: 8px; background: #3a2530; cursor: pointer; text-align: center;">
                                <div style="font-size: 0.75rem; color: #ff4a4a; font-weight: bold; margin-bottom: 4px;">ATK</div>
                                <div id="keypad-atk-val" style="font-size: 1.3rem; font-weight: bold; color: #fff;">0</div>
                            </div>
                            <div id="keypad-def-box" style="flex: 1; padding: 10px; border: 2px solid #4f5f73; border-radius: 8px; background: #2a3540; cursor: pointer; text-align: center;">
                                <div style="font-size: 0.75rem; color: #00d2ff; font-weight: bold; margin-bottom: 4px;">DEF</div>
                                <div id="keypad-def-val" style="font-size: 1.3rem; font-weight: bold; color: #fff;">0</div>
                            </div>
                        </div>

                        <!-- Quick preset buttons -->
                        <div style="display: flex; gap: 6px; justify-content: center; margin-bottom: 12px;">
                            <button type="button" class="keypad-preset-btn" data-val="100" style="padding: 4px 8px; font-size: 0.75rem; background: #2a3540; color: #ffd32d; border: 1px solid #4f5f73; border-radius: 4px; cursor: pointer;">+100</button>
                            <button type="button" class="keypad-preset-btn" data-val="500" style="padding: 4px 8px; font-size: 0.75rem; background: #2a3540; color: #ffd32d; border: 1px solid #4f5f73; border-radius: 4px; cursor: pointer;">+500</button>
                            <button type="button" class="keypad-preset-btn" data-val="1000" style="padding: 4px 8px; font-size: 0.75rem; background: #2a3540; color: #ffd32d; border: 1px solid #4f5f73; border-radius: 4px; cursor: pointer;">+1000</button>
                        </div>

                        <!-- Numeric Keypad Grid -->
                        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; max-width: 240px; margin: 0 auto;">
                            <button type="button" class="keypad-num-btn" data-num="1" style="padding: 12px; font-size: 1.1rem; font-weight: bold; background: #2a3540; color: #fff; border: 1px solid #4f5f73; border-radius: 6px; cursor: pointer;">1</button>
                            <button type="button" class="keypad-num-btn" data-num="2" style="padding: 12px; font-size: 1.1rem; font-weight: bold; background: #2a3540; color: #fff; border: 1px solid #4f5f73; border-radius: 6px; cursor: pointer;">2</button>
                            <button type="button" class="keypad-num-btn" data-num="3" style="padding: 12px; font-size: 1.1rem; font-weight: bold; background: #2a3540; color: #fff; border: 1px solid #4f5f73; border-radius: 6px; cursor: pointer;">3</button>
                            <button type="button" class="keypad-num-btn" data-num="4" style="padding: 12px; font-size: 1.1rem; font-weight: bold; background: #2a3540; color: #fff; border: 1px solid #4f5f73; border-radius: 6px; cursor: pointer;">4</button>
                            <button type="button" class="keypad-num-btn" data-num="5" style="padding: 12px; font-size: 1.1rem; font-weight: bold; background: #2a3540; color: #fff; border: 1px solid #4f5f73; border-radius: 6px; cursor: pointer;">5</button>
                            <button type="button" class="keypad-num-btn" data-num="6" style="padding: 12px; font-size: 1.1rem; font-weight: bold; background: #2a3540; color: #fff; border: 1px solid #4f5f73; border-radius: 6px; cursor: pointer;">6</button>
                            <button type="button" class="keypad-num-btn" data-num="7" style="padding: 12px; font-size: 1.1rem; font-weight: bold; background: #2a3540; color: #fff; border: 1px solid #4f5f73; border-radius: 6px; cursor: pointer;">7</button>
                            <button type="button" class="keypad-num-btn" data-num="8" style="padding: 12px; font-size: 1.1rem; font-weight: bold; background: #2a3540; color: #fff; border: 1px solid #4f5f73; border-radius: 6px; cursor: pointer;">8</button>
                            <button type="button" class="keypad-num-btn" data-num="9" style="padding: 12px; font-size: 1.1rem; font-weight: bold; background: #2a3540; color: #fff; border: 1px solid #4f5f73; border-radius: 6px; cursor: pointer;">9</button>
                            <button type="button" id="keypad-clear-btn" style="padding: 12px; font-size: 0.85rem; font-weight: bold; background: #3a2530; color: #ff4a4a; border: 1px solid #ff4a4a; border-radius: 6px; cursor: pointer;">C</button>
                            <button type="button" class="keypad-num-btn" data-num="0" style="padding: 12px; font-size: 1.1rem; font-weight: bold; background: #2a3540; color: #fff; border: 1px solid #4f5f73; border-radius: 6px; cursor: pointer;">0</button>
                            <button type="button" id="keypad-backspace-btn" style="padding: 12px; font-size: 1rem; font-weight: bold; background: #2a3540; color: #ffd32d; border: 1px solid #4f5f73; border-radius: 6px; cursor: pointer;"><i class="fas fa-backspace"></i></button>
                        </div>
                    `,
                    showCancelButton: true,
                    showConfirmButton: true,
                    confirmButtonText: 'Aplicar',
                    cancelButtonText: 'Cancelar',
                    background: '#12181e',
                    color: '#fff',
                    confirmButtonColor: '#ffd32d',
                    cancelButtonColor: '#6c757d',
                    didOpen: () => {
                        updateDisplay();

                        if (showDeleteOption) {
                            $(".swal2-actions").append(deleteBtnHtml);
                            $("#keypad-btn-delete").on("click", function() {
                                Swal.close();
                                if (onDelete) onDelete();
                            });
                        }

                        $("#keypad-atk-box").on("click", function() {
                            activeField = "atk";
                            updateDisplay();
                        });

                        $("#keypad-def-box").on("click", function() {
                            activeField = "def";
                            updateDisplay();
                        });

                        $(".keypad-num-btn").on("click", function() {
                            const num = $(this).data("num");
                            if (activeField === "atk") {
                                if (currentAtk === "0") currentAtk = String(num);
                                else currentAtk += String(num);
                            } else {
                                if (currentDef === "0") currentDef = String(num);
                                else currentDef += String(num);
                            }
                            updateDisplay();
                        });

                        $(".keypad-preset-btn").on("click", function() {
                            const val = parseInt($(this).data("val")) || 0;
                            if (activeField === "atk") {
                                const currentNum = parseInt(currentAtk) || 0;
                                currentAtk = String(currentNum + val);
                            } else {
                                const currentNum = parseInt(currentDef) || 0;
                                currentDef = String(currentNum + val);
                            }
                            updateDisplay();
                        });

                        $("#keypad-clear-btn").on("click", function() {
                            if (activeField === "atk") currentAtk = "";
                            else currentDef = "";
                            updateDisplay();
                        });

                        $("#keypad-backspace-btn").on("click", function() {
                            if (activeField === "atk") currentAtk = currentAtk.slice(0, -1);
                            else currentDef = currentDef.slice(0, -1);
                            updateDisplay();
                        });
                    },
                    preConfirm: () => {
                        return {
                            atk: parseInt(currentAtk) || 0,
                            def: parseInt(currentDef) || 0
                        };
                    }
                }).then((result) => {
                    if (result.isConfirmed && onConfirm) {
                        onConfirm(result.value.atk, result.value.def);
                    }
                });
            }

            // Click ATK/DEF sidebar inputs to adjust values with keypad
            $(document).on("click", ".custom-atk-input, .custom-def-input", function(e) {
                e.preventDefault();
                const $section = $(this).closest(".accessories-section");
                const $atkInput = $section.find(".custom-atk-input");
                const $defInput = $section.find(".custom-def-input");

                openCustomAtkDefKeypadModal(
                    $atkInput.val(),
                    $defInput.val(),
                    'Ajustar ATK/DEF Personalizado',
                    (atk, def) => {
                        $atkInput.val(atk);
                        $defInput.val(def);
                    },
                    false
                );
            });

            // Edit Custom ATK/DEF when badge on card is clicked
            $(document).on("click", ".custom-atk-def-badge", function(e) {
                e.preventDefault();
                e.stopPropagation();

                const instId = $(this).data("instance-id");
                const cardObj = state.cards.find(c => c.instanceId === instId);
                if (!cardObj || !cardObj.customAtkDef) return;

                openCustomAtkDefKeypadModal(
                    cardObj.customAtkDef.atk,
                    cardObj.customAtkDef.def,
                    `Modificar ATK/DEF - ${cardObj.name}`,
                    (newAtk, newDef) => {
                        cardObj.customAtkDef = { atk: newAtk, def: newDef };
                        sendGameAction(`Modificó ATK/DEF en ${cardObj.name} (ATK: ${newAtk} / DEF: ${newDef})`);
                        window.renderAllCards();
                    },
                    true,
                    () => {
                        delete cardObj.customAtkDef;
                        sendGameAction(`Quitó ATK/DEF personalizado de ${cardObj.name}`);
                        window.renderAllCards();
                    }
                );
            });

            // Remove/Click Individual counters easily
            $(document).on("click", ".card-counter-container .stacked-counter-bead", function(e) {
                e.preventDefault();
                e.stopPropagation();

                const instId = $(this).closest(".card-counter-container").data("instance-id");
                const cardObj = state.cards.find(c => c.instanceId === instId);
                if (!cardObj) return;

                if (isYGOLayout(state.layout)) {
                    cardObj.counters = Math.max(0, (cardObj.counters || 0) - 1);
                    sendGameAction(`Quitó un contador de ${cardObj.name} (Total restante: ${cardObj.counters})`);
                } else {
                    const idx = $(this).data("idx");
                    const dmgArray = cardObj.pokemonDamageCounters || [];
                    if (dmgArray.length > 0) {
                        const removedDmg = dmgArray.splice(idx !== undefined ? idx : dmgArray.length - 1, 1)[0];
                        const totalDmg = dmgArray.reduce((a, b) => a + b, 0);
                        sendGameAction(`Quitó un contador de daño de ${removedDmg} a ${cardObj.name} (Daño restante: ${totalDmg})`);
                    }
                }

                window.renderAllCards();
            });

            // Remove/Click static Pokemon damage total badge directly clears latest or heals 10
            $(document).on("click", ".pokemon-damage-badge", function(e) {
                e.preventDefault();
                e.stopPropagation();

                const instId = $(this).closest(".duel-card").data("instance-id");
                const cardObj = state.cards.find(c => c.instanceId === instId);
                if (!cardObj) return;

                const dmgArray = cardObj.pokemonDamageCounters || [];
                if (dmgArray.length > 0) {
                    const removedDmg = dmgArray.pop();
                    const totalDmg = dmgArray.reduce((a, b) => a + b, 0);
                    sendGameAction(`Quitó un contador de daño de ${removedDmg} a ${cardObj.name} (Daño restante: ${totalDmg})`);
                    window.renderAllCards();
                }
            });

            // Phase buttons manual selection
            $(".phase-btn").click(function() {
                const targetPhase = $(this).data("phase");
                state.activePhase = targetPhase;
                updateTurnUI();

                // Broadcast phase change
                sendTurnStateUpdate();
            });

            // End Turn Button Action
            $("#btn-end-turn").click(function() {
                // Swap Turn between player1 and player2
                state.activeTurn = state.activeTurn === 'player1' ? 'player2' : 'player1';
                // Reset phase to DP
                state.activePhase = 'DP';
                state.turnActionTaken = false; // Reset action taken state for the next turn

                // Clear all active attack arrows automatically on turn swap
                state.attacks = [];
                try {
                    if (typeof commChannel !== "undefined" && commChannel && typeof commChannel.send === "function") {
                        commChannel.send({
                            type: 'broadcast',
                            event: 'attack_sync',
                            payload: { attacks: [] }
                        });
                    }
                } catch (e) {
                    console.warn("Could not sync attack reset:", e);
                }
                if (typeof window.drawAttackArrows === "function") {
                    window.drawAttackArrows();
                }

                updateTurnUI();

                // Log turn change
                const turnLabel = state.activeTurn === 'player1' ? 'Jugador 1' : 'Jugador 2';
                appendGameLog('SYS', `Turno de: ${turnLabel}`);

                // Broadcast Turn/Phase change
                sendTurnStateUpdate();
            });

            // Helper to broadcast custom state updates
            function sendTurnStateUpdate() {
                const turnStateData = {
                    activeTurn: state.activeTurn,
                    activePhase: state.activePhase,
                    lp: state.lp,
                    turnActionTaken: state.turnActionTaken
                };
                try {
                    if (typeof commChannel !== "undefined" && commChannel && typeof commChannel.send === "function") {
                        commChannel.send({
                            type: 'broadcast',
                            event: 'turn_state_sync',
                            payload: turnStateData
                        });
                    }
                } catch (e) {
                    console.warn("Could not sync turn state:", e);
                }
            }

            // Life Points button controls (+, -, /2) with calculator entry
            $(".lp-btn").click(function() {
                const player = $(this).data("player"); // "p1" or "p2"
                const key = player === "p1" ? "player1" : "player2";
                const calcInputId = player === "p1" ? "#lp-calc-p1" : "#lp-calc-p2";
                const enteredValue = parseInt($(calcInputId).val()) || 0;

                if ($(this).hasClass("lp-btn-add")) {
                    state.lp[key] += enteredValue;
                    appendGameLog('SYS', `Sumó ${enteredValue} LP a ${player === "p1" ? "P1" : "P2"} (Total: ${state.lp[key]})`);
                    $(calcInputId).val(""); // Clear after calc
                } else if ($(this).hasClass("lp-btn-sub")) {
                    state.lp[key] = Math.max(0, state.lp[key] - enteredValue);
                    appendGameLog('SYS', `Restó ${enteredValue} LP a ${player === "p1" ? "P1" : "P2"} (Total: ${state.lp[key]})`);
                    $(calcInputId).val(""); // Clear after calc
                } else if ($(this).hasClass("lp-btn-half")) {
                    const originalLP = state.lp[key];
                    state.lp[key] = Math.ceil(state.lp[key] / 2);
                    appendGameLog('SYS', `Dividió a la mitad los LP de ${player === "p1" ? "P1" : "P2"} de ${originalLP} a ${state.lp[key]}`);
                }

                updateTurnUI();
                sendTurnStateUpdate();
            });

            // Open LP Calculator Modal on LP container click
            $(document).on("click", "#lp-counter-p1, .p1-lp-container", function(e) {
                openLPCalculator('p1');
            });
            $(document).on("click", "#lp-counter-p2, .p2-lp-container", function(e) {
                openLPCalculator('p2');
            });

            window.openLPCalculator = function(player) {
                const pKey = player === "p1" ? "player1" : "player2";
                const currentLP = state.lp[pKey];
                const playerLabel = player === "p1" ? "P1" : "P2";

                Swal.fire({
                    title: `Calculadora LP - ${playerLabel}`,
                    customClass: {
                        popup: 'calc-swal-popup'
                    },
                    html: `
                        <div style="font-family: 'Orbitron', sans-serif; font-size: 1.8rem; font-weight: 900; color: ${player === 'p1' ? 'var(--primary-color, #00d2ff)' : 'var(--secondary-color, #ff007f)'}; margin-bottom: 10px; background: rgba(0,0,0,0.4); padding: 8px; border-radius: 8px; text-shadow: 0 0 10px rgba(255,255,255,0.2);" id="calc-current-display">
                            ${currentLP} LP
                        </div>
                        <input type="text" id="calc-input-value" class="swal2-input" placeholder="0" autofocus style="text-align: center; font-size: 1.5rem; font-family: 'Orbitron', sans-serif; margin: 10px auto; width: 85%; background: #1e2530; color: #fff; border: 1.5px solid var(--primary-color, #00d2ff); border-radius: 8px;">

                        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 15px auto; max-width: 260px;">
                            <button class="btn btn-calc" data-val="7">7</button>
                            <button class="btn btn-calc" data-val="8">8</button>
                            <button class="btn btn-calc" data-val="9">9</button>
                            <button class="btn btn-calc" data-val="4">4</button>
                            <button class="btn btn-calc" data-val="5">5</button>
                            <button class="btn btn-calc" data-val="6">6</button>
                            <button class="btn btn-calc" data-val="1">1</button>
                            <button class="btn btn-calc" data-val="2">2</button>
                            <button class="btn btn-calc" data-val="3">3</button>
                            <button class="btn btn-calc" data-val="0">0</button>
                            <button class="btn btn-calc" data-val="00">00</button>
                            <button class="btn btn-calc" data-val="000">000</button>
                        </div>

                        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 10px auto; max-width: 260px;">
                            <button class="btn btn-calc-op btn-danger" data-op="sub">-</button>
                            <button class="btn btn-calc-op btn-success" data-op="add">+</button>
                            <button class="btn btn-calc-op btn-warning" data-op="half">/2</button>
                            <button class="btn btn-calc-clear btn-secondary">C</button>
                        </div>
                    `,
                    background: '#12181e',
                    color: '#fff',
                    showConfirmButton: false,
                    showCloseButton: true,
                    didOpen: () => {
                        const $input = $("#calc-input-value");
                        setTimeout(() => $input.focus(), 100);

                        $(".btn-calc").click(function() {
                            const val = $(this).data("val");
                            let curr = $input.val();
                            if (curr === "0") curr = "";
                            $input.val(curr + val);
                            $input.focus();
                        });

                        $(".btn-calc-clear").click(function() {
                            $input.val("");
                            $input.focus();
                        });

                        $(".btn-calc-op").click(function() {
                            const op = $(this).data("op");
                            const entered = parseInt($input.val()) || 0;
                            if (op === "add") {
                                applyLPOperation(player, '+', entered);
                            } else if (op === "sub") {
                                applyLPOperation(player, '-', entered);
                            } else if (op === "half") {
                                applyLPOperation(player, '/', 0);
                            }
                            Swal.close();
                        });

                        $(document).off("keydown.calc").on("keydown.calc", function(ke) {
                            if (ke.key === '+' || ke.key === 'Add') {
                                ke.preventDefault();
                                const entered = parseInt($input.val()) || 0;
                                applyLPOperation(player, '+', entered);
                                Swal.close();
                            } else if (ke.key === '-' || ke.key === 'Subtract') {
                                ke.preventDefault();
                                const entered = parseInt($input.val()) || 0;
                                applyLPOperation(player, '-', entered);
                                Swal.close();
                            } else if (ke.key === '/' || ke.key === 'Divide') {
                                ke.preventDefault();
                                applyLPOperation(player, '/', 0);
                                Swal.close();
                            } else if (ke.key === 'Enter') {
                                ke.preventDefault();
                                const entered = parseInt($input.val()) || 0;
                                applyLPOperation(player, '-', entered);
                                Swal.close();
                            } else if ((ke.key === 'c' || ke.key === 'C') && document.activeElement !== $input[0]) {
                                $input.val("");
                            }
                        });
                    },
                    willClose: () => {
                        $(document).off("keydown.calc");
                    }
                });
            };

            window.applyLPOperation = function(player, op, val) {
                const key = player === "p1" ? "player1" : "player2";
                const startValue = state.lp[key];
                let endValue = startValue;
                let diff = 0;
                let opType = 'none';

                if (op === '+') {
                    endValue = startValue + val;
                    diff = val;
                    opType = 'heal';
                    appendGameLog('SYS', `Sumó ${val} LP a ${player === "p1" ? "P1" : "P2"} (Total: ${endValue})`);
                } else if (op === '-') {
                    endValue = Math.max(0, startValue - val);
                    diff = startValue - endValue;
                    opType = 'damage';
                    appendGameLog('SYS', `Restó ${val} LP a ${player === "p1" ? "P1" : "P2"} (Total: ${endValue})`);
                } else if (op === '/') {
                    endValue = Math.ceil(startValue / 2);
                    diff = startValue - endValue;
                    opType = 'damage';
                    appendGameLog('SYS', `Dividió a la mitad los LP de ${player === "p1" ? "P1" : "P2"} de ${startValue} a ${endValue}`);
                }

                state.lp[key] = endValue;

                // Trigger LP Animation with colors
                const displayElId = player === "p1" ? "#lp-display-p1" : "#lp-display-p2";
                if (typeof window.animateLPCounter === "function") {
                    window.animateLPCounter(displayElId, startValue, endValue, opType === 'heal' ? 'lp-adding' : 'lp-subtracting');
                }

                updateTurnUI();
                sendTurnStateUpdate();
            };

            // 8. Decorate global helper functions in duelmobile.js
            let isDrawingAction = false;

            const originalDrawCards = window.drawCards;
            window.drawCards = function(playerKey, count) {
                const playerLabel = playerKey === "player1" ? "Jugador 1" : "Jugador 2";
                const cardsCount = count || 1;

                // Mark drawing action so Card Diff Tracker ignores moving to hand_X
                isDrawingAction = true;

                sendGameAction(`Robó ${cardsCount} carta(s)`);

                originalDrawCards.apply(this, arguments);

                // Turn action taken
                if (typeof window.markTurnActionTaken === "function") {
                    window.markTurnActionTaken();
                }

                setTimeout(() => { isDrawingAction = false; }, 600);
            };

            const originalShuffleDeck = window.shuffleDeck;
            window.shuffleDeck = function(playerKey) {
                sendGameAction(`Barajó su Deck`);
                originalShuffleDeck.apply(this, arguments);
            };

            const originalSetupPokemonPrizes = window.setupPokemonPrizes;
            window.setupPokemonPrizes = function(playerKey) {
                sendGameAction(`Colocó sus 6 cartas de Premio`);
                originalSetupPokemonPrizes.apply(this, arguments);
            };

            // Trigger gameplay action check
            window.markTurnActionTaken = function() {
                if (!state.turnActionTaken) {
                    state.turnActionTaken = true;
                    updateTurnUI();
                    sendTurnStateUpdate();
                }
            };

            // 9. Card State Diff Tracker
            let previousCardStates = {};

            function isFieldZone(zoneId) {
                if (!zoneId) return false;
                return !zoneId.startsWith("hand_") &&
                       !zoneId.startsWith("deck_") &&
                       !(zoneId.startsWith("extra_") && !zoneId.startsWith("extra_monster")) &&
                       !zoneId.startsWith("prize_") &&
                       !zoneId.startsWith("grave_") &&
                       !zoneId.startsWith("banished_");
            }

            function getZoneFriendlyName(zoneId) {
                if (!zoneId) return "Campo";
                if (zoneId.startsWith("hand_")) return "la Mano";
                if (zoneId.startsWith("deck_")) return "el Deck";
                if (zoneId.startsWith("extra_") && !zoneId.startsWith("extra_monster")) return "el Extra Deck";
                if (zoneId.startsWith("grave_")) {
                    return isYGOLayout(state.layout) ? "el Cementerio" : "la zona de Descarte";
                }
                if (zoneId.startsWith("banished_")) {
                    return isYGOLayout(state.layout) ? "la zona Desterrado" : "zona Removido";
                }
                if (zoneId.startsWith("prize_")) return "la zona de Premios";

                // Active slots mapping
                const zones = BOARD_LAYOUTS[state.layout];
                const zoneObj = zones.find(z => z.id === zoneId);
                return zoneObj ? `<b>${zoneObj.name}</b>` : "el Tablero";
            }

            function trackCardStates() {
                let currentStates = {};
                state.cards.forEach(card => {
                    currentStates[card.instanceId] = {
                        zone: card.zone,
                        faceDown: card.faceDown,
                        tapped: card.tapped,
                        counters: card.counters,
                        placedCounters: card.placedCounters ? JSON.parse(JSON.stringify(card.placedCounters)) : [],
                        pokemonDamageCounters: card.pokemonDamageCounters ? [...card.pokemonDamageCounters] : [],
                        attachedTo: card.attachedTo,
                        controller: card.controller
                    };
                });
                return currentStates;
            }

            // Wrap renderAllCards to perform automatic action logging on diff
            const originalRenderAllCards = window.renderAllCards;
            window.renderAllCards = function() {
                const oldStates = previousCardStates;
                const newStates = trackCardStates();

                // If this render is triggered by a remote sync, do not log or broadcast!
                if (window.isIncomingSync) {
                    previousCardStates = newStates;
                    originalRenderAllCards.apply(this, arguments);
                    return;
                }

                // If rendering or layout triggers, mark turn action if card locations changed
                if (Object.keys(oldStates).length > 0) {
                    let moved = false;
                    Object.keys(newStates).forEach(instId => {
                        const oldC = oldStates[instId];
                        const newC = newStates[instId];
                        if (oldC && newC && (oldC.zone !== newC.zone || oldC.faceDown !== newC.faceDown || oldC.tapped !== newC.tapped)) {
                            moved = true;
                        }
                    });
                    if (moved && typeof window.markTurnActionTaken === "function") {
                        window.markTurnActionTaken();
                    }
                }

                // Diff them
                Object.keys(newStates).forEach(instId => {
                    const oldC = oldStates[instId];
                    const newC = newStates[instId];
                    if (!oldC) return; // Ignore newly spawned or initial cards

                    const cardObj = state.cards.find(c => c.instanceId === instId);
                    if (!cardObj) return;

                    const wasPublic = !oldC.faceDown &&
                                      !oldC.zone.startsWith("hand_") &&
                                      !oldC.zone.startsWith("deck_") &&
                                      !oldC.zone.startsWith("prize_") &&
                                      !(oldC.zone.startsWith("extra_") && !oldC.zone.startsWith("extra_monster"));

                    const isNewPublic = !newC.faceDown &&
                                        !newC.zone.startsWith("hand_") &&
                                        !newC.zone.startsWith("deck_") &&
                                        !newC.zone.startsWith("prize_") &&
                                        !(newC.zone.startsWith("extra_") && !newC.zone.startsWith("extra_monster"));

                    // Escape variables for XSS protection
                    const escapedName = escapeHtml(cardObj.name);
                    const publicName = `<b>${escapedName}</b>`;
                    const privateName = "una carta";
                    const privateFaceDownName = "una carta boca abajo";

                    // A. Zone changes
                    if (oldC.zone !== newC.zone) {
                        // Skip if drawing cards is handling the log
                        if (isDrawingAction && newC.zone.startsWith("hand_")) return;

                        const oldZoneName = getZoneFriendlyName(oldC.zone);
                        const newZoneName = getZoneFriendlyName(newC.zone);

                        if (newC.zone.startsWith("grave_") || newC.zone.startsWith("banished_")) {
                            const nameToUse = (wasPublic || isNewPublic) ? publicName : privateName;
                            const actionLabel = newC.zone.startsWith("grave_") ? "Cementerio / Descarte" : "Desterró / Removió";
                            sendGameAction(`${actionLabel} a ${nameToUse} (desde ${oldZoneName})`);
                        } else if (newC.zone.startsWith("hand_") || newC.zone.startsWith("deck_") || (newC.zone.startsWith("extra_") && !newC.zone.startsWith("extra_monster")) || newC.zone.startsWith("prize_")) {
                            const nameToUse = wasPublic ? publicName : privateName;
                            let actionLabel = "Regresó";
                            let destLabel = "";
                            if (newC.zone.startsWith("hand_")) destLabel = "la mano";
                            else if (newC.zone.startsWith("prize_")) destLabel = "zona de Premios";
                            else destLabel = "el Deck";

                            sendGameAction(`${actionLabel} ${nameToUse} a ${destLabel} (desde ${oldZoneName})`);
                        } else {
                            // Moved to field slots
                            const isSet = newC.faceDown;
                            if (isSet) {
                                sendGameAction(`Colocó una carta boca abajo (Set) en ${newZoneName}`);
                            } else {
                                sendGameAction(`Invocó / Colocó a ${publicName} en ${newZoneName}`, null, true);
                            }
                        }
                    }
                    // B. Face-down status changes, tapped, counters, attachedTo, or controller switches
                    // Only track these if the card is currently in a public field zone!
                    else {
                        if (!isFieldZone(newC.zone)) {
                            return; // No peeking leaks for hands/deck/extra/prizes/etc.
                        }

                        if (oldC.faceDown !== newC.faceDown) {
                            if (newC.faceDown) {
                                sendGameAction(`volteó una carta boca abajo`);
                            } else {
                                sendGameAction(`volteó boca arriba a ${publicName}`, null, true);
                            }
                        }
                        // C. Tapped (Defense position) switches
                        else if (oldC.tapped !== newC.tapped) {
                            const posLabel = newC.tapped ? "Giro / Defensa" : "Vertical / Ataque";
                            const nameToUse = newC.faceDown ? privateFaceDownName : publicName;
                            sendGameAction(`Cambió posición de ${nameToUse} a ${posLabel}`);
                        }
                        // D. Counter badge updates
                        else if (oldC.counters !== newC.counters) {
                            const diff = newC.counters - oldC.counters;
                            const sign = diff > 0 ? `+${diff}` : `${diff}`;
                            const nameToUse = newC.faceDown ? privateFaceDownName : publicName;
                            sendGameAction(`Modificó contadores de ${nameToUse} (${sign})`);
                        }
                        // E. Card attachment modifications
                        else if (oldC.attachedTo !== newC.attachedTo) {
                            if (newC.attachedTo) {
                                const parentCard = state.cards.find(c => c.instanceId === newC.attachedTo);
                                if (parentCard) {
                                    const childName = oldC.faceDown ? privateFaceDownName : publicName;
                                    const parentName = parentCard.faceDown ? privateFaceDownName : `<b>${escapeHtml(parentCard.name)}</b>`;
                                    sendGameAction(`Acopló ${childName} a ${parentName}`);
                                }
                            } else {
                                const nameToUse = oldC.faceDown ? privateFaceDownName : publicName;
                                sendGameAction(`Desacopló ${nameToUse}`);
                            }
                        }
                        // F. Card controller switches
                        else if (oldC.controller !== newC.controller) {
                            const nameToUse = newC.faceDown ? privateFaceDownName : publicName;
                            sendGameAction(`Tomó el control de ${nameToUse}`);
                        }
                    }
                });

                // Keep previous states up to date
                previousCardStates = newStates;

                // Run original render layout
                originalRenderAllCards.apply(this, arguments);

                // Broadcast cards state if in multiplayer mode and not an incoming sync
                if (state.mode === "multiplayer" && !window.isIncomingSync) {
                    try {
                        if (typeof commChannel !== "undefined" && commChannel && typeof commChannel.send === "function") {
                            commChannel.send({
                                type: 'broadcast',
                                event: 'card_sync',
                                payload: { cards: prepareSanitizedCardsForBroadcast(state.cards) }
                            });
                        }
                    } catch (e) {
                        console.warn("Could not sync cards state:", e);
                    }
                }
            };

            // Helper to get touch/mouse coordinates locally
            function getEventCoordsLocal(e) {
                const oe = e.originalEvent || e;
                if (oe.touches && oe.touches.length > 0) {
                    return { x: oe.touches[0].clientX, y: oe.touches[0].clientY };
                }
                if (oe.changedTouches && oe.changedTouches.length > 0) {
                    return { x: oe.changedTouches[0].clientX, y: oe.changedTouches[0].clientY };
                }
                return { x: e.clientX || oe.clientX, y: e.clientY || oe.clientY };
            }

            // Custom mouse and touch drag listeners for .card-counter-container to allow free relative positioning inside the card
            $(document).on("mousedown touchstart", ".card-counter-container", function(e) {
                e.preventDefault();
                e.stopPropagation();

                const $container = $(this);
                const instId = $container.data("instance-id");
                const cardObj = state.cards.find(c => c.instanceId === instId);
                if (!cardObj) return;

                const $card = $container.closest(".duel-card");
                const startCoords = getEventCoordsLocal(e);

                // Calculate initial position of the container relative to its offsetParent
                const containerPos = $container.position();
                const startLeft = containerPos.left;
                const startTop = containerPos.top;

                $(document).on("mousemove.counterdrag touchmove.counterdrag", function(ev) {
                    ev.preventDefault();
                    ev.stopPropagation();

                    const currentCoords = getEventCoordsLocal(ev);
                    const dx = currentCoords.x - startCoords.x;
                    const dy = currentCoords.y - startCoords.y;

                    let newLeft = startLeft + dx;
                    let newTop = startTop + dy;

                    // Standard card dimension constraints (card is 80x116 usually)
                    const cardW = $card.width() || 80;
                    const cardH = $card.height() || 116;

                    // Allow dragging slightly outside boundaries for more flexible placement
                    newLeft = Math.max(-15, Math.min(cardW - 15, newLeft));
                    newTop = Math.max(-15, Math.min(cardH - 15, newTop));

                    $container.css({
                        left: `${newLeft}px`,
                        top: `${newTop}px`,
                        bottom: 'auto',
                        transform: 'none'
                    });
                });

                $(document).on("mouseup.counterdrag touchend.counterdrag", function(ev) {
                    $(document).off(".counterdrag");

                    const pos = $container.position();
                    cardObj.counterPosition = {
                        left: pos.left,
                        top: pos.top
                    };

                    // Re-render and sync to broadcast state.cards to other players
                    window.renderAllCards();
                });
            });

            // Seed initial card states on load
            setTimeout(() => {
                previousCardStates = trackCardStates();
            }, 1000);
        });

        // Setup dragging trackers on playmat elements and clamping of context menus
        $(document).ready(function() {
            window.updateCardMenuOptions = function(cardObj) {
                $("#menu-view-card-detail").show();
                // By default, hide all hand-specific items
                $("#menu-summon").hide();
                $("#menu-defense").hide();
                $("#menu-set").hide();
                $("#menu-activate").hide();

                const isHandCard = cardObj.zone && cardObj.zone.startsWith("hand_");

                if (isHandCard) {
                    // Hand Card layout options
                    $("#menu-summon").show();
                    if (isYGOLayout(state.layout)) {
                        $("#menu-defense").show();
                        $("#menu-set").show();
                    } else if (state.layout === 'pokemon') {
                        $("#menu-activate").show();
                    }
                    $("#menu-attach-option").show();
                    $("#menu-view-attached").hide();
                    $("#menu-hr-attached-actions").show();

                    // Hide field-only options
                    $("#menu-attack").hide();
                    $("#menu-direct-attack").hide();
                    $("#menu-hr-attack").hide();
                    $("#menu-flip").hide();
                    $("#menu-tap").hide();
                    $("#menu-swap-active-bench").hide();
                    $("#menu-add-counter").hide();
                    $("#menu-sub-counter").hide();
                    $("#menu-to-hand").hide();
                    $("#menu-destroy-token").hide();
                    $("#menu-control").hide();
                    $("#menu-detach").hide();
                    $("#menu-trigger-effect").hide();
                    $("#menu-hr-trigger-effect").hide();

                    // Show deck / grave / banish options for hand
                    $("#menu-to-grave").show();
                    $("#menu-to-banish").show();
                    $("#menu-to-deck-top").show();
                    $("#menu-to-deck-bottom").show();
                    $("#menu-to-extra").hide();
                    $("#menu-pendulum").hide();
                } else {
                    // Field Card layout options
                    $("#menu-summon").hide();
                    $("#menu-set").hide();
                    $("#menu-activate").hide();

                    // Show "Equipar" and "Acoplar" on field cards!
                    $("#menu-equip-option").show();
                    $("#menu-attach-option").show();

                    // Show "Ver acopladas" if parent card has attached cards
                    const hasAttached = state.cards.some(c => c.attachedTo === cardObj.instanceId);
                    if (hasAttached) {
                        $("#menu-view-attached").show();
                        $("#menu-detach").show();
                    } else {
                        $("#menu-view-attached").hide();
                        $("#menu-detach").hide();
                    }
                    $("#menu-hr-attached-actions").show();

                    // Field options
                    $("#menu-attack").show();
                    $("#menu-direct-attack").show();
                    $("#menu-hr-attack").show();
                    $("#menu-flip").show();
                    $("#menu-tap").show();
                    $("#menu-trigger-effect").show();
                    $("#menu-hr-trigger-effect").show();

                    const isPokeFieldCard = cardObj.zone && (cardObj.zone.startsWith("active_") || cardObj.zone.startsWith("bench_"));
                    if (state.layout === "pokemon" && isPokeFieldCard && !cardObj.isToken) {
                        $("#menu-swap-active-bench").show();
                    } else {
                        $("#menu-swap-active-bench").hide();
                    }

                    $("#menu-add-counter").show();
                    $("#menu-sub-counter").show();

                    if (cardObj.isToken) {
                        $("#menu-destroy-token").show();
                        $("#menu-to-hand").hide();
                        $("#menu-to-grave").hide();
                        $("#menu-to-banish").hide();
                        $("#menu-to-deck-top").hide();
                        $("#menu-to-deck-bottom").hide();
                        $("#menu-control").hide();
                        $("#menu-detach").hide();
                        $("#menu-to-extra").hide();
                        $("#menu-pendulum").hide();
                    } else {
                        $("#menu-destroy-token").hide();
                        $("#menu-to-hand").show();
                        $("#menu-to-grave").show();
                        $("#menu-to-banish").show();
                        $("#menu-to-deck-top").show();
                        $("#menu-to-deck-bottom").show();
                        $("#menu-control").show();
                        $("#menu-to-extra").show();
                        $("#menu-pendulum").show();
                    }
                }

                if (isYGOLayout(state.layout)) {
                    $("#menu-to-banish").html('<i class="fas fa-ban"></i> Enviar a Desterrado');
                } else {
                    $("#menu-to-banish").html('<i class="fas fa-ban"></i> Enviar a Removido');
                }
            };

            // Helper to clamp coordinate bounds of menus so they never bleed off-screen
            window.clampMenuCoords = function(x, y, menuSelector) {
                const menuWidth = 185; // Styled fixed width for enlarged mobile touch menus
                const menuHeight = Math.min($(window).height() * 0.65, 300); // Capped scroll height estimate

                const winWidth = $(window).width();
                const winHeight = $(window).height();

                let clampedX = x;
                // If it is the deck menu, unfold to the left of the click coordinate
                if (menuSelector === "#deck-menu") {
                    clampedX = x - menuWidth;
                }
                let clampedY = y;

                if (clampedX + menuWidth > winWidth) {
                    clampedX = winWidth - menuWidth - 10;
                }
                if (clampedX < 10) clampedX = 10;

                if (y + menuHeight > winHeight) {
                    clampedY = winHeight - menuHeight - 10;
                }
                if (clampedY < 10) clampedY = 10;

                return { x: clampedX, y: clampedY };
            };

            // Helper to get client coordinates for menu positioning
            function getClientCoords(e) {
                const oe = e.originalEvent || e;
                if (oe.touches && oe.touches.length > 0) {
                    return { clientX: oe.touches[0].clientX, clientY: oe.touches[0].clientY };
                }
                if (oe.changedTouches && oe.changedTouches.length > 0) {
                    return { clientX: oe.changedTouches[0].clientX, clientY: oe.changedTouches[0].clientY };
                }
                return { clientX: e.clientX || oe.clientX || 0, clientY: e.clientY || oe.clientY || 0 };
            }

            // Helper to handle card tap/click
            function handleCardTap(cardObj, e) {
                if (typeof window.triggerEquipIndicator === "function") {
                    window.triggerEquipIndicator(cardObj);
                }

                if (cardObj.attachedTo) {
                    // It's an attached card underneath! Open the attached list modal for its parent card
                    openAttachedCardsModal(cardObj.attachedTo);
                    return;
                }

                if (cardObj.zone.startsWith("deck_")) {
                    activeMenuDeckPlayer = cardObj.zone === "deck_1" ? "player1" : "player2";
                    $("#card-menu").removeClass("active");
                    const clientCoords = getClientCoords(e);
                    const clamped = window.clampMenuCoords(clientCoords.clientX, clientCoords.clientY, "#deck-menu");
                    $("#deck-menu").css({
                        left: `${clamped.x}px`,
                        top: `${clamped.y}px`
                    }).addClass("active");
                } else if (cardObj.zone.startsWith("extra_") && !cardObj.zone.startsWith("extra_monster")) {
                    const playerKey = cardObj.zone === "extra_1" ? "player1" : "player2";
                    openExtraDeckModal(playerKey);
                } else if (cardObj.zone.startsWith("grave_")) {
                    const playerKey = cardObj.zone === "grave_1" ? "player1" : "player2";
                    openPileModal(playerKey, "grave");
                } else if (cardObj.zone.startsWith("banished_")) {
                    const playerKey = cardObj.zone === "banished_1" ? "player1" : "player2";
                    openPileModal(playerKey, "banished");
                } else {
                    // Hand card or on-field card: open Card Menu `#card-menu`!
                    activeMenuCard = cardObj;
                    $("#deck-menu").removeClass("active");

                    // Dynamically update menu options show/hide state
                    if (window.updateCardMenuOptions) {
                        window.updateCardMenuOptions(cardObj);
                    }

                    const clientCoords = getClientCoords(e);
                    const clamped = window.clampMenuCoords(clientCoords.clientX, clientCoords.clientY, "#card-menu");
                    $("#card-menu").css({
                        left: `${clamped.x}px`,
                        top: `${clamped.y}px`
                    }).addClass("active");
                }
            }

            // Wrap renderAllCards to override card events
            const baseRenderAllCardsWithClamping = window.renderAllCards;
            window.renderAllCards = function() {
                baseRenderAllCardsWithClamping.apply(this, arguments);

                const cards = $(".duel-card");
                // Unbind default handlers from duelmobile.js
                cards.off("mousedown touchstart click contextmenu");

                // Re-bind hover preview
                cards.on('mouseenter', function() {
                    const instId = $(this).data("instance-id");
                    const cardObj = state.cards.find(c => c.instanceId === instId);
                    if (cardObj) {
                        updatePreview(cardObj);
                    }
                });

                // Touch start / Mousedown
                cards.on('mousedown touchstart', function(e) {
                    if ($(e.target).closest('.hand-card-actions, .field-card-actions, .field-action-btn, .hand-action-btn, .card-counter-container').length) {
                        return;
                    }

                    const instId = $(this).data("instance-id");
                    const cardObj = state.cards.find(c => c.instanceId === instId);
                    if (!cardObj) return;

                    if (typeof window.activeAttackSourceCard !== "undefined" && window.activeAttackSourceCard) {
                        return;
                    }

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

                    updatePreview(cardObj);

                    dragCard = $(this);
                    const pos = getEventCoords(e);
                    dragStartCoords = { x: pos.x, y: pos.y };
                    dragStartTime = Date.now();
                    window.wasDragging = false;

                    if (cardObj.zone.startsWith("hand_")) {
                        // Keep card locked in hand container until user actually drags > 10px
                        cardObj.isHandCardPendingDrag = true;
                    } else {
                        cardObj.isHandCardPendingDrag = false;
                        dragCard.addClass("dragging").removeClass("snapping");
                        const maxZ = state.cards.length > 0 ? Math.max(...state.cards.map(c => c.z)) : 10;
                        cardObj.z = maxZ + 1;
                        dragCard.css("z-index", cardObj.z);

                        const matOffset = $("#playmat").offset();
                        const rect = $("#playmat")[0].getBoundingClientRect();
                        const scale = rect.width / $("#playmat")[0].offsetWidth || 1;
                        const elemLeft = parseFloat($(this).css("left")) || 0;
                        const elemTop = parseFloat($(this).css("top")) || 0;
                        dragOffset.x = (pos.x - matOffset.left) / scale - elemLeft;
                        dragOffset.y = (pos.y - matOffset.top) / scale - elemTop;
                    }
                });

                // Re-bind attached cards cascade click/contextmenu for fast taps
                $(".attached-card-cascade").off("click contextmenu mousedown").on("click contextmenu mousedown", function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    const parentId = $(this).data("parent-id");
                    openAttachedCardsModal(parentId);
                });
            };

            // Unbind default window mouse/touch move and end listeners from duelmobile.js
            $(window).off('.mobileDrag');

            // Re-bind window mousemove/touchmove with flawless scale handling using namespaced events
            $(window).on('mousemove.mobileDrag touchmove.mobileDrag', function(e) {
                if (!dragCard) return;

                const instId = dragCard.data("instance-id");
                const cardObj = state.cards.find(c => c.instanceId === instId);
                if (!cardObj) return;

                const pos = getEventCoords(e);
                const dx = pos.x - dragStartCoords.x;
                const dy = pos.y - dragStartCoords.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (cardObj.isHandCardPendingDrag) {
                    if (dist < 10) {
                        return; // Stay locked in hand tray until moved beyond threshold
                    }
                    cardObj.isHandCardPendingDrag = false;
                    window.wasDragging = true;

                    $("#field-cards-container").append(dragCard);
                    dragCard.addClass("dragging").removeClass("snapping");
                    const maxZ = state.cards.length > 0 ? Math.max(...state.cards.map(c => c.z)) : 10;
                    cardObj.z = maxZ + 1;
                    dragCard.css("z-index", cardObj.z);

                    const matOffset = $("#playmat").offset();
                    const rect = $("#playmat")[0].getBoundingClientRect();
                    const scale = rect.width / $("#playmat")[0].offsetWidth || 1;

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
                }

                e.preventDefault();

                const matOffset = $("#playmat").offset();
                const rect = $("#playmat")[0].getBoundingClientRect();
                const scale = rect.width / $("#playmat")[0].offsetWidth || 1;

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

                dragCard.css({
                    left: `${x}px`,
                    top: `${y}px`
                });

                const centerCoords = {
                    x: x + 40,
                    y: y + 58
                };

                $(".board-zone").removeClass("highlighted");
                const overlappingZone = findOverlappingZone(centerCoords);
                if (overlappingZone) {
                    $(`#zone-${overlappingZone.id}`).addClass("highlighted");
                }

                if (dist > 10) {
                    window.wasDragging = true;
                }
            });

            // Re-bind window mouseup/touchend to split dragging vs tapping using namespaced events
            $(window).on('mouseup.mobileDrag touchend.mobileDrag', function(e) {
                if (!dragCard) return;

                const instId = dragCard.data("instance-id");
                const cardObj = state.cards.find(c => c.instanceId === instId);
                if (!cardObj) return;

                const endPos = getEventCoords(e);
                const dx = endPos.x - dragStartCoords.x;
                const dy = endPos.y - dragStartCoords.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const duration = Date.now() - dragStartTime;

                // Grounded click check: displacement < 15px and duration < 500ms, or absolute displacement < 10px
                let isClick = (dist < 15 && duration < 500) || (dist < 10);

                dragCard.removeClass("dragging").addClass("snapping");
                $(".board-zone").removeClass("highlighted");

                if (isClick) {
                    // Cancel dragging visual
                    const targetZone = cardObj.zone;
                    const zoneObj = BOARD_LAYOUTS[state.layout].find(z => z.id === targetZone);
                    if (zoneObj) {
                        dragCard.css({
                            left: `${zoneObj.x}px`,
                            top: `${zoneObj.y}px`
                        });
                    } else {
                        dragCard.css({
                            left: `${cardObj.x}px`,
                            top: `${cardObj.y}px`
                        });
                    }

                    if ($("#playmat").hasClass("selecting-zone") || $("#playmat").hasClass("targeting-attack")) {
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
                            dragCard = null;
                            return;
                        }
                    }

                    // Put it back in hand tray BEFORE tap/click handles so it doesn't move/jump!
                    if (isHandCard) {
                        renderAllCards();
                    }

                    // Call Tap Handler!
                    handleCardTap(cardObj, e);

                } else {
                    // Standard drop logic
                    const centerCoords = {
                        x: cardObj.x + 40,
                        y: cardObj.y + 58
                    };

                    const hoverZone = findOverlappingZone(centerCoords);
                    const handTarget = resolveHandDropTarget(endPos, hoverZone);

                    if (cardObj.isToken) {
                        if (handTarget || (hoverZone && (hoverZone.id.startsWith("deck_") || (hoverZone.id.startsWith("extra_") && !hoverZone.id.startsWith("extra_monster")) || hoverZone.id.startsWith("grave_") || hoverZone.id.startsWith("banished_")))) {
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

                    if (handTarget) {
                        cardObj.zone = `hand_${handTarget}`;
                        cardObj.controller = handTarget === 1 ? "player1" : "player2";
                        cardObj.faceDown = false;
                        cardObj.tapped = false;
                        cardObj.attachedTo = null;
                    } else if (hoverZone) {
                        if (hoverZone.id.startsWith("grave_") || hoverZone.id.startsWith("banished_")) {
                            const zonePrefix = hoverZone.id.split("_")[0];
                            const originalSuffix = cardObj.owner === "player1" ? 1 : 2;
                            const targetPileId = `${zonePrefix}_${originalSuffix}`;
                            sendAttachedCardsToPile(cardObj.instanceId, targetPileId);
                            cardObj.movedToPileAt = Date.now() + Math.random();
                            cardObj.zone = targetPileId;
                            cardObj.controller = cardObj.owner;
                            cardObj.faceDown = false;
                            cardObj.tapped = false;
                        } else if (hoverZone.id.startsWith("deck_")) {
                            const originalSuffix = cardObj.owner === "player1" ? 1 : 2;
                            cardObj.zone = `deck_${originalSuffix}`;
                            cardObj.controller = cardObj.owner;
                            cardObj.faceDown = true;
                        } else {
                            cardObj.zone = hoverZone.id;
                            if (oldZone.startsWith("deck_")) {
                                cardObj.faceDown = false;
                            }
                            if (cardObj.faceDown) {
                                const isMonster = hoverZone.type === "monster" || hoverZone.id.startsWith("monster_") || hoverZone.id.startsWith("extra_monster_");
                                cardObj.tapped = isMonster ? true : false;
                            }
                        }
                        cardObj.attachedTo = null;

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
                        cardObj.zone = "field_free";
                        cardObj.attachedTo = null;
                        if (oldZone.startsWith("deck_")) {
                            cardObj.faceDown = false;
                        }
                    }
                }

                dragCard = null;
                renderAllCards();
            });

            // Re-bind the delegated contextmenu & clicks on board pile/deck zones
            $(document).off("click contextmenu", ".board-zone.zone-type-deck");
            $(document).off("click contextmenu", ".board-zone.zone-type-extra");
            $(document).off("click contextmenu", ".board-zone.zone-type-grave");
            $(document).off("click contextmenu", ".board-zone.zone-type-banished");

            $(document).on("click contextmenu", ".board-zone.zone-type-deck", function(e) {
                if ($("#playmat").hasClass("selecting-zone")) return;
                e.preventDefault();
                e.stopPropagation();

                const zoneId = $(this).data("id");
                activeMenuDeckPlayer = zoneId === "zone-deck_1" || zoneId === "deck_1" ? "player1" : "player2";

                $("#card-menu").removeClass("active");
                const clientCoords = getClientCoords(e);
                const clamped = window.clampMenuCoords(clientCoords.clientX, clientCoords.clientY, "#deck-menu");
                $("#deck-menu").css({
                    left: `${clamped.x}px`,
                    top: `${clamped.y}px`
                }).addClass("active");
            });

            $(document).on("click contextmenu", ".board-zone.zone-type-extra", function(e) {
                if ($("#playmat").hasClass("selecting-zone")) return;
                e.preventDefault();
                e.stopPropagation();
                const zoneId = $(this).data("id");
                const playerKey = zoneId === "zone-extra_1" || zoneId === "extra_1" ? "player1" : "player2";
                openExtraDeckModal(playerKey);
            });

            $(document).on("click contextmenu", ".board-zone.zone-type-grave", function(e) {
                if ($("#playmat").hasClass("selecting-zone")) return;
                e.preventDefault();
                e.stopPropagation();
                const zoneId = $(this).data("id");
                const playerKey = zoneId === "zone-grave_1" || zoneId === "grave_1" ? "player1" : "player2";
                openPileModal(playerKey, "grave");
            });

            $(document).on("click contextmenu", ".board-zone.zone-type-banished", function(e) {
                if ($("#playmat").hasClass("selecting-zone")) return;
                e.preventDefault();
                e.stopPropagation();
                const zoneId = $(this).data("id");
                const playerKey = zoneId === "zone-banished_1" || zoneId === "banished_1" ? "player1" : "player2";
                openPileModal(playerKey, "banished");
            });

            // Mobile delegated click/tap handler to toggle menu overlay on list-view cards (No SweetAlert2!)
            $(document).off("click.mobile_menu_overlay").on("click.mobile_menu_overlay", ".pile-card-container, .extra-deck-card-container, .search-card-item", function(e) {
                // If multi-select is active on graveyard/banished list modal, bypass popup/overlay menu
                if ($("#pile-multi-select-toggle").is(":checked")) {
                    return;
                }

                // If clicking an action button, let the click go through to its individual handler
                if ($(e.target).closest(".pile-card-action-btn, .extra-card-action-btn, .swal-modal-btn").length) {
                    return;
                }

                e.preventDefault();
                e.stopPropagation();

                // If the clicked card is already active, close it
                if ($(this).hasClass("active-menu")) {
                    $(this).removeClass("active-menu");
                    return;
                }

                // Remove .active-menu from all other sibling containers in the modal grid
                $(".pile-card-container, .extra-deck-card-container, .search-card-item").not(this).removeClass("active-menu");

                // Toggle active menu class on the clicked container
                $(this).addClass("active-menu");
            });

            // Clicking anywhere outside of modal list-view cards closes any open menu overlay
            $(document).on("click", function(e) {
                if (!$(e.target).closest(".pile-card-container, .extra-deck-card-container, .search-card-item").length) {
                    $(".pile-card-container, .extra-deck-card-container, .search-card-item").removeClass("active-menu");
                }
            });

            // Prevent default drag events on window to avoid browser image ghosting
            $(window).on("dragover dragenter drop", function(e) {
                e.preventDefault();
            });

            // Initial layout render trigger to apply custom events
            renderAllCards();
        });

        // Resolution-aware scaling function to fit the playmat board on mobile screens
        window.adjustPlaymatScale = function() {
            const $playmat = $("#playmat");
            if (!$playmat.length) return;
            const matWidth = 1120;
            const matHeight = 600;
            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;

            // =========================================================================
            // AJUSTES PERSONALIZABLES DEL TABLERO Y LAS MANOS (MODIFICABLES)
            // =========================================================================
            const scaleFactor = 1.05;       // Tamaño del tablero (1.05 = 5% más grande, 1.00 = tamaño original)
            const perspectiveAngle = 15;    // Ángulo de inclinación en grados (15 es más suave que 30)
            const boardOffsetY = -30;       // Desplazamiento vertical en Y del tablero (negativo sube el tablero, positivo lo baja)
            const p2HandTopOffset = -10;    // Desplazamiento de cartas de mano del oponente (P2) (negativo las sube/aleja) -15
            const p1HandBottomOffset = -10; // Desplazamiento de cartas de mano del usuario (P1) (negativo las baja/aleja para quedar igual que P2)
            // =========================================================================

            // Reserve exactly 150px of vertical height split between both hands
            // to make sure they are 100% visible with zero screen scroll and ample margins
            const targetWidth = viewportWidth * 0.98;
            const targetHeight = Math.max(180, viewportHeight - 150);

            const scaleX = targetWidth / matWidth;
            const scaleY = targetHeight / matHeight;
            // Uniformly scale the playmat to fit perfectly
            const scale = Math.min(scaleX, scaleY) * scaleFactor;

            // Actualizar variables CSS dinámicamente para que las cartas hereden la misma perspectiva
            document.documentElement.style.setProperty('--board-tilt', `${perspectiveAngle}deg`);
            document.documentElement.style.setProperty('--board-perspective', '2000px');

            const rotatedAngle = window.isBoardRotated ? 180 : 0;

            $playmat.css({
                "transform": `translate(-50%, calc(-50% + ${boardOffsetY}px)) scale(${scale}) rotateX(${perspectiveAngle}deg) rotate(${rotatedAngle}deg)`,
                "transform-origin": "center center",
                "position": "absolute",
                "left": "50%",
                "top": "50%",
                "margin": "0"
            });

            // Calculate precise visual vertical height of the tilted playmat
            const cosAngle = Math.cos(perspectiveAngle * Math.PI / 180); // cos(15deg)
            const visualHalfHeight = (matHeight / 2) * scale * cosAngle;

            // Pin hand trays exactly to the top and bottom visual borders of the playmat,
            // creating a premium, non-clashing, and perfectly stuck layout (Master Duel style)
            const t2Top = Math.max(2, (viewportHeight / 2) + boardOffsetY - visualHalfHeight + p2HandTopOffset);
            const t1Bottom = Math.max(2, (viewportHeight / 2) - boardOffsetY - visualHalfHeight + p1HandBottomOffset);

            if (window.isBoardRotated) {
                $("#hand-tray-p2").css({
                    "bottom": `${t1Bottom}px`,
                    "top": "auto"
                });

                $("#hand-tray-p1").css({
                    "top": `${t2Top}px`,
                    "bottom": "auto"
                });
            } else {
                $("#hand-tray-p2").css({
                    "top": `${t2Top}px`,
                    "bottom": "auto"
                });

                $("#hand-tray-p1").css({
                    "bottom": `${t1Bottom}px`,
                    "top": "auto"
                });
            }
        };

        let resizeAnimationFrameId = null;
        const debouncedAdjustPlaymatScale = function() {
            if (resizeAnimationFrameId) {
                cancelAnimationFrame(resizeAnimationFrameId);
            }
            resizeAnimationFrameId = requestAnimationFrame(() => {
                window.adjustPlaymatScale();
                resizeAnimationFrameId = null;
            });
        };

        $(window).on("resize orientationchange", debouncedAdjustPlaymatScale);
        $(document).ready(function() {
            setTimeout(window.adjustPlaymatScale, 100);
        });


// Extracted Block 2

        $(document).ready(function() {
            // Global variable to track whether a touch/drag happened instead of a single tap
            window.wasDragging = false;

            // Global variables to track the active attack targeting state robustly
            window.activeAttackSourceCard = null;

            // Helper to start targeting mode for selecting attack target
            window.startAttackTargetingMode = function(attackerCard) {
                window.activeAttackSourceCard = attackerCard;

                // Show clean and beautiful instruction toast using Swal (SweetAlert2) exactly like magic.html!
                Swal.fire({
                    toast: true,
                    position: 'bottom',
                    showConfirmButton: false,
                    timer: 3000,
                    timerProgressBar: true,
                    icon: 'info',
                    title: `Elige el objetivo del ataque para ${attackerCard.name}`,
                    background: '#12181e',
                    color: '#fff'
                });

                $("#playmat").addClass("targeting-attack");

                // Cancel targeting on escape key
                $(document).off("keydown.attacktarget").on("keydown.attacktarget", function(e) {
                    if (e.key === "Escape") {
                        window.stopAttackTargetingMode();
                    }
                });
            };

            window.stopAttackTargetingMode = function() {
                window.activeAttackSourceCard = null;
                $("#playmat").removeClass("targeting-attack");
                $(document).off("keydown.attacktarget");
            };

            // Delegated global click handler for target cards - Immune to any DOM refreshes or dynamic card rendering!
            $(document).on("click", ".duel-card", function(e) {
                if (window.activeAttackSourceCard) {
                    e.preventDefault();
                    e.stopPropagation();

                    const targetId = $(this).data("instance-id") || $(this).attr("id");

                    // Prevent attacking itself
                    if (targetId === window.activeAttackSourceCard.instanceId) {
                        return;
                    }

                    const targetCard = state.cards.find(c => c.instanceId === targetId);
                    if (targetCard) {
                        // Add attack entry
                        const newAtk = {
                            attackerId: window.activeAttackSourceCard.instanceId,
                            targetId: targetCard.instanceId,
                            isDirect: false,
                            timestamp: Date.now()
                        };
                        state.attacks.push(newAtk);

                        // Broadcast attack sync
                        if (typeof window.commChannel !== "undefined" && window.commChannel) {
                            window.commChannel.send({
                                type: 'broadcast',
                                event: 'attack_sync',
                                payload: { attacks: state.attacks }
                            });
                        }

                        // Log action
                        if (typeof sendGameAction === "function") {
                            sendGameAction(`Declaró ataque con ${window.activeAttackSourceCard.name} hacia ${targetCard.name}`);
                        }

                        if (typeof window.drawAttackArrows === "function") {
                            window.drawAttackArrows();
                        }
                    }

                    window.stopAttackTargetingMode();
                }
            });

            // Direct attack helper
            window.performDirectAttack = function(attackerCard) {
                const newAtk = {
                    attackerId: attackerCard.instanceId,
                    targetId: null,
                    isDirect: true,
                    timestamp: Date.now()
                };
                state.attacks.push(newAtk);

                // Broadcast attack sync
                if (typeof window.commChannel !== "undefined" && window.commChannel) {
                    window.commChannel.send({
                        type: 'broadcast',
                        event: 'attack_sync',
                        payload: { attacks: state.attacks }
                    });
                }

                // Log action
                if (typeof sendGameAction === "function") {
                    sendGameAction(`Declaró Ataque Directo con ${attackerCard.name}`);
                }

                if (typeof window.drawAttackArrows === "function") {
                    window.drawAttackArrows();
                }
            };

            // Bind the field quick-menu click events for Attack using delegated document listeners
            $(document).on("click", ".btn-field-attack", function(e) {
                e.preventDefault();
                e.stopPropagation();
                const instId = $(this).data("instance-id");
                const cardObj = state.cards.find(c => c.instanceId === instId);
                if (cardObj) {
                    window.startAttackTargetingMode(cardObj);
                }
            });

            // Bind direct attack quick action
            $(document).on("click", ".btn-field-direct", function(e) {
                e.preventDefault();
                e.stopPropagation();
                const instId = $(this).data("instance-id");
                const cardObj = state.cards.find(c => c.instanceId === instId);
                if (cardObj) {
                    window.performDirectAttack(cardObj);
                }
            });

            // Bind context menu click handlers with propagation stopped
            $("#menu-attack").click(function(e) {
                e.preventDefault();
                e.stopPropagation();
                if (activeMenuCard) {
                    window.startAttackTargetingMode(activeMenuCard);
                }
                $("#card-menu").removeClass("active");
            });

            $("#menu-direct-attack").click(function(e) {
                e.preventDefault();
                e.stopPropagation();
                if (activeMenuCard) {
                    window.performDirectAttack(activeMenuCard);
                }
                $("#card-menu").removeClass("active");
            });

            // Clicking outside of cards, menus, or trigger buttons cancels targeting or clears active attacks (from anywhere on the web page!)
            $(document).on("click", function(e) {
                // If we are currently selecting an attack target, let's cancel if we click outside the target card
                if (window.activeAttackSourceCard) {
                    if (!$(e.target).closest(".duel-card, .field-card-actions, .pile-menu-trigger, .btn-field-attack, .btn-field-direct, #menu-attack, #menu-direct-attack, #card-menu").length) {
                        window.stopAttackTargetingMode();
                    }
                    return;
                }

                // Do not clear if we clicked an attack trigger button/menu or a card
                if ($(e.target).closest(".duel-card, .field-card-actions, .pile-menu-trigger, .btn-field-attack, .btn-field-direct, #menu-attack, #menu-direct-attack, #card-menu").length) {
                    return;
                }

                // Clear active attacks
                if (state.attacks.length > 0) {
                    state.attacks = [];
                    try {
                        if (typeof window.commChannel !== "undefined" && window.commChannel && typeof window.commChannel.send === "function") {
                            window.commChannel.send({
                                type: 'broadcast',
                                event: 'attack_sync',
                                payload: { attacks: [] }
                            });
                        }
                    } catch (err) {}
                    if (typeof window.drawAttackArrows === "function") {
                        window.drawAttackArrows();
                    }
                }
            });

            // Initialize board rotated state
            if (state.mode === 'multiplayer' && currentRole === 'player2') {
                window.isBoardRotated = true;
                $("body").addClass("rotated-board");
                if (typeof window.adjustPlaymatScale === "function") {
                    window.adjustPlaymatScale();
                }
            } else {
                window.isBoardRotated = false;
            }

            // Show rotation button only in Practice Mode
            if (state.mode === 'practice') {
                $("#btn-rotate-board").show().css("display", "flex");
            }

            // Close accessories panel when clicking counter source directly
            $(document).on("click", ".counter-source, .ygo-counter-source, .poke-counter-source, .custom-atk-def-source", function(e) {
                $("#accessories-collapsible-panel").fadeOut(150);
                $(".duel-sidebar").removeClass("mobile-sidebar-active");
            });

            // Event bindings for Hand Shuffle and Mulligan buttons
            $(document).on("click", ".btn-hand-shuffle", function(e) {
                e.preventDefault();
                e.stopPropagation();
                const playerKey = $(this).data("player") || "player1";
                shuffleHand(playerKey);
            });

            let mulliganCloseTimerMobile = null;
            $(document).on("click", ".btn-hand-mulligan", function(e) {
                e.preventDefault();
                e.stopPropagation();
                if (mulliganCloseTimerMobile) {
                    clearTimeout(mulliganCloseTimerMobile);
                    mulliganCloseTimerMobile = null;
                }
                const $wrapper = $(this).closest(".mulligan-dropdown-wrapper");
                $(".mulligan-dropdown-wrapper").not($wrapper).removeClass("open");
                $wrapper.toggleClass("open");
            });

            $(document).on("mouseenter", ".mulligan-dropdown-wrapper", function() {
                if (mulliganCloseTimerMobile) {
                    clearTimeout(mulliganCloseTimerMobile);
                    mulliganCloseTimerMobile = null;
                }
            });

            $(document).on("mouseleave", ".mulligan-dropdown-wrapper", function() {
                const $wrapper = $(this);
                if ($wrapper.hasClass("open")) {
                    mulliganCloseTimerMobile = setTimeout(function() {
                        $wrapper.removeClass("open");
                    }, 1800);
                }
            });

            $(document).on("click", ".mulligan-opt-btn", function(e) {
                e.preventDefault();
                e.stopPropagation();
                if (mulliganCloseTimerMobile) {
                    clearTimeout(mulliganCloseTimerMobile);
                    mulliganCloseTimerMobile = null;
                }
                const playerKey = $(this).data("player") || "player1";
                const dest = $(this).data("dest") || "deck";
                $(this).closest(".mulligan-dropdown-wrapper").removeClass("open");
                mulliganHand(playerKey, dest);
            });

            $(document).on("click", function(e) {
                if (!$(e.target).closest(".mulligan-dropdown-wrapper").length) {
                    if (mulliganCloseTimerMobile) {
                        clearTimeout(mulliganCloseTimerMobile);
                        mulliganCloseTimerMobile = null;
                    }
                    $(".mulligan-dropdown-wrapper").removeClass("open");
                }
            });

            // Click listener for rotation button
            $("#btn-rotate-board").off("click").on("click", function(e) {
                e.preventDefault();
                e.stopPropagation();

                // Reset hand tray positions to initial origin before rotating
                if (window.handTrayState) {
                    window.handTrayState["hand-tray-p1"] = { x: 0, y: 0, scale: 1 };
                    window.handTrayState["hand-tray-p2"] = { x: 0, y: 0, scale: 1 };
                    if (typeof window.updateHandTrayTransform === "function") {
                        window.updateHandTrayTransform("hand-tray-p1");
                        window.updateHandTrayTransform("hand-tray-p2");
                    }
                }

                window.isBoardRotated = !window.isBoardRotated;
                if (window.isBoardRotated) {
                    $("body").addClass("rotated-board");
                } else {
                    $("body").removeClass("rotated-board");
                }
                if (typeof window.adjustPlaymatScale === "function") {
                    window.adjustPlaymatScale();
                }
            });

            // Toggle mobile accessories sidebar
            $("#btn-toggle-mobile-sidebar").off("click").on("click", function(e) {
                e.preventDefault();
                e.stopPropagation();
                $(".duel-sidebar").toggleClass("mobile-sidebar-active");
            });

            // Close mobile accessories sidebar when clicking outside
            $(document).on("click mousedown touchstart", function(e) {
                const sidebar = $(".duel-sidebar");
                if (sidebar.hasClass("mobile-sidebar-active")) {
                    if (!$(e.target).closest(".duel-sidebar, #btn-toggle-mobile-sidebar, #btn-rotate-board, .swal2-container, .swal2-popup").length) {
                        sidebar.removeClass("mobile-sidebar-active");
                    }
                }
            });
        });



// Native touchmove listener to prevent default browser scrolling when dragging a card
window.addEventListener('touchmove', function(e) {
    if (dragCard) {
        e.preventDefault();
    }
}, { passive: false });

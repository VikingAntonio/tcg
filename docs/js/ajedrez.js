/**
 * ajedrez.js — Interfaz del juego de ajedrez.
 * Reglas: js/chess-core.js · IA: js/chess-ai-worker.js
 */
(function () {
    'use strict';

    const C = window.ChessCore;
    if (!C) {
        console.error('chess-core.js no se cargó');
        return;
    }

    const GLYPH = { 1: '♟', 2: '♞', 3: '♝', 4: '♜', 5: '♛', 6: '♚' };
    const MOVE_ANIM_MS = 300;
    const AI_THINK_MS = 650;
    const NAMES = { 1: 'Peón', 2: 'Caballo', 3: 'Alfil', 4: 'Torre', 5: 'Dama', 6: 'Rey' };
    const COLOR_NAME = { 1: 'blanco', '-1': 'negro' };
    const LEVEL_LABEL = { easy: 'Fácil', medium: 'Medio', hard: 'Difícil', master: 'Maestro' };
    const PREF_KEY = 'tcg_chess_prefs';
    const TYPES = ['K', 'Q', 'R', 'B', 'N', 'P'];
    const TYPE_LABEL = { K: 'Rey', Q: 'Dama', R: 'Torre', B: 'Alfil', N: 'Caballo', P: 'Peón' };
    const TYPE_GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };

    const G = {
        chess: C.createInitialState(),
        history: [],
        snapshots: [],
        keys: [],
        selected: -1,
        legal: [],
        lastMove: null,
        captured: { 1: [], '-1': [] },
        mode: 'local',
        level: 'medium',
        playerColor: 1,
        flipped: false,
        over: false,
        overText: '',
        thinking: false,
        sets: [],
        pieces: [],
        whiteSetId: 'classic',
        blackSetId: 'classic',
        pendingPurchaseSetId: '',
        pendingPurchaseSides: [],
        pieceMaps: { 1: {}, '-1': {} },
        overrides: { 1: {}, '-1': {} },
        pendingOverrides: { 1: null, '-1': null },
        picker: null,
        theme: 'classic',
        worker: null,
        aiReqId: 0,
        aiTimer: null,
        watchdog: null,
        lastMoveAt: 0,
        activeAnims: [],
        press: null,
        dragging: false,
        ghost: null,
        ghostSize: 0,
        hoverSq: -1,
        promotionMoves: null,
        promoOpenedAt: 0,
        gameoverOpenedAt: 0,
        confirmResolve: null,
        squares: []
    };

    const el = {};

    document.addEventListener('DOMContentLoaded', init);

    async function init() {
        cacheDom();
        initPanel();
        buildBoard();
        loadPrefs();
        applyUrlParams();
        bindEvents();
        syncControls();
        updateModeUi();
        applyBoardTheme();
        startNewGame({ force: true, silent: true });

        if (el.back) {
            const from = new URLSearchParams(location.search).get('from');
            const mobile = window.matchMedia('(max-width: 768px)').matches;
            el.back.href = from === 'admin'
                ? 'admin.html'
                : from === 'offline'
                    ? '/offline/index.html'
                    : (mobile ? 'configDuelMobile.html' : 'configDuel.html');
        }

        requestAnimationFrame(setSquareSize);
        await initSets();

        if (new URLSearchParams(location.search).get('debug') === '1') {
            window.__chessDebug = {
                setFen(fen) {
                    cancelAI();
                    G.chess = C.fromFen(fen);
                    G.history = [];
                    G.snapshots = [];
                    G.keys = [C.positionKey(G.chess)];
                    G.captured = { 1: [], '-1': [] };
                    G.lastMove = null;
                    G.over = false;
                    G.overText = '';
                    G.selected = -1;
                    G.legal = [];
                    hideOverlays();
                    render();
                },
                fen() { return C.toFen(G.chess); },
                state() {
                    return {
                        turn: G.chess.turn,
                        over: G.over,
                        thinking: G.thinking,
                        history: G.history.map((h) => h.san)
                    };
                }
            };
        }
    }

    /* ------------------------------- DOM ---------------------------------- */

    function cacheDom() {
        el.back = document.getElementById('chess-back');
        el.board = document.getElementById('chess-board');
        el.thinking = document.getElementById('chess-thinking');
        el.statusText = document.getElementById('chess-status-text');
        el.pieceInfo = document.getElementById('chess-piece-info');
        el.turnDot = document.getElementById('turn-dot');
        el.mode = document.getElementById('chess-mode');
        el.level = document.getElementById('chess-level');
        el.color = document.getElementById('chess-color');
        el.whiteSet = document.getElementById('chess-white-set');
        el.blackSet = document.getElementById('chess-black-set');
        el.whiteStrip = document.getElementById('chess-white-strip');
        el.blackStrip = document.getElementById('chess-black-strip');
        el.pickerOverlay = document.getElementById('chess-picker-overlay');
        el.pickerTitle = document.getElementById('chess-picker-title');
        el.pickerGrid = document.getElementById('chess-picker-grid');
        el.pickerClose = document.getElementById('chess-picker-close');
        el.theme = document.getElementById('chess-board-theme');
        el.fieldLevel = document.getElementById('field-level');
        el.fieldColor = document.getElementById('field-color');
        el.moves = document.getElementById('chess-moves');
        el.capturedWhite = document.getElementById('captured-white');
        el.capturedBlack = document.getElementById('captured-black');
        el.promoOverlay = document.getElementById('promotion-overlay');
        el.promoOptions = document.getElementById('promo-options');
        el.gameoverOverlay = document.getElementById('gameover-overlay');
        el.gameoverTitle = document.getElementById('gameover-title');
        el.gameoverText = document.getElementById('gameover-text');
        el.confirmOverlay = document.getElementById('confirm-overlay');
        el.confirmTitle = document.getElementById('confirm-title');
        el.confirmText = document.getElementById('confirm-text');
        el.playerTop = document.getElementById('player-top');
        el.playerBottom = document.getElementById('player-bottom');
        el.nameTop = document.getElementById('name-top');
        el.nameBottom = document.getElementById('name-bottom');
        el.dotTop = document.getElementById('dot-top');
        el.dotBottom = document.getElementById('dot-bottom');
        el.badgeTop = document.getElementById('badge-top');
        el.badgeBottom = document.getElementById('badge-bottom');
        el.panel = document.getElementById('chess-panel');
        el.panelToggle = document.getElementById('chess-panel-toggle');
    }

    function initPanel() {
        if (!el.panel || !el.panelToggle) return;
        const media = window.matchMedia('(max-width: 900px)');
        const sync = () => {
            const collapsed = media.matches;
            el.panel.classList.toggle('collapsed', collapsed);
            el.panelToggle.setAttribute('aria-expanded', String(!collapsed));
        };
        sync();
        if (media.addEventListener) media.addEventListener('change', sync);
        else if (media.addListener) media.addListener(sync);

        el.panelToggle.addEventListener('click', () => {
            const collapsed = el.panel.classList.toggle('collapsed');
            el.panelToggle.setAttribute('aria-expanded', String(!collapsed));
        });
    }

    function buildBoard() {
        const frag = document.createDocumentFragment();
        for (let vi = 0; vi < 64; vi++) {
            const sq = document.createElement('div');
            sq.className = 'chess-sq';
            sq.dataset.visual = String(vi);
            sq.setAttribute('role', 'gridcell');

            const file = document.createElement('span');
            file.className = 'coord coord-file';
            const rank = document.createElement('span');
            rank.className = 'coord coord-rank';
            sq.appendChild(file);
            sq.appendChild(rank);

            G.squares.push(sq);
            frag.appendChild(sq);
        }
        el.board.appendChild(frag);
    }

    /* ---------------------------- Preferencias ---------------------------- */

    function loadPrefs() {
        try {
            const p = JSON.parse(localStorage.getItem(PREF_KEY) || '{}');
            if (p.mode === 'ai' || p.mode === 'local') G.mode = p.mode;
            if (LEVEL_LABEL[p.level]) G.level = p.level;
            if (p.color === 1 || p.color === -1) G.playerColor = p.color;
            const legacy = p.setId ? String(p.setId) : '';
            G.whiteSetId = p.whiteSetId ? String(p.whiteSetId) : (legacy || 'classic');
            G.blackSetId = p.blackSetId ? String(p.blackSetId) : (legacy || 'classic');
            G.overrides[1] = cleanOverrides(p.whiteOverrides);
            G.overrides[-1] = cleanOverrides(p.blackOverrides);
            if (['classic', 'emerald', 'ocean', 'night'].includes(p.theme)) G.theme = p.theme;
        } catch (_) { /* preferencias corruptas: usar valores por defecto */ }
    }

    function savePrefs() {
        try {
            localStorage.setItem(PREF_KEY, JSON.stringify({
                mode: G.mode,
                level: G.level,
                color: G.playerColor,
                whiteSetId: G.whiteSetId,
                blackSetId: G.blackSetId,
                whiteOverrides: G.overrides[1],
                blackOverrides: G.overrides[-1],
                theme: G.theme
            }));
        } catch (_) { /* almacenamiento lleno o bloqueado */ }
    }

    function cleanOverrides(raw) {
        const out = {};
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
        TYPES.forEach((type) => {
            const ov = raw[type];
            if (!ov || typeof ov !== 'object') return;
            if (ov.classic) out[type] = { classic: true };
            else if (ov.url) out[type] = { id: ov.id ? String(ov.id) : '', url: String(ov.url), name: ov.name || '' };
        });
        return out;
    }

    function applyUrlParams() {
        const p = new URLSearchParams(location.search);
        if (p.get('mode') === 'ai' || p.get('mode') === 'local') G.mode = p.get('mode');
        if (LEVEL_LABEL[p.get('level')]) G.level = p.get('level');
        const color = Number(p.get('color'));
        if (color === 1 || color === -1) G.playerColor = color;
        if (p.get('ws')) G.whiteSetId = p.get('ws');
        if (p.get('bs')) G.blackSetId = p.get('bs');
        const hasSetup = p.has('ws') || p.has('bs') || p.has('set');
        if (p.get('set')) {
            G.whiteSetId = p.get('set');
            G.blackSetId = p.get('set');
            G.pendingPurchaseSetId = p.get('set');
        }
        if (hasSetup) {
            G.pendingOverrides[1] = p.get('wo') || '';
            G.pendingOverrides[-1] = p.get('bo') || '';
        } else {
            G.pendingOverrides[1] = null;
            G.pendingOverrides[-1] = null;
        }
        if (['classic', 'emerald', 'ocean', 'night'].includes(p.get('theme'))) G.theme = p.get('theme');
    }

    function syncControls() {
        el.mode.value = G.mode;
        el.level.value = G.level;
        el.color.value = String(G.playerColor);
        el.theme.value = G.theme;
    }

    /* ------------------------------- Eventos ------------------------------- */

    function bindEvents() {
        document.getElementById('btn-chess-flip').addEventListener('click', () => {
            G.flipped = !G.flipped;
            render();
        });

        document.getElementById('btn-chess-undo').addEventListener('click', undoMove);

        document.getElementById('btn-chess-new').addEventListener('click', () => requestNewGame());

        document.getElementById('btn-gameover-close').addEventListener('click', () => {
            el.gameoverOverlay.hidden = true;
        });

        document.getElementById('btn-gameover-new').addEventListener('click', () => {
            el.gameoverOverlay.hidden = true;
            startNewGame({ force: true });
        });

        document.getElementById('btn-confirm-cancel').addEventListener('click', () => closeConfirm(false));
        document.getElementById('btn-confirm-ok').addEventListener('click', () => closeConfirm(true));

        el.mode.addEventListener('change', onModeChange);
        el.level.addEventListener('change', onLevelChange);
        el.color.addEventListener('change', onColorChange);
        if (el.whiteSet) el.whiteSet.addEventListener('change', () => onSideSetChange(1));
        if (el.blackSet) el.blackSet.addEventListener('change', () => onSideSetChange(-1));
        if (el.whiteStrip) el.whiteStrip.addEventListener('click', onStripClick);
        if (el.blackStrip) el.blackStrip.addEventListener('click', onStripClick);
        if (el.pickerGrid) el.pickerGrid.addEventListener('click', onPickClick);
        if (el.pickerClose) el.pickerClose.addEventListener('click', closePicker);
        if (el.pickerOverlay) {
            el.pickerOverlay.addEventListener('click', (e) => {
                if (e.target === el.pickerOverlay) closePicker();
            });
        }
        el.theme.addEventListener('change', onThemeChange);

        el.promoOptions.addEventListener('click', onPromotionChoice);

        // En móvil, el pointerup que abre la promoción o el fin de partida va
        // seguido de un click sintético sobre el overlay (el objetivo se
        // resuelve con el overlay ya visible) que lo cerraría al instante.
        ignoreFreshClicks(el.promoOverlay, () => G.promoOpenedAt);
        ignoreFreshClicks(el.gameoverOverlay, () => G.gameoverOpenedAt);

        el.promoOverlay.addEventListener('click', (e) => {
            if (e.target === el.promoOverlay) closePromotion();
        });
        el.gameoverOverlay.addEventListener('click', (e) => {
            if (e.target === el.gameoverOverlay) el.gameoverOverlay.hidden = true;
        });
        el.confirmOverlay.addEventListener('click', (e) => {
            if (e.target === el.confirmOverlay) closeConfirm(false);
        });

        el.board.addEventListener('pointerdown', onPointerDown);
        el.board.addEventListener('pointermove', onPointerMove);
        el.board.addEventListener('pointerup', onPointerUp);
        el.board.addEventListener('pointercancel', onPointerCancel);
        el.board.addEventListener('contextmenu', (e) => e.preventDefault());

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (el.pickerOverlay && !el.pickerOverlay.hidden) closePicker();
                else if (!el.promoOverlay.hidden) closePromotion();
                else if (!el.confirmOverlay.hidden) closeConfirm(false);
                else if (!el.gameoverOverlay.hidden) el.gameoverOverlay.hidden = true;
            }
            if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
            if (e.key === 'u' || e.key === 'U') undoMove();
            if (e.key === 'f' || e.key === 'F') {
                G.flipped = !G.flipped;
                render();
            }
        });

        if (window.ResizeObserver) {
            const ro = new ResizeObserver(() => setSquareSize());
            ro.observe(el.board);
        } else {
            window.addEventListener('resize', setSquareSize);
        }
    }

    function setSquareSize() {
        const size = el.board.clientWidth / 8;
        if (size > 0) el.board.style.setProperty('--sq', size + 'px');
    }

    /* ------------------------------- Partida ------------------------------- */

    function startNewGame(opts = {}) {
        cancelAI();
        G.chess = C.createInitialState();
        G.history = [];
        G.snapshots = [];
        G.keys = [C.positionKey(G.chess)];
        G.selected = -1;
        G.legal = [];
        G.lastMove = null;
        G.captured = { 1: [], '-1': [] };
        G.over = false;
        G.overText = '';
        G.flipped = G.mode === 'ai' ? G.playerColor === -1 : false;
        G.lastMoveAt = 0;
        cancelAnimations();
        hideOverlays();
        render();
        if (G.mode === 'ai' && G.chess.turn !== G.playerColor) {
            setTimeout(scheduleAI, 300);
        }
        if (!opts.silent) savePrefs();
    }

    function requestNewGame() {
        if (!G.history.length || G.over) {
            startNewGame({ force: true });
            return;
        }
        showConfirm('¿Nueva partida?', 'Se perderá la partida actual.').then((ok) => {
            if (ok) startNewGame({ force: true });
        });
    }

    function performMove(move) {
        if (G.over) return;
        const mover = G.chess.turn;
        const before = C.cloneState(G.chess);
        const san = C.moveToSan(G.chess, move);
        const captured = move.cap || 0;

        C.makeMove(G.chess, move);

        G.snapshots.push(before);
        G.history.push({
            move: { from: move.from, to: move.to, promo: move.promo || 0, flag: move.flag || '' },
            san,
            color: mover,
            captured
        });
        if (captured) G.captured[C.pieceColor(captured)].push(captured);
        G.lastMove = { from: move.from, to: move.to };
        G.selected = -1;
        G.legal = [];
        G.keys.push(C.positionKey(G.chess));
        G.lastMoveAt = performance.now();
        render();
        animateMove(move);

        const status = C.getGameStatus(G.chess, repetitionCount());
        if (status.over) {
            finishGame(status);
            return;
        }
        if (G.mode === 'ai' && G.chess.turn !== G.playerColor) scheduleAI();
    }

    function repetitionCount() {
        const key = G.keys[G.keys.length - 1];
        return G.keys.reduce((n, k) => (k === key ? n + 1 : n), 0);
    }

    function animateMove(move) {
        if (!move || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        animatePiece(move.from, move.to);
        if (move.flag === 'castle') animatePiece(move.rookFrom, move.rookTo);
    }

    function animatePiece(from, to) {
        if (from == null || to == null) return;
        const fromSq = el.board.querySelector('.chess-sq[data-index="' + from + '"]');
        const toSq = el.board.querySelector('.chess-sq[data-index="' + to + '"]');
        if (!fromSq || !toSq) return;
        const piece = toSq.querySelector('.piece');
        if (!piece || typeof piece.animate !== 'function') return;

        const a = fromSq.getBoundingClientRect();
        const b = toSq.getBoundingClientRect();
        const dx = a.left - b.left;
        const dy = a.top - b.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;

        piece.getAnimations().forEach((item) => item.cancel());
        const anim = piece.animate(
            [{ transform: 'translate(' + dx + 'px, ' + dy + 'px)' }, { transform: 'translate(0, 0)' }],
            { duration: MOVE_ANIM_MS, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }
        );
        G.activeAnims.push(anim);
        const cleanup = () => {
            G.activeAnims = G.activeAnims.filter((item) => item !== anim);
        };
        anim.addEventListener('finish', cleanup, { once: true });
        anim.addEventListener('cancel', cleanup, { once: true });
    }

    function cancelAnimations() {
        G.activeAnims.forEach((anim) => {
            try { anim.cancel(); } catch (_) { /* animación ya terminada */ }
        });
        G.activeAnims = [];
    }

    function undoMove() {
        if (G.thinking || !G.history.length) return;
        el.gameoverOverlay.hidden = true;
        G.over = false;
        G.overText = '';

        restoreOne();
        if (G.mode === 'ai' && G.chess.turn !== G.playerColor && G.history.length) restoreOne();

        G.selected = -1;
        G.legal = [];
        G.lastMoveAt = 0;
        cancelAnimations();
        render();

        if (G.mode === 'ai' && G.chess.turn !== G.playerColor) {
            setTimeout(scheduleAI, 320);
        }
    }

    function restoreOne() {
        const snap = G.snapshots.pop();
        const rec = G.history.pop();
        if (!snap) return;
        G.chess = snap;
        G.keys.pop();
        if (rec && rec.captured) {
            const list = G.captured[C.pieceColor(rec.captured)];
            const idx = list.lastIndexOf(rec.captured);
            if (idx >= 0) list.splice(idx, 1);
        }
        const last = G.history[G.history.length - 1];
        G.lastMove = last ? { from: last.move.from, to: last.move.to } : null;
    }

    function finishGame(status) {
        G.over = true;
        G.thinking = false;
        clearTimeout(G.watchdog);
        G.selected = -1;
        G.legal = [];
        render();

        const white = 'las blancas';
        const black = 'las negras';
        let title = 'Tablas';
        let text = '';

        if (status.reason === 'checkmate') {
            const winnerName = status.winner === 1 ? white : black;
            title = '¡Jaque mate!';
            text = 'Ganan ' + winnerName + '.';
            if (G.mode === 'ai') {
                text = status.winner === G.playerColor ? '¡Ganaste la partida!' : 'La IA gana esta vez.';
            }
        } else if (status.reason === 'stalemate') {
            title = 'Tablas por ahogado';
            text = 'El rey no está en jaque, pero no quedan jugadas legales.';
        } else if (status.reason === 'fifty-move') {
            title = 'Tablas';
            text = 'Se alcanzaron 50 jugadas sin capturas ni movimientos de peón.';
        } else if (status.reason === 'insufficient') {
            title = 'Tablas';
            text = 'No queda material suficiente para dar jaque mate.';
        } else if (status.reason === 'repetition') {
            title = 'Tablas';
            text = 'La misma posición se repitió tres veces.';
        }

        G.overText = title;
        el.gameoverTitle.textContent = title;
        el.gameoverText.textContent = text;
        el.gameoverOverlay.hidden = false;
        G.gameoverOpenedAt = performance.now();
        renderStatus();
    }

    /* ------------------------------- Render -------------------------------- */

    function render() {
        renderBoard();
        renderStatus();
        renderMoves();
        renderCaptured();
        setSquareSize();
    }

    function renderBoard() {
        const checkSq = C.isInCheck(G.chess, G.chess.turn)
            ? G.chess.kings[G.chess.turn === 1 ? 0 : 1]
            : -1;
        const legalTargets = new Map();
        G.legal.forEach((m) => legalTargets.set(m.to, m));

        for (let vi = 0; vi < 64; vi++) {
            const sq = G.squares[vi];
            const bi = G.flipped ? 63 - vi : vi;
            const file = C.fileOf(bi);
            const rank = C.rankOf(bi);
            const piece = G.chess.board[bi];

            sq.dataset.index = String(bi);
            sq.className = 'chess-sq ' + (((file + rank) & 1) ? 'light' : 'dark');

            if (bi === G.selected) sq.classList.add('selected');
            if (G.lastMove && (bi === G.lastMove.from || bi === G.lastMove.to)) sq.classList.add('last');
            if (bi === checkSq) sq.classList.add('in-check');

            const legalMove = legalTargets.get(bi);
            if (legalMove) {
                sq.classList.add('legal');
                if (piece || legalMove.flag === 'ep') sq.classList.add('capture');
            }

            if (piece && !G.over && !G.thinking && C.pieceColor(piece) === G.chess.turn && canControl(C.pieceColor(piece))) {
                sq.classList.add('own-piece');
            }

            const showFile = rank === (G.flipped ? 0 : 7);
            const showRank = file === (G.flipped ? 7 : 0);
            const fileEl = sq.querySelector('.coord-file');
            const rankEl = sq.querySelector('.coord-rank');
            fileEl.textContent = showFile ? 'abcdefgh'[file] : '';
            rankEl.textContent = showRank ? String(8 - rank) : '';

            updatePieceElement(sq, piece);
        }
    }

    function updatePieceElement(sq, piece) {
        let node = sq.querySelector('.piece');
        if (!piece) {
            if (node) node.remove();
            return;
        }
        const code = pieceCode(piece);
        const url = pieceUrl(piece) || '';
        if (node && node.dataset.code === code && (node.dataset.src || '') === url) return;
        if (node) node.remove();
        sq.appendChild(makePiece(piece));
    }

    function makePiece(piece) {
        const t = C.pieceType(piece);
        const c = C.pieceColor(piece);
        const code = pieceCode(piece);
        const div = document.createElement('div');
        div.className = 'piece ' + (c === 1 ? 'white' : 'black');
        div.dataset.code = code;
        div.dataset.set = c === 1 ? G.whiteSetId : G.blackSetId;
        div.title = NAMES[t] + ' ' + COLOR_NAME[c];

        const url = pieceUrl(piece);
        div.dataset.src = url || '';
        if (url) {
            const dot = document.createElement('span');
            dot.className = 'side-dot ' + (c === 1 ? 'white' : 'black');
            div.appendChild(dot);

            const img = document.createElement('img');
            img.src = optimizeImage(url, 200);
            img.alt = NAMES[t] + ' ' + COLOR_NAME[c];
            img.draggable = false;
            img.addEventListener('error', () => {
                img.remove();
                div.appendChild(makeGlyph(t));
            }, { once: true });
            div.appendChild(img);
            if (window.ChessPieceArt) {
                ChessPieceArt.apply(img, 'PNBRQK'[t - 1], url);
            }
        } else {
            div.appendChild(makeGlyph(t));
        }
        return div;
    }

    function makeGlyph(type) {
        const span = document.createElement('span');
        span.className = 'glyph';
        span.textContent = GLYPH[type];
        return span;
    }

    function pieceCode(piece) {
        const t = C.pieceType(piece);
        const c = C.pieceColor(piece);
        return (c === 1 ? 'w' : 'b') + 'PNBRQK'[t - 1];
    }

    function renderStatus() {
        el.thinking.hidden = !G.thinking;

        let text;
        if (G.over) {
            text = G.overText || 'Partida terminada';
        } else if (G.thinking) {
            text = 'La IA está pensando…';
        } else {
            const side = G.chess.turn === 1 ? 'blancas' : 'negras';
            if (G.mode === 'ai') {
                text = G.chess.turn === G.playerColor ? 'Tu turno · ' + side : 'Turno de la IA · ' + side;
            } else {
                text = 'Turno de las ' + side;
            }
            if (C.isInCheck(G.chess, G.chess.turn)) text += ' · Jaque';
        }
        el.statusText.textContent = text;
        el.turnDot.classList.toggle('black', G.chess.turn === -1);

        const topColor = G.flipped ? 1 : -1;
        const bottomColor = G.flipped ? -1 : 1;
        applyPlayerRow(el.playerTop, el.nameTop, el.dotTop, el.badgeTop, topColor);
        applyPlayerRow(el.playerBottom, el.nameBottom, el.dotBottom, el.badgeBottom, bottomColor);
    }

    function applyPlayerRow(row, nameEl, dotEl, badgeEl, color) {
        const active = !G.over && G.chess.turn === color;
        const label = color === 1 ? 'Blancas' : 'Negras';
        nameEl.textContent = label;
        dotEl.classList.toggle('white', color === 1);
        row.classList.toggle('active', active);

        let badge = '';
        if (G.thinking && active) badge = 'Pensando';
        else if (G.mode === 'ai' && color === G.playerColor) badge = 'Tú';
        else if (active) badge = 'Turno';

        badgeEl.textContent = badge;
        badgeEl.classList.toggle('always', badge === 'Tú');
    }

    function renderMoves() {
        el.moves.innerHTML = '';
        if (!G.history.length) {
            const p = document.createElement('p');
            p.className = 'chess-empty';
            p.textContent = 'Sin jugadas todavía';
            el.moves.appendChild(p);
            return;
        }

        const lastIndex = G.history.length - 1;
        for (let i = 0; i < G.history.length; i += 2) {
            const row = document.createElement('div');
            row.className = 'chess-move-row';

            const num = document.createElement('span');
            num.className = 'chess-move-num';
            num.textContent = (i / 2 + 1) + '.';
            row.appendChild(num);

            for (let j = i; j < Math.min(i + 2, G.history.length); j++) {
                const san = document.createElement('span');
                san.className = 'chess-move-san' + (j === lastIndex ? ' latest' : '');
                san.textContent = G.history[j].san;
                san.title = 'Jugada ' + (j + 1);
                row.appendChild(san);
            }
            el.moves.appendChild(row);
        }
        el.moves.scrollTop = el.moves.scrollHeight;
    }

    function renderCaptured() {
        el.capturedWhite.innerHTML = '';
        el.capturedBlack.innerHTML = '';

        const byWhite = G.captured[-1].slice().sort((a, b) => C.PIECE_VALUE[C.pieceType(b)] - C.PIECE_VALUE[C.pieceType(a)]);
        const byBlack = G.captured[1].slice().sort((a, b) => C.PIECE_VALUE[C.pieceType(b)] - C.PIECE_VALUE[C.pieceType(a)]);

        byWhite.forEach((p) => el.capturedWhite.appendChild(makeCapturedPiece(p)));
        byBlack.forEach((p) => el.capturedBlack.appendChild(makeCapturedPiece(p)));

        if (!byWhite.length) el.capturedWhite.appendChild(emptyCaptured());
        if (!byBlack.length) el.capturedBlack.appendChild(emptyCaptured());
    }

    function emptyCaptured() {
        const span = document.createElement('span');
        span.style.color = '#64748b';
        span.style.fontSize = '0.68rem';
        span.textContent = '—';
        return span;
    }

    function makeCapturedPiece(piece) {
        const t = C.pieceType(piece);
        const c = C.pieceColor(piece);
        const code = pieceCode(piece);
        const wrap = document.createElement('span');
        wrap.className = 'cap-piece ' + (c === 1 ? 'white' : 'black');
        wrap.title = NAMES[t] + ' ' + COLOR_NAME[c];

        const url = pieceUrl(piece);
        if (url) {
            const img = document.createElement('img');
            img.src = optimizeImage(url, 120);
            img.alt = NAMES[t];
            img.addEventListener('error', () => {
                img.remove();
                wrap.textContent = GLYPH[t];
            }, { once: true });
            wrap.appendChild(img);
        } else {
            wrap.textContent = GLYPH[t];
        }
        return wrap;
    }

    function optimizeImage(url, width) {
        if (!url) return url;
        if (url.indexOf('/image/upload/') === -1) return url;
        if (/\/image\/upload\/[^/]*(?:f_auto|q_auto|w_\d+)/.test(url)) return url;
        return url.replace('/image/upload/', '/image/upload/f_auto,q_auto,w_' + width + ',c_limit/');
    }

    /* --------------------------- Selección y jugadas ------------------------ */

    function canControl(color) {
        if (G.over || G.thinking) return false;
        if (G.mode === 'local') return true;
        return color === G.playerColor;
    }

    function selectSquare(bi) {
        G.selected = bi;
        G.legal = C.legalMovesFrom(G.chess, bi);
        render();
    }

    function tryMove(from, to) {
        const options = G.legal.filter((m) => m.to === to);
        if (!options.length) return false;
        if (options[0].promo) {
            showPromotion(options);
            return true;
        }
        performMove(options[0]);
        return true;
    }

    function onPointerDown(e) {
        if (e.button !== undefined && e.button !== 0) return;
        if (G.promotionMoves) return;

        const sq = e.target.closest ? e.target.closest('.chess-sq') : null;
        if (!sq) return;
        const bi = Number(sq.dataset.index);
        const piece = G.chess.board[bi];

        if (piece) {
            updatePieceInfo(piece, bi);
        }

        if (G.thinking || G.over) return;

        if (piece && C.pieceColor(piece) === G.chess.turn && canControl(C.pieceColor(piece))) {
            selectSquare(bi);
            G.press = { bi, x: e.clientX, y: e.clientY, moved: false, pointerId: e.pointerId };
            try { el.board.setPointerCapture(e.pointerId); } catch (_) { /* navegador sin captura */ }
            e.preventDefault();
            return;
        }

        if (G.selected >= 0 && G.legal.some((m) => m.to === bi)) {
            tryMove(G.selected, bi);
            e.preventDefault();
            return;
        }

        if (G.selected >= 0) {
            G.selected = -1;
            G.legal = [];
            render();
        }
    }

    function onPointerMove(e) {
        if (!G.press) return;
        const dx = e.clientX - G.press.x;
        const dy = e.clientY - G.press.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (!G.press.moved && dist > 6) {
            G.press.moved = true;
            startDrag();
        }
        if (!G.press.moved) return;

        updateGhost(e.clientX, e.clientY);
        highlightDrop(e.clientX, e.clientY);
        e.preventDefault();
    }

    function onPointerUp(e) {
        if (!G.press) return;
        const press = G.press;
        G.press = null;
        try { el.board.releasePointerCapture(press.pointerId); } catch (_) { /* ya liberado */ }

        if (G.dragging) {
            const target = squareAtPoint(e.clientX, e.clientY);
            cleanupDrag();
            if (target !== null && target !== press.bi) {
                tryMove(press.bi, target);
            } else {
                render();
            }
        }
    }

    function onPointerCancel() {
        G.press = null;
        cleanupDrag();
    }

    function startDrag() {
        const sq = el.board.querySelector('.chess-sq[data-index="' + G.press.bi + '"]');
        const piece = sq && sq.querySelector('.piece');
        if (!piece) return;

        const rect = sq.getBoundingClientRect();
        const ghost = piece.cloneNode(true);
        ghost.classList.add('chess-drag-ghost');
        ghost.style.width = rect.width + 'px';
        ghost.style.height = rect.height + 'px';
        const glyph = ghost.querySelector('.glyph');
        if (glyph) glyph.style.fontSize = (rect.width * 0.84) + 'px';

        document.body.appendChild(ghost);
        sq.classList.add('dragging-source');
        G.ghost = ghost;
        G.ghostSize = rect.width;
        G.dragging = true;
        updateGhost(G.press.x, G.press.y);
    }

    function updateGhost(x, y) {
        if (!G.ghost) return;
        G.ghost.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%, -50%)';
    }

    function highlightDrop(x, y) {
        const target = squareAtPoint(x, y);
        if (target === G.hoverSq) return;
        if (G.hoverSq >= 0) {
            const prev = el.board.querySelector('.chess-sq[data-index="' + G.hoverSq + '"]');
            if (prev) prev.classList.remove('drop-hover');
        }
        G.hoverSq = target;
        if (target !== null && G.legal.some((m) => m.to === target)) {
            const next = el.board.querySelector('.chess-sq[data-index="' + target + '"]');
            if (next) next.classList.add('drop-hover');
        }
    }

    function squareAtPoint(x, y) {
        const node = document.elementFromPoint(x, y);
        const sq = node && node.closest ? node.closest('.chess-sq') : null;
        if (!sq || !el.board.contains(sq)) return null;
        return Number(sq.dataset.index);
    }

    function cleanupDrag() {
        if (G.ghost) {
            G.ghost.remove();
            G.ghost = null;
        }
        G.dragging = false;
        if (G.hoverSq >= 0) {
            const prev = el.board.querySelector('.chess-sq[data-index="' + G.hoverSq + '"]');
            if (prev) prev.classList.remove('drop-hover');
            G.hoverSq = -1;
        }
        el.board.querySelectorAll('.dragging-source').forEach((n) => n.classList.remove('dragging-source'));
    }

    function updatePieceInfo(piece, bi) {
        const t = C.pieceType(piece);
        const c = C.pieceColor(piece);
        el.pieceInfo.textContent = NAMES[t] + ' ' + COLOR_NAME[c] + ' · ' + C.squareName(bi);
        el.pieceInfo.classList.add('active');
    }

    /* ------------------------------ Promoción ------------------------------ */

    const FRESH_CLICK_MS = 350;

    function ignoreFreshClicks(overlay, openedAt) {
        overlay.addEventListener('click', (e) => {
            if (performance.now() - openedAt() >= FRESH_CLICK_MS) return;
            e.stopImmediatePropagation();
            e.preventDefault();
        }, true);
    }

    function showPromotion(moves) {
        G.promotionMoves = moves;
        el.promoOptions.innerHTML = '';
        const color = C.pieceColor(moves[0].p);
        const types = [5, 4, 3, 2];

        types.forEach((type) => {
            const move = moves.find((m) => C.pieceType(m.promo) === type);
            if (!move) return;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'promo-option' + (color === -1 ? ' black-piece' : '');
            btn.dataset.promo = String(type);
            btn.title = NAMES[type];

            const url = pieceUrlForType(color, 'PNBRQK'[type - 1]);
            if (url) {
                const img = document.createElement('img');
                img.src = optimizeImage(url, 200);
                img.alt = NAMES[type];
                btn.appendChild(img);
                if (window.ChessPieceArt) {
                    ChessPieceArt.apply(img, 'PNBRQK'[type - 1], url, { scale: 0.9 });
                }
            } else {
                btn.textContent = GLYPH[type];
            }
            el.promoOptions.appendChild(btn);
        });

        el.promoOverlay.hidden = false;
        G.promoOpenedAt = performance.now();
    }

    function onPromotionChoice(e) {
        const btn = e.target.closest('.promo-option');
        if (!btn || !G.promotionMoves) return;
        const type = Number(btn.dataset.promo);
        const move = G.promotionMoves.find((m) => C.pieceType(m.promo) === type);
        closePromotion();
        if (move) performMove(move);
    }

    function closePromotion() {
        G.promotionMoves = null;
        el.promoOverlay.hidden = true;
    }

    /* --------------------------------- IA ---------------------------------- */

    function scheduleAI() {
        if (G.mode !== 'ai' || G.over || G.thinking || G.chess.turn === G.playerColor) return;
        G.thinking = true;
        renderStatus();

        clearTimeout(G.aiTimer);
        const elapsed = G.lastMoveAt ? performance.now() - G.lastMoveAt : MOVE_ANIM_MS;
        const wait = Math.max(0, MOVE_ANIM_MS - elapsed) + AI_THINK_MS;
        G.aiTimer = setTimeout(startAI, wait);
    }

    function startAI() {
        G.aiTimer = null;
        if (!G.thinking || G.mode !== 'ai' || G.over || G.chess.turn === G.playerColor) {
            G.thinking = false;
            renderStatus();
            return;
        }

        const id = ++G.aiReqId;
        const worker = getWorker();
        if (!worker) {
            setTimeout(() => fallbackAI(id), 30);
            return;
        }

        worker.postMessage({
            cmd: 'search',
            id,
            state: C.serialize(G.chess),
            level: G.level
        });

        clearTimeout(G.watchdog);
        G.watchdog = setTimeout(() => {
            if (G.aiReqId === id && G.thinking) {
                cancelAI();
                fallbackAI(++G.aiReqId);
            }
        }, 9000);
    }

    function getWorker() {
        if (G.worker) return G.worker;
        try {
            G.worker = new Worker('js/chess-ai-worker.js');
            G.worker.onmessage = (event) => onAIResponse(event.data);
            G.worker.onerror = (err) => {
                console.warn('IA no disponible:', err && err.message);
                G.worker = null;
                if (G.thinking) fallbackAI(G.aiReqId);
            };
        } catch (err) {
            console.warn('No se pudo crear el worker de la IA:', err);
            G.worker = null;
        }
        return G.worker;
    }

    function onAIResponse(msg) {
        if (!msg || msg.id !== G.aiReqId) return;
        clearTimeout(G.watchdog);
        G.thinking = false;

        if (msg.error || !msg.move) {
            fallbackAI(++G.aiReqId);
            return;
        }
        if (G.over || G.chess.turn === G.playerColor) {
            render();
            return;
        }

        const legal = C.genLegalMoves(G.chess).filter((m) =>
            m.from === msg.move.from &&
            m.to === msg.move.to &&
            (m.promo || 0) === (msg.move.promo || 0)
        );
        if (!legal.length) {
            fallbackAI(++G.aiReqId);
            return;
        }
        performMove(legal[0]);
    }

    function fallbackAI(id) {
        if (id !== G.aiReqId || G.over) return;
        clearTimeout(G.watchdog);
        const level = G.level === 'master' ? 'hard' : G.level;
        const result = C.search(G.chess, level);
        G.thinking = false;
        if (result && result.move) performMove(result.move);
        else render();
    }

    function cancelAI() {
        G.aiReqId++;
        G.thinking = false;
        clearTimeout(G.aiTimer);
        G.aiTimer = null;
        clearTimeout(G.watchdog);
        if (G.worker) {
            G.worker.terminate();
            G.worker = null;
        }
    }

    /* ------------------------------ Controles ------------------------------- */

    function onModeChange() {
        G.mode = el.mode.value === 'ai' ? 'ai' : 'local';
        cancelAI();
        updateModeUi();
        savePrefs();
        G.flipped = G.mode === 'ai' ? G.playerColor === -1 : G.flipped;
        render();
        if (G.mode === 'ai' && !G.over && G.chess.turn !== G.playerColor) scheduleAI();
    }

    function onLevelChange() {
        G.level = LEVEL_LABEL[el.level.value] ? el.level.value : 'medium';
        savePrefs();
        if (G.thinking) {
            cancelAI();
            scheduleAI();
        }
    }

    function onColorChange() {
        const color = Number(el.color.value) === -1 ? -1 : 1;
        if (color === G.playerColor) return;
        G.playerColor = color;
        savePrefs();
        if (G.history.length && !G.over) {
            showConfirm('¿Cambiar de color?', 'Se reiniciará la partida para jugar con las ' + (color === 1 ? 'blancas' : 'negras') + '.').then((ok) => {
                if (ok) startNewGame({ force: true });
                else el.color.value = String(G.playerColor === 1 ? -1 : 1);
            });
        } else {
            startNewGame({ force: true });
        }
    }

    function onThemeChange() {
        G.theme = el.theme.value;
        applyBoardTheme();
        savePrefs();
    }

    function applyBoardTheme() {
        el.board.classList.remove('theme-classic', 'theme-emerald', 'theme-ocean', 'theme-night');
        el.board.classList.add('theme-' + G.theme);
    }

    function updateModeUi() {
        const ai = G.mode === 'ai';
        el.fieldLevel.hidden = !ai;
        el.fieldColor.hidden = !ai;
    }

    /* ------------------------------- Sets ---------------------------------- */

    async function initSets() {
        const paidSetId = new URLSearchParams(location.search).get('chess_set_id');
        if (window.TCGPurchase) {
            try {
                const user = currentUser();
                if (user && user.id) await window.TCGPurchase.loadEntitlements(user);
                await window.TCGPurchase.checkPostPaymentCallback({
                    chess_set: () => setTimeout(loadSets, 300)
                });
            } catch (err) {
                console.warn('No se pudo comprobar el pago:', err);
            }
        }
        await loadSets();
        if (paidSetId) {
            G.whiteSetId = paidSetId;
            G.blackSetId = paidSetId;
            applyAllSides();
            renderSideStrips();
        }
    }

    async function loadSets() {
        const sb = window._supabase;
        if (!sb) {
            populateSetSelects();
            resolvePendingOverrides();
            applyAllSides();
            renderSideStrips();
            return;
        }
        try {
            const { data, error } = await sb
                .from('chess_piece_sets')
                .select('*')
                .order('created_at', { ascending: true });
            if (error) {
                if (error.code !== '42P01' && error.code !== 'PGRST205') {
                    console.warn('No se pudieron cargar las piezas de ajedrez:', error.message);
                }
                populateSetSelects();
                resolvePendingOverrides();
                applyAllSides();
                renderSideStrips();
                return;
            }
            const admin = isAdmin();
            const offline = !!window.OFFLINE_MODE;
            const visible = (data || []).filter((row) => admin || offline || row.sale_status !== 'oculto');
            G.sets = visible.filter((row) => !TYPES.includes(String(row.piece_type || '').toUpperCase()));
            G.pieces = visible.filter((row) => TYPES.includes(String(row.piece_type || '').toUpperCase()));

            if (G.pendingPurchaseSetId) {
                const pending = G.sets.find((s) => String(s.id) === String(G.pendingPurchaseSetId));
                if (pending && isSetAvailable(pending)) {
                    G.pendingPurchaseSides.forEach((side) => {
                        if (side === 1) G.whiteSetId = String(pending.id);
                        else G.blackSetId = String(pending.id);
                    });
                    G.pendingPurchaseSetId = '';
                    G.pendingPurchaseSides = [];
                }
            }

            const requested = [
                { side: 1, id: G.whiteSetId },
                { side: -1, id: G.blackSetId }
            ];

            populateSetSelects();
            resolvePendingOverrides();
            applyAllSides();
            renderSideStrips();

            if (!G.pendingPurchaseSetId) {
                let lockedSet = null;
                const lockedSides = [];
                requested.forEach((req) => {
                    if (!req.id || req.id === 'classic') return;
                    const set = G.sets.find((s) => String(s.id) === String(req.id));
                    if (set && !isSetAvailable(set)) {
                        if (!lockedSet) lockedSet = set;
                        lockedSides.push(req.side);
                    }
                });
                if (lockedSet) {
                    G.pendingPurchaseSetId = String(lockedSet.id);
                    G.pendingPurchaseSides = lockedSides;
                    setTimeout(() => promptPurchase(lockedSet), 450);
                }
            }
        } catch (err) {
            console.warn('Error cargando piezas de ajedrez:', err);
        }
    }

    function populateSetSelects() {
        fillSideSelect(el.whiteSet, G.whiteSetId, 1);
        fillSideSelect(el.blackSet, G.blackSetId, -1);
    }

    function fillSideSelect(select, value, side) {
        if (!select) return;
        select.innerHTML = '';

        const classic = document.createElement('option');
        classic.value = 'classic';
        classic.textContent = 'Clásico';
        select.appendChild(classic);

        G.sets.forEach((set) => {
            const option = document.createElement('option');
            option.value = String(set.id);
            const locked = !isSetAvailable(set);
            const price = Number(set.price_mxn) || 0;
            option.textContent = set.name + (locked ? ' · $' + price : '');
            option.dataset.locked = locked ? '1' : '0';
            select.appendChild(option);
        });

        const exists = Array.from(select.options).some((o) => o.value === String(value));
        if (!exists) {
            if (side === 1) G.whiteSetId = 'classic';
            else G.blackSetId = 'classic';
        }
        select.value = exists ? String(value) : 'classic';
    }

    function onSideSetChange(side) {
        const select = side === 1 ? el.whiteSet : el.blackSet;
        if (!select) return;
        const currentId = side === 1 ? G.whiteSetId : G.blackSetId;
        const id = select.value || 'classic';

        if (id !== 'classic') {
            const set = G.sets.find((s) => String(s.id) === String(id));
            if (!set) {
                select.value = currentId;
                return;
            }
            if (!isSetAvailable(set)) {
                select.value = currentId;
                G.pendingPurchaseSetId = String(set.id);
                G.pendingPurchaseSides = [side];
                promptPurchase(set);
                return;
            }
        }

        G.overrides[side] = {};
        applySideById(side, id);
        renderSideStrips();
        render();
        savePrefs();
    }

    function applyAllSides() {
        applySideById(1, G.whiteSetId);
        applySideById(-1, G.blackSetId);
        render();
        savePrefs();
    }

    function applySideById(side, id) {
        let setId = 'classic';
        let map = {};

        if (id && id !== 'classic') {
            const set = G.sets.find((s) => String(s.id) === String(id));
            if (set && isSetAvailable(set)) {
                setId = String(id);
                map = sideMap(set, side);
            }
        }

        if (side === 1) G.whiteSetId = setId;
        else G.blackSetId = setId;
        G.pieceMaps[side] = map;

        const select = side === 1 ? el.whiteSet : el.blackSet;
        if (select && select.querySelector('option[value="' + setId + '"]')) select.value = setId;
    }

    function sideMap(set, side) {
        const pieces = parsePieces(set.pieces);
        const map = {};
        TYPES.forEach((type) => {
            const url = side === 1
                ? (pieces.white[type] || pieces.type[type] || pieces.black[type] || '')
                : (pieces.black[type] || pieces.type[type] || pieces.white[type] || '');
            if (url) map[type] = url;
        });
        return map;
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

    function resolvePendingOverrides() {
        [1, -1].forEach((side) => {
            const raw = G.pendingOverrides[side];
            G.pendingOverrides[side] = null;
            if (raw !== null) G.overrides[side] = parseOverrideParam(raw);
        });
    }

    function parseOverrideParam(raw) {
        const out = {};
        String(raw).split(',').forEach((token) => {
            const parts = token.split('.');
            const type = parts[0];
            if (!TYPES.includes(type)) return;
            if (parts[1] === 'c') {
                out[type] = { classic: true };
                return;
            }
            if (parts[1] === 'i' && parts[2]) {
                const piece = G.pieces.find((p) => String(p.id) === String(parts[2]) && String(p.piece_type || '').toUpperCase() === type);
                if (!piece) return;
                const pieces = parsePieces(piece.pieces);
                const url = pieces.type[type] || piece.preview_url || '';
                if (url) out[type] = { id: String(piece.id), url, name: piece.name || TYPE_LABEL[type] };
            }
        });
        return out;
    }

    function pieceUrlForType(side, type) {
        const ov = G.overrides[side][type];
        if (ov) return ov.classic ? '' : (ov.url || '');
        return G.pieceMaps[side][type] || '';
    }

    function pieceUrl(piece) {
        const color = C.pieceColor(piece);
        const type = 'PNBRQK'[C.pieceType(piece) - 1];
        return pieceUrlForType(color, type);
    }

    /* --------------------------- Selector visual --------------------------- */

    function renderSideStrips() {
        renderSideStrip(1);
        renderSideStrip(-1);
    }

    function renderSideStrip(side) {
        const strip = side === 1 ? el.whiteStrip : el.blackStrip;
        if (!strip) return;
        strip.innerHTML = '';

        TYPES.forEach((type) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'chess-piece-btn';
            btn.dataset.side = String(side);
            btn.dataset.type = type;
            btn.title = TYPE_LABEL[type];
            if (G.overrides[side][type]) btn.classList.add('is-override');

            const media = document.createElement('span');
            media.className = 'chess-piece-media';
            const url = pieceUrlForType(side, type);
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
        openPiecePicker(Number(btn.dataset.side), btn.dataset.type);
    }

    function openPiecePicker(side, type) {
        if (!el.pickerOverlay || !el.pickerGrid) return;
        G.picker = { side, type };
        el.pickerTitle.textContent = TYPE_LABEL[type] + ' · ' + (side === 1 ? 'Blancas' : 'Negras');

        const current = G.overrides[side][type];
        const options = [];
        const setId = side === 1 ? G.whiteSetId : G.blackSetId;
        const set = G.sets.find((s) => String(s.id) === String(setId));
        const setUrl = G.pieceMaps[side][type] || '';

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

        G.pieces.filter((p) => String(p.piece_type || '').toUpperCase() === type).forEach((p) => {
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

        el.pickerGrid.innerHTML = options.map((opt) => {
            const media = opt.url
                ? '<img src="' + optimizeImage(opt.url, 200) + '" alt="" loading="lazy">'
                : '<span class="chess-pick-glyph">' + (opt.glyph || TYPE_GLYPH[type]) + '</span>';
            return '' +
                '<button type="button" class="chess-pick-tile' + (opt.active ? ' is-active' : '') + '"' +
                    ' data-kind="' + opt.kind + '"' + (opt.id ? ' data-id="' + escapeHtml(opt.id) + '"' : '') + '>' +
                    '<span class="chess-pick-media">' + media + '</span>' +
                    '<span class="chess-pick-label">' + escapeHtml(opt.label) + '</span>' +
                '</button>';
        }).join('');

        el.pickerOverlay.hidden = false;
    }

    function closePicker() {
        if (el.pickerOverlay) el.pickerOverlay.hidden = true;
        G.picker = null;
    }

    function onPickClick(e) {
        const tile = e.target.closest('.chess-pick-tile');
        if (!tile || !G.picker) return;
        const side = G.picker.side;
        const type = G.picker.type;
        const kind = tile.dataset.kind;

        if (kind === 'set') {
            delete G.overrides[side][type];
        } else if (kind === 'classic') {
            G.overrides[side][type] = { classic: true };
        } else if (kind === 'piece') {
            const piece = G.pieces.find((p) => String(p.id) === String(tile.dataset.id));
            if (!piece) return;
            const pieces = parsePieces(piece.pieces);
            const url = pieces.type[type] || piece.preview_url || '';
            if (!url) return;
            G.overrides[side][type] = {
                id: String(piece.id),
                url,
                name: piece.name || TYPE_LABEL[type]
            };
        }

        renderSideStrip(side);
        render();
        savePrefs();
        closePicker();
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

        const roles = (Array.isArray(set.target_roles)
            ? set.target_roles
            : String(set.target_roles || '').replace(/[{}"]/g, '').split(','))
            .map((entry) => String(entry).trim().toLowerCase())
            .filter(Boolean);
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

    function setPreviewUrl(set) {
        if (!set) return '';
        if (set.preview_url) return set.preview_url;
        const pieces = parsePieces(set.pieces);
        for (const type of TYPES) {
            if (pieces.type[type]) return pieces.type[type];
        }
        for (const type of TYPES) {
            if (pieces.white[type]) return pieces.white[type];
        }
        for (const type of TYPES) {
            if (pieces.black[type]) return pieces.black[type];
        }
        return '';
    }

    function promptPurchase(set) {
        if (!set || set.sale_status !== 'de_paga') return;
        const user = currentUser();
        if (!user || !user.id) {
            Swal.fire({
                title: 'Inicia sesión',
                text: 'Necesitas una cuenta para comprar un set de piezas.',
                icon: 'info',
                background: '#0d1527',
                color: '#fff',
                confirmButtonColor: '#0891b2',
                confirmButtonText: 'Ir al login'
            }).then(() => {
                const next = 'ajedrez.html' + window.location.search;
                window.location.href = 'login.html?next=' + encodeURIComponent(next);
            });
            return;
        }

        const price = Number(set.price_mxn) || 0;
        const image = setPreviewUrl(set);
        Swal.fire({
            title: 'Set de piezas de pago',
            html: (image ? '<img src="' + optimizeImage(image, 200) + '" style="max-height:150px;max-width:80%;object-fit:contain;margin-bottom:12px;border-radius:12px;">' : '') +
                '<div style="font-size:1.6rem;font-weight:900;color:#67e8f9;">$' + price + ' MXN</div>' +
                '<p style="font-size:0.78rem;color:#94a3b8;margin:8px 0 0;">Desbloqueo permanente del set «' + escapeHtml(set.name) + '» en tu cuenta.</p>',
            showCancelButton: true,
            confirmButtonText: 'Comprar',
            cancelButtonText: 'Cancelar',
            background: '#0d1527',
            color: '#fff',
            confirmButtonColor: '#0891b2',
            cancelButtonColor: '#475569'
        }).then((res) => {
            if (!res.isConfirmed) return;
            if (!window.TCGPurchase) {
                Swal.fire('No disponible', 'El sistema de compras no está cargado.', 'error');
                return;
            }
            window.TCGPurchase.purchaseItemViaStripe('chess_set', Object.assign({}, set, {
                image_url: image,
                price_mxn: price
            }));
        });
    }

    function escapeHtml(value) {
        return String(value || '').replace(/[&<>"']/g, (ch) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[ch]));
    }

    /* ------------------------------- Modales -------------------------------- */

    function showConfirm(title, text) {
        el.confirmTitle.textContent = title;
        el.confirmText.textContent = text;
        el.confirmOverlay.hidden = false;
        return new Promise((resolve) => {
            G.confirmResolve = resolve;
        });
    }

    function closeConfirm(value) {
        el.confirmOverlay.hidden = true;
        const resolve = G.confirmResolve;
        G.confirmResolve = null;
        if (resolve) resolve(value);
    }

    function hideOverlays() {
        el.promoOverlay.hidden = true;
        el.gameoverOverlay.hidden = true;
        el.confirmOverlay.hidden = true;
        closePicker();
        G.promotionMoves = null;
        if (G.confirmResolve) {
            const resolve = G.confirmResolve;
            G.confirmResolve = null;
            resolve(false);
        }
    }
})();

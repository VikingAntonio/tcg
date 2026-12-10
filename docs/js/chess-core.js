/**
 * chess-core.js — Motor de reglas de ajedrez (sin dependencias).
 * Se carga como script clásico en la página y también dentro del Web Worker
 * de la IA mediante importScripts(). Expone `self.ChessCore`.
 *
 * Codificación de piezas: 1..6 blancas (P,N,B,R,Q,K) y 7..12 negras.
 * Índices del tablero: 0 = a8, 7 = h8, 56 = a1, 63 = h1.
 */
(function (root) {
    'use strict';

    const EMPTY = 0;
    const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
    const WHITE = 1, BLACK = -1;
    const START = 0, END = 63;

    const PIECE_VALUE = { 1: 100, 2: 320, 3: 330, 4: 500, 5: 900, 6: 0 };
    const PIECE_LETTER = { 1: '', 2: 'C', 3: 'A', 4: 'T', 5: 'D', 6: 'R' };

    const KNIGHT_STEPS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
    const KING_STEPS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
    const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    const QUEEN_DIRS = BISHOP_DIRS.concat(ROOK_DIRS);

    const CASTLE_WK = 1, CASTLE_WQ = 2, CASTLE_BK = 4, CASTLE_BQ = 8;

    const PST = {
        1: [
            0, 0, 0, 0, 0, 0, 0, 0,
            50, 50, 50, 50, 50, 50, 50, 50,
            10, 10, 20, 30, 30, 20, 10, 10,
            5, 5, 10, 25, 25, 10, 5, 5,
            0, 0, 0, 20, 20, 0, 0, 0,
            5, -5, -10, 0, 0, -10, -5, 5,
            5, 10, 10, -20, -20, 10, 10, 5,
            0, 0, 0, 0, 0, 0, 0, 0
        ],
        2: [
            -50, -40, -30, -30, -30, -30, -40, -50,
            -40, -20, 0, 0, 0, 0, -20, -40,
            -30, 0, 10, 15, 15, 10, 0, -30,
            -30, 5, 15, 20, 20, 15, 5, -30,
            -30, 0, 15, 20, 20, 15, 0, -30,
            -30, 5, 10, 15, 15, 10, 5, -30,
            -40, -20, 0, 5, 5, 0, -20, -40,
            -50, -40, -30, -30, -30, -30, -40, -50
        ],
        3: [
            -20, -10, -10, -10, -10, -10, -10, -20,
            -10, 0, 0, 0, 0, 0, 0, -10,
            -10, 0, 5, 10, 10, 5, 0, -10,
            -10, 5, 5, 10, 10, 5, 5, -10,
            -10, 0, 10, 10, 10, 10, 0, -10,
            -10, 10, 10, 10, 10, 10, 10, -10,
            -10, 5, 0, 0, 0, 0, 5, -10,
            -20, -10, -10, -10, -10, -10, -10, -20
        ],
        4: [
            0, 0, 0, 0, 0, 0, 0, 0,
            5, 10, 10, 10, 10, 10, 10, 5,
            -5, 0, 0, 0, 0, 0, 0, -5,
            -5, 0, 0, 0, 0, 0, 0, -5,
            -5, 0, 0, 0, 0, 0, 0, -5,
            -5, 0, 0, 0, 0, 0, 0, -5,
            -5, 0, 0, 0, 0, 0, 0, -5,
            0, 0, 0, 5, 5, 0, 0, 0
        ],
        5: [
            -20, -10, -10, -5, -5, -10, -10, -20,
            -10, 0, 0, 0, 0, 0, 0, -10,
            -10, 0, 5, 5, 5, 5, 0, -10,
            -5, 0, 5, 5, 5, 5, 0, -5,
            0, 0, 5, 5, 5, 5, 0, -5,
            -10, 5, 5, 5, 5, 5, 0, -10,
            -10, 0, 5, 0, 0, 0, 0, -10,
            -20, -10, -10, -5, -5, -10, -10, -20
        ],
        6: [
            -30, -40, -40, -50, -50, -40, -40, -30,
            -30, -40, -40, -50, -50, -40, -40, -30,
            -30, -40, -40, -50, -50, -40, -40, -30,
            -30, -40, -40, -50, -50, -40, -40, -30,
            -20, -30, -30, -40, -40, -30, -30, -20,
            -10, -20, -20, -20, -20, -20, -20, -10,
            20, 20, 0, 0, 0, 0, 20, 20,
            20, 30, 10, 0, 0, 10, 30, 20
        ]
    };

    const KING_ENDGAME_PST = [
        -50, -40, -30, -20, -20, -30, -40, -50,
        -30, -20, -10, 0, 0, -10, -20, -30,
        -30, -10, 20, 30, 30, 20, -10, -30,
        -30, -10, 30, 40, 40, 30, -10, -30,
        -30, -10, 30, 40, 40, 30, -10, -30,
        -30, -10, 20, 30, 30, 20, -10, -30,
        -30, -30, 0, 0, 0, 0, -30, -30,
        -50, -30, -30, -30, -30, -30, -30, -50
    ];

    const pieceColor = (p) => (p <= 6 ? WHITE : BLACK);
    const pieceType = (p) => (p <= 6 ? p : p - 6);
    const fileOf = (i) => i & 7;
    const rankOf = (i) => i >> 3;
    const inside = (r, f) => r >= 0 && r < 8 && f >= 0 && f < 8;
    const other = (c) => (c === WHITE ? BLACK : WHITE);
    const squareName = (i) => 'abcdefgh'[fileOf(i)] + String(8 - rankOf(i));

    function createInitialState() {
        const board = new Int8Array(64);
        const back = [ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK];
        for (let f = 0; f < 8; f++) {
            board[f] = back[f] + 6;
            board[8 + f] = PAWN + 6;
            board[48 + f] = PAWN;
            board[56 + f] = back[f];
        }
        return {
            board,
            turn: WHITE,
            castling: CASTLE_WK | CASTLE_WQ | CASTLE_BK | CASTLE_BQ,
            ep: -1,
            half: 0,
            full: 1,
            kings: [60, 4]
        };
    }

    function cloneState(s) {
        return {
            board: Int8Array.from(s.board),
            turn: s.turn,
            castling: s.castling,
            ep: s.ep,
            half: s.half,
            full: s.full,
            kings: [s.kings[0], s.kings[1]]
        };
    }

    function serialize(s) {
        return {
            board: Array.from(s.board),
            turn: s.turn,
            castling: s.castling,
            ep: s.ep,
            half: s.half,
            full: s.full,
            kings: [s.kings[0], s.kings[1]]
        };
    }

    function deserialize(o) {
        return {
            board: Int8Array.from(o.board),
            turn: o.turn,
            castling: o.castling,
            ep: o.ep,
            half: o.half,
            full: o.full,
            kings: [o.kings[0], o.kings[1]]
        };
    }

    function fromFen(fen) {
        const parts = String(fen).trim().split(/\s+/);
        const board = new Int8Array(64);
        const rows = parts[0].split('/');
        const map = { p: PAWN, n: KNIGHT, b: BISHOP, r: ROOK, q: QUEEN, k: KING };
        for (let r = 0; r < 8; r++) {
            let f = 0;
            for (const ch of rows[r]) {
                if (/\d/.test(ch)) {
                    f += Number(ch);
                } else {
                    const lower = ch.toLowerCase();
                    const p = map[lower];
                    board[r * 8 + f] = ch === lower ? p + 6 : p;
                    f++;
                }
            }
        }
        let castling = 0;
        if (parts[2] && parts[2] !== '-') {
            if (parts[2].includes('K')) castling |= CASTLE_WK;
            if (parts[2].includes('Q')) castling |= CASTLE_WQ;
            if (parts[2].includes('k')) castling |= CASTLE_BK;
            if (parts[2].includes('q')) castling |= CASTLE_BQ;
        }
        let ep = -1;
        if (parts[3] && parts[3] !== '-') {
            ep = (8 - Number(parts[3][1])) * 8 + 'abcdefgh'.indexOf(parts[3][0]);
        }
        const s = {
            board,
            turn: parts[1] === 'b' ? BLACK : WHITE,
            castling,
            ep,
            half: Number(parts[4] || 0),
            full: Number(parts[5] || 1),
            kings: [findKing({ board }, WHITE), findKing({ board }, BLACK)]
        };
        return s;
    }

    function toFen(s) {
        const rows = [];
        const letters = { 1: 'p', 2: 'n', 3: 'b', 4: 'r', 5: 'q', 6: 'k' };
        for (let r = 0; r < 8; r++) {
            let row = '', empty = 0;
            for (let f = 0; f < 8; f++) {
                const p = s.board[r * 8 + f];
                if (!p) { empty++; continue; }
                if (empty) { row += empty; empty = 0; }
                const t = pieceType(p);
                row += pieceColor(p) === WHITE ? letters[t].toUpperCase() : letters[t];
            }
            if (empty) row += empty;
            rows.push(row);
        }
        let castling = '';
        if (s.castling & CASTLE_WK) castling += 'K';
        if (s.castling & CASTLE_WQ) castling += 'Q';
        if (s.castling & CASTLE_BK) castling += 'k';
        if (s.castling & CASTLE_BQ) castling += 'q';
        return [
            rows.join('/'),
            s.turn === WHITE ? 'w' : 'b',
            castling || '-',
            s.ep >= 0 ? squareName(s.ep) : '-',
            s.half,
            s.full
        ].join(' ');
    }

    function positionKey(s) {
        let out = '';
        for (let i = 0; i < 64; i++) out += String.fromCharCode(48 + s.board[i]);
        return out + '|' + s.turn + '|' + s.castling + '|' + s.ep;
    }

    function isSquareAttacked(s, sq, byColor) {
        const b = s.board;
        const r = rankOf(sq), f = fileOf(sq);

        // Peones
        const pawn = byColor === WHITE ? PAWN : PAWN + 6;
        const pawnRow = r + (byColor === WHITE ? 1 : -1);
        if (pawnRow >= 0 && pawnRow < 8) {
            for (const df of [-1, 1]) {
                const nf = f + df;
                if (nf < 0 || nf > 7) continue;
                if (b[pawnRow * 8 + nf] === pawn) return true;
            }
        }

        // Caballos
        const knight = byColor === WHITE ? KNIGHT : KNIGHT + 6;
        for (const [dr, df] of KNIGHT_STEPS) {
            const nr = r + dr, nf = f + df;
            if (!inside(nr, nf)) continue;
            if (b[nr * 8 + nf] === knight) return true;
        }

        // Rey
        const king = byColor === WHITE ? KING : KING + 6;
        for (const [dr, df] of KING_STEPS) {
            const nr = r + dr, nf = f + df;
            if (!inside(nr, nf)) continue;
            if (b[nr * 8 + nf] === king) return true;
        }

        // Deslizantes
        const bishop = byColor === WHITE ? BISHOP : BISHOP + 6;
        const rook = byColor === WHITE ? ROOK : ROOK + 6;
        const queen = byColor === WHITE ? QUEEN : QUEEN + 6;

        for (const [dr, df] of BISHOP_DIRS) {
            let nr = r + dr, nf = f + df;
            while (inside(nr, nf)) {
                const p = b[nr * 8 + nf];
                if (p) {
                    if (p === bishop || p === queen) return true;
                    break;
                }
                nr += dr; nf += df;
            }
        }
        for (const [dr, df] of ROOK_DIRS) {
            let nr = r + dr, nf = f + df;
            while (inside(nr, nf)) {
                const p = b[nr * 8 + nf];
                if (p) {
                    if (p === rook || p === queen) return true;
                    break;
                }
                nr += dr; nf += df;
            }
        }
        return false;
    }

    function isInCheck(s, color) {
        const kingSq = s.kings[color === WHITE ? 0 : 1];
        return isSquareAttacked(s, kingSq, other(color));
    }

    function addPawnMove(moves, s, from, to, cap, promoRank, color) {
        if (rankOf(to) === promoRank) {
            const base = color === WHITE ? 0 : 6;
            for (const t of [QUEEN, ROOK, BISHOP, KNIGHT]) {
                moves.push({ from, to, p: s.board[from], cap, promo: t + base, flag: '' });
            }
        } else {
            moves.push({ from, to, p: s.board[from], cap, promo: 0, flag: '' });
        }
    }

    function genPseudoMoves(s, capturesOnly) {
        const moves = [];
        const b = s.board;
        const us = s.turn;
        const them = other(us);

        for (let i = 0; i < 64; i++) {
            const p = b[i];
            if (!p || pieceColor(p) !== us) continue;
            const t = pieceType(p);
            const r = rankOf(i), f = fileOf(i);

            if (t === PAWN) {
                const dir = us === WHITE ? -1 : 1;
                const startRank = us === WHITE ? 6 : 1;
                const promoRank = us === WHITE ? 0 : 7;
                const one = (r + dir) * 8 + f;
                if (inside(r + dir, f) && !b[one]) {
                    if (!capturesOnly || rankOf(one) === promoRank) {
                        addPawnMove(moves, s, i, one, 0, promoRank, us);
                    }
                    const two = (r + dir * 2) * 8 + f;
                    if (!capturesOnly && r === startRank && !b[two]) {
                        moves.push({ from: i, to: two, p, cap: 0, promo: 0, flag: 'double' });
                    }
                }
                for (const df of [-1, 1]) {
                    const nf = f + df, nr = r + dir;
                    if (!inside(nr, nf)) continue;
                    const to = nr * 8 + nf;
                    const target = b[to];
                    if (target && pieceColor(target) === them) {
                        addPawnMove(moves, s, i, to, target, promoRank, us);
                    } else if (!target && to === s.ep) {
                        moves.push({ from: i, to, p, cap: us === WHITE ? PAWN + 6 : PAWN, promo: 0, flag: 'ep' });
                    }
                }
                continue;
            }

            if (t === KNIGHT || t === KING) {
                const steps = t === KNIGHT ? KNIGHT_STEPS : KING_STEPS;
                for (const [dr, df] of steps) {
                    const nr = r + dr, nf = f + df;
                    if (!inside(nr, nf)) continue;
                    const to = nr * 8 + nf;
                    const target = b[to];
                    if (target && pieceColor(target) === us) continue;
                    if (capturesOnly && !target) continue;
                    moves.push({ from: i, to, p, cap: target, promo: 0, flag: '' });
                }
                if (t === KING && !capturesOnly) {
                    const kingSide = us === WHITE ? CASTLE_WK : CASTLE_BK;
                    const queenSide = us === WHITE ? CASTLE_WQ : CASTLE_BQ;
                    const home = us === WHITE ? 60 : 4;
                    if (i === home) {
                        if ((s.castling & kingSide) && !b[home + 1] && !b[home + 2] &&
                            b[home + 3] === (us === WHITE ? ROOK : ROOK + 6) &&
                            !isSquareAttacked(s, home, them) &&
                            !isSquareAttacked(s, home + 1, them) &&
                            !isSquareAttacked(s, home + 2, them)) {
                            moves.push({ from: home, to: home + 2, p, cap: 0, promo: 0, flag: 'castle', rookFrom: home + 3, rookTo: home + 1 });
                        }
                        if ((s.castling & queenSide) && !b[home - 1] && !b[home - 2] && !b[home - 3] &&
                            b[home - 4] === (us === WHITE ? ROOK : ROOK + 6) &&
                            !isSquareAttacked(s, home, them) &&
                            !isSquareAttacked(s, home - 1, them) &&
                            !isSquareAttacked(s, home - 2, them)) {
                            moves.push({ from: home, to: home - 2, p, cap: 0, promo: 0, flag: 'castle', rookFrom: home - 4, rookTo: home - 1 });
                        }
                    }
                }
                continue;
            }

            const dirs = t === BISHOP ? BISHOP_DIRS : t === ROOK ? ROOK_DIRS : QUEEN_DIRS;
            for (const [dr, df] of dirs) {
                let nr = r + dr, nf = f + df;
                while (inside(nr, nf)) {
                    const to = nr * 8 + nf;
                    const target = b[to];
                    if (target) {
                        if (pieceColor(target) === them) {
                            moves.push({ from: i, to, p, cap: target, promo: 0, flag: '' });
                        }
                        break;
                    }
                    if (!capturesOnly) {
                        moves.push({ from: i, to, p, cap: 0, promo: 0, flag: '' });
                    }
                    nr += dr; nf += df;
                }
            }
        }
        return moves;
    }

    function makeMove(s, m) {
        const b = s.board;
        const p = m.p;
        const us = pieceColor(p);
        const undo = {
            m,
            castling: s.castling,
            ep: s.ep,
            half: s.half,
            full: s.full,
            kw: s.kings[0],
            kb: s.kings[1]
        };

        b[m.from] = 0;
        if (m.flag === 'ep') {
            b[m.to + (us === WHITE ? 8 : -8)] = 0;
        }
        b[m.to] = m.promo || p;
        if (m.flag === 'castle') {
            b[m.rookTo] = b[m.rookFrom];
            b[m.rookFrom] = 0;
        }

        if (pieceType(p) === KING) {
            s.kings[us === WHITE ? 0 : 1] = m.to;
        }

        const t = pieceType(p);
        if (t === KING) {
            s.castling &= us === WHITE ? ~(CASTLE_WK | CASTLE_WQ) : ~(CASTLE_BK | CASTLE_BQ);
        }
        if (t === ROOK) {
            if (m.from === 56) s.castling &= ~CASTLE_WQ;
            else if (m.from === 63) s.castling &= ~CASTLE_WK;
            else if (m.from === 0) s.castling &= ~CASTLE_BQ;
            else if (m.from === 7) s.castling &= ~CASTLE_BK;
        }
        if (m.to === 56) s.castling &= ~CASTLE_WQ;
        else if (m.to === 63) s.castling &= ~CASTLE_WK;
        else if (m.to === 0) s.castling &= ~CASTLE_BQ;
        else if (m.to === 7) s.castling &= ~CASTLE_BK;

        s.ep = m.flag === 'double' ? (m.from + m.to) / 2 : -1;
        s.half = (t === PAWN || m.cap) ? 0 : s.half + 1;
        if (s.turn === BLACK) s.full += 1;
        s.turn = other(s.turn);
        return undo;
    }

    function undoMove(s, u) {
        const m = u.m;
        const b = s.board;
        s.turn = other(s.turn);

        b[m.from] = m.p;
        b[m.to] = 0;
        if (m.flag === 'ep') {
            b[m.to + (s.turn === WHITE ? 8 : -8)] = m.cap;
        } else if (m.cap) {
            b[m.to] = m.cap;
        }
        if (m.flag === 'castle') {
            b[m.rookFrom] = b[m.rookTo];
            b[m.rookTo] = 0;
        }

        s.castling = u.castling;
        s.ep = u.ep;
        s.half = u.half;
        s.full = u.full;
        s.kings[0] = u.kw;
        s.kings[1] = u.kb;
    }

    function isLegalMove(s, m) {
        const us = s.turn;
        const u = makeMove(s, m);
        const kingSq = s.kings[us === WHITE ? 0 : 1];
        const legal = !isSquareAttacked(s, kingSq, other(us));
        undoMove(s, u);
        return legal;
    }

    function genLegalMoves(s) {
        const pseudo = genPseudoMoves(s, false);
        const out = [];
        for (const m of pseudo) {
            if (isLegalMove(s, m)) out.push(m);
        }
        return out;
    }

    function legalMovesFrom(s, from) {
        return genLegalMoves(s).filter(m => m.from === from);
    }

    function findKing(s, color) {
        const b = s.board;
        const king = color === WHITE ? KING : KING + 6;
        for (let i = 0; i < 64; i++) if (b[i] === king) return i;
        return -1;
    }

    function insufficientMaterial(s) {
        const minor = [];
        let others = 0;
        for (let i = 0; i < 64; i++) {
            const p = s.board[i];
            if (!p) continue;
            const t = pieceType(p);
            if (t === KING) continue;
            if (t === PAWN || t === ROOK || t === QUEEN) others++;
            else minor.push({ t, color: pieceColor(p), sq: i });
        }
        if (others > 0) return false;
        if (minor.length === 0) return true;
        if (minor.length === 1) return true;
        if (minor.length === 2 && minor[0].color !== minor[1].color &&
            minor[0].t === BISHOP && minor[1].t === BISHOP) {
            const c0 = (fileOf(minor[0].sq) + rankOf(minor[0].sq)) & 1;
            const c1 = (fileOf(minor[1].sq) + rankOf(minor[1].sq)) & 1;
            return c0 === c1;
        }
        return false;
    }

    /**
     * Estado de la partida. `repetitionCount` lo aporta la UI (3 = tablas).
     */
    function getGameStatus(s, repetitionCount) {
        const moves = genLegalMoves(s);
        if (!moves.length) {
            if (isInCheck(s, s.turn)) {
                return { over: true, reason: 'checkmate', winner: other(s.turn), check: true };
            }
            return { over: true, reason: 'stalemate', winner: 0, check: false };
        }
        if (s.half >= 100) return { over: true, reason: 'fifty-move', winner: 0, check: false };
        if (insufficientMaterial(s)) return { over: true, reason: 'insufficient', winner: 0, check: false };
        if ((repetitionCount || 0) >= 3) return { over: true, reason: 'repetition', winner: 0, check: false };
        return { over: false, reason: '', winner: 0, check: isInCheck(s, s.turn) };
    }

    function moveToSan(s, m) {
        if (m.flag === 'castle') return m.to > m.from ? 'O-O' : 'O-O-O';
        const t = pieceType(m.p);
        let san = '';
        if (t === PAWN) {
            if (m.cap) san += 'abcdefgh'[fileOf(m.from)] + 'x';
            san += squareName(m.to);
            if (m.promo) san += '=' + PIECE_LETTER[pieceType(m.promo)];
        } else {
            san += PIECE_LETTER[t];
            const others = genLegalMoves(s).filter(x =>
                x.to === m.to && pieceType(x.p) === t && pieceColor(x.p) === pieceColor(m.p) && x.from !== m.from
            );
            if (others.length) {
                const sameFile = others.some(x => fileOf(x.from) === fileOf(m.from));
                const sameRank = others.some(x => rankOf(x.from) === rankOf(m.from));
                if (!sameFile) san += 'abcdefgh'[fileOf(m.from)];
                else if (!sameRank) san += String(8 - rankOf(m.from));
                else san += squareName(m.from);
            }
            if (m.cap) san += 'x';
            san += squareName(m.to);
        }

        const u = makeMove(s, m);
        const opp = s.turn;
        const replies = genLegalMoves(s);
        if (isInCheck(s, opp)) san += replies.length ? '+' : '#';
        undoMove(s, u);
        return san;
    }

    function evaluate(s) {
        let score = 0;
        let material = 0;
        for (let i = 0; i < 64; i++) {
            const p = s.board[i];
            if (!p) continue;
            const t = pieceType(p);
            if (t !== PAWN && t !== KING) material += PIECE_VALUE[t];
        }
        const endgame = material <= 1300;
        for (let i = 0; i < 64; i++) {
            const p = s.board[i];
            if (!p) continue;
            const c = pieceColor(p);
            const t = pieceType(p);
            const idx = c === WHITE ? i : 63 - i;
            const table = t === KING && endgame ? KING_ENDGAME_PST : PST[t];
            const v = PIECE_VALUE[t] + table[idx];
            score += c === WHITE ? v : -v;
        }
        return score * s.turn;
    }

    const MATE = 100000;
    const LEVELS = {
        easy: { depth: 1, time: 180, noise: 140, randomChance: 0.18 },
        medium: { depth: 2, time: 700, noise: 25, randomChance: 0.02 },
        hard: { depth: 3, time: 1600, noise: 0, randomChance: 0 },
        master: { depth: 5, time: 4000, noise: 0, randomChance: 0 }
    };

    function orderMoves(moves) {
        return moves
            .map(m => {
                let score = 0;
                if (m.cap) score += 10 * PIECE_VALUE[pieceType(m.cap)] - PIECE_VALUE[pieceType(m.p)];
                if (m.promo) score += PIECE_VALUE[pieceType(m.promo)] * 0.5;
                return { m, score };
            })
            .sort((a, b) => b.score - a.score)
            .map(x => x.m);
    }

    function quiesce(s, alpha, beta, ply, ctx) {
        ctx.nodes++;
        if ((ctx.nodes & 511) === 0 && Date.now() > ctx.deadline) {
            ctx.aborted = true;
            return 0;
        }
        const stand = evaluate(s);
        if (stand >= beta) return beta;
        if (stand > alpha) alpha = stand;
        if (ply >= 4) return alpha;

        const captures = orderMoves(genPseudoMoves(s, true).filter(m => isLegalMove(s, m)));
        for (const m of captures) {
            const u = makeMove(s, m);
            const score = -quiesce(s, -beta, -alpha, ply + 1, ctx);
            undoMove(s, u);
            if (ctx.aborted) return 0;
            if (score >= beta) return beta;
            if (score > alpha) alpha = score;
        }
        return alpha;
    }

    function negamax(s, depth, alpha, beta, ply, ctx) {
        ctx.nodes++;
        if ((ctx.nodes & 511) === 0 && Date.now() > ctx.deadline) {
            ctx.aborted = true;
            return 0;
        }
        if (depth <= 0) return quiesce(s, alpha, beta, 0, ctx);

        const moves = genLegalMoves(s);
        if (!moves.length) return isInCheck(s, s.turn) ? -MATE + ply : 0;

        let best = -Infinity;
        for (const m of orderMoves(moves)) {
            const u = makeMove(s, m);
            const score = -negamax(s, depth - 1, -beta, -alpha, ply + 1, ctx);
            undoMove(s, u);
            if (ctx.aborted) return 0;
            if (score > best) best = score;
            if (best > alpha) alpha = best;
            if (alpha >= beta) break;
        }
        return best;
    }

    function search(s, level) {
        const cfg = LEVELS[level] || LEVELS.medium;
        const rootMoves = genLegalMoves(s);
        if (!rootMoves.length) return { move: null, score: 0, depth: 0 };

        if (cfg.randomChance && Math.random() < cfg.randomChance) {
            return { move: rootMoves[Math.floor(Math.random() * rootMoves.length)], score: 0, depth: 0, random: true };
        }

        const ctx = { nodes: 0, deadline: Date.now() + cfg.time, aborted: false };
        let ordered = orderMoves(rootMoves);
        let best = ordered[0];
        let bestScore = 0;
        let completedDepth = 0;
        let rootScores = new Map();

        for (let depth = 1; depth <= cfg.depth; depth++) {
            let alpha = -Infinity;
            let localBest = null;
            let localScore = -Infinity;
            const scores = new Map();

            for (const m of ordered) {
                const u = makeMove(s, m);
                const score = -negamax(s, depth - 1, -Infinity, -alpha, 1, ctx);
                undoMove(s, u);
                if (ctx.aborted) break;
                scores.set(m, score);
                if (score > localScore) {
                    localScore = score;
                    localBest = m;
                }
                if (score > alpha) alpha = score;
            }

            if (ctx.aborted || !localBest) break;
            best = localBest;
            bestScore = localScore;
            completedDepth = depth;
            rootScores = scores;
            ordered = [best, ...ordered.filter(m => m !== best)];
            if (Math.abs(bestScore) > MATE - 100) break;
        }

        if (cfg.noise > 0 && rootScores.size) {
            const candidates = [...rootScores.entries()]
                .filter(([, sc]) => sc >= bestScore - cfg.noise)
                .map(([m]) => m);
            if (candidates.length > 1) {
                best = candidates[Math.floor(Math.random() * candidates.length)];
            }
        }

        return { move: best, score: bestScore, depth: completedDepth, nodes: ctx.nodes };
    }

    function perft(s, depth) {
        if (depth === 0) return 1;
        const moves = genLegalMoves(s);
        if (depth === 1) return moves.length;
        let total = 0;
        for (const m of moves) {
            const u = makeMove(s, m);
            total += perft(s, depth - 1);
            undoMove(s, u);
        }
        return total;
    }

    const api = {
        EMPTY, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, WHITE, BLACK,
        PIECE_VALUE, PIECE_LETTER, LEVELS,
        pieceColor, pieceType, fileOf, rankOf, squareName,
        createInitialState, cloneState, serialize, deserialize, positionKey, fromFen, toFen,
        isSquareAttacked, isInCheck, genPseudoMoves, genLegalMoves, legalMovesFrom,
        makeMove, undoMove, isLegalMove, findKing, insufficientMaterial,
        getGameStatus, moveToSan, evaluate, search, perft
    };

    root.ChessCore = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : this);

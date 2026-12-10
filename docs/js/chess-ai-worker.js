/**
 * chess-ai-worker.js — Ejecuta la búsqueda de la IA fuera del hilo principal.
 * Recibe { id, state, level } y devuelve { id, move, info }.
 */
importScripts('chess-core.js');

self.onmessage = function (event) {
    const data = event.data || {};
    if (data.cmd !== 'search') return;

    try {
        const state = ChessCore.deserialize(data.state);
        const result = ChessCore.search(state, data.level);
        const move = result.move ? {
            from: result.move.from,
            to: result.move.to,
            promo: result.move.promo || 0,
            flag: result.move.flag || '',
            cap: result.move.cap || 0,
            p: result.move.p
        } : null;
        self.postMessage({
            id: data.id,
            move,
            info: { depth: result.depth, score: result.score, nodes: result.nodes || 0 }
        });
    } catch (err) {
        self.postMessage({ id: data.id, error: String((err && err.message) || err) });
    }
};

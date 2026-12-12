-- Migración: piezas individuales de ajedrez.
-- Ejecutar en el SQL Editor de Supabase. Es idempotente.
--
-- Un registro de chess_piece_sets puede ser:
--   * piece_type IS NULL  -> set completo (pieces = { K, Q, R, B, N, P })
--   * piece_type = K/Q/R/B/N/P -> pieza individual (pieces = { <tipo>: url })
--
-- Las filas antiguas siguen funcionando: si pieces usa las claves wK..bP,
-- el código las convierte al tipo correspondiente (prefiere la blanca).

ALTER TABLE public.chess_piece_sets
    ADD COLUMN IF NOT EXISTS piece_type TEXT;

COMMENT ON COLUMN public.chess_piece_sets.piece_type IS 'NULL = set de 6 piezas; K/Q/R/B/N/P = pieza individual de ese tipo';
COMMENT ON COLUMN public.chess_piece_sets.pieces IS 'Set: { K,Q,R,B,N,P } -> URL. Pieza individual: { <piece_type>: URL }. También acepta el formato antiguo wK..bP';

CREATE INDEX IF NOT EXISTS idx_chess_piece_sets_type
    ON public.chess_piece_sets(piece_type);

NOTIFY pgrst, 'reload schema';

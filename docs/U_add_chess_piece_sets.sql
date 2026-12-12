-- Migración: sets de piezas personalizados para el juego de Ajedrez.
-- Ejecutar en el SQL Editor de Supabase. Es idempotente.
--
-- Los sets se administran desde packages.html (sección "Ajedrez"):
-- se suben las 6 imágenes (una por tipo, sin color) y se asigna a cada una su
-- tipo. El mismo set sirve para blancas y negras. Pueden ser gratuitos para
-- ciertos planes, de pago u ocultos.
-- El juego (docs/ajedrez.html) solo lee esta tabla; no toca ninguna otra.

-- 1. Catálogo de sets de piezas
CREATE TABLE IF NOT EXISTS public.chess_piece_sets (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    pieces JSONB NOT NULL DEFAULT '{}'::jsonb, -- { K, Q, R, B, N, P }; acepta el formato antiguo wK..bP
    preview_url TEXT DEFAULT '',
    sale_status TEXT DEFAULT 'oculto',         -- 'disponible' | 'de_paga' | 'oculto'
    price_mxn NUMERIC DEFAULT 25.00,
    target_roles TEXT[] DEFAULT ARRAY['starter', 'premium', 'tienda'],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

COMMENT ON TABLE public.chess_piece_sets IS 'Sets de piezas personalizados para el ajedrez; se administran desde packages.html';
COMMENT ON COLUMN public.chess_piece_sets.pieces IS 'Mapa de tipo de pieza a URL: K, Q, R, B, N, P. El formato antiguo wK..bP se sigue leyendo.';
COMMENT ON COLUMN public.chess_piece_sets.sale_status IS 'disponible (incluido en el plan), de_paga (requiere compra) u oculto (no visible)';

CREATE INDEX IF NOT EXISTS idx_chess_piece_sets_status
    ON public.chess_piece_sets(sale_status, created_at);

-- 2. Columna histórica de compras para la UI (igual que stickers/fondos)
ALTER TABLE public.usuarios
ADD COLUMN IF NOT EXISTS purchased_chess_set_ids TEXT DEFAULT '';

COMMENT ON COLUMN public.usuarios.purchased_chess_set_ids IS 'IDs de sets de ajedrez comprados individualmente (separados por coma)';

-- 2.1 El navegador no puede regalarse sets de pago escribiendo esta columna
CREATE OR REPLACE FUNCTION public.protect_purchased_chess_set_ids()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
BEGIN
    IF COALESCE(auth.role(), '') = 'service_role'
       OR current_user IN ('postgres', 'supabase_admin', 'service_role', 'supabase_auth_admin') THEN
        RETURN NEW;
    END IF;

    IF v_uid IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.usuarios
        WHERE id = v_uid AND role IN ('admin', 'superadmin', 'admin_store')
    ) THEN
        RETURN NEW;
    END IF;

    IF NEW.purchased_chess_set_ids IS DISTINCT FROM OLD.purchased_chess_set_ids THEN
        NEW.purchased_chess_set_ids := OLD.purchased_chess_set_ids;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_purchased_chess_set_ids ON public.usuarios;
CREATE TRIGGER trg_protect_purchased_chess_set_ids
    BEFORE UPDATE ON public.usuarios
    FOR EACH ROW
    EXECUTE FUNCTION public.protect_purchased_chess_set_ids();

-- 3. updated_at automático
CREATE OR REPLACE FUNCTION public.touch_chess_piece_sets_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    NEW.updated_at := timezone('utc'::text, now());
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_touch_chess_piece_sets ON public.chess_piece_sets;
CREATE TRIGGER trg_touch_chess_piece_sets
    BEFORE UPDATE ON public.chess_piece_sets
    FOR EACH ROW
    EXECUTE FUNCTION public.touch_chess_piece_sets_updated_at();

-- 4. RLS: lectura pública de sets visibles, escritura solo administradores
ALTER TABLE public.chess_piece_sets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read chess_piece_sets" ON public.chess_piece_sets;
CREATE POLICY "Allow public read chess_piece_sets" ON public.chess_piece_sets
    FOR SELECT USING (
        sale_status IS DISTINCT FROM 'oculto'
        OR EXISTS (
            SELECT 1 FROM public.usuarios
            WHERE usuarios.id = auth.uid()
              AND usuarios.role IN ('admin', 'superadmin', 'admin_store')
        )
        OR auth.role() = 'service_role'
    );

DROP POLICY IF EXISTS "Allow admin write chess_piece_sets" ON public.chess_piece_sets;
CREATE POLICY "Allow admin write chess_piece_sets" ON public.chess_piece_sets
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.usuarios
            WHERE usuarios.id = auth.uid()
              AND usuarios.role IN ('admin', 'superadmin', 'admin_store')
        )
        OR auth.role() = 'service_role'
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.usuarios
            WHERE usuarios.id = auth.uid()
              AND usuarios.role IN ('admin', 'superadmin', 'admin_store')
        )
        OR auth.role() = 'service_role'
    );

NOTIFY pgrst, 'reload schema';

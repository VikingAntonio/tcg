-- Migración: fondos (imágenes de fondo) para los slots del editor de diseño.
-- Ejecutar en el SQL Editor de Supabase. Es idempotente.
--
-- Los fondos se administran desde packages.html y se consumen en custom.html
-- (editor de slots) y en la tienda pública. Igual que los stickers, pueden ser
-- gratuitos para ciertos planes, de pago u ocultos.

-- 1. Tabla del catálogo de fondos
CREATE TABLE IF NOT EXISTS public.slot_backgrounds (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    sale_status TEXT DEFAULT 'disponible', -- 'disponible' | 'de_paga' | 'oculto'
    price_mxn NUMERIC DEFAULT 25.00,
    target_roles TEXT[] DEFAULT ARRAY['starter', 'premium', 'tienda'],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

COMMENT ON TABLE public.slot_backgrounds IS 'Catálogo de fondos para los slots del editor de diseño (custom.html)';
COMMENT ON COLUMN public.slot_backgrounds.sale_status IS 'disponible (incluido en el plan), de_paga (requiere compra) u oculto (no visible)';

-- 2. Columna histórica de compras para la UI (igual que purchased_sticker_ids)
ALTER TABLE public.usuarios
ADD COLUMN IF NOT EXISTS purchased_background_ids TEXT DEFAULT '';

COMMENT ON COLUMN public.usuarios.purchased_background_ids IS 'IDs de fondos comprados individualmente (separados por coma)';

-- 2.1 Protección: el navegador no puede regalarse fondos de pago escribiendo
-- esta columna (mismo criterio que `protect_usuario_privileged_columns`).
CREATE OR REPLACE FUNCTION public.protect_purchased_background_ids()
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

    IF NEW.purchased_background_ids IS DISTINCT FROM OLD.purchased_background_ids THEN
        NEW.purchased_background_ids := OLD.purchased_background_ids;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_purchased_background_ids ON public.usuarios;
CREATE TRIGGER trg_protect_purchased_background_ids
    BEFORE UPDATE ON public.usuarios
    FOR EACH ROW
    EXECUTE FUNCTION public.protect_purchased_background_ids();

-- 3. RLS: lectura pública, escritura solo administradores
ALTER TABLE public.slot_backgrounds ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read slot_backgrounds" ON public.slot_backgrounds;
CREATE POLICY "Allow public read slot_backgrounds" ON public.slot_backgrounds
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow admin write slot_backgrounds" ON public.slot_backgrounds;
CREATE POLICY "Allow admin write slot_backgrounds" ON public.slot_backgrounds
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

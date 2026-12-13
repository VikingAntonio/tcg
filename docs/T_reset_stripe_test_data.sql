-- Pasar Stripe de modo prueba a modo LIVE: limpieza de datos de test.
-- Ejecutar en el SQL Editor de Supabase ANTES de poner STRIPE_SECRET_KEY=sk_live_...
--
-- Por qué: los IDs de Stripe (cus_..., price_...) pertenecen al modo en que se
-- crearon. Al pasar a live, un cus_ de test no existe y Stripe rechaza el
-- checkout con "No such customer". Además, subscription_status='active' de una
-- suscripción de prueba seguiría desbloqueando el plan Premium.
--
-- Es de un solo uso: crea la marca public.stripe_live_cutover y, si ya existe,
-- no vuelve a tocar nada. Así no se pueden borrar suscripciones reales por
-- ejecutar el archivo dos veces.

-- ---------------------------------------------------------------------------
-- 1. Revisión (solo lectura). Mira esto antes de aplicar el corte.
-- ---------------------------------------------------------------------------
SELECT
  count(*) FILTER (WHERE stripe_customer_id IS NOT NULL)     AS usuarios_con_customer,
  count(*) FILTER (WHERE stripe_subscription_id IS NOT NULL) AS usuarios_con_suscripcion,
  count(*) FILTER (WHERE subscription_status = 'active')     AS suscripciones_activas
FROM usuarios;

SELECT item_type, source, count(*) AS total
FROM user_entitlements
GROUP BY item_type, source
ORDER BY total DESC;

SELECT status, count(*) AS total, sum(total_amount) AS importe
FROM checkout_orders
GROUP BY status
ORDER BY total DESC;

-- ---------------------------------------------------------------------------
-- 2. Corte a Live
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stripe_live_cutover (
  id         INTEGER PRIMARY KEY DEFAULT 1,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  note       TEXT
);

ALTER TABLE public.stripe_live_cutover ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.stripe_live_cutover WHERE id = 1) THEN
    RAISE NOTICE 'El corte a Live ya se aplicó antes (%). No se modifica nada.',
      (SELECT applied_at FROM public.stripe_live_cutover WHERE id = 1);
    RETURN;
  END IF;

  UPDATE usuarios
  SET stripe_customer_id     = NULL,
      stripe_subscription_id = NULL,
      subscription_status    = 'inactive',
      subscription_end       = NULL
  WHERE stripe_customer_id IS NOT NULL
     OR stripe_subscription_id IS NOT NULL
     OR subscription_status <> 'inactive';

  INSERT INTO public.stripe_live_cutover (id, note)
  VALUES (1, 'Reset de datos de Stripe del modo prueba')
  ON CONFLICT (id) DO NOTHING;

  RAISE NOTICE 'Corte a Live aplicado: clientes y suscripciones de prueba borrados.';
END $$;

-- ---------------------------------------------------------------------------
-- 3. Opcional: borrar lo que se entregó durante las pruebas
--    Revisa antes el resultado de la consulta de user_entitlements de arriba.
--    Descomenta solo si no quieres regalar esos desbloqueos.
-- ---------------------------------------------------------------------------
-- DELETE FROM user_entitlements
-- WHERE granted_at < '2026-12-01'   -- pon la fecha en que empiezas a cobrar en live
--   AND item_type IN ('sticker', 'background', 'accessory', 'spirit', 'pack');

-- Pedidos que quedaron en pending por pruebas (no afectan al cobro, solo limpian).
-- DELETE FROM checkout_orders
-- WHERE status = 'pending'
--   AND created_at < '2026-12-01';

-- ---------------------------------------------------------------------------
-- 4. Verificación
-- ---------------------------------------------------------------------------
SELECT
  (SELECT count(*) FROM usuarios WHERE stripe_customer_id IS NOT NULL)      AS customers_restantes,
  (SELECT count(*) FROM usuarios WHERE subscription_status = 'active')      AS activas_restantes,
  (SELECT count(*) FROM public.stripe_live_cutover)                         AS corte_aplicado;

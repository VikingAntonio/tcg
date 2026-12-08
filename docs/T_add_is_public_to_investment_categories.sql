-- ============================================================================
-- INVESTMENT MODULE - VAULT VISIBILITY (PUBLIC / PRIVATE)
-- Idempotent and non-destructive: only adds a column and its default.
-- Safe to run multiple times on the existing Supabase database.
--
-- The public link (public.html?view=investments) only lists vaults whose
-- is_public is true (rows with NULL are treated as public for backwards
-- compatibility). The owner always sees every vault in inversiones.html.
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'investment_categories' AND column_name = 'is_public'
    ) THEN
        ALTER TABLE public.investment_categories ADD COLUMN is_public BOOLEAN DEFAULT true;
    END IF;
END $$;

-- Existing projects may already have the column (created manually). Keep the
-- default aligned and fill any legacy NULLs so the toggle starts as "Público".
ALTER TABLE public.investment_categories ALTER COLUMN is_public SET DEFAULT true;
UPDATE public.investment_categories SET is_public = true WHERE is_public IS NULL;

CREATE INDEX IF NOT EXISTS idx_investment_categories_user_public
    ON public.investment_categories (user_id, is_public);

COMMENT ON COLUMN public.investment_categories.is_public IS 'Si es true (o NULL), la colección aparece en el link público. Si es false, solo la ve su dueño en inversiones.html.';

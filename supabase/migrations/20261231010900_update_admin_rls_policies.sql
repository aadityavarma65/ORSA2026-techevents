-- Migration: Update admin SELECT and DELETE RLS policies to allow both
-- 'admin' and 'primary_admin' roles on all four ORSA Tech Events result tables.
-- Drops ONLY the 8 explicitly named legacy policies and preserves all other policies.
-- Safe to rerun (uses DROP POLICY IF EXISTS).
-- Does NOT modify table structures, existing data, or add public INSERT policies.
-- Does NOT execute automatically against the remote database.

-- Ensure RLS remains enabled on all four tables
ALTER TABLE public.wordhunt_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.codedebugging_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coderush_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.techpicto_results ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- wordhunt_results
-- ============================================================
DROP POLICY IF EXISTS "Admins can view wordhunt_results" ON public.wordhunt_results;
DROP POLICY IF EXISTS "Admins can delete wordhunt_results" ON public.wordhunt_results;
DROP POLICY IF EXISTS "wordhunt_results_admin_select" ON public.wordhunt_results;
DROP POLICY IF EXISTS "wordhunt_results_admin_delete" ON public.wordhunt_results;

CREATE POLICY "wordhunt_results_admin_select"
    ON public.wordhunt_results
    FOR SELECT
    TO authenticated
    USING ((auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'primary_admin'));

CREATE POLICY "wordhunt_results_admin_delete"
    ON public.wordhunt_results
    FOR DELETE
    TO authenticated
    USING ((auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'primary_admin'));

-- ============================================================
-- codedebugging_results
-- ============================================================
DROP POLICY IF EXISTS "Admins can view codedebugging_results" ON public.codedebugging_results;
DROP POLICY IF EXISTS "Admins can delete codedebugging_results" ON public.codedebugging_results;
DROP POLICY IF EXISTS "codedebugging_results_admin_select" ON public.codedebugging_results;
DROP POLICY IF EXISTS "codedebugging_results_admin_delete" ON public.codedebugging_results;

CREATE POLICY "codedebugging_results_admin_select"
    ON public.codedebugging_results
    FOR SELECT
    TO authenticated
    USING ((auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'primary_admin'));

CREATE POLICY "codedebugging_results_admin_delete"
    ON public.codedebugging_results
    FOR DELETE
    TO authenticated
    USING ((auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'primary_admin'));

-- ============================================================
-- coderush_results
-- ============================================================
DROP POLICY IF EXISTS "Admins can view coderush_results" ON public.coderush_results;
DROP POLICY IF EXISTS "Admins can delete coderush_results" ON public.coderush_results;
DROP POLICY IF EXISTS "coderush_results_admin_select" ON public.coderush_results;
DROP POLICY IF EXISTS "coderush_results_admin_delete" ON public.coderush_results;

CREATE POLICY "coderush_results_admin_select"
    ON public.coderush_results
    FOR SELECT
    TO authenticated
    USING ((auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'primary_admin'));

CREATE POLICY "coderush_results_admin_delete"
    ON public.coderush_results
    FOR DELETE
    TO authenticated
    USING ((auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'primary_admin'));

-- ============================================================
-- techpicto_results
-- ============================================================
DROP POLICY IF EXISTS "Admins can view techpicto_results" ON public.techpicto_results;
DROP POLICY IF EXISTS "Admins can delete techpicto_results" ON public.techpicto_results;
DROP POLICY IF EXISTS "techpicto_results_admin_select" ON public.techpicto_results;
DROP POLICY IF EXISTS "techpicto_results_admin_delete" ON public.techpicto_results;

CREATE POLICY "techpicto_results_admin_select"
    ON public.techpicto_results
    FOR SELECT
    TO authenticated
    USING ((auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'primary_admin'));

CREATE POLICY "techpicto_results_admin_delete"
    ON public.techpicto_results
    FOR DELETE
    TO authenticated
    USING ((auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'primary_admin'));

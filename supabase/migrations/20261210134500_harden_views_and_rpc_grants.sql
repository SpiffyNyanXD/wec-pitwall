-- ============================================================
-- WEC PITWALL — HARDEN PUBLIC VIEWS AND RPC FUNCTION GRANTS
-- ============================================================
-- Forward migration to remediate Supabase Security Advisor findings
-- in place without recreating views or altering table RLS policies:
--   - 0010_security_definer_view (4 ERRORs)
--   - 0011_function_search_path_mutable (5 WARNs)
--   - 0028_anon_security_definer_function_executable (2 WARNs)
--   - 0029_authenticated_security_definer_function_executable (2 WARNs)
--
-- Apply to Supabase project `anwseucontumcwncsqnf` after explicit
-- maintainer approval.
-- ============================================================

-- 1. Enforce caller RLS isolation (security_invoker = on) on all five
--    public standings and car stats views in place so live columns
--    such as season_id remain intact.
ALTER VIEW public.v_hypercar_drivers_standings SET (security_invoker = on);
ALTER VIEW public.v_hypercar_manufacturers_standings SET (security_invoker = on);
ALTER VIEW public.v_lmgt3_drivers_standings SET (security_invoker = on);
ALTER VIEW public.v_lmgt3_teams_standings SET (security_invoker = on);
ALTER VIEW public.v_car_season_stats SET (security_invoker = on);

-- 2. Explicitly preserve SELECT grants on all five public views for
--    anon and authenticated roles (underlying tables cars,
--    manufacturers, and race_results already define public read RLS
--    policies).
GRANT SELECT ON public.v_hypercar_drivers_standings TO anon, authenticated;
GRANT SELECT ON public.v_hypercar_manufacturers_standings TO anon, authenticated;
GRANT SELECT ON public.v_lmgt3_drivers_standings TO anon, authenticated;
GRANT SELECT ON public.v_lmgt3_teams_standings TO anon, authenticated;
GRANT SELECT ON public.v_car_season_stats TO anon, authenticated;

-- 3. Revoke EXECUTE from PUBLIC, anon, and authenticated on internal
--    trigger, DDL event trigger, and non-RPC helper functions so they
--    cannot be invoked over PostgREST (/rest/v1/rpc/).
--    Internal auth.users signup triggers and DDL event triggers
--    continue to fire normally under PostgreSQL trigger execution.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.lowercase_username() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.mark_completed_races() FROM PUBLIC, anon, authenticated;

-- 4. Accepted Security Advisor exception:
--    public.is_username_available(text) intentionally remains
--    SECURITY DEFINER with EXECUTE granted to anon and authenticated.
--    public.profiles RLS restricts SELECT to `auth.uid() = user_id`,
--    so unauthenticated signup (src/pages/Auth.tsx) and profile
--    username edits (src/pages/Settings.tsx) require this boolean RPC.
--    The two corresponding Supabase Security Advisor warnings
--    (0028_anon_security_definer_function_executable and
--    0029_authenticated_security_definer_function_executable for
--    public.is_username_available) are an accepted exception.
GRANT EXECUTE ON FUNCTION public.is_username_available(text) TO anon, authenticated;

-- 5. Lock search_path on all five functions flagged by
--    0011_function_search_path_mutable to prevent search_path
--    hijacking while preserving resolution of public tables and
--    pg_catalog built-ins.
ALTER FUNCTION public.handle_new_user() SET search_path = public, pg_catalog;
ALTER FUNCTION public.is_username_available(text) SET search_path = public, pg_catalog;
ALTER FUNCTION public.handle_updated_at() SET search_path = public, pg_catalog;
ALTER FUNCTION public.lowercase_username() SET search_path = public, pg_catalog;
ALTER FUNCTION public.mark_completed_races() SET search_path = public, pg_catalog;

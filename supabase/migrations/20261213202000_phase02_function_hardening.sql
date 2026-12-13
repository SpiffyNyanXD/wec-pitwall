-- Phase 0.2: function search_path and EXECUTE grants.
--
-- Additive and idempotent. Safe to run twice. No data touched.
--
-- Security Advisor findings this addresses:
--   Function Search Path Mutable - five functions without a pinned search_path.
--   Public / Signed-In Users Can Execute SECURITY DEFINER Function - three
--   functions callable through the API that should only be called internally.
--
-- Out of scope here, deliberately: the Security Definer Views and the RLS
-- init-plan warnings. Separate decisions.

-- 1. Pin search_path. An unpinned search_path lets a caller who can create
--    objects in a schema earlier on the path shadow a function or table the
--    function body relies on. Pinning it to the schemas the bodies actually use
--    removes that.
ALTER FUNCTION public.lowercase_username(text)          SET search_path = public, pg_temp;
ALTER FUNCTION public.is_username_available(text)       SET search_path = public, pg_temp;
ALTER FUNCTION public.handle_updated_at()               SET search_path = public, pg_temp;
ALTER FUNCTION public.handle_new_user()                 SET search_path = public, pg_temp;
ALTER FUNCTION public.mark_completed_races()            SET search_path = public, pg_temp;

-- 2. Close API execution on the SECURITY DEFINER functions that are internal.
--    handle_new_user is a trigger on auth.users; is_username_available is called
--    from the app's own flow; rls_auto_enable is maintenance. None needs to be
--    invocable by an anonymous or signed-in API caller.
REVOKE EXECUTE ON FUNCTION public.handle_new_user()               FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_username_available(text)     FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable()               FROM anon, authenticated, PUBLIC;

-- ─────────────────────────────────────────────────────────────
-- ROLLBACK
-- ─────────────────────────────────────────────────────────────
-- ALTER FUNCTION public.lowercase_username(text)      RESET search_path;
-- ALTER FUNCTION public.is_username_available(text)   RESET search_path;
-- ALTER FUNCTION public.handle_updated_at()           RESET search_path;
-- ALTER FUNCTION public.handle_new_user()             RESET search_path;
-- ALTER FUNCTION public.mark_completed_races()        RESET search_path;
-- GRANT EXECUTE ON FUNCTION public.handle_new_user()           TO authenticated;
-- GRANT EXECUTE ON FUNCTION public.is_username_available(text) TO anon, authenticated;
-- GRANT EXECUTE ON FUNCTION public.rls_auto_enable()           TO authenticated;

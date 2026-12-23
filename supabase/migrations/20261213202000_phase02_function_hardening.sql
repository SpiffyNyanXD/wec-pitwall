-- Phase 0.2: function search_path and EXECUTE grants.
--
-- Additive and idempotent. Safe to run twice. No data touched.
--
-- Addresses two Security Advisor groups:
--   Function Search Path Mutable - five functions without a pinned search_path.
--   Public / Signed-In Users Can Execute SECURITY DEFINER Function - three
--   functions callable through the API that should only be called internally.
--
-- Written with a catalogue lookup rather than hard-coded signatures, so it
-- cannot fail on an argument type or an overload it did not expect.
--
-- Out of scope here, deliberately: the Security Definer Views and the RLS
-- init-plan warnings. Separate decisions.

DO $$
DECLARE
  target TEXT;
  sig    REGPROCEDURE;
BEGIN
  -- 1. Pin search_path on the named functions, whatever their signatures are.
  FOREACH target IN ARRAY ARRAY[
    'lowercase_username','is_username_available','handle_updated_at',
    'handle_new_user','mark_completed_races'
  ] LOOP
    FOR sig IN
      SELECT p.oid::regprocedure
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public' AND p.proname = target
    LOOP
      EXECUTE format('ALTER FUNCTION %s SET search_path = public, pg_temp', sig);
    END LOOP;
  END LOOP;

  -- 2. Close API execution on the SECURITY DEFINER functions that are internal.
  --    handle_new_user is a trigger on auth.users, is_username_available is
  --    called from the app's own flow, rls_auto_enable is maintenance. None of
  --    them needs to be invocable by an anonymous or signed-in API caller.
  FOREACH target IN ARRAY ARRAY['handle_new_user','is_username_available','rls_auto_enable'] LOOP
    FOR sig IN
      SELECT p.oid::regprocedure
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public' AND p.proname = target
    LOOP
      EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM anon, authenticated, PUBLIC', sig);
    END LOOP;
  END LOOP;
END $$;

-- ─────────────────────────────────────────────────────────────
-- ROLLBACK (by hand; signatures resolved by name as above)
-- ─────────────────────────────────────────────────────────────
-- ALTER FUNCTION public.<name> RESET search_path;   -- for the five names
-- GRANT EXECUTE ON FUNCTION public.<name> TO authenticated;  -- for the three

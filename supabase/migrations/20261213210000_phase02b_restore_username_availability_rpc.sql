-- Phase 0.2b: keep is_username_available callable by the app.
--
-- 20261213202000 revoked EXECUTE on three SECURITY DEFINER functions and listed
-- is_username_available among the internal ones. It is not internal: the client
-- calls it through supabase.rpc() on signup (src/pages/Auth.tsx) and on the
-- settings page (src/pages/Settings.tsx). With EXECUTE revoked the call returns
-- a permission error, Auth.tsx leaves the field at "checking" because it only
-- updates status when there is no error, and signup is blocked; Settings cannot
-- save a username change.
--
-- handle_new_user and rls_auto_enable stay revoked. They really are internal.
--
-- Additive and idempotent. Catalogue lookup, so any signature or overload the
-- function has is covered without hard-coding arguments.

DO $$
DECLARE
  sig REGPROCEDURE;
BEGIN
  FOR sig IN
    SELECT p.oid::regprocedure
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'is_username_available'
  LOOP
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO anon, authenticated', sig);
  END LOOP;
END $$;

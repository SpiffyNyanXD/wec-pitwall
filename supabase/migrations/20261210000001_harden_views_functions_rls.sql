-- ============================================================
-- WEC PITWALL — HARDEN SUPABASE VIEWS, FUNCTIONS, AND RLS
-- Project: anwseucontumcwncsqnf
--
-- Idempotent, rollback-safe security hardening migration:
--   1. Enforce security_invoker = on across all 5 standings/stats views
--      without altering live view SQL definitions or season_id columns.
--   2. Revoke INSERT, UPDATE, DELETE on all 5 views from anon/authenticated
--      while retaining SELECT for both roles.
--   3. Lock search_path on all 5 mutable-search_path public functions after
--      verifying live function bodies resolve referenced objects safely.
--   4. Revoke EXECUTE from PUBLIC, anon, authenticated on internal trigger,
--      event-trigger, and pg_cron functions.
--   5. Revoke EXECUTE from PUBLIC, anon on is_username_available(text) while
--      AUTH_ENABLED = false, retaining EXECUTE for authenticated.
--   6. Add read-only public SELECT RLS policies on driver_profiles and
--      team_profiles so client profile lookups return rows.
--   7. Restrict user-owned RLS policies on profiles, favorite_teams, and
--      notification_subscriptions from {public} to TO authenticated.
-- ============================================================

BEGIN;

-- ============================================================
-- 1. VIEWS: Enforce security_invoker = on (preserve live bodies)
-- ============================================================
ALTER VIEW public.v_hypercar_drivers_standings       SET (security_invoker = on);
ALTER VIEW public.v_hypercar_manufacturers_standings SET (security_invoker = on);
ALTER VIEW public.v_lmgt3_teams_standings            SET (security_invoker = on);
ALTER VIEW public.v_lmgt3_drivers_standings          SET (security_invoker = on);
ALTER VIEW public.v_car_season_stats                 SET (security_invoker = on);

-- ============================================================
-- 2. VIEWS: Revoke write privileges; retain read-only SELECT
-- ============================================================
REVOKE INSERT, UPDATE, DELETE ON public.v_hypercar_drivers_standings       FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.v_hypercar_manufacturers_standings FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.v_lmgt3_teams_standings            FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.v_lmgt3_drivers_standings          FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.v_car_season_stats                 FROM anon, authenticated;

GRANT SELECT ON public.v_hypercar_drivers_standings       TO anon, authenticated;
GRANT SELECT ON public.v_hypercar_manufacturers_standings TO anon, authenticated;
GRANT SELECT ON public.v_lmgt3_teams_standings            TO anon, authenticated;
GRANT SELECT ON public.v_lmgt3_drivers_standings          TO anon, authenticated;
GRANT SELECT ON public.v_car_season_stats                 TO anon, authenticated;

-- ============================================================
-- 3. FUNCTIONS: Set fixed search_path
-- ============================================================
-- Verified live function bodies:
--   - handle_new_user(): references public.profiles + pg_catalog built-ins -> '' is safe
--   - is_username_available(text): references public.profiles + LOWER() -> '' is safe
--   - handle_updated_at(): references NOW() -> '' is safe
--   - lowercase_username(): references LOWER() -> '' is safe
--   - mark_completed_races(): references unqualified `races` table + COALESCE()/NOW()
--     -> use `pg_catalog, public` so built-ins resolve first and `races` resolves to public.races
ALTER FUNCTION public.handle_new_user()             SET search_path = '';
ALTER FUNCTION public.is_username_available(text)   SET search_path = '';
ALTER FUNCTION public.handle_updated_at()           SET search_path = '';
ALTER FUNCTION public.lowercase_username()          SET search_path = '';
ALTER FUNCTION public.mark_completed_races()        SET search_path = pg_catalog, public;

-- ============================================================
-- 4. FUNCTIONS: Revoke EXECUTE on internal functions
-- ============================================================
-- postgres and service_role retain EXECUTE so auth.users triggers,
-- DDL event triggers, and pg_cron jobs continue running normally.
REVOKE EXECUTE ON FUNCTION public.handle_new_user()      FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable()      FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.mark_completed_races() FROM PUBLIC, anon, authenticated;

-- ============================================================
-- 5. FUNCTION: Restrict is_username_available(text) while AUTH_ENABLED = false
-- ============================================================
-- AUTH_ENABLED is currently false in src/lib/featureFlags.ts, so anonymous
-- signup is disabled. Revoking PUBLIC/anon EXECUTE prevents unauthenticated
-- username enumeration and clears linter 0028 while keeping EXECUTE for
-- authenticated users (used by src/pages/Settings.tsx).
-- If AUTH_ENABLED is later set to true and anonymous signup username checks
-- in src/pages/Auth.tsx are activated, re-grant with:
--   GRANT EXECUTE ON FUNCTION public.is_username_available(text) TO anon;
-- (the function returns only a single boolean and never exposes profile rows).
REVOKE EXECUTE ON FUNCTION public.is_username_available(text) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.is_username_available(text) TO authenticated;

-- ============================================================
-- 6. TABLES: Public read-only RLS policies on driver_profiles & team_profiles
-- ============================================================
ALTER TABLE public.driver_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_profiles   ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_driver_profiles" ON public.driver_profiles;
CREATE POLICY "public_read_driver_profiles"
  ON public.driver_profiles
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "public_read_team_profiles" ON public.team_profiles;
CREATE POLICY "public_read_team_profiles"
  ON public.team_profiles
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- ============================================================
-- 7. TABLES: Scope user-data RLS policies to TO authenticated
-- ============================================================
-- public.profiles
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- public.favorite_teams
DROP POLICY IF EXISTS "Users can view own favorites" ON public.favorite_teams;
CREATE POLICY "Users can view own favorites"
  ON public.favorite_teams
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own favorites" ON public.favorite_teams;
CREATE POLICY "Users can insert own favorites"
  ON public.favorite_teams
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own favorites" ON public.favorite_teams;
CREATE POLICY "Users can delete own favorites"
  ON public.favorite_teams
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- public.notification_subscriptions
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notification_subscriptions;
CREATE POLICY "Users can view own notifications"
  ON public.notification_subscriptions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own notifications" ON public.notification_subscriptions;
CREATE POLICY "Users can insert own notifications"
  ON public.notification_subscriptions
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own notifications" ON public.notification_subscriptions;
CREATE POLICY "Users can update own notifications"
  ON public.notification_subscriptions
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own subscriptions" ON public.notification_subscriptions;
CREATE POLICY "Users can delete their own subscriptions"
  ON public.notification_subscriptions
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

COMMIT;

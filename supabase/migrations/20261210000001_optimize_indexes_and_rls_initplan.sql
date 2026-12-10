-- ============================================================
-- WEC PITWALL — INDEX OPTIMIZATION & RLS INITPLAN REWRITE
-- ============================================================
-- 1. Add missing foreign key and query-path btree indexes
-- 2. Drop duplicate btree indexes already covered by UNIQUE constraints
-- 3. Wrap auth.uid() in (select auth.uid()) across all 10 user RLS policies
--    to resolve Supabase linter 0001_unindexed_foreign_keys and
--    0003_auth_rls_initplan findings.
-- ============================================================

BEGIN;

-- ============================================================
-- ADD MISSING INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS drivers_car_id_idx
  ON public.drivers (car_id);

CREATE INDEX IF NOT EXISTS cars_manufacturer_id_idx
  ON public.cars (manufacturer_id);

CREATE INDEX IF NOT EXISTS cars_team_name_idx
  ON public.cars (team_name);

CREATE INDEX IF NOT EXISTS races_season_id_scheduled_date_idx
  ON public.races (season_id, scheduled_date);

CREATE INDEX IF NOT EXISTS races_status_scheduled_date_desc_idx
  ON public.races (status, scheduled_date DESC);

-- ============================================================
-- DROP DUPLICATE INDEXES (covered by UNIQUE constraints)
-- ============================================================
DROP INDEX IF EXISTS public.races_season_id_round_number_idx;
DROP INDEX IF EXISTS public.race_results_race_id_idx;

-- ============================================================
-- OPTIMIZE USER RLS POLICIES WITH (select auth.uid())
-- ============================================================

-- public.profiles (3 policies)
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id);

-- public.favorite_teams (3 policies)
DROP POLICY IF EXISTS "Users can view own favorites" ON public.favorite_teams;
CREATE POLICY "Users can view own favorites" ON public.favorite_teams
  FOR SELECT USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own favorites" ON public.favorite_teams;
CREATE POLICY "Users can insert own favorites" ON public.favorite_teams
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own favorites" ON public.favorite_teams;
CREATE POLICY "Users can delete own favorites" ON public.favorite_teams
  FOR DELETE USING ((select auth.uid()) = user_id);

-- public.notification_subscriptions (4 policies)
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notification_subscriptions;
CREATE POLICY "Users can view own notifications" ON public.notification_subscriptions
  FOR SELECT USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own notifications" ON public.notification_subscriptions;
CREATE POLICY "Users can insert own notifications" ON public.notification_subscriptions
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own notifications" ON public.notification_subscriptions;
CREATE POLICY "Users can update own notifications" ON public.notification_subscriptions
  FOR UPDATE USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own subscriptions" ON public.notification_subscriptions;
CREATE POLICY "Users can delete their own subscriptions" ON public.notification_subscriptions
  FOR DELETE USING ((select auth.uid()) = user_id);

COMMIT;

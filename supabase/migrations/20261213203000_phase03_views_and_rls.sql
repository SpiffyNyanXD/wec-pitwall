-- Phase 0.3: definer views and RLS init plans.
--
-- Additive and idempotent. No data touched.
--
-- Two Advisor groups:
--   Security Definer View (4 errors) - the views run with the definer's rights
--     and bypass the caller's RLS. Switched to security_invoker so they run as
--     the caller. ALTER VIEW ... SET is used rather than CREATE OR REPLACE so
--     the view definitions, column lists and ordering are untouched - there is
--     nothing to re-derive and nothing that can drift.
--   Auth RLS Initialization Plan (10 warnings) - auth.uid() in a policy is
--     evaluated per row. Wrapping it in a subselect evaluates it once.

-- 1. Views run as the caller.
ALTER VIEW public.v_hypercar_drivers_standings       SET (security_invoker = on);
ALTER VIEW public.v_hypercar_manufacturers_standings SET (security_invoker = on);
ALTER VIEW public.v_lmgt3_teams_standings            SET (security_invoker = on);
ALTER VIEW public.v_lmgt3_drivers_standings          SET (security_invoker = on);
-- v_car_season_stats exists in the production database but no tracked migration
-- creates it, so a clean replay would fail here. Guarded rather than assumed:
-- where the view exists it is altered exactly as before, where it does not the
-- migration continues instead of stopping the rebuild.
DO $$
BEGIN
  IF to_regclass('public.v_car_season_stats') IS NOT NULL THEN
    ALTER VIEW public.v_car_season_stats SET (security_invoker = on);
  END IF;
END $$;

-- 2. A security_invoker view runs with the caller's rights, so the caller needs
--    SELECT on everything the view reads. These are already public-read tables;
--    the grants are restated so the change cannot turn a working page into an
--    empty one. Idempotent.
GRANT SELECT ON public.cars             TO anon, authenticated;
GRANT SELECT ON public.manufacturers    TO anon, authenticated;
GRANT SELECT ON public.race_results     TO anon, authenticated;
GRANT SELECT ON public.races            TO anon, authenticated;
GRANT SELECT ON public.drivers          TO anon, authenticated;
GRANT SELECT ON public.seasons          TO anon, authenticated;
GRANT SELECT ON public.v_hypercar_drivers_standings        TO anon, authenticated;
GRANT SELECT ON public.v_hypercar_manufacturers_standings  TO anon, authenticated;
GRANT SELECT ON public.v_lmgt3_teams_standings             TO anon, authenticated;
GRANT SELECT ON public.v_lmgt3_drivers_standings           TO anon, authenticated;
DO $$
BEGIN
  IF to_regclass('public.v_car_season_stats') IS NOT NULL THEN
    GRANT SELECT ON public.v_car_season_stats TO anon, authenticated;
  END IF;
END $$;

-- 3. Policies: auth.uid() once per query instead of once per row.
DROP POLICY IF EXISTS "Users can view own profile"   ON public.profiles;
CREATE POLICY "Users can view own profile"   ON public.profiles FOR SELECT USING ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can view own favorites"   ON public.favorite_teams;
CREATE POLICY "Users can view own favorites"   ON public.favorite_teams FOR SELECT USING ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can insert own favorites" ON public.favorite_teams;
CREATE POLICY "Users can insert own favorites" ON public.favorite_teams FOR INSERT WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can delete own favorites" ON public.favorite_teams;
CREATE POLICY "Users can delete own favorites" ON public.favorite_teams FOR DELETE USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can view own notifications"   ON public.notification_subscriptions;
CREATE POLICY "Users can view own notifications"   ON public.notification_subscriptions FOR SELECT USING ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can insert own notifications" ON public.notification_subscriptions;
CREATE POLICY "Users can insert own notifications" ON public.notification_subscriptions FOR INSERT WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notification_subscriptions;
CREATE POLICY "Users can update own notifications" ON public.notification_subscriptions FOR UPDATE USING ((select auth.uid()) = user_id);

-- ─────────────────────────────────────────────────────────────
-- ROLLBACK
-- ─────────────────────────────────────────────────────────────
-- ALTER VIEW public.v_hypercar_drivers_standings       SET (security_invoker = off);
-- ALTER VIEW public.v_hypercar_manufacturers_standings SET (security_invoker = off);
-- ALTER VIEW public.v_lmgt3_teams_standings            SET (security_invoker = off);
-- ALTER VIEW public.v_lmgt3_drivers_standings          SET (security_invoker = off);
-- ALTER VIEW public.v_car_season_stats                 SET (security_invoker = off);
-- Policies: recreate with auth.uid() instead of (select auth.uid()).

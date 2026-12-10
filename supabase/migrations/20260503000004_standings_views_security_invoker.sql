-- ============================================================
-- Enable security_invoker on championship standings views
-- Ensures PostgreSQL evaluates Row Level Security policies on
-- underlying tables using the invoking role (anon/authenticated)
-- instead of the view owner's privileges.
-- ============================================================
ALTER VIEW public.v_hypercar_drivers_standings SET (security_invoker = true);
ALTER VIEW public.v_hypercar_manufacturers_standings SET (security_invoker = true);
ALTER VIEW public.v_lmgt3_teams_standings SET (security_invoker = true);
ALTER VIEW public.v_lmgt3_drivers_standings SET (security_invoker = true);

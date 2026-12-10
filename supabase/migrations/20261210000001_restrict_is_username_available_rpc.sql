-- Restrict public.is_username_available(text) to authenticated users and service_role
-- and fix mutable search_path (Supabase database lints 0028 and 0011).

ALTER FUNCTION public.is_username_available(text)
  SET search_path = public;

REVOKE EXECUTE ON FUNCTION public.is_username_available(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_username_available(text) FROM anon;

GRANT EXECUTE ON FUNCTION public.is_username_available(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_username_available(text) TO service_role;

-- ============================================================
-- WEC PITWALL — DRIVER & TEAM PROFILES SCHEMA + PUBLIC READ RLS
-- ============================================================
-- Codifies existing public.driver_profiles and public.team_profiles
-- tables idempotently so fresh environments match production without
-- affecting existing rows, and adds public read-only RLS policies to
-- resolve Supabase Security Advisor 0008_rls_enabled_no_policy.

-- DRIVER PROFILES
CREATE TABLE IF NOT EXISTS public.driver_profiles (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name            TEXT NOT NULL UNIQUE,
  nationality          TEXT,
  nationality_code     TEXT,
  date_of_birth        DATE,
  bio                  TEXT,
  photo_url            TEXT,
  total_wec_starts     INTEGER DEFAULT 0,
  total_wec_wins       INTEGER DEFAULT 0,
  total_wec_podiums    INTEGER DEFAULT 0,
  total_le_mans_starts INTEGER DEFAULT 0,
  total_le_mans_wins   INTEGER DEFAULT 0,
  career_highlights    TEXT[],
  created_at           TIMESTAMPTZ DEFAULT now()
);

-- TEAM PROFILES
CREATE TABLE IF NOT EXISTS public.team_profiles (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_name            TEXT NOT NULL UNIQUE,
  founded_year         INTEGER,
  headquarters         TEXT,
  bio                  TEXT,
  logo_url             TEXT,
  principal            TEXT,
  total_wec_wins       INTEGER DEFAULT 0,
  total_le_mans_wins   INTEGER DEFAULT 0,
  created_at           TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- ROW LEVEL SECURITY — read-public, write-restricted
-- ============================================================
ALTER TABLE public.driver_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_profiles   ENABLE ROW LEVEL SECURITY;

-- Public read access (idempotent; no public write — only service role can insert/update/delete)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'driver_profiles'
      AND policyname = 'public_read_driver_profiles'
  ) THEN
    CREATE POLICY "public_read_driver_profiles"
      ON public.driver_profiles
      FOR SELECT
      USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'team_profiles'
      AND policyname = 'public_read_team_profiles'
  ) THEN
    CREATE POLICY "public_read_team_profiles"
      ON public.team_profiles
      FOR SELECT
      USING (true);
  END IF;
END
$$;

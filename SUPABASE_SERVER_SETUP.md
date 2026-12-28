# Supabase Setup

How Supabase is actually wired in this repo today. There is **no server-side Supabase SDK here**: no
`@supabase/server` dependency, and no `src/lib/supabase.ts` or `src/lib/supabase-server.ts`. An earlier version of
this file described those; they were never added to the codebase.

## Client

Everything goes through one browser client:

```
src/integrations/supabase/client.ts   # createClient, exports `supabase` or null
src/integrations/supabase/types.ts    # generated Database types
```

`supabase` is `SupabaseClient | null`. It is null when either `VITE_SUPABASE_URL` or
`VITE_SUPABASE_PUBLISHABLE_KEY` is empty; the auth feature flag does not affect it. Every call site has to handle
null. Note that `tsconfig.app.json` sets `strict: false` (and `tsconfig.json` sets `strictNullChecks: false`),
which means the compiler will not catch a missing guard for you.

```typescript
import { supabase } from '@/integrations/supabase/client';

if (!supabase) return;
const { data, error } = await supabase.from('profiles').select('*');
```

## Environment variables

Client-side only, all `VITE_`-prefixed, in `.env` locally and in the Vercel project settings:

```env
VITE_SUPABASE_URL=your_supabase_url_here
VITE_SUPABASE_PROJECT_ID=your_project_id_here
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key_here
```

`VITE_SUPABASE_PROJECT_ID` is present in `.env.example` for reference; the client itself only reads
`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:5fa97fead4cebadceb755c1aff2bd32525e9d70c883a87b0ed75b5a4b342e542 -->

Vite reads both credentials from the root `.env` file when you run `npm run dev` or `npm run build`.
Use your project's URL and publishable (or legacy anon) key. No shell exports are needed.

<!-- /coderabbit-ai-generated:v1 -->

Never put a service-role key in a `VITE_` variable: those are compiled into the client bundle.

## Database

- Migrations: `supabase/migrations/`
- Project config: `supabase/config.toml`
- RLS is enabled on every public table; policies are part of the migrations.
- The `handle_new_user` trigger creates a `profiles` row on signup.
<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:f91b9e1d90c7aa422930028508b73ad7a73fe912f6c74e344f06b5aee80b2f7e -->

### Username availability on a fresh database

After applying the tracked schema migrations to a fresh Supabase project, run this once in its SQL Editor as the
database owner. The Imola seed migration is not needed for this step.
The migrations create `public.profiles` but omit its `username` column and the RPC used by
`Auth.tsx` and `Settings.tsx`.

```sql
BEGIN;

ALTER TABLE public.profiles ADD COLUMN username text;
CREATE UNIQUE INDEX profiles_username_lower_idx ON public.profiles (lower(username));

CREATE FUNCTION public.is_username_available(uname text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE lower(username) = lower(uname)
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_username_available(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_username_available(text) TO anon, authenticated;

COMMIT;
```

The function checks across profiles and returns only a boolean. Profile row access stays governed by the
existing RLS policies.

<!-- /coderabbit-ai-generated:v1 -->

## If server-side access is ever added

That would need its own setup, and none of it exists yet:

- a server SDK (`@supabase/supabase-js` is already a dependency and can run on the server)
- non-`VITE_` environment variables for the URL and a secret key, kept out of the client bundle
- a runtime that can hold them, such as a Supabase Edge Function or an API route

The only server-side call in the current app is `supabase.functions.invoke('delete-user')` in `src/pages/Settings.tsx` (the Edge Function source is not tracked in this repo — there is no `supabase/functions/` directory).

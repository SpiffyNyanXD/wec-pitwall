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
null. Note that `tsconfig` sets `strictNullChecks: false`,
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

A `.env` file on its own does not reach the client under `npm run dev`: `vite.config.ts` defines both
`import.meta.env` values from `process.env`, not from the values `loadEnv` reads, so the client stays null until the
variables are exported in the shell that starts Vite. Export them first, for example `set -a; . ./.env; set +a`.

Never put a service-role key in a `VITE_` variable: those are compiled into the client bundle.

## Database

- Migrations: `supabase/migrations/`
- Project config: `supabase/config.toml`
- RLS is enabled on every public table; policies are part of the migrations.
- The `handle_new_user` trigger creates a `profiles` row on signup.
- `is_username_available` is called from the browser (`Auth.tsx`, `Settings.tsx`), so `anon` and `authenticated` must
  keep `EXECUTE` on it.
- No tracked migration defines or grants `is_username_available`; it exists in the live project only. A database
  built from `supabase/migrations/` alone fails those calls until the function is created there with `EXECUTE`
  granted to `anon` and `authenticated`.

## If server-side access is ever added

That would need its own setup, and none of it exists yet:

- a server SDK (`@supabase/supabase-js` is already a dependency and can run on the server)
- non-`VITE_` environment variables for the URL and a secret key, kept out of the client bundle
- a runtime that can hold them, such as a Supabase Edge Function or an API route

Nothing in the current app requires this.

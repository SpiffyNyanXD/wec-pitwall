
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS marketing_emails BOOLEAN DEFAULT true NOT NULL;

COMMENT ON COLUMN public.profiles.marketing_emails IS 'Whether user has opted in to marketing emails';

ALTER TABLE public.properties
  ADD COLUMN custom_domain TEXT CHECK (custom_domain IS NULL OR custom_domain ~ '^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$'),
  ADD COLUMN sender_email TEXT CHECK (sender_email IS NULL OR sender_email ~* '^[^@\s]+@[^@\s]+\.[a-z]{2,}$'),
  ADD COLUMN sender_verified BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN social_links JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN seo_title TEXT CHECK (seo_title IS NULL OR char_length(seo_title) <= 70),
  ADD COLUMN seo_description TEXT CHECK (seo_description IS NULL OR char_length(seo_description) <= 170),
  ADD COLUMN seo_keywords TEXT,
  ADD COLUMN og_image_path TEXT,
  ADD COLUMN seo_noindex BOOLEAN NOT NULL DEFAULT false;

CREATE UNIQUE INDEX properties_custom_domain_key ON public.properties (custom_domain) WHERE custom_domain IS NOT NULL;

-- Only the platform operator (Cloud dashboard / service role) may approve a sender address.
-- Changing the address always resets the approval.
CREATE OR REPLACE FUNCTION public.protect_sender_verification()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.role() IN ('authenticated', 'anon') THEN
      NEW.sender_verified := false;
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.sender_email IS DISTINCT FROM OLD.sender_email THEN
    NEW.sender_verified := false;
  ELSIF auth.role() IN ('authenticated', 'anon') THEN
    NEW.sender_verified := OLD.sender_verified;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER properties_protect_sender
BEFORE INSERT OR UPDATE ON public.properties
FOR EACH ROW EXECUTE FUNCTION public.protect_sender_verification();

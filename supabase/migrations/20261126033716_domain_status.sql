ALTER TABLE public.properties
  ADD COLUMN domain_status TEXT NOT NULL DEFAULT 'none' CHECK (domain_status IN ('none','requested','connecting','active','error')),
  ADD COLUMN domain_requested_at TIMESTAMPTZ,
  ADD COLUMN domain_connected_at TIMESTAMPTZ,
  ADD COLUMN domain_dns_target TEXT,
  ADD COLUMN domain_note TEXT;

UPDATE public.properties SET domain_status = 'requested', domain_requested_at = now() WHERE custom_domain IS NOT NULL;

-- Hotels may only request/change their domain; status fields are set by the operator.
CREATE OR REPLACE FUNCTION public.protect_domain_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  is_client boolean := auth.role() IN ('authenticated', 'anon');
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF is_client THEN
      NEW.domain_status := CASE WHEN NEW.custom_domain IS NULL THEN 'none' ELSE 'requested' END;
      NEW.domain_requested_at := CASE WHEN NEW.custom_domain IS NULL THEN NULL ELSE now() END;
      NEW.domain_connected_at := NULL;
      NEW.domain_dns_target := NULL;
      NEW.domain_note := NULL;
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.custom_domain IS DISTINCT FROM OLD.custom_domain THEN
    NEW.domain_status := CASE WHEN NEW.custom_domain IS NULL THEN 'none' ELSE 'requested' END;
    NEW.domain_requested_at := CASE WHEN NEW.custom_domain IS NULL THEN NULL ELSE now() END;
    NEW.domain_connected_at := NULL;
    NEW.domain_dns_target := NULL;
    NEW.domain_note := NULL;
  ELSIF is_client THEN
    NEW.domain_status := OLD.domain_status;
    NEW.domain_requested_at := OLD.domain_requested_at;
    NEW.domain_connected_at := OLD.domain_connected_at;
    NEW.domain_dns_target := OLD.domain_dns_target;
    NEW.domain_note := OLD.domain_note;
  ELSIF NEW.domain_status = 'active' AND OLD.domain_status <> 'active' AND NEW.domain_connected_at IS NULL THEN
    NEW.domain_connected_at := now();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER properties_protect_domain
BEFORE INSERT OR UPDATE ON public.properties
FOR EACH ROW EXECUTE FUNCTION public.protect_domain_status();

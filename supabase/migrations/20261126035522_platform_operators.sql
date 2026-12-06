-- Platform operators (AuraWeb). Kept separate from user_roles so an operator can also own a hotel account.
CREATE TABLE public.platform_operators (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.platform_operators ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own operator flag" ON public.platform_operators FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
-- No INSERT/UPDATE/DELETE policies: operators are added only via Cloud dashboard.

CREATE FUNCTION public.is_operator()
RETURNS boolean LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.platform_operators WHERE user_id = (SELECT auth.uid()));
$$;
GRANT EXECUTE ON FUNCTION public.is_operator() TO authenticated;

CREATE POLICY "Operators update properties" ON public.properties FOR UPDATE TO authenticated
  USING (public.is_operator()) WITH CHECK (public.is_operator());

CREATE POLICY "Operators view profiles" ON public.profiles FOR SELECT TO authenticated
  USING (public.is_operator());

-- Triggers: operators may set approval/status fields, hotels may not.
CREATE OR REPLACE FUNCTION public.protect_sender_verification()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  is_client boolean := auth.role() IN ('authenticated', 'anon') AND NOT public.is_operator();
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF is_client THEN
      NEW.sender_verified := false;
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.sender_email IS DISTINCT FROM OLD.sender_email THEN
    NEW.sender_verified := false;
  ELSIF is_client THEN
    NEW.sender_verified := OLD.sender_verified;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.protect_domain_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  is_client boolean := auth.role() IN ('authenticated', 'anon') AND NOT public.is_operator();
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
  ELSIF NEW.domain_status <> 'active' THEN
    NEW.domain_connected_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;

INSERT INTO public.platform_operators (user_id)
SELECT id FROM auth.users WHERE lower(email) = 't.h@auraweb-solution.de'
ON CONFLICT DO NOTHING;

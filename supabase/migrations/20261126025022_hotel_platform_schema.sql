-- Profiles
CREATE TABLE public.profiles (
  id UUID NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own profile" ON public.profiles FOR SELECT TO authenticated USING ((SELECT auth.uid()) = id);
CREATE POLICY "Update own profile" ON public.profiles FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = id) WITH CHECK ((SELECT auth.uid()) = id);

-- Roles (company / guest), assigned once at signup, not editable by users
CREATE TABLE public.user_roles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('company', 'guest')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own role" ON public.user_roles FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, CASE WHEN NEW.raw_user_meta_data->>'account_type' = 'company' THEN 'company' ELSE 'guest' END);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE FUNCTION public.has_role(_role text)
RETURNS boolean LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = (SELECT auth.uid()) AND role = _role);
$$;
GRANT EXECUTE ON FUNCTION public.has_role(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Properties (hotels) - public business info, owner-managed
CREATE TABLE public.properties (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  description TEXT,
  address TEXT,
  phone TEXT,
  email TEXT,
  check_in_time TEXT DEFAULT '15:00',
  check_out_time TEXT DEFAULT '11:00',
  price_per_night NUMERIC(10,2) NOT NULL DEFAULT 120,
  has_parking BOOLEAN NOT NULL DEFAULT false,
  parking_info TEXT,
  chatbot_enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
CREATE INDEX properties_owner_id_idx ON public.properties(owner_id);
CREATE POLICY "Anyone can view properties" ON public.properties FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Companies create own properties" ON public.properties FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = owner_id AND public.has_role('company'));
CREATE POLICY "Owners update properties" ON public.properties FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = owner_id) WITH CHECK ((SELECT auth.uid()) = owner_id);
CREATE POLICY "Owners delete properties" ON public.properties FOR DELETE TO authenticated USING ((SELECT auth.uid()) = owner_id);
CREATE TRIGGER properties_updated_at BEFORE UPDATE ON public.properties FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Bookings
CREATE TABLE public.bookings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  guest_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  guest_name TEXT NOT NULL,
  guest_email TEXT NOT NULL,
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  guests INTEGER NOT NULL DEFAULT 1 CHECK (guests >= 1 AND guests <= 20),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  total_price NUMERIC(10,2),
  notes TEXT,
  created_by TEXT NOT NULL DEFAULT 'guest' CHECK (created_by IN ('guest', 'company')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (check_out > check_in)
);
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
CREATE INDEX bookings_property_id_idx ON public.bookings(property_id);
CREATE INDEX bookings_guest_id_idx ON public.bookings(guest_id);
CREATE INDEX bookings_guest_email_idx ON public.bookings(lower(guest_email));

CREATE POLICY "Guests view own bookings" ON public.bookings FOR SELECT TO authenticated
  USING (guest_id = (SELECT auth.uid()) OR lower(guest_email) = lower((SELECT auth.jwt() ->> 'email')));
CREATE POLICY "Owners view property bookings" ON public.bookings FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Guests request bookings" ON public.bookings FOR INSERT TO authenticated
  WITH CHECK (guest_id = (SELECT auth.uid()) AND status = 'pending' AND created_by = 'guest' AND public.has_role('guest'));
CREATE POLICY "Owners create bookings" ON public.bookings FOR INSERT TO authenticated
  WITH CHECK (created_by = 'company' AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners update bookings" ON public.bookings FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners delete bookings" ON public.bookings FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE TRIGGER bookings_updated_at BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Invoices (uploaded by company, visible to the booking's guest)
CREATE TABLE public.invoices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL UNIQUE,
  file_name TEXT NOT NULL,
  amount NUMERIC(10,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
CREATE INDEX invoices_booking_id_idx ON public.invoices(booking_id);
CREATE INDEX invoices_property_id_idx ON public.invoices(property_id);

CREATE POLICY "Owners view invoices" ON public.invoices FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Guests view own invoices" ON public.invoices FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id
    AND (b.guest_id = (SELECT auth.uid()) OR lower(b.guest_email) = lower((SELECT auth.jwt() ->> 'email')))));
CREATE POLICY "Owners add invoices" ON public.invoices FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid()))
    AND EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND b.property_id = invoices.property_id));
CREATE POLICY "Owners delete invoices" ON public.invoices FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));

-- Messages between guest and company (contact form + replies)
CREATE TABLE public.messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  guest_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('guest', 'company')),
  guest_name TEXT,
  guest_email TEXT,
  subject TEXT,
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 5000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE INDEX messages_property_id_idx ON public.messages(property_id);
CREATE INDEX messages_guest_id_idx ON public.messages(guest_id);
CREATE INDEX messages_sender_id_idx ON public.messages(sender_id);

CREATE POLICY "Guests view own messages" ON public.messages FOR SELECT TO authenticated
  USING (guest_id = (SELECT auth.uid()));
CREATE POLICY "Owners view property messages" ON public.messages FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Guests send messages" ON public.messages FOR INSERT TO authenticated
  WITH CHECK (sender_role = 'guest' AND sender_id = (SELECT auth.uid()) AND guest_id = (SELECT auth.uid()));
CREATE POLICY "Owners reply to messages" ON public.messages FOR INSERT TO authenticated
  WITH CHECK (sender_role = 'company' AND sender_id = (SELECT auth.uid())
    AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));

-- Private storage bucket for invoice files: path = <property_id>/<booking_id>/<file>
INSERT INTO storage.buckets (id, name, public) VALUES ('invoices', 'invoices', false);

CREATE POLICY "Owners upload invoice files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'invoices' AND EXISTS (SELECT 1 FROM public.properties p
    WHERE p.id::text = (storage.foldername(name))[1] AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners and guests read invoice files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'invoices' AND (
    EXISTS (SELECT 1 FROM public.properties p WHERE p.id::text = (storage.foldername(name))[1] AND p.owner_id = (SELECT auth.uid()))
    OR EXISTS (SELECT 1 FROM public.invoices i WHERE i.file_path = name)
  ));
CREATE POLICY "Owners delete invoice files" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'invoices' AND EXISTS (SELECT 1 FROM public.properties p
    WHERE p.id::text = (storage.foldername(name))[1] AND p.owner_id = (SELECT auth.uid())));

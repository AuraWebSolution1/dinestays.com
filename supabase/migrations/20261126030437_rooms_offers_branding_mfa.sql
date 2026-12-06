-- Property branding, payment, booking mask, email settings
ALTER TABLE public.properties
  ADD COLUMN tagline TEXT,
  ADD COLUMN logo_path TEXT,
  ADD COLUMN cover_path TEXT,
  ADD COLUMN brand_color TEXT NOT NULL DEFAULT '#0e3b43' CHECK (brand_color ~ '^#[0-9a-fA-F]{6}$'),
  ADD COLUMN accent_color TEXT NOT NULL DEFAULT '#e86a4f' CHECK (accent_color ~ '^#[0-9a-fA-F]{6}$'),
  ADD COLUMN email_sender_name TEXT,
  ADD COLUMN email_reply_to TEXT,
  ADD COLUMN email_footer TEXT,
  ADD COLUMN email_notifications_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN payment_methods TEXT[] NOT NULL DEFAULT ARRAY['card','paypal','sepa','onsite']::TEXT[],
  ADD COLUMN deposit_percent INTEGER NOT NULL DEFAULT 0 CHECK (deposit_percent BETWEEN 0 AND 100),
  ADD COLUMN booking_headline TEXT,
  ADD COLUMN booking_cta_label TEXT,
  ADD COLUMN booking_info_text TEXT,
  ADD COLUMN booking_require_phone BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN booking_show_offers BOOLEAN NOT NULL DEFAULT true;

-- Rooms (public catalogue, owner-managed)
CREATE TABLE public.rooms (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  capacity INTEGER NOT NULL DEFAULT 2 CHECK (capacity BETWEEN 1 AND 20),
  base_price NUMERIC(10,2) NOT NULL DEFAULT 100 CHECK (base_price >= 0),
  image_path TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
CREATE INDEX rooms_property_id_idx ON public.rooms(property_id);
CREATE TRIGGER rooms_updated_at BEFORE UPDATE ON public.rooms FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE POLICY "Public views active rooms" ON public.rooms FOR SELECT TO anon, authenticated USING (active = true);
CREATE POLICY "Owners view all rooms" ON public.rooms FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners add rooms" ON public.rooms FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners update rooms" ON public.rooms FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners delete rooms" ON public.rooms FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));

-- Rate plans (room_id NULL = applies to all rooms)
CREATE TABLE public.rate_plans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_id UUID REFERENCES public.rooms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  price_adjustment NUMERIC(10,2) NOT NULL DEFAULT 0,
  breakfast_included BOOLEAN NOT NULL DEFAULT false,
  free_cancellation BOOLEAN NOT NULL DEFAULT false,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.rate_plans ENABLE ROW LEVEL SECURITY;
CREATE INDEX rate_plans_property_id_idx ON public.rate_plans(property_id);
CREATE INDEX rate_plans_room_id_idx ON public.rate_plans(room_id);
CREATE POLICY "Public views active rate plans" ON public.rate_plans FOR SELECT TO anon, authenticated USING (active = true);
CREATE POLICY "Owners view all rate plans" ON public.rate_plans FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners add rate plans" ON public.rate_plans FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners update rate plans" ON public.rate_plans FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners delete rate plans" ON public.rate_plans FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));

-- Offers / extras (SPA, food, activities ...)
CREATE TABLE public.offers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'other' CHECK (category IN ('spa','food','activity','service','other')),
  price NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  price_unit TEXT NOT NULL DEFAULT 'per_stay' CHECK (price_unit IN ('per_stay','per_night','per_person')),
  image_path TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
CREATE INDEX offers_property_id_idx ON public.offers(property_id);
CREATE POLICY "Public views active offers" ON public.offers FOR SELECT TO anon, authenticated USING (active = true);
CREATE POLICY "Owners view all offers" ON public.offers FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners add offers" ON public.offers FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners update offers" ON public.offers FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners delete offers" ON public.offers FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));

-- Hero slider / gallery images
CREATE TABLE public.property_images (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  path TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'hero' CHECK (kind IN ('hero','gallery')),
  title TEXT,
  subtitle TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.property_images ENABLE ROW LEVEL SECURITY;
CREATE INDEX property_images_property_id_idx ON public.property_images(property_id);
CREATE POLICY "Public views property images" ON public.property_images FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Owners add images" ON public.property_images FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners update images" ON public.property_images FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners delete images" ON public.property_images FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));

-- Booking extensions
ALTER TABLE public.bookings
  ADD COLUMN room_id UUID REFERENCES public.rooms(id) ON DELETE SET NULL,
  ADD COLUMN rate_plan_id UUID REFERENCES public.rate_plans(id) ON DELETE SET NULL,
  ADD COLUMN room_name TEXT,
  ADD COLUMN rate_plan_name TEXT,
  ADD COLUMN extras JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN payment_method TEXT,
  ADD COLUMN guest_phone TEXT;
CREATE INDEX bookings_room_id_idx ON public.bookings(room_id);
CREATE INDEX bookings_rate_plan_id_idx ON public.bookings(rate_plan_id);

-- Internal booking notes (company only, never visible to guests)
CREATE TABLE public.booking_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.booking_notes ENABLE ROW LEVEL SECURITY;
CREATE INDEX booking_notes_booking_id_idx ON public.booking_notes(booking_id);
CREATE INDEX booking_notes_property_id_idx ON public.booking_notes(property_id);
CREATE INDEX booking_notes_author_id_idx ON public.booking_notes(author_id);
CREATE POLICY "Owners view notes" ON public.booking_notes FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners add notes" ON public.booking_notes FOR INSERT TO authenticated
  WITH CHECK (author_id = (SELECT auth.uid())
    AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid()))
    AND EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND b.property_id = booking_notes.property_id));
CREATE POLICY "Owners delete notes" ON public.booking_notes FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));

-- Login PINs (server-only: RLS on, no policies -> only edge function with service role)
CREATE TABLE public.login_pins (
  user_id UUID NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  pin_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.login_pins ENABLE ROW LEVEL SECURITY;

-- Verified sessions after PIN check (written only by edge function)
CREATE TABLE public.mfa_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, session_id)
);
ALTER TABLE public.mfa_sessions ENABLE ROW LEVEL SECURITY;
CREATE INDEX mfa_sessions_user_id_idx ON public.mfa_sessions(user_id);
CREATE POLICY "Users view own mfa sessions" ON public.mfa_sessions FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

-- Public media bucket for logos, covers, hero slides, room & offer images
-- Path: <property_id>/<file>
INSERT INTO storage.buckets (id, name, public) VALUES ('property-media', 'property-media', true);
CREATE POLICY "Owners upload media" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'property-media' AND EXISTS (SELECT 1 FROM public.properties p
    WHERE p.id::text = (storage.foldername(name))[1] AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners update media" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'property-media' AND EXISTS (SELECT 1 FROM public.properties p
    WHERE p.id::text = (storage.foldername(name))[1] AND p.owner_id = (SELECT auth.uid())))
  WITH CHECK (bucket_id = 'property-media' AND EXISTS (SELECT 1 FROM public.properties p
    WHERE p.id::text = (storage.foldername(name))[1] AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners delete media" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'property-media' AND EXISTS (SELECT 1 FROM public.properties p
    WHERE p.id::text = (storage.foldername(name))[1] AND p.owner_id = (SELECT auth.uid())));

-- Kinder in der Buchungsmaske: Einstellung pro Unterkunft + Anzahl pro Buchung
ALTER TABLE public.properties
  ADD COLUMN children_allowed BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN children_max_age INTEGER NOT NULL DEFAULT 12 CHECK (children_max_age BETWEEN 1 AND 17);

ALTER TABLE public.bookings
  ADD COLUMN children INTEGER NOT NULL DEFAULT 0 CHECK (children BETWEEN 0 AND 19);
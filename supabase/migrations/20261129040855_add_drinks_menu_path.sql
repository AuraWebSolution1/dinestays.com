-- Getränkekarte als eigenes PDF neben der Speisekarte (menu_path) für Gasthäuser
ALTER TABLE public.properties ADD COLUMN IF NOT EXISTS drinks_menu_path text;
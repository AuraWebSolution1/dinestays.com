ALTER TABLE public.properties
  ADD COLUMN transfer_available BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN transfer_info TEXT CHECK (transfer_info IS NULL OR char_length(transfer_info) <= 300),
  ADD COLUMN public_transport_available BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN public_transport_info TEXT CHECK (public_transport_info IS NULL OR char_length(public_transport_info) <= 300);
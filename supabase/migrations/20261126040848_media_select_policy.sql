-- Storage uploads return the inserted row, which must also pass a SELECT policy.
-- Without it, uploads to property-media fail with "new row violates row-level security policy".
-- Public image URLs keep working through the public bucket; this only allows owners to see their own folder.
CREATE POLICY "Owners read media" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'property-media' AND EXISTS (SELECT 1 FROM public.properties p
    WHERE p.id::text = (storage.foldername(name))[1] AND p.owner_id = (SELECT auth.uid())));

-- Storage policies for logos bucket
-- Allow authenticated users to upload logos
CREATE POLICY "upload_logos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'logos');

-- Allow everyone to read logos (public bucket)
CREATE POLICY "read_logos" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'logos');

-- Allow authenticated users to update/delete their logos
CREATE POLICY "update_logos" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'logos');

CREATE POLICY "delete_logos" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'logos');

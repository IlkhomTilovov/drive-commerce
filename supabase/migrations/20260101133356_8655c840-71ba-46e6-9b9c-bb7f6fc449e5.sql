-- Create storage bucket for site logos
INSERT INTO storage.buckets (id, name, public) VALUES ('site-logos', 'site-logos', true);

-- Create policy for public access to site logos
CREATE POLICY "Anyone can view site logos"
ON storage.objects FOR SELECT
USING (bucket_id = 'site-logos');

-- Create policy for admin uploads
CREATE POLICY "Admins can upload site logos"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'site-logos' AND has_admin_role(auth.uid()));

-- Create policy for admin updates
CREATE POLICY "Admins can update site logos"
ON storage.objects FOR UPDATE
USING (bucket_id = 'site-logos' AND has_admin_role(auth.uid()));

-- Create policy for admin deletes
CREATE POLICY "Admins can delete site logos"
ON storage.objects FOR DELETE
USING (bucket_id = 'site-logos' AND has_admin_role(auth.uid()));
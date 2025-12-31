-- Add is_indexable column to brands table
ALTER TABLE public.brands ADD COLUMN IF NOT EXISTS is_indexable boolean NOT NULL DEFAULT true;

-- Create storage bucket for brand logos
INSERT INTO storage.buckets (id, name, public)
VALUES ('brand-logos', 'brand-logos', true)
ON CONFLICT (id) DO NOTHING;

-- Create storage policies for brand logos
CREATE POLICY "Anyone can view brand logos"
ON storage.objects FOR SELECT
USING (bucket_id = 'brand-logos');

CREATE POLICY "Admins can upload brand logos"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'brand-logos' AND has_admin_role(auth.uid()));

CREATE POLICY "Admins can update brand logos"
ON storage.objects FOR UPDATE
USING (bucket_id = 'brand-logos' AND has_admin_role(auth.uid()));

CREATE POLICY "Admins can delete brand logos"
ON storage.objects FOR DELETE
USING (bucket_id = 'brand-logos' AND has_admin_role(auth.uid()));
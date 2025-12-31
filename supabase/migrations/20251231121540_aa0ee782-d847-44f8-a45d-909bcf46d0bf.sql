-- Drop existing public SELECT policy
DROP POLICY IF EXISTS "Anyone can view active products" ON public.products;

-- Create new policy: Only admins can view full product data (including purchase_price)
CREATE POLICY "Only admins can view full products"
ON public.products
FOR SELECT
USING (has_admin_role(auth.uid()));

-- Create a secure view for public access (excludes purchase_price)
CREATE OR REPLACE VIEW public.products_public AS
SELECT 
  id,
  brand_id,
  category_id,
  name_uz,
  name_ru,
  name_en,
  slug,
  sku,
  selling_price,
  quantity,
  min_stock_level,
  images,
  description_uz,
  description_ru,
  description_en,
  seo_title_uz,
  seo_title_ru,
  seo_title_en,
  seo_description_uz,
  seo_description_ru,
  seo_description_en,
  is_active,
  created_at,
  updated_at
FROM public.products
WHERE is_active = true;

-- Grant access to the view for anonymous and authenticated users
GRANT SELECT ON public.products_public TO anon, authenticated;
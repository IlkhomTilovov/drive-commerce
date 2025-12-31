-- Fix security definer view issue by using security_invoker
DROP VIEW IF EXISTS public.products_public;

CREATE VIEW public.products_public
WITH (security_invoker = true)
AS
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

-- Grant access to the view
GRANT SELECT ON public.products_public TO anon, authenticated;

-- Create RLS policy for public view access on products table
CREATE POLICY "Public can view active products limited fields"
ON public.products
FOR SELECT
TO anon
USING (is_active = true);
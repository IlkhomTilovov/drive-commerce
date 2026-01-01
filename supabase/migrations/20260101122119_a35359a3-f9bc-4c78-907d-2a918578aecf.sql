-- Fix SECURITY DEFINER view issue by recreating with SECURITY INVOKER
DROP VIEW IF EXISTS public.products_public;

CREATE VIEW public.products_public 
WITH (security_invoker = true)
AS
SELECT 
  p.id,
  p.name_uz,
  p.name_ru,
  p.name_en,
  p.description_uz,
  p.description_ru,
  p.description_en,
  p.images,
  p.slug,
  p.sku,
  p.seo_title_uz,
  p.seo_title_ru,
  p.seo_title_en,
  p.seo_description_uz,
  p.seo_description_ru,
  p.seo_description_en,
  p.brand_id,
  p.category_id,
  p.selling_price,
  p.is_active,
  p.created_at,
  p.updated_at,
  (p.quantity > 0) AS in_stock
FROM public.products p
WHERE p.is_active = true;

-- Grant SELECT on view to public
GRANT SELECT ON public.products_public TO anon, authenticated;
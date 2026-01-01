-- 1. Drop duplicate/overlapping SELECT policies on products table
DROP POLICY IF EXISTS "Only admins can view full products" ON public.products;
DROP POLICY IF EXISTS "Only admins can view products table directly" ON public.products;

-- 2. Create single clean SELECT policy for products
CREATE POLICY "Admins can view products" 
ON public.products 
FOR SELECT 
USING (public.has_admin_role(auth.uid()));

-- 3. Recreate products_public view to ensure it only exposes safe fields
-- (no purchase_price, quantity, or min_stock_level)
DROP VIEW IF EXISTS public.products_public;

CREATE VIEW public.products_public AS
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

-- 4. Grant SELECT on view to public (anon and authenticated)
GRANT SELECT ON public.products_public TO anon, authenticated;
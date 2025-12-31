-- SECURITY DEFINER view ni SECURITY INVOKER ga o'zgartirish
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
  description_uz,
  description_ru,
  description_en,
  selling_price,
  images,
  slug,
  sku,
  seo_title_uz,
  seo_title_ru,
  seo_title_en,
  seo_description_uz,
  seo_description_ru,
  seo_description_en,
  is_active,
  created_at,
  updated_at,
  CASE 
    WHEN quantity > 0 THEN true 
    ELSE false 
  END as in_stock
FROM public.products
WHERE is_active = true;

-- View uchun SELECT ruxsati
GRANT SELECT ON public.products_public TO anon, authenticated;

-- Yangi RLS siyosati - faqat adminlar to'liq products jadvalini ko'rishi mumkin
CREATE POLICY "Only admins can view products table directly" 
ON public.products 
FOR SELECT 
USING (has_admin_role(auth.uid()));
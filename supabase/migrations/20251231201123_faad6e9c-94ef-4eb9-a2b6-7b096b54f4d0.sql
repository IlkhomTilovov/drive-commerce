-- 1. Eski ommaviy siyosatni o'chirish
DROP POLICY IF EXISTS "Public can view active products limited fields" ON public.products;

-- 2. Faqat sotish narxini ko'rsatadigan yangi ommaviy view yaratish
CREATE OR REPLACE VIEW public.products_public AS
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

-- 3. View uchun SELECT ruxsati
GRANT SELECT ON public.products_public TO anon, authenticated;
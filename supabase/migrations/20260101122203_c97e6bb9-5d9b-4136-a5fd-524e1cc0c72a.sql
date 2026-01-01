-- Drop the view completely and use a different approach
-- Instead of a view, we'll create a function that returns safe product data

DROP VIEW IF EXISTS public.products_public;

-- Create a security definer function to safely return public product data
-- This bypasses RLS but only returns safe, non-sensitive fields
CREATE OR REPLACE FUNCTION public.get_public_products()
RETURNS TABLE (
  id uuid,
  name_uz text,
  name_ru text,
  name_en text,
  description_uz text,
  description_ru text,
  description_en text,
  images text[],
  slug text,
  sku text,
  seo_title_uz text,
  seo_title_ru text,
  seo_title_en text,
  seo_description_uz text,
  seo_description_ru text,
  seo_description_en text,
  brand_id uuid,
  category_id uuid,
  selling_price numeric,
  is_active boolean,
  created_at timestamptz,
  updated_at timestamptz,
  in_stock boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;

-- Grant execute permission to public
GRANT EXECUTE ON FUNCTION public.get_public_products() TO anon, authenticated;
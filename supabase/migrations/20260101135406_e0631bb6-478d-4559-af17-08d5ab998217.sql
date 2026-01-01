-- Remove the public read policy from products table
-- The get_public_products() function already safely exposes only public fields
DROP POLICY IF EXISTS "Anyone can view active products" ON public.products;
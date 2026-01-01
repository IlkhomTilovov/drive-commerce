-- Ensure orders table has proper SELECT policy for admins only
-- First drop if exists to avoid conflicts
DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;

-- Create SELECT policy for orders - only admins can view
CREATE POLICY "Admins can view all orders" 
ON public.orders 
FOR SELECT 
TO authenticated
USING (has_admin_role(auth.uid()));

-- Fix products table - add public SELECT policy for active products
-- Keep admin policy for full access, add public policy for customers
DROP POLICY IF EXISTS "Anyone can view active products" ON public.products;

CREATE POLICY "Anyone can view active products" 
ON public.products 
FOR SELECT 
USING (is_active = true);
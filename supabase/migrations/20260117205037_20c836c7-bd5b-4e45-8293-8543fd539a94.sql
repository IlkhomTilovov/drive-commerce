-- Fix security: Add SELECT policies to orders and order_items tables
-- These tables contain sensitive customer data and should only be readable by admins

-- 1. Add SELECT policy for orders table (admins only)
DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;
CREATE POLICY "Admins can view all orders"
ON public.orders
FOR SELECT
TO authenticated
USING (has_admin_role(auth.uid()));

-- 2. Add SELECT policy for order_items table (admins only)  
DROP POLICY IF EXISTS "Admins can view order items" ON public.order_items;
CREATE POLICY "Admins can view order items"
ON public.order_items
FOR SELECT
TO authenticated
USING (has_admin_role(auth.uid()));
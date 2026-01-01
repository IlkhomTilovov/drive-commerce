-- Drop existing restrictive policies and recreate as permissive
DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;
DROP POLICY IF EXISTS "Admins can view order items" ON public.order_items;

-- Create proper PERMISSIVE SELECT policies for orders
CREATE POLICY "Admins can view all orders" 
ON public.orders 
FOR SELECT 
TO authenticated
USING (has_admin_role(auth.uid()));

-- Create proper PERMISSIVE SELECT policy for order_items
CREATE POLICY "Admins can view order items" 
ON public.order_items 
FOR SELECT 
TO authenticated
USING (has_admin_role(auth.uid()));
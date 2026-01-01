-- Drop existing restrictive SELECT policy and replace with permissive one
DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;

-- Create a PERMISSIVE policy so admins CAN view orders
-- Non-admins will have no policy allowing them to SELECT, so they cannot view orders
CREATE POLICY "Admins can view all orders" 
ON public.orders 
FOR SELECT 
TO authenticated
USING (has_admin_role(auth.uid()));

-- Also ensure order_items follows the same pattern
DROP POLICY IF EXISTS "Admins can view order items" ON public.order_items;

CREATE POLICY "Admins can view order items" 
ON public.order_items 
FOR SELECT 
TO authenticated
USING (has_admin_role(auth.uid()));
-- Replace permissive INSERT policies that use WITH CHECK (true)
-- This keeps guest checkout possible but adds minimal validation to avoid overly-permissive policies.

-- Orders
DROP POLICY IF EXISTS "Anyone can create orders" ON public.orders;
CREATE POLICY "Anyone can create orders"
ON public.orders
FOR INSERT
TO public
WITH CHECK (
  customer_name IS NOT NULL
  AND length(btrim(customer_name)) > 0
  AND phone IS NOT NULL
  AND length(btrim(phone)) >= 9
  AND total_amount IS NOT NULL
  AND total_amount >= 0
);

-- Order items
DROP POLICY IF EXISTS "Anyone can create order items" ON public.order_items;
CREATE POLICY "Anyone can create order items"
ON public.order_items
FOR INSERT
TO public
WITH CHECK (
  order_id IS NOT NULL
  AND product_id IS NOT NULL
  AND quantity IS NOT NULL
  AND quantity > 0
  AND price IS NOT NULL
  AND price >= 0
  AND subtotal IS NOT NULL
  AND subtotal >= 0
);
-- orders jadvalidagi SELECT polisasini to'g'rilash
-- Eski restrictive polisani o'chirish
DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;

-- Yangi PERMISSIVE polisa yaratish - faqat adminlar ko'ra oladi
CREATE POLICY "Admins can view all orders" 
ON public.orders 
FOR SELECT 
TO authenticated
USING (has_admin_role(auth.uid()));

-- Boshqa polisalarni ham tekshirib, to'g'rilash
DROP POLICY IF EXISTS "Admins can update orders" ON public.orders;
CREATE POLICY "Admins can update orders" 
ON public.orders 
FOR UPDATE 
TO authenticated
USING (has_admin_role(auth.uid()));

DROP POLICY IF EXISTS "Admins can delete orders" ON public.orders;
CREATE POLICY "Admins can delete orders" 
ON public.orders 
FOR DELETE 
TO authenticated
USING (has_admin_role(auth.uid()));
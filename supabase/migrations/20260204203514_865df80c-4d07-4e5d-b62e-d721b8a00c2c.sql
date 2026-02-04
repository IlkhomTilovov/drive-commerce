-- nasiya_payments jadvalini xavfsiz qilish

-- Eski polisalarni o'chirish
DROP POLICY IF EXISTS "Admins can manage payments" ON public.nasiya_payments;
DROP POLICY IF EXISTS "Customers can create payments" ON public.nasiya_payments;
DROP POLICY IF EXISTS "Customers can view own payments" ON public.nasiya_payments;

-- 1. Adminlar uchun to'liq boshqaruv (PERMISSIVE)
CREATE POLICY "Admins can manage payments" 
ON public.nasiya_payments 
FOR ALL 
TO authenticated
USING (has_admin_role(auth.uid()))
WITH CHECK (has_admin_role(auth.uid()));

-- 2. Mijozlar faqat O'Z to'lovlarini ko'ra oladi (PERMISSIVE)
CREATE POLICY "Customers can view own payments" 
ON public.nasiya_payments 
FOR SELECT 
TO authenticated
USING (
  customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  )
);

-- ESLATMA: "Customers can create payments" polisasi O'CHIRILDI
-- To'lovlarni faqat adminlar yaratishi mumkin - bu firibgarlikni oldini oladi
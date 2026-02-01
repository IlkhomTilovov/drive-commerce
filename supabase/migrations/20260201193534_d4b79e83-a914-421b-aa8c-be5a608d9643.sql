-- Orders jadvalida faqat adminlar SELECT qila olsin
-- Avval mavjud SELECT siyosatlarini tekshirib, yangilaymiz

-- Agar anonim SELECT siyosati mavjud bo'lsa, o'chiramiz
DROP POLICY IF EXISTS "Anyone can view orders" ON public.orders;
DROP POLICY IF EXISTS "Public can view orders" ON public.orders;

-- "Admins can view all orders" siyosati allaqachon mavjud bo'lishi kerak
-- Agar yo'q bo'lsa, yaratamiz
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'orders' 
    AND policyname = 'Admins can view all orders'
  ) THEN
    EXECUTE 'CREATE POLICY "Admins can view all orders" ON public.orders FOR SELECT USING (has_admin_role(auth.uid()))';
  END IF;
END $$;

-- Order_items jadvalida ham xuddi shunday
DROP POLICY IF EXISTS "Anyone can view order items" ON public.order_items;
DROP POLICY IF EXISTS "Public can view order items" ON public.order_items;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'order_items' 
    AND policyname = 'Admins can view order items'
  ) THEN
    EXECUTE 'CREATE POLICY "Admins can view order items" ON public.order_items FOR SELECT USING (has_admin_role(auth.uid()))';
  END IF;
END $$;
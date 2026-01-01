-- Fix: Products should be viewable by anyone (customers need to see products to buy them)
CREATE POLICY "Anyone can view active products" 
ON public.products 
FOR SELECT 
USING (is_active = true);
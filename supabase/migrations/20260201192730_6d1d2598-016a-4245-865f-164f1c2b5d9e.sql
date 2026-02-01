-- Fix 1: Remove public SELECT from orders table - restrict to admins only
-- The orders table already has the "Admins can view all orders" policy
-- We just need to ensure there's no public read policy (checking current state shows it's admin-only for SELECT)

-- Fix 2: order_items table - currently allows anyone to SELECT
-- Drop the overly permissive policy if it exists and ensure admin-only SELECT
DROP POLICY IF EXISTS "Anyone can view order items" ON public.order_items;

-- The "Admins can view order items" policy already exists, so we're good for SELECT

-- Fix 3: Expenses - change DELETE policy from has_admin_role to is_super_admin
DROP POLICY IF EXISTS "Admins can delete expenses" ON public.expenses;

CREATE POLICY "SuperAdmins can delete expenses" 
ON public.expenses 
FOR DELETE 
USING (is_super_admin(auth.uid()));

-- Fix 4: Telegram settings - restrict to super_admin only for better security
DROP POLICY IF EXISTS "Admins can view telegram settings" ON public.telegram_settings;
DROP POLICY IF EXISTS "Admins can update telegram settings" ON public.telegram_settings;
DROP POLICY IF EXISTS "Admins can insert telegram settings" ON public.telegram_settings;

CREATE POLICY "SuperAdmins can view telegram settings" 
ON public.telegram_settings 
FOR SELECT 
USING (is_super_admin(auth.uid()));

CREATE POLICY "SuperAdmins can update telegram settings" 
ON public.telegram_settings 
FOR UPDATE 
USING (is_super_admin(auth.uid()));

CREATE POLICY "SuperAdmins can insert telegram settings" 
ON public.telegram_settings 
FOR INSERT 
WITH CHECK (is_super_admin(auth.uid()));
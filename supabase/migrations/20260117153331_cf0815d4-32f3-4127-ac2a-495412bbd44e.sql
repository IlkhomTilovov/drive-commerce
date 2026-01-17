-- Add email column for duplicate detection during registration
-- (email already added in previous migration attempt, but we'll use IF NOT EXISTS)
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS email text;

-- Ensure sms_verified has a proper default
UPDATE public.customers SET sms_verified = false WHERE sms_verified IS NULL;

-- Allow customers to insert their own profile on registration (status pending)
-- First drop if exists, then recreate
DROP POLICY IF EXISTS "Customers can register themselves" ON public.customers;
CREATE POLICY "Customers can register themselves"
ON public.customers
FOR INSERT
WITH CHECK (
  auth.uid() = user_id 
  AND status = 'pending'
);
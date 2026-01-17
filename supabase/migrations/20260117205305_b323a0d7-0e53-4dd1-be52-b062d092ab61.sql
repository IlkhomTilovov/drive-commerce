-- 1. FIX: Update status check constraint to allow all status values including 'pending'
ALTER TABLE public.customers DROP CONSTRAINT IF EXISTS customers_status_check;
ALTER TABLE public.customers ADD CONSTRAINT customers_status_check 
  CHECK (status IN ('pending', 'active', 'blocked', 'rejected', 'inactive'));

-- 2. Add role column with default 'customer' for safety
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'customer';

-- 3. Create unique index on user_id for faster lookups
CREATE UNIQUE INDEX IF NOT EXISTS customers_user_id_unique ON public.customers(user_id) WHERE user_id IS NOT NULL;

-- 4. Fix UPDATE policy to include WITH CHECK clause (security fix)
DROP POLICY IF EXISTS "Customers can update own profile" ON public.customers;
CREATE POLICY "Customers can update own profile"
ON public.customers
FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- 5. Make audit trigger safe - recreate to ensure it doesn't block inserts
CREATE OR REPLACE FUNCTION public.log_customer_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  changed_cols text[];
BEGIN
  BEGIN
    IF TG_OP = 'UPDATE' THEN
      SELECT array_agg(key) INTO changed_cols
      FROM jsonb_each_text(to_jsonb(NEW)) AS n(key, value)
      WHERE to_jsonb(OLD) ->> key IS DISTINCT FROM value;
      
      INSERT INTO public.customer_audit_log (customer_id, action, old_data, new_data, changed_fields, performed_by)
      VALUES (NEW.id, 'UPDATE', to_jsonb(OLD), to_jsonb(NEW), changed_cols, auth.uid());
    ELSIF TG_OP = 'INSERT' THEN
      INSERT INTO public.customer_audit_log (customer_id, action, new_data, performed_by)
      VALUES (NEW.id, 'INSERT', to_jsonb(NEW), auth.uid());
    END IF;
  EXCEPTION WHEN OTHERS THEN
    -- Audit failure should NOT block the main operation
    RAISE WARNING 'Audit log failed: %', SQLERRM;
  END;
  
  RETURN NEW;
END;
$function$;
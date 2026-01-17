-- Add new columns to customers table for credit management system

-- Personal/Identity fields
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS date_of_birth date;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS passport_issue_date date;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS passport_issuing_authority text;

-- Financial configuration
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS credit_limit numeric DEFAULT 0;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS max_credit_duration_months integer DEFAULT 12;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS initial_payment_percentage numeric DEFAULT 20;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS risk_level text DEFAULT 'medium';

-- Contact information
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS secondary_phone text;

-- Employment and income
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS workplace text;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS position text;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS monthly_income numeric;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS housing_type text;

-- Guarantor information
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS guarantor_full_name text;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS guarantor_phone text;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS guarantor_address text;

-- Verification and audit
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS sms_verified boolean DEFAULT false;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS updated_by uuid;

-- Add unique constraint for phone number to prevent duplicates
ALTER TABLE public.customers DROP CONSTRAINT IF EXISTS customers_phone_unique;
ALTER TABLE public.customers ADD CONSTRAINT customers_phone_unique UNIQUE (phone);

-- Create customer audit log table
CREATE TABLE IF NOT EXISTS public.customer_audit_log (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  action text NOT NULL,
  old_data jsonb,
  new_data jsonb,
  changed_fields text[],
  performed_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on customer_audit_log
ALTER TABLE public.customer_audit_log ENABLE ROW LEVEL SECURITY;

-- RLS policies for customer_audit_log
CREATE POLICY "Admins can view customer audit log"
ON public.customer_audit_log
FOR SELECT
USING (has_admin_role(auth.uid()));

CREATE POLICY "Admins can insert customer audit log"
ON public.customer_audit_log
FOR INSERT
WITH CHECK (has_admin_role(auth.uid()));

-- Create trigger function to log customer changes
CREATE OR REPLACE FUNCTION public.log_customer_changes()
RETURNS TRIGGER AS $$
DECLARE
  changed_cols text[];
BEGIN
  IF TG_OP = 'UPDATE' THEN
    -- Build array of changed columns
    SELECT array_agg(key) INTO changed_cols
    FROM jsonb_each_text(to_jsonb(NEW)) AS n(key, value)
    WHERE to_jsonb(OLD) ->> key IS DISTINCT FROM value;
    
    INSERT INTO public.customer_audit_log (customer_id, action, old_data, new_data, changed_fields, performed_by)
    VALUES (NEW.id, 'UPDATE', to_jsonb(OLD), to_jsonb(NEW), changed_cols, auth.uid());
  ELSIF TG_OP = 'INSERT' THEN
    INSERT INTO public.customer_audit_log (customer_id, action, new_data, performed_by)
    VALUES (NEW.id, 'INSERT', to_jsonb(NEW), auth.uid());
  END IF;
  
  -- Update updated_at timestamp
  NEW.updated_at = now();
  NEW.updated_by = auth.uid();
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for customer changes
DROP TRIGGER IF EXISTS customer_audit_trigger ON public.customers;
CREATE TRIGGER customer_audit_trigger
BEFORE INSERT OR UPDATE ON public.customers
FOR EACH ROW
EXECUTE FUNCTION public.log_customer_changes();
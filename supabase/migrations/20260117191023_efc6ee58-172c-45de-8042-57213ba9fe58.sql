
-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS log_customer_changes_trigger ON public.customers;

-- Recreate function that handles both INSERT and UPDATE properly
CREATE OR REPLACE FUNCTION public.log_customer_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
  
  RETURN NEW;
END;
$function$;

-- Create trigger that runs AFTER INSERT or UPDATE (not BEFORE)
CREATE TRIGGER log_customer_changes_trigger
AFTER INSERT OR UPDATE ON public.customers
FOR EACH ROW
EXECUTE FUNCTION public.log_customer_changes();

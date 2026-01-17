-- Remove legacy BEFORE trigger causing FK errors
DROP TRIGGER IF EXISTS customer_audit_trigger ON public.customers;

-- Ensure the audit trigger is AFTER (safe)
DROP TRIGGER IF EXISTS log_customer_changes_trigger ON public.customers;
CREATE TRIGGER log_customer_changes_trigger
AFTER INSERT OR UPDATE ON public.customers
FOR EACH ROW
EXECUTE FUNCTION public.log_customer_changes();
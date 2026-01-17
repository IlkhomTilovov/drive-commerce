-- Fix security warnings: update functions with proper search_path

-- Fix generate_contract_number function
CREATE OR REPLACE FUNCTION generate_contract_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    new_number TEXT;
    current_year TEXT;
    seq_num INTEGER;
BEGIN
    current_year := to_char(CURRENT_DATE, 'YYYY');
    SELECT COALESCE(MAX(CAST(SUBSTRING(contract_number FROM 5 FOR 6) AS INTEGER)), 0) + 1
    INTO seq_num
    FROM public.nasiya_contracts
    WHERE contract_number LIKE current_year || '-%';
    
    new_number := current_year || '-' || LPAD(seq_num::TEXT, 6, '0');
    RETURN new_number;
END;
$$;

-- Drop the overly permissive audit log policy and create a more restrictive one
DROP POLICY IF EXISTS "System can insert audit log" ON public.nasiya_audit_log;

CREATE POLICY "Authenticated users can insert audit log" ON public.nasiya_audit_log
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
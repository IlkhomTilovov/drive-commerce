-- Drop and recreate the generate_contract_number function with better uniqueness
CREATE OR REPLACE FUNCTION public.generate_contract_number()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    new_number TEXT;
    current_year TEXT;
    seq_num INTEGER;
    random_suffix TEXT;
BEGIN
    current_year := to_char(CURRENT_DATE, 'YYYY');
    
    -- Get the max sequence number for current year
    SELECT COALESCE(MAX(CAST(SUBSTRING(contract_number FROM 6 FOR 6) AS INTEGER)), 0) + 1
    INTO seq_num
    FROM public.nasiya_contracts
    WHERE contract_number LIKE current_year || '-%';
    
    -- Add a random 3-character suffix to prevent collisions
    random_suffix := LPAD(floor(random() * 1000)::text, 3, '0');
    
    new_number := current_year || '-' || LPAD(seq_num::TEXT, 6, '0');
    
    -- Check if this number already exists, if so, append random suffix
    IF EXISTS (SELECT 1 FROM public.nasiya_contracts WHERE contract_number = new_number) THEN
        new_number := current_year || '-' || LPAD(seq_num::TEXT, 6, '0') || '-' || random_suffix;
    END IF;
    
    RETURN new_number;
END;
$$;
-- Fix the trigger to calculate total_amount from quantity * purchase_price
-- since total_amount is a GENERATED ALWAYS column and not available in BEFORE trigger
CREATE OR REPLACE FUNCTION public.update_stock_movement_payment_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_total_amount numeric;
BEGIN
  -- Calculate total_amount manually since it's a GENERATED column (not available in BEFORE trigger)
  v_total_amount := COALESCE(NEW.quantity::numeric * COALESCE(NEW.purchase_price, 0), 0);
  
  -- Calculate remaining debt using calculated total
  NEW.remaining_debt := v_total_amount - COALESCE(NEW.paid_amount, 0);
  
  -- Validate: paid_amount cannot exceed total_amount
  IF COALESCE(NEW.paid_amount, 0) > v_total_amount THEN
    RAISE EXCEPTION 'To''langan summa jami summadan oshib ketdi';
  END IF;
  
  -- Validate: paid_amount cannot be negative
  IF COALESCE(NEW.paid_amount, 0) < 0 THEN
    RAISE EXCEPTION 'To''langan summa manfiy bo''lishi mumkin emas';
  END IF;
  
  -- Set payment status based on remaining debt
  IF NEW.remaining_debt <= 0 THEN
    NEW.payment_status := 'paid';
    NEW.remaining_debt := 0;
  ELSE
    NEW.payment_status := 'debt';
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Also fix the calculate_stock_payment_status function
CREATE OR REPLACE FUNCTION public.calculate_stock_payment_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_total_amount numeric;
BEGIN
  -- Calculate total_amount manually since it's a GENERATED column
  v_total_amount := COALESCE(NEW.quantity::numeric * COALESCE(NEW.purchase_price, 0), 0);
  
  -- Calculate remaining debt
  NEW.remaining_debt := v_total_amount - COALESCE(NEW.paid_amount, 0);
  
  -- Prevent overpayment
  IF NEW.remaining_debt < 0 THEN
    RAISE EXCEPTION 'To''langan summa jami summadan oshib ketdi';
  END IF;
  
  -- Set payment status based on remaining debt
  IF NEW.remaining_debt = 0 AND v_total_amount > 0 THEN
    NEW.payment_status := 'paid';
  ELSIF NEW.remaining_debt > 0 THEN
    NEW.payment_status := 'partial';
  ELSE
    NEW.payment_status := 'pending';
  END IF;
  
  RETURN NEW;
END;
$function$;
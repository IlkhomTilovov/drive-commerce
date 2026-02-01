-- Create trigger to auto-calculate remaining_debt and payment_status
CREATE OR REPLACE FUNCTION public.calculate_stock_payment_status()
RETURNS TRIGGER AS $$
BEGIN
  -- Calculate remaining debt
  NEW.remaining_debt := COALESCE(NEW.total_amount, 0) - COALESCE(NEW.paid_amount, 0);
  
  -- Prevent overpayment
  IF NEW.remaining_debt < 0 THEN
    RAISE EXCEPTION 'To''langan summa jami summadan oshib ketdi';
  END IF;
  
  -- Set payment status based on remaining debt
  IF NEW.remaining_debt = 0 AND COALESCE(NEW.total_amount, 0) > 0 THEN
    NEW.payment_status := 'paid';
  ELSIF NEW.remaining_debt > 0 THEN
    NEW.payment_status := 'partial';
  ELSE
    NEW.payment_status := 'pending';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS trigger_calculate_stock_payment ON public.stock_movements;

-- Create trigger for INSERT and UPDATE
CREATE TRIGGER trigger_calculate_stock_payment
  BEFORE INSERT OR UPDATE ON public.stock_movements
  FOR EACH ROW
  EXECUTE FUNCTION public.calculate_stock_payment_status();
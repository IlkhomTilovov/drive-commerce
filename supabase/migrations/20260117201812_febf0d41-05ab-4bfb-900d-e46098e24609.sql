-- Add cancellation fields to nasiya_contracts
ALTER TABLE public.nasiya_contracts 
ADD COLUMN IF NOT EXISTS cancellation_reason text,
ADD COLUMN IF NOT EXISTS cancelled_by uuid,
ADD COLUMN IF NOT EXISTS cancelled_at timestamptz,
ADD COLUMN IF NOT EXISTS refundable_amount numeric DEFAULT 0;

-- Create a function to cancel contract with full rollback
CREATE OR REPLACE FUNCTION public.cancel_nasiya_contract(
  p_contract_id uuid,
  p_cancellation_reason text,
  p_cancelled_by uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_contract nasiya_contracts%ROWTYPE;
  v_customer customers%ROWTYPE;
  v_order orders%ROWTYPE;
  v_total_paid numeric := 0;
  v_order_item record;
  v_result jsonb;
BEGIN
  -- Get contract
  SELECT * INTO v_contract FROM nasiya_contracts WHERE id = p_contract_id;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Shartnoma topilmadi');
  END IF;
  
  -- Check if already cancelled
  IF v_contract.status = 'cancelled' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Shartnoma allaqachon bekor qilingan');
  END IF;
  
  -- Check if already closed
  IF v_contract.status = 'closed' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Yopilgan shartnomani bekor qilib bo''lmaydi');
  END IF;
  
  -- Get customer
  SELECT * INTO v_customer FROM customers WHERE id = v_contract.customer_id;
  
  -- Calculate total paid for this contract (confirmed payments only)
  SELECT COALESCE(SUM(amount), 0) INTO v_total_paid
  FROM nasiya_payments 
  WHERE contract_id = p_contract_id AND status = 'confirmed';
  
  -- A) FINANCIAL ROLLBACK: Mark payments as cancelled (keep records)
  UPDATE nasiya_payments
  SET status = 'cancelled', notes = COALESCE(notes, '') || ' [Shartnoma bekor qilindi: ' || p_cancellation_reason || ']'
  WHERE contract_id = p_contract_id AND status IN ('confirmed', 'pending');
  
  -- Mark payment schedule as cancelled
  UPDATE payment_schedule
  SET status = 'cancelled'
  WHERE contract_id = p_contract_id;
  
  -- B) INVENTORY ROLLBACK: Restore product quantities if order exists
  IF v_contract.order_id IS NOT NULL THEN
    -- Get order
    SELECT * INTO v_order FROM orders WHERE id = v_contract.order_id;
    
    -- Restore inventory for each order item
    FOR v_order_item IN 
      SELECT oi.product_id, oi.quantity 
      FROM order_items oi 
      WHERE oi.order_id = v_contract.order_id
    LOOP
      -- Add quantity back to products
      UPDATE products
      SET quantity = quantity + v_order_item.quantity, updated_at = now()
      WHERE id = v_order_item.product_id;
      
      -- Log stock movement
      INSERT INTO stock_movements (
        product_id, movement_type, quantity, reason_in, 
        comment, created_by
      ) VALUES (
        v_order_item.product_id, 'in', v_order_item.quantity, 'returned_product',
        'Shartnoma bekor qilindi: ' || v_contract.contract_number || ' - ' || p_cancellation_reason,
        p_cancelled_by
      );
    END LOOP;
    
    -- Mark order as cancelled
    UPDATE orders
    SET status = 'cancelled', updated_at = now()
    WHERE id = v_contract.order_id;
  END IF;
  
  -- C) CUSTOMER BALANCE ROLLBACK
  UPDATE customers
  SET 
    total_debt = GREATEST(0, total_debt - v_contract.total_amount + v_contract.initial_payment),
    remaining_debt = GREATEST(0, remaining_debt - v_contract.remaining_amount),
    total_paid = GREATEST(0, total_paid - v_total_paid - v_contract.initial_payment),
    updated_at = now()
  WHERE id = v_contract.customer_id;
  
  -- D) UPDATE CONTRACT STATUS
  UPDATE nasiya_contracts
  SET 
    status = 'cancelled',
    cancellation_reason = p_cancellation_reason,
    cancelled_by = p_cancelled_by,
    cancelled_at = now(),
    refundable_amount = CASE 
      WHEN v_total_paid + v_contract.initial_payment > 0 
      THEN v_total_paid + v_contract.initial_payment 
      ELSE 0 
    END,
    remaining_amount = 0,
    updated_at = now()
  WHERE id = p_contract_id;
  
  -- Log to nasiya audit
  INSERT INTO nasiya_audit_log (
    entity_type, entity_id, action, old_data, new_data, performed_by
  ) VALUES (
    'contract', p_contract_id, 'CANCEL',
    jsonb_build_object(
      'status', v_contract.status,
      'remaining_amount', v_contract.remaining_amount,
      'total_paid', v_total_paid
    ),
    jsonb_build_object(
      'status', 'cancelled',
      'cancellation_reason', p_cancellation_reason,
      'refundable_amount', v_total_paid + v_contract.initial_payment
    ),
    p_cancelled_by
  );
  
  RETURN jsonb_build_object(
    'success', true, 
    'message', 'Shartnoma muvaffaqiyatli bekor qilindi',
    'refundable_amount', v_total_paid + v_contract.initial_payment,
    'inventory_restored', v_contract.order_id IS NOT NULL
  );
END;
$function$;
-- Add purchase_price column to order_items table
ALTER TABLE public.order_items 
ADD COLUMN purchase_price numeric NOT NULL DEFAULT 0;

-- Add comment for documentation
COMMENT ON COLUMN public.order_items.purchase_price IS 'Purchase price at time of order - only visible to admins';

-- Create a function to get order items with profit (admin only)
CREATE OR REPLACE FUNCTION public.get_order_items_with_profit(p_order_id uuid)
RETURNS TABLE (
  id uuid,
  order_id uuid,
  product_id uuid,
  product_name text,
  product_sku text,
  quantity integer,
  purchase_price numeric,
  price numeric,
  subtotal numeric,
  profit numeric,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    oi.id,
    oi.order_id,
    oi.product_id,
    oi.product_name,
    oi.product_sku,
    oi.quantity,
    CASE WHEN has_admin_role(auth.uid()) THEN oi.purchase_price ELSE 0 END as purchase_price,
    oi.price,
    oi.subtotal,
    CASE WHEN has_admin_role(auth.uid()) THEN (oi.price - oi.purchase_price) * oi.quantity ELSE 0 END as profit,
    oi.created_at
  FROM order_items oi
  WHERE oi.order_id = p_order_id;
$$;
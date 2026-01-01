-- Add stock_in_reason enum
CREATE TYPE public.stock_in_reason AS ENUM ('supplier_purchase', 'returned_product', 'warehouse_refill', 'inventory_adjustment', 'other');

-- Add document_number and reason_in to stock_movements
ALTER TABLE public.stock_movements 
ADD COLUMN document_number text,
ADD COLUMN reason_in public.stock_in_reason,
ADD COLUMN stock_date timestamp with time zone DEFAULT now(),
ADD COLUMN total_amount numeric GENERATED ALWAYS AS (quantity * COALESCE(purchase_price, 0)) STORED;
-- Add selling_price column for stock OUT movements
ALTER TABLE public.stock_movements 
ADD COLUMN IF NOT EXISTS selling_price numeric DEFAULT 0;

-- Add comment explaining the column
COMMENT ON COLUMN public.stock_movements.selling_price IS 'Unit selling price for stock OUT movements';
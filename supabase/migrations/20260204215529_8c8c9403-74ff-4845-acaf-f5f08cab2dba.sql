-- Add supplier_debt to expense_type enum
ALTER TYPE expense_type ADD VALUE IF NOT EXISTS 'supplier_debt';
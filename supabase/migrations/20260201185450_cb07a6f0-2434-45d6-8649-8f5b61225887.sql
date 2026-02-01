-- Add new expense types to the enum
ALTER TYPE expense_type ADD VALUE IF NOT EXISTS 'tax';
ALTER TYPE expense_type ADD VALUE IF NOT EXISTS 'delivery';
ALTER TYPE expense_type ADD VALUE IF NOT EXISTS 'office_expenses';
-- Create expense_type enum
CREATE TYPE public.expense_type AS ENUM ('rent', 'salary', 'transport', 'advertising', 'utilities', 'other');

-- Create payment_method_type enum
CREATE TYPE public.payment_method_type AS ENUM ('cash', 'card', 'bank');

-- Create expense_status enum
CREATE TYPE public.expense_status AS ENUM ('pending', 'confirmed');

-- Create expenses table
CREATE TABLE public.expenses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  expense_type expense_type NOT NULL,
  amount NUMERIC NOT NULL CHECK (amount > 0),
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  description TEXT NOT NULL,
  payment_method payment_method_type NOT NULL DEFAULT 'cash',
  status expense_status NOT NULL DEFAULT 'pending',
  created_by UUID REFERENCES auth.users(id),
  confirmed_by UUID REFERENCES auth.users(id),
  confirmed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for expenses
CREATE POLICY "Admins can view expenses"
ON public.expenses
FOR SELECT
USING (has_admin_role(auth.uid()));

CREATE POLICY "Admins can insert expenses"
ON public.expenses
FOR INSERT
WITH CHECK (has_admin_role(auth.uid()));

CREATE POLICY "Admins can update expenses"
ON public.expenses
FOR UPDATE
USING (has_admin_role(auth.uid()));

CREATE POLICY "Admins can delete expenses"
ON public.expenses
FOR DELETE
USING (has_admin_role(auth.uid()));

-- Create trigger for updated_at
CREATE TRIGGER update_expenses_updated_at
BEFORE UPDATE ON public.expenses
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

-- Add index for common queries
CREATE INDEX idx_expenses_expense_date ON public.expenses(expense_date);
CREATE INDEX idx_expenses_status ON public.expenses(status);
CREATE INDEX idx_expenses_created_by ON public.expenses(created_by);
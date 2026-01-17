-- =============================================
-- NASIYA (CREDIT/INSTALLMENT) MANAGEMENT SYSTEM
-- =============================================

-- 1. CUSTOMERS TABLE (for nasiya customers with auth)
CREATE TABLE public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    passport_number TEXT,
    passport_series TEXT,
    address TEXT,
    city TEXT,
    total_debt NUMERIC NOT NULL DEFAULT 0,
    total_paid NUMERIC NOT NULL DEFAULT 0,
    remaining_debt NUMERIC NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'blocked')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. NASIYA CONTRACTS TABLE
CREATE TABLE public.nasiya_contracts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contract_number TEXT NOT NULL UNIQUE,
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
    order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
    total_amount NUMERIC NOT NULL,
    initial_payment NUMERIC NOT NULL DEFAULT 0,
    remaining_amount NUMERIC NOT NULL,
    monthly_payment NUMERIC NOT NULL,
    duration_months INTEGER NOT NULL DEFAULT 1,
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed', 'overdue')),
    notes TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. PAYMENT SCHEDULE TABLE
CREATE TABLE public.payment_schedule (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contract_id UUID NOT NULL REFERENCES public.nasiya_contracts(id) ON DELETE CASCADE,
    due_date DATE NOT NULL,
    amount NUMERIC NOT NULL,
    paid_amount NUMERIC NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'partial', 'overdue')),
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. NASIYA PAYMENTS TABLE
CREATE TABLE public.nasiya_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
    contract_id UUID NOT NULL REFERENCES public.nasiya_contracts(id) ON DELETE RESTRICT,
    amount NUMERIC NOT NULL,
    payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'bank_transfer', 'card')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rejected')),
    notes TEXT,
    confirmed_by UUID REFERENCES auth.users(id),
    confirmed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. PRODUCT RETURNS TABLE
CREATE TABLE public.product_returns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
    order_item_id UUID NOT NULL REFERENCES public.order_items(id) ON DELETE RESTRICT,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL DEFAULT 1,
    return_amount NUMERIC NOT NULL,
    reason TEXT NOT NULL CHECK (reason IN ('defect', 'wrong_product', 'incomplete', 'customer_request', 'other')),
    reason_details TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    processed_by UUID REFERENCES auth.users(id),
    processed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. NASIYA AUDIT LOG
CREATE TABLE public.nasiya_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type TEXT NOT NULL,
    entity_id UUID NOT NULL,
    action TEXT NOT NULL,
    old_data JSONB,
    new_data JSONB,
    performed_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add payment_method and customer_id to orders table
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'cash';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES public.customers(id);

-- =============================================
-- ENABLE RLS
-- =============================================
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nasiya_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nasiya_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nasiya_audit_log ENABLE ROW LEVEL SECURITY;

-- =============================================
-- RLS POLICIES FOR CUSTOMERS
-- =============================================
CREATE POLICY "Admins can manage customers" ON public.customers
    FOR ALL USING (has_admin_role(auth.uid()))
    WITH CHECK (has_admin_role(auth.uid()));

CREATE POLICY "Customers can view own profile" ON public.customers
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Customers can update own profile" ON public.customers
    FOR UPDATE USING (user_id = auth.uid());

-- =============================================
-- RLS POLICIES FOR NASIYA CONTRACTS
-- =============================================
CREATE POLICY "Admins can manage contracts" ON public.nasiya_contracts
    FOR ALL USING (has_admin_role(auth.uid()))
    WITH CHECK (has_admin_role(auth.uid()));

CREATE POLICY "Customers can view own contracts" ON public.nasiya_contracts
    FOR SELECT USING (
        customer_id IN (
            SELECT id FROM public.customers WHERE user_id = auth.uid()
        )
    );

-- =============================================
-- RLS POLICIES FOR PAYMENT SCHEDULE
-- =============================================
CREATE POLICY "Admins can manage payment schedule" ON public.payment_schedule
    FOR ALL USING (has_admin_role(auth.uid()))
    WITH CHECK (has_admin_role(auth.uid()));

CREATE POLICY "Customers can view own payment schedule" ON public.payment_schedule
    FOR SELECT USING (
        contract_id IN (
            SELECT nc.id FROM public.nasiya_contracts nc
            JOIN public.customers c ON nc.customer_id = c.id
            WHERE c.user_id = auth.uid()
        )
    );

-- =============================================
-- RLS POLICIES FOR NASIYA PAYMENTS
-- =============================================
CREATE POLICY "Admins can manage payments" ON public.nasiya_payments
    FOR ALL USING (has_admin_role(auth.uid()))
    WITH CHECK (has_admin_role(auth.uid()));

CREATE POLICY "Customers can view own payments" ON public.nasiya_payments
    FOR SELECT USING (
        customer_id IN (
            SELECT id FROM public.customers WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Customers can create payments" ON public.nasiya_payments
    FOR INSERT WITH CHECK (
        customer_id IN (
            SELECT id FROM public.customers WHERE user_id = auth.uid()
        )
    );

-- =============================================
-- RLS POLICIES FOR PRODUCT RETURNS
-- =============================================
CREATE POLICY "Admins can manage returns" ON public.product_returns
    FOR ALL USING (has_admin_role(auth.uid()))
    WITH CHECK (has_admin_role(auth.uid()));

-- =============================================
-- RLS POLICIES FOR NASIYA AUDIT LOG
-- =============================================
CREATE POLICY "Admins can view audit log" ON public.nasiya_audit_log
    FOR SELECT USING (has_admin_role(auth.uid()));

CREATE POLICY "System can insert audit log" ON public.nasiya_audit_log
    FOR INSERT WITH CHECK (true);

-- =============================================
-- HELPER FUNCTIONS
-- =============================================

-- Function to generate contract number
CREATE OR REPLACE FUNCTION generate_contract_number()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
    new_number TEXT;
    current_year TEXT;
    seq_num INTEGER;
BEGIN
    current_year := to_char(CURRENT_DATE, 'YYYY');
    SELECT COALESCE(MAX(CAST(SUBSTRING(contract_number FROM 5 FOR 6) AS INTEGER)), 0) + 1
    INTO seq_num
    FROM public.nasiya_contracts
    WHERE contract_number LIKE current_year || '-%';
    
    new_number := current_year || '-' || LPAD(seq_num::TEXT, 6, '0');
    RETURN new_number;
END;
$$;

-- Function to update customer debt after payment confirmation (fixed - no ORDER BY in UPDATE)
CREATE OR REPLACE FUNCTION update_customer_debt_on_payment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_schedule_id UUID;
BEGIN
    IF NEW.status = 'confirmed' AND (OLD.status IS NULL OR OLD.status != 'confirmed') THEN
        -- Update customer totals
        UPDATE public.customers
        SET 
            total_paid = total_paid + NEW.amount,
            remaining_debt = remaining_debt - NEW.amount,
            updated_at = now()
        WHERE id = NEW.customer_id;
        
        -- Update contract remaining amount
        UPDATE public.nasiya_contracts
        SET 
            remaining_amount = remaining_amount - NEW.amount,
            status = CASE 
                WHEN remaining_amount - NEW.amount <= 0 THEN 'closed'
                ELSE status
            END,
            updated_at = now()
        WHERE id = NEW.contract_id;
        
        -- Find the earliest pending payment schedule
        SELECT id INTO v_schedule_id
        FROM public.payment_schedule
        WHERE contract_id = NEW.contract_id 
        AND status IN ('pending', 'partial', 'overdue')
        ORDER BY due_date
        LIMIT 1;
        
        -- Update payment schedule if found
        IF v_schedule_id IS NOT NULL THEN
            UPDATE public.payment_schedule
            SET 
                paid_amount = paid_amount + NEW.amount,
                status = CASE 
                    WHEN paid_amount + NEW.amount >= amount THEN 'paid'
                    WHEN paid_amount + NEW.amount > 0 THEN 'partial'
                    ELSE status
                END,
                paid_at = CASE WHEN paid_amount + NEW.amount >= amount THEN now() ELSE paid_at END
            WHERE id = v_schedule_id;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_update_customer_debt_on_payment
AFTER INSERT OR UPDATE ON public.nasiya_payments
FOR EACH ROW
EXECUTE FUNCTION update_customer_debt_on_payment();

-- Function to update inventory on product return
CREATE OR REPLACE FUNCTION update_inventory_on_return()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_order_customer_id UUID;
    v_contract_id UUID;
BEGIN
    IF NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status != 'approved') THEN
        -- Restore inventory
        UPDATE public.products
        SET quantity = quantity + NEW.quantity, updated_at = now()
        WHERE id = NEW.product_id;
        
        -- Update order total
        UPDATE public.orders
        SET 
            total_amount = total_amount - NEW.return_amount,
            updated_at = now()
        WHERE id = NEW.order_id;
        
        -- Get customer_id from order
        SELECT customer_id INTO v_order_customer_id
        FROM public.orders WHERE id = NEW.order_id;
        
        -- If this was a nasiya order, update customer debt
        IF v_order_customer_id IS NOT NULL THEN
            UPDATE public.customers
            SET 
                total_debt = total_debt - NEW.return_amount,
                remaining_debt = remaining_debt - NEW.return_amount,
                updated_at = now()
            WHERE id = v_order_customer_id;
            
            -- Update related contract
            SELECT id INTO v_contract_id
            FROM public.nasiya_contracts
            WHERE order_id = NEW.order_id;
            
            IF v_contract_id IS NOT NULL THEN
                UPDATE public.nasiya_contracts
                SET 
                    total_amount = total_amount - NEW.return_amount,
                    remaining_amount = remaining_amount - NEW.return_amount,
                    updated_at = now()
                WHERE id = v_contract_id;
            END IF;
        END IF;
        
        -- Log to stock movements
        INSERT INTO public.stock_movements (
            product_id, movement_type, quantity, reason, comment, created_by
        ) VALUES (
            NEW.product_id, 'in', NEW.quantity, 'defect', 
            'Qaytarilgan: ' || NEW.reason_details, NEW.processed_by
        );
    END IF;
    
    RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_update_inventory_on_return
AFTER UPDATE ON public.product_returns
FOR EACH ROW
EXECUTE FUNCTION update_inventory_on_return();

-- Function to check and update overdue contracts
CREATE OR REPLACE FUNCTION check_overdue_contracts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Update overdue payment schedules
    UPDATE public.payment_schedule
    SET status = 'overdue'
    WHERE due_date < CURRENT_DATE 
    AND status = 'pending';
    
    -- Update contracts with overdue payments
    UPDATE public.nasiya_contracts nc
    SET status = 'overdue', updated_at = now()
    WHERE status = 'active'
    AND EXISTS (
        SELECT 1 FROM public.payment_schedule ps
        WHERE ps.contract_id = nc.id AND ps.status = 'overdue'
    );
END;
$$;

-- Create indexes for performance
CREATE INDEX idx_customers_phone ON public.customers(phone);
CREATE INDEX idx_customers_user_id ON public.customers(user_id);
CREATE INDEX idx_customers_status ON public.customers(status);
CREATE INDEX idx_nasiya_contracts_customer_id ON public.nasiya_contracts(customer_id);
CREATE INDEX idx_nasiya_contracts_status ON public.nasiya_contracts(status);
CREATE INDEX idx_nasiya_payments_customer_id ON public.nasiya_payments(customer_id);
CREATE INDEX idx_nasiya_payments_contract_id ON public.nasiya_payments(contract_id);
CREATE INDEX idx_nasiya_payments_status ON public.nasiya_payments(status);
CREATE INDEX idx_payment_schedule_contract_id ON public.payment_schedule(contract_id);
CREATE INDEX idx_payment_schedule_due_date ON public.payment_schedule(due_date);
CREATE INDEX idx_product_returns_order_id ON public.product_returns(order_id);
CREATE INDEX idx_orders_customer_id ON public.orders(customer_id);
CREATE INDEX idx_orders_payment_method ON public.orders(payment_method);
-- Ensure anonymous visitors cannot read sensitive customer data
-- Even with RLS enabled, remove SELECT privilege from the anon role for defense-in-depth
REVOKE SELECT ON TABLE public.orders FROM anon;

-- Optional: also prevent anonymous reads on order_items (order details)
REVOKE SELECT ON TABLE public.order_items FROM anon;
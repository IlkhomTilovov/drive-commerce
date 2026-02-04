import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type PaymentMethodType = 'cash' | 'card' | 'bank';

interface PaySupplierDebtPayload {
  debtId: string;
  amount: number;
  expense_date: string; // yyyy-MM-dd
  description: string;
  payment_method: PaymentMethodType;
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const url = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const anonKey =
      Deno.env.get('SUPABASE_ANON_KEY') ??
      Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ??
      '';

    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader) return json(401, { error: 'Unauthorized' });

    const userClient = createClient(url, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const serviceClient = createClient(url, serviceKey);

    const { data: userRes, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userRes?.user) return json(401, { error: 'Unauthorized' });
    const userId = userRes.user.id;

    // Only admins can pay supplier debts
    const { data: roles, error: rolesErr } = await serviceClient
      .from('admin_roles')
      .select('role')
      .eq('user_id', userId)
      .limit(1);
    if (rolesErr) return json(500, { error: 'Failed to verify permissions' });
    if (!roles || roles.length === 0) return json(403, { error: 'Forbidden' });

    const body = (await req.json().catch(() => null)) as PaySupplierDebtPayload | null;
    if (!body) return json(400, { error: 'Invalid JSON body' });

    const debtId = String(body.debtId || '').trim();
    const amount = Number(body.amount);
    const expense_date = String(body.expense_date || '').trim();
    const description = String(body.description || '').trim();
    const payment_method = body.payment_method;

    if (!debtId) return json(400, { error: 'debtId is required' });
    if (!Number.isFinite(amount) || amount <= 0) return json(400, { error: 'amount must be > 0' });
    if (!expense_date) return json(400, { error: 'expense_date is required' });
    if (!description) return json(400, { error: 'description is required' });
    if (!payment_method) return json(400, { error: 'payment_method is required' });

    const { data: movement, error: movementErr } = await serviceClient
      .from('stock_movements')
      .select('id, movement_type, total_amount, paid_amount, remaining_debt')
      .eq('id', debtId)
      .maybeSingle();

    if (movementErr) return json(500, { error: 'Failed to load supplier debt' });
    if (!movement) return json(404, { error: 'Supplier debt not found' });
    if (movement.movement_type !== 'in') return json(400, { error: 'Invalid movement type' });

    const totalAmount = Number(movement.total_amount || 0);
    const paidAmount = Number(movement.paid_amount || 0);
    const remainingDebt = Number(
      movement.remaining_debt ?? Math.max(0, totalAmount - paidAmount),
    );

    if (amount > remainingDebt) {
      return json(400, { error: `Payment exceeds remaining debt (${remainingDebt})` });
    }

    const newPaidAmount = paidAmount + amount;
    const newRemainingDebt = Math.max(0, totalAmount - newPaidAmount);
    const newPaymentStatus = newRemainingDebt <= 0 ? 'paid' : 'partial';

    const { error: updateErr } = await serviceClient
      .from('stock_movements')
      .update({
        paid_amount: newPaidAmount,
        remaining_debt: newRemainingDebt,
        payment_status: newPaymentStatus,
      })
      .eq('id', debtId);

    if (updateErr) return json(500, { error: 'Failed to update supplier debt' });

    // Record expense (supplier_debt is stored as 'other' in DB enum)
    const { error: expenseErr } = await serviceClient.from('expenses').insert({
      expense_type: 'other',
      amount,
      expense_date,
      description,
      payment_method,
      status: 'pending',
      created_by: userId,
    });
    if (expenseErr) return json(500, { error: 'Failed to create expense record' });

    return json(200, {
      success: true,
      movement: {
        id: debtId,
        paid_amount: newPaidAmount,
        remaining_debt: newRemainingDebt,
        payment_status: newPaymentStatus,
      },
    });
  } catch (e) {
    console.error('pay-supplier-debt error', e);
    return json(500, { error: 'Unexpected error' });
  }
});

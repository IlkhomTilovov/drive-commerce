import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      throw new Error('Missing authorization header')
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Get user from token
    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: userError } = await supabase.auth.getUser(token)

    if (userError || !user) {
      throw new Error('Unauthorized')
    }

    // Check if user is super_admin
    const { data: roleData, error: roleError } = await supabase
      .from('admin_roles')
      .select('role')
      .eq('user_id', user.id)
      .single()

    if (roleError || roleData?.role !== 'super_admin') {
      throw new Error('Only super_admin can delete expenses')
    }

    const { expense_id } = await req.json()

    if (!expense_id) {
      throw new Error('Expense ID is required')
    }

    // Get the expense details first
    const { data: expense, error: expenseError } = await supabase
      .from('expenses')
      .select('*')
      .eq('id', expense_id)
      .single()

    if (expenseError || !expense) {
      throw new Error('Expense not found')
    }

    // Check if this expense is a supplier debt payment (expense_type is 'supplier_debt' or description contains "qarz to'lash")
    const isSupplierDebtPayment = expense.expense_type === 'supplier_debt' ||
                                   expense.description?.includes('qarz to\'lash') || 
                                   expense.description?.includes('ga qarz')

    // Revert supplier debt for both pending and confirmed payments
    // because pay-supplier-debt updates stock_movements immediately
    if (isSupplierDebtPayment) {
      // Find the related stock_movement by parsing the description
      // Format: "Supplier ga qarz to'lash - Product name"
      const descParts = expense.description.split(' - ')
      if (descParts.length >= 2) {
        const supplierPart = descParts[0]
        const productPart = descParts[1]
        
        // Extract supplier name (before " ga qarz to'lash")
        const supplierMatch = supplierPart.match(/^(.+?)\s+ga qarz/)
        const supplierName = supplierMatch ? supplierMatch[1].trim() : null

        if (supplierName) {
          // Find the stock movement for this supplier and product
          const { data: movements, error: movementError } = await supabase
            .from('stock_movements')
            .select('id, paid_amount, remaining_debt, total_amount')
            .eq('supplier', supplierName)
            .eq('movement_type', 'in')
            .gt('remaining_debt', -1) // Any remaining debt or paid

          if (!movementError && movements && movements.length > 0) {
            // Try to find matching movement by product name
            const { data: productsData } = await supabase
              .from('products')
              .select('id, name_uz')
              .ilike('name_uz', `%${productPart.trim()}%`)
              .limit(1)

            if (productsData && productsData.length > 0) {
              const productId = productsData[0].id

              const { data: matchingMovement } = await supabase
                .from('stock_movements')
                .select('id, paid_amount, remaining_debt, total_amount')
                .eq('supplier', supplierName)
                .eq('product_id', productId)
                .eq('movement_type', 'in')
                .single()

              if (matchingMovement) {
                // Revert the payment: decrease paid_amount, increase remaining_debt
                const newPaidAmount = Math.max(0, (matchingMovement.paid_amount || 0) - expense.amount)
                const newRemainingDebt = (matchingMovement.remaining_debt || 0) + expense.amount
                
                // Determine new payment status
                let newPaymentStatus = 'pending'
                if (newPaidAmount >= (matchingMovement.total_amount || 0)) {
                  newPaymentStatus = 'paid'
                } else if (newPaidAmount > 0) {
                  newPaymentStatus = 'partial'
                }

                const { error: updateError } = await supabase
                  .from('stock_movements')
                  .update({
                    paid_amount: newPaidAmount,
                    remaining_debt: newRemainingDebt,
                    payment_status: newPaymentStatus
                  })
                  .eq('id', matchingMovement.id)

                if (updateError) {
                  console.error('Failed to update stock movement:', updateError)
                }
              }
            }
          }
        }
      }
    }

    // Delete the expense
    const { error: deleteError } = await supabase
      .from('expenses')
      .delete()
      .eq('id', expense_id)

    if (deleteError) {
      throw new Error('Failed to delete expense: ' + deleteError.message)
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Expense deleted successfully' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error: unknown) {
    console.error('Error:', error)
    const message = error instanceof Error ? error.message : 'Unknown error'
    return new Response(
      JSON.stringify({ error: message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

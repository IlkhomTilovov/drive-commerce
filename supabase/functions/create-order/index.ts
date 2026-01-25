import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const extractBotToken = (raw: string) => {
  const match = raw.match(/(\d+:[A-Za-z0-9_-]{20,})/);
  return (match?.[1] ?? raw).trim();
};

const safeTokenInfo = (token: string) => ({
  token_len: token?.length ?? 0,
  token_prefix: token ? token.slice(0, 6) : '',
});


interface CartItem {
  productId: string;
  quantity: number;
}

interface NasiyaDetails {
  initial_payment: number;
  duration_months: number;
  passport_series: string;
  passport_number: string;
}

interface OrderPayload {
  customer_name: string;
  phone: string;
  email?: string;
  city?: string;
  address?: string;
  delivery_type: 'pickup' | 'courier';
  comment?: string;
  payment_method?: 'cash' | 'nasiya';
  items: CartItem[];
  nasiya?: NasiyaDetails;
}

// Send Telegram notification
async function sendTelegramNotification(
  botToken: string,
  chatId: string,
  order: {
    id: string;
    customer_name: string;
    phone: string;
    city?: string;
    address?: string;
    total_amount: number;
    payment_method?: string;
  },
  itemCount: number,
  contractNumber?: string
) {
  const normalizedToken = extractBotToken(botToken);
  const normalizedChatId = String(chatId).trim();

  if (!/^\d+:[A-Za-z0-9_-]{20,}$/.test(normalizedToken)) {
    console.error('Invalid Telegram bot token format', safeTokenInfo(normalizedToken));
    return;
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('uz-UZ').format(price) + " so'm";
  };

  const paymentInfo = order.payment_method === 'nasiya' 
    ? `💳 To'lov: Nasiya\n📋 Shartnoma: ${contractNumber || 'N/A'}`
    : `💵 To'lov: Naqd`;

  const message = `🧾 <b>Yangi buyurtma!</b>

🆔 Buyurtma ID: <code>#${order.id.slice(0, 8)}</code>
👤 Mijoz: ${order.customer_name}
📞 Telefon: ${order.phone}
📦 Mahsulotlar: ${itemCount} ta
💰 Summa: <b>${formatPrice(order.total_amount)}</b>
${paymentInfo}

📍 Manzil:
${order.city || ''} ${order.address || 'Olib ketish'}

👉 Admin panelga kirib ko'ring`;

  try {
    const response = await fetch(`https://api.telegram.org/bot${normalizedToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: normalizedChatId,
        text: message,
        parse_mode: 'HTML',
      }),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok || !result?.ok) {
      console.error('Telegram API error:', {
        status: response.status,
        description: result?.description,
        ...safeTokenInfo(normalizedToken),
      });
    } else {
      console.log('Telegram notification sent successfully');
    }
  } catch (error) {
    console.error('Failed to send Telegram notification:', error);
  }
}

// Generate contract number
function generateContractNumber(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `NS-${year}${month}-${random}`;
}

// Create nasiya contract
async function createNasiyaContract(
  supabase: any,
  orderId: string,
  customerId: string,
  totalAmount: number,
  nasiya: NasiyaDetails
): Promise<{ contractId: string; contractNumber: string } | null> {
  try {
    const contractNumber = generateContractNumber();
    const remainingAmount = totalAmount - nasiya.initial_payment;
    const monthlyPayment = Math.ceil(remainingAmount / nasiya.duration_months);
    
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + nasiya.duration_months);

    // Create contract
    const { data: contract, error: contractError } = await supabase
      .from('nasiya_contracts')
      .insert({
        contract_number: contractNumber,
        customer_id: customerId,
        order_id: orderId,
        total_amount: totalAmount,
        initial_payment: nasiya.initial_payment,
        remaining_amount: remainingAmount,
        monthly_payment: monthlyPayment,
        duration_months: nasiya.duration_months,
        start_date: startDate.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        status: 'active',
      })
      .select()
      .single();

    if (contractError) {
      console.error('Error creating contract:', contractError);
      return null;
    }

    console.log('Contract created:', contract.id, contractNumber);

    // Create payment schedule
    const paymentSchedule = [];
    for (let i = 1; i <= nasiya.duration_months; i++) {
      const dueDate = new Date(startDate);
      dueDate.setMonth(dueDate.getMonth() + i);
      
      paymentSchedule.push({
        contract_id: contract.id,
        amount: monthlyPayment,
        due_date: dueDate.toISOString().split('T')[0],
        status: 'pending',
      });
    }

    const { error: scheduleError } = await supabase
      .from('payment_schedule')
      .insert(paymentSchedule);

    if (scheduleError) {
      console.error('Error creating payment schedule:', scheduleError);
    } else {
      console.log('Payment schedule created:', paymentSchedule.length, 'payments');
    }

    // Record initial payment if any
    if (nasiya.initial_payment > 0) {
      await supabase.from('nasiya_payments').insert({
        contract_id: contract.id,
        customer_id: customerId,
        amount: nasiya.initial_payment,
        payment_method: 'cash',
        status: 'confirmed',
        confirmed_at: new Date().toISOString(),
        notes: 'Boshlang\'ich to\'lov',
      });
    }

    return { contractId: contract.id, contractNumber };
  } catch (error) {
    console.error('Error in createNasiyaContract:', error);
    return null;
  }
}


Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const body: OrderPayload = await req.json();
    console.log('Received order payload:', JSON.stringify(body));

    // Validation
    if (!body.customer_name || body.customer_name.length < 3) {
      return new Response(
        JSON.stringify({ error: 'Customer name must be at least 3 characters' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!body.phone || body.phone.length < 9) {
      return new Response(
        JSON.stringify({ error: 'Valid phone number is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!body.items || body.items.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Cart is empty' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate nasiya fields
    if (body.payment_method === 'nasiya') {
      if (!body.nasiya?.passport_series || !body.nasiya?.passport_number) {
        return new Response(
          JSON.stringify({ error: 'Passport information required for nasiya' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Fetch products to validate stock and get current prices (including purchase_price for admin)
    const productIds = body.items.map((i) => i.productId);
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('id, name_en, sku, selling_price, purchase_price, quantity')
      .in('id', productIds);

    if (productsError) {
      console.error('Error fetching products:', productsError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch products' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const productMap = new Map(products.map((p) => [p.id, p]));

    // Validate stock and calculate total
    let totalAmount = 0;
    const orderItems: Array<{
      product_id: string;
      product_name: string;
      product_sku: string;
      purchase_price: number;
      price: number;
      quantity: number;
      subtotal: number;
    }> = [];

    for (const item of body.items) {
      const product = productMap.get(item.productId);
      if (!product) {
        return new Response(
          JSON.stringify({ error: `Product not found: ${item.productId}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (product.quantity < item.quantity) {
        return new Response(
          JSON.stringify({
            error: `Insufficient stock for ${product.name_en}. Available: ${product.quantity}`,
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const subtotal = product.selling_price * item.quantity;
      totalAmount += subtotal;

      orderItems.push({
        product_id: product.id,
        product_name: product.name_en,
        product_sku: product.sku,
        purchase_price: product.purchase_price || 0,
        price: product.selling_price,
        quantity: item.quantity,
        subtotal,
      });
    }

    console.log('Total amount calculated:', totalAmount);

    // Find or create customer for nasiya orders
    let customerId: string | null = null;
    if (body.payment_method === 'nasiya') {
      // Check if customer exists
      const { data: existingCustomer } = await supabase
        .from('customers')
        .select('id')
        .eq('phone', body.phone)
        .maybeSingle();

      if (existingCustomer) {
        customerId = existingCustomer.id;
        
        // Update passport info if provided
        await supabase
          .from('customers')
          .update({
            passport_series: body.nasiya?.passport_series,
            passport_number: body.nasiya?.passport_number,
            full_name: body.customer_name,
            city: body.city || null,
            address: body.address || null,
          })
          .eq('id', customerId);
      } else {
        // Create new customer
        const { data: newCustomer, error: customerError } = await supabase
          .from('customers')
          .insert({
            full_name: body.customer_name,
            phone: body.phone,
            city: body.city || null,
            address: body.address || null,
            passport_series: body.nasiya?.passport_series,
            passport_number: body.nasiya?.passport_number,
            status: 'active',
          })
          .select()
          .single();

        if (customerError) {
          console.error('Error creating customer:', customerError);
          return new Response(
            JSON.stringify({ error: 'Failed to create customer' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        customerId = newCustomer.id;
      }
      console.log('Customer ID:', customerId);
    }

    // Create order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        customer_name: body.customer_name,
        phone: body.phone,
        email: body.email || null,
        city: body.city || null,
        address: body.address || null,
        delivery_type: body.delivery_type || 'pickup',
        comment: body.comment || null,
        total_amount: totalAmount,
        status: 'new',
        payment_method: body.payment_method || 'cash',
        customer_id: customerId,
      })
      .select()
      .single();

    if (orderError) {
      console.error('Error creating order:', orderError);
      return new Response(
        JSON.stringify({ error: 'Failed to create order' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Order created:', order.id);

    // Create order items
    const itemsWithOrderId = orderItems.map((item) => ({
      ...item,
      order_id: order.id,
    }));

    const { error: itemsError } = await supabase.from('order_items').insert(itemsWithOrderId);

    if (itemsError) {
      console.error('Error creating order items:', itemsError);
      // Rollback: delete the order
      await supabase.from('orders').delete().eq('id', order.id);
      return new Response(
        JSON.stringify({ error: 'Failed to create order items' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Reduce stock quantities AND log stock movements for data consistency
    for (const item of body.items) {
      const product = productMap.get(item.productId);
      if (product) {
        // Create stock movement record (this triggers the update_product_quantity trigger)
        const { error: movementError } = await supabase
          .from('stock_movements')
          .insert({
            product_id: item.productId,
            movement_type: 'out',
            quantity: item.quantity,
            reason: 'sale',
            purchase_price: product.selling_price,
            total_amount: product.selling_price * item.quantity,
            comment: `Buyurtma: #${order.id.slice(0, 8)}${body.payment_method === 'nasiya' ? ' (Nasiya)' : ''}`,
            document_number: order.id.slice(0, 8).toUpperCase(),
          });

        if (movementError) {
          console.error('Error creating stock movement for product:', item.productId, movementError);
          // Fallback: update product quantity directly if movement fails
          const newQuantity = product.quantity - item.quantity;
          await supabase
            .from('products')
            .update({ quantity: newQuantity })
            .eq('id', item.productId);
        } else {
          console.log('Stock movement created for product:', item.productId, 'qty:', item.quantity);
        }
      }
    }

    // Create nasiya contract if payment method is nasiya
    let contractId: string | null = null;
    let contractNumber: string | null = null;
    if (body.payment_method === 'nasiya' && customerId && body.nasiya) {
      const contractResult = await createNasiyaContract(
        supabase,
        order.id,
        customerId,
        totalAmount,
        body.nasiya
      );
      if (contractResult) {
        contractId = contractResult.contractId;
        contractNumber = contractResult.contractNumber;
        
        // Update customer total debt
        await supabase
          .from('customers')
          .update({
            total_debt: totalAmount - body.nasiya.initial_payment,
            remaining_debt: totalAmount - body.nasiya.initial_payment,
          })
          .eq('id', customerId);
      }
    }

    console.log('Order completed successfully:', order.id, contractId ? `Contract: ${contractNumber}` : '');

    // Send Telegram notification
    try {
      const { data: telegramSettings } = await supabase
        .from('telegram_settings')
        .select('bot_token, chat_id, is_enabled')
        .limit(1)
        .maybeSingle();

      if (telegramSettings?.is_enabled && telegramSettings.bot_token && telegramSettings.chat_id) {
        const task = sendTelegramNotification(
          String(telegramSettings.bot_token),
          String(telegramSettings.chat_id),
          {
            id: order.id,
            customer_name: body.customer_name,
            phone: body.phone,
            city: body.city,
            address: body.address,
            total_amount: totalAmount,
            payment_method: body.payment_method,
          },
          orderItems.length,
          contractNumber || undefined
        );

        // Keep running even after responding (avoids dropped Telegram requests)
        const er = (globalThis as any).EdgeRuntime;
        if (er?.waitUntil) {
          er.waitUntil(task);
        } else {
          await task;
        }
      } else {
        console.log('Telegram notification skipped (disabled or missing settings)');
      }
    } catch (telegramError) {
      console.error('Error sending telegram notification:', telegramError);
    }


    return new Response(
      JSON.stringify({
        success: true,
        orderId: order.id,
        totalAmount,
        contractId,
        contractNumber,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: 'An unexpected error occurred' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

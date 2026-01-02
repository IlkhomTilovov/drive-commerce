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

interface OrderPayload {
  customer_name: string;
  phone: string;
  email?: string;
  city?: string;
  address?: string;
  delivery_type: 'pickup' | 'courier';
  comment?: string;
  items: CartItem[];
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
  },
  itemCount: number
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

  const message = `🧾 <b>Yangi buyurtma!</b>

🆔 Buyurtma ID: <code>#${order.id.slice(0, 8)}</code>
👤 Mijoz: ${order.customer_name}
📞 Telefon: ${order.phone}
📦 Mahsulotlar: ${itemCount} ta
💰 Summa: <b>${formatPrice(order.total_amount)}</b>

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

    // Fetch products to validate stock and get current prices
    const productIds = body.items.map((i) => i.productId);
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('id, name_en, sku, selling_price, quantity')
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
        price: product.selling_price,
        quantity: item.quantity,
        subtotal,
      });
    }

    console.log('Total amount calculated:', totalAmount);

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

    // Reduce stock quantities
    for (const item of body.items) {
      const product = productMap.get(item.productId);
      if (product) {
        const newQuantity = product.quantity - item.quantity;
        const { error: updateError } = await supabase
          .from('products')
          .update({ quantity: newQuantity })
          .eq('id', item.productId);

        if (updateError) {
          console.error('Error updating stock for product:', item.productId, updateError);
        }
      }
    }

    console.log('Order completed successfully:', order.id);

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
          },
          orderItems.length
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

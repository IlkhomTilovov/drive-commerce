import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

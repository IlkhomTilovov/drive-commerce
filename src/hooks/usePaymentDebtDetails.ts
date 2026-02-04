import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DateRange } from './useUnifiedDashboard';
import { startOfDay, endOfDay } from 'date-fns';

export interface ProductInfo {
  name: string;
  price: number;
  quantity: number;
}

export interface StockOutDetails {
  product_id?: string;
  product_sku?: string;
  brand_name?: string;
  category_name?: string;
  document_number?: string | null;
  comment?: string | null;
}

export interface PaymentDetail {
  id: string;
  contract_id?: string;
  stock_out_id?: string;
  contract_number: string;
  customer_name: string;
  product_names: string[];
  products: ProductInfo[];
  amount: number;
  payment_method: string;
  created_at: string;
  status: string;
  type: 'nasiya_payment' | 'stock_out';
  stock_out_details?: StockOutDetails;
}

export interface DebtDetail {
  id: string;
  contract_number: string;
  customer_name: string;
  customer_phone: string;
  product_names: string[];
  total_amount: number;
  paid_amount: number;
  remaining_debt: number;
  last_payment_date: string | null;
  status: string;
}

export const usePaymentDetails = (dateRange?: DateRange, enabled = false) => {
  const today = new Date();
  const rangeStart = dateRange?.from ? startOfDay(dateRange.from).toISOString() : startOfDay(today).toISOString();
  const rangeEnd = dateRange?.to ? endOfDay(dateRange.to).toISOString() : endOfDay(today).toISOString();

  return useQuery({
    queryKey: ['payment-details', rangeStart, rangeEnd],
    queryFn: async () => {
      // Get confirmed payments with contract and customer info
      const { data: payments, error: paymentsError } = await supabase
        .from('nasiya_payments')
        .select(`
          id,
          amount,
          payment_method,
          created_at,
          status,
          contract_id,
          contract:nasiya_contracts(
            id,
            contract_number,
            order_id,
            customer:customers(full_name, phone)
          )
        `)
        .eq('status', 'confirmed')
        .gte('created_at', rangeStart)
        .lte('created_at', rangeEnd)
        .order('created_at', { ascending: false });

      if (paymentsError) throw paymentsError;

      // Get stock out movements for sales (reason = 'sale')
      const { data: stockOuts, error: stockOutsError } = await supabase
        .from('stock_movements')
        .select(`
          id,
          quantity,
          selling_price,
          total_amount,
          stock_date,
          created_at,
          reason,
          document_number,
          comment,
          product:products(id, name_uz, sku, brand:brands(name_uz), category:categories(name_uz))
        `)
        .eq('movement_type', 'out')
        .eq('reason', 'sale')
        .gte('stock_date', rangeStart.split('T')[0])
        .lte('stock_date', rangeEnd.split('T')[0])
        .order('stock_date', { ascending: false });

      if (stockOutsError) throw stockOutsError;

      const paymentDetails: PaymentDetail[] = [];
      
      // Process nasiya payments
      for (const payment of payments || []) {
        const contract = payment.contract as any;
        let productNames: string[] = [];
        let products: ProductInfo[] = [];

        if (contract?.order_id) {
          const { data: orderItems } = await supabase
            .from('order_items')
            .select('product_name, price, quantity')
            .eq('order_id', contract.order_id);
          
          productNames = (orderItems || []).map(item => item.product_name);
          products = (orderItems || []).map(item => ({
            name: item.product_name,
            price: Number(item.price),
            quantity: item.quantity,
          }));
        }

        paymentDetails.push({
          id: payment.id,
          contract_id: contract?.id || payment.contract_id,
          contract_number: contract?.contract_number || 'N/A',
          customer_name: contract?.customer?.full_name || 'Noma\'lum',
          product_names: productNames,
          products: products,
          amount: Number(payment.amount),
          payment_method: payment.payment_method,
          created_at: payment.created_at,
          status: payment.status,
          type: 'nasiya_payment',
        });
      }

      // Process stock out sales
      for (const stockOut of stockOuts || []) {
        const product = stockOut.product as any;
        const productName = product?.name_uz || 'Noma\'lum';
        const sellingPrice = Number(stockOut.selling_price || 0);
        const quantity = stockOut.quantity || 0;
        const totalAmount = Number(stockOut.total_amount || (sellingPrice * quantity));

        paymentDetails.push({
          id: stockOut.id,
          stock_out_id: stockOut.id,
          contract_id: undefined,
          contract_number: 'Chiqim',
          customer_name: 'Naqd sotuv',
          product_names: [productName],
          products: [{
            name: productName,
            price: sellingPrice,
            quantity: quantity,
          }],
          amount: totalAmount,
          payment_method: 'cash',
          created_at: stockOut.stock_date || stockOut.created_at,
          status: 'confirmed',
          type: 'stock_out',
          stock_out_details: {
            product_id: product?.id,
            product_sku: product?.sku,
            brand_name: product?.brand?.name_uz,
            category_name: product?.category?.name_uz,
            document_number: stockOut.document_number,
            comment: stockOut.comment,
          },
        });
      }

      // Sort by date descending
      paymentDetails.sort((a, b) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      return paymentDetails;
    },
    enabled,
    staleTime: 30000,
  });
};

export const useDebtDetails = (enabled = false) => {
  return useQuery({
    queryKey: ['debt-details'],
    queryFn: async () => {
      // Get contracts with remaining debt > 0
      const { data: contracts, error } = await supabase
        .from('nasiya_contracts')
        .select(`
          id,
          contract_number,
          total_amount,
          remaining_amount,
          status,
          order_id,
          customer:customers(id, full_name, phone)
        `)
        .gt('remaining_amount', 0)
        .neq('status', 'cancelled')
        .order('remaining_amount', { ascending: false });

      if (error) throw error;

      const debtDetails: DebtDetail[] = [];

      for (const contract of contracts || []) {
        const customer = contract.customer as any;
        let productNames: string[] = [];

        // Get product names from order
        if (contract.order_id) {
          const { data: orderItems } = await supabase
            .from('order_items')
            .select('product_name')
            .eq('order_id', contract.order_id);
          
          productNames = (orderItems || []).map(item => item.product_name);
        }

        // Get last payment date
        const { data: lastPayment } = await supabase
          .from('nasiya_payments')
          .select('created_at')
          .eq('contract_id', contract.id)
          .eq('status', 'confirmed')
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        // Calculate paid amount
        const { data: payments } = await supabase
          .from('nasiya_payments')
          .select('amount')
          .eq('contract_id', contract.id)
          .eq('status', 'confirmed');

        const paidAmount = (payments || []).reduce((sum, p) => sum + Number(p.amount), 0);

        debtDetails.push({
          id: contract.id,
          contract_number: contract.contract_number,
          customer_name: customer?.full_name || 'Noma\'lum',
          customer_phone: customer?.phone || '',
          product_names: productNames,
          total_amount: Number(contract.total_amount),
          paid_amount: paidAmount,
          remaining_debt: Number(contract.remaining_amount),
          last_payment_date: lastPayment?.created_at || null,
          status: contract.status,
        });
      }

      return debtDetails;
    },
    enabled,
    staleTime: 30000,
  });
};

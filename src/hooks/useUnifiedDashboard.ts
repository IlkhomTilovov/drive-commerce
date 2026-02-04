import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { startOfDay, endOfDay, subDays, format } from 'date-fns';

export interface DateRange {
  from: Date;
  to: Date;
}

export interface UnifiedDashboardData {
  // Inventory metrics - date-dependent
  inventory: {
    // Real-time (date-independent)
    totalProducts: number;
    totalStock: number;
    totalValue: number;
    lowStockCount: number;
    outOfStockCount: number;
    lowStockProducts: Array<{
      id: string;
      name_uz: string;
      sku: string;
      quantity: number;
      min_stock_level: number;
      brand?: { name_uz: string } | null;
      category?: { name_uz: string } | null;
    }>;
    // Date-filtered
    stockIn: { count: number; quantity: number; value: number };
    stockOut: { count: number; quantity: number; value: number };
    movementsByDay: Array<{ day: string; Kirim: number; Chiqim: number }>;
    // Legacy aliases for backward compatibility
    todayIn: { count: number; quantity: number; value: number };
    todayOut: { count: number; quantity: number; value: number };
  };
  
  // Sales metrics - date-filtered from orders
  sales: {
    // Summary stats
    totalOrders: number;
    totalRevenue: number;
    paidAmount: number;
    nasiyaAmount: number;
    remainingDebt: number;
    // Order counts by status
    ordersNew: number;
    ordersProcessing: number;
    ordersConfirmed: number;
    ordersCompleted: number;
    ordersCancelled: number;
    // Payment method breakdown
    cashOrders: number;
    cashAmount: number;
    nasiyaOrders: number;
    // Profit
    totalProfit: number;
    // Charts data
    salesByDay: Array<{ day: string; amount: number; count: number }>;
    salesByPaymentMethod: Array<{ name: string; value: number; color: string }>;
    ordersByStatus: Array<{ name: string; value: number; color: string }>;
    recentOrders: Array<{
      id: string;
      customer_name: string;
      phone: string;
      total_amount: number;
      status: string;
      payment_method: string;
      created_at: string;
    }>;
  };
  
  // Credit metrics - date-dependent
  credit: {
    // Date-filtered
    totalCustomers: number;
    activeCustomers: number;
    totalContracts: number;
    activeContracts: number;
    overdueContracts: number;
    closedContracts: number;
    cancelledContracts: number;
    totalContractValue: number;
    totalPaidAmount: number;
    remainingDebt: number;
    collectionRate: number;
    // Date-filtered contracts created in range
    contractsInRange: number;
    customersInRange: number;
    paymentsInRange: number;
    paymentsAmountInRange: number;
    overduePayments: Array<{
      id: string;
      amount: number;
      due_date: string;
      contract: {
        contract_number: string;
        customer: { full_name: string; phone: string } | null;
      } | null;
    }>;
    topDebtors: Array<{
      id: string;
      full_name: string;
      phone: string;
      remainingDebt: number;
    }>;
    paymentsByDay: Array<{ date: string; amount: number }>;
    contractStatusData: Array<{ name: string; value: number; color: string }>;
  };
  
  // Expenses - date-filtered (only confirmed)
  expenses: {
    totalAmount: number;
    count: number;
    byType: Array<{ type: string; amount: number }>;
  };
  
  // Supplier debts - from stock movements with remaining debt
  supplierDebts: {
    totalDebt: number;
    debtCount: number;
    debts: Array<{
      id: string;
      supplier: string;
      product_name: string;
      total_amount: number;
      paid_amount: number;
      remaining_debt: number;
      stock_date: string;
    }>;
  };
  
  // Common - date-independent
  brands: number;
  categories: number;
  pendingCustomers: number;
  productsByBrand: Array<{ id: string; name: string; value: number }>;
}

export const useUnifiedDashboard = (dateRange?: DateRange) => {
  const today = new Date();
  
  // Use provided date range or default to today
  const rangeStart = dateRange?.from ? startOfDay(dateRange.from).toISOString() : startOfDay(today).toISOString();
  const rangeEnd = dateRange?.to ? endOfDay(dateRange.to).toISOString() : endOfDay(today).toISOString();
  
  // For chart data, use 30 days if no custom range
  const periodStart = dateRange?.from 
    ? startOfDay(dateRange.from).toISOString() 
    : subDays(today, 29).toISOString();

  // Fetch all base data in parallel
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['unified-dashboard', rangeStart, rangeEnd],
    queryFn: async () => {
      const [
        brandsRes,
        categoriesRes,
        productsRes,
        stockMovementsRes,
        contractsRes,
        allPaymentsRes,
        rangePaymentsRes,
        scheduleRes,
        customersRes,
        rangeContractsRes,
        expensesRes,
        ordersRes,
        orderItemsRes,
        supplierDebtsRes,
      ] = await Promise.all([
        // Brands count
        supabase.from('brands').select('id', { count: 'exact', head: true }),
        // Categories count
        supabase.from('categories').select('id', { count: 'exact', head: true }),
        // Products with details (real-time)
        supabase.from('products').select(`
          id, name_uz, sku, quantity, min_stock_level, purchase_price, selling_price,
          brand:brands(name_uz),
          category:categories(name_uz)
        `),
        // Stock movements for selected date range (use stock_date for user-selected date)
        supabase.from('stock_movements').select('*')
          .gte('stock_date', rangeStart)
          .lte('stock_date', rangeEnd)
          .order('stock_date', { ascending: true }),
        // All contracts (for status distribution)
        supabase.from('nasiya_contracts').select('*, customer:customers(full_name, phone)'),
        // All confirmed payments (for total calculations)
        supabase.from('nasiya_payments').select('*')
          .eq('status', 'confirmed'),
        // Payments in date range
        supabase.from('nasiya_payments').select('*')
          .eq('status', 'confirmed')
          .gte('created_at', rangeStart)
          .lte('created_at', rangeEnd)
          .order('created_at', { ascending: true }),
        // Overdue payment schedules
        supabase.from('payment_schedule').select(`
          *,
          contract:nasiya_contracts(
            contract_number,
            customer:customers(full_name, phone)
          )
        `).eq('status', 'overdue').order('due_date'),
        // Customers (for credit section)
        supabase.from('customers').select('*'),
        // Contracts created in date range
        supabase.from('nasiya_contracts').select('id, customer_id')
          .gte('created_at', rangeStart)
          .lte('created_at', rangeEnd),
        // Expenses in date range (only confirmed)
        supabase.from('expenses').select('*')
          .eq('status', 'confirmed')
          .gte('expense_date', format(new Date(rangeStart), 'yyyy-MM-dd'))
          .lte('expense_date', format(new Date(rangeEnd), 'yyyy-MM-dd')),
        // Orders in date range (for sales stats)
        supabase.from('orders').select('*')
          .gte('created_at', rangeStart)
          .lte('created_at', rangeEnd)
          .order('created_at', { ascending: false }),
        // Order items with profit (for all orders in range)
        supabase.from('order_items').select(`
          id, order_id, product_id, quantity, price, purchase_price, subtotal,
          order:orders!inner(id, created_at, status)
        `)
          .gte('order.created_at', rangeStart)
          .lte('order.created_at', rangeEnd),
        // Supplier debts - stock movements with remaining debt > 0
        supabase.from('stock_movements').select(`
          id, supplier, total_amount, paid_amount, remaining_debt, stock_date, payment_status,
          product:products(name_uz)
        `)
          .eq('movement_type', 'in')
          .gt('remaining_debt', 0)
          .order('stock_date', { ascending: false }),
      ]);

      const products = productsRes.data || [];
      const stockMovements = stockMovementsRes.data || [];
      const contracts = contractsRes.data || [];
      const allPayments = allPaymentsRes.data || [];
      const rangePayments = rangePaymentsRes.data || [];
      const overdueSchedules = scheduleRes.data || [];
      const customers = customersRes.data || [];
      const rangeContracts = rangeContractsRes.data || [];
      const expenses = (expensesRes.data || []) as Array<{ expense_type: string; amount: number }>;
      const orders = (ordersRes.data || []) as Array<{
        id: string;
        customer_name: string;
        phone: string;
        total_amount: number;
        status: string;
        payment_method: string | null;
        created_at: string;
      }>;
      const orderItems = (orderItemsRes.data || []) as Array<{
        id: string;
        order_id: string;
        product_id: string;
        quantity: number;
        price: number;
        purchase_price: number;
        subtotal: number;
        order: { id: string; created_at: string; status: string } | null;
      }>;

      // =====================
      // INVENTORY CALCULATIONS (REAL-TIME - date-independent)
      // =====================
      const totalProducts = products.length;
      const totalStock = products.reduce((sum, p) => sum + (p.quantity || 0), 0);
      const totalValue = products.reduce((sum, p) => 
        sum + ((p.quantity || 0) * Number(p.purchase_price || 0)), 0);
      
      const lowStockProducts = products.filter(p => p.quantity > 0 && p.quantity <= p.min_stock_level);
      const outOfStockProducts = products.filter(p => p.quantity === 0);

      // =====================
      // STOCK MOVEMENTS (DATE-FILTERED)
      // =====================
      const stockIn = stockMovements.filter(m => m.movement_type === 'in');
      const stockOut = stockMovements.filter(m => m.movement_type === 'out');

      // Group movements by day for chart (use stock_date)
      const movementsByDayMap: Record<string, { in: number; out: number }> = {};
      stockMovements.forEach(m => {
        const dateToUse = m.stock_date || m.created_at;
        const day = format(new Date(dateToUse), 'dd.MM');
        if (!movementsByDayMap[day]) movementsByDayMap[day] = { in: 0, out: 0 };
        if (m.movement_type === 'in') {
          movementsByDayMap[day].in += m.quantity;
        } else {
          movementsByDayMap[day].out += m.quantity;
        }
      });

      const movementsByDay = Object.entries(movementsByDayMap).map(([day, values]) => ({
        day,
        Kirim: values.in,
        Chiqim: values.out,
      }));

      // =====================
      // CREDIT CALCULATIONS (from contracts and payments)
      // =====================
      
      const activeContracts = contracts.filter(c => c.status === 'active');
      const overdueContracts = contracts.filter(c => c.status === 'overdue');
      const closedContracts = contracts.filter(c => c.status === 'closed');
      const cancelledContracts = contracts.filter(c => c.status === 'cancelled');
      
      // Calculate total contract value (only from non-cancelled contracts)
      const nonCancelledContracts = contracts.filter(c => c.status !== 'cancelled');
      const totalContractValue = nonCancelledContracts.reduce((sum, c) => 
        sum + Number(c.total_amount || 0), 0);
      
      // Calculate total paid from all confirmed payments
      const totalPaidAmount = allPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
      
      // Calculate remaining debt from non-cancelled contracts (only positive amounts)
      const remainingDebt = nonCancelledContracts.reduce((sum, c) => {
        const amount = Number(c.remaining_amount || 0);
        return sum + (amount > 0 ? amount : 0);
      }, 0);
      
      // Collection rate
      const collectionRate = totalContractValue > 0 
        ? (totalPaidAmount / totalContractValue) * 100 
        : 0;

      // Payments in date range
      const paymentsInRange = rangePayments.length;
      const paymentsAmountInRange = rangePayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

      // Contracts created in date range
      const contractsInRange = rangeContracts.length;
      const uniqueCustomersInRange = new Set(rangeContracts.map(c => c.customer_id)).size;

      // Payments by day for chart (from range payments)
      const paymentsByDayMap: Record<string, number> = {};
      rangePayments.forEach(p => {
        const date = format(new Date(p.created_at), 'dd.MM');
        paymentsByDayMap[date] = (paymentsByDayMap[date] || 0) + Number(p.amount);
      });
      
      const paymentsByDay = Object.entries(paymentsByDayMap).map(([date, amount]) => ({
        date,
        amount,
      }));

      // Contract status distribution
      const contractStatusData = [
        { name: 'Faol', value: activeContracts.length, color: '#22c55e' },
        { name: "Muddati o'tgan", value: overdueContracts.length, color: '#ef4444' },
        { name: 'Yopilgan', value: closedContracts.length, color: '#6b7280' },
        { name: 'Bekor qilingan', value: cancelledContracts.length, color: '#94a3b8' },
      ].filter(item => item.value > 0);

      // Calculate remaining debt per customer from contracts
      const customerDebtMap = new Map<string, number>();
      nonCancelledContracts.forEach(c => {
        const customerId = c.customer_id;
        const currentDebt = customerDebtMap.get(customerId) || 0;
        customerDebtMap.set(customerId, currentDebt + Number(c.remaining_amount || 0));
      });

      // Top debtors
      const topDebtors = customers
        .filter(c => (customerDebtMap.get(c.id) || 0) > 0)
        .map(c => ({
          id: c.id,
          full_name: c.full_name,
          phone: c.phone,
          remainingDebt: customerDebtMap.get(c.id) || 0,
        }))
        .sort((a, b) => b.remainingDebt - a.remainingDebt)
        .slice(0, 5);

      // Active customers (those with active or overdue contracts)
      const activeCustomerIds = new Set(
        [...activeContracts, ...overdueContracts].map(c => c.customer_id)
      );

      // Pending customers
      const pendingCustomers = customers.filter(c => c.status === 'pending').length;

      // Products by brand
      const { data: brandsWithProducts } = await supabase
        .from('brands')
        .select(`id, name_uz, products:products(id)`);
      
      const productsByBrand = (brandsWithProducts || [])
        .map(b => ({
          id: b.id,
          name: b.name_uz,
          value: b.products?.length || 0,
        }))
        .filter(b => b.value > 0);

      const stockInData = {
        count: stockIn.length,
        quantity: stockIn.reduce((sum, m) => sum + m.quantity, 0),
        value: stockIn.reduce((sum, m) => {
          // total_amount mavjud va > 0 bo'lsa ishlatamiz, aks holda purchase_price * quantity
          const amount = m.total_amount && m.total_amount > 0 
            ? m.total_amount 
            : (m.purchase_price || 0) * m.quantity;
          return sum + amount;
        }, 0),
      };

      const stockOutData = {
        count: stockOut.length,
        quantity: stockOut.reduce((sum, m) => sum + m.quantity, 0),
        value: stockOut.reduce((sum, m) => {
          // total_amount mavjud bo'lsa ishlatamiz, aks holda selling_price * quantity
          const amount = m.total_amount || (m.selling_price || 0) * m.quantity;
          return sum + amount;
        }, 0),
      };

      // =====================
      // EXPENSES CALCULATIONS (DATE-FILTERED, CONFIRMED ONLY)
      // =====================
      const totalExpensesAmount = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
      const expensesByTypeMap: Record<string, number> = {};
      expenses.forEach(e => {
        expensesByTypeMap[e.expense_type] = (expensesByTypeMap[e.expense_type] || 0) + Number(e.amount);
      });
      const expensesByType = Object.entries(expensesByTypeMap).map(([type, amount]) => ({
        type,
        amount,
      }));

      // =====================
      // SALES CALCULATIONS (DATE-FILTERED from orders)
      // =====================
      // Filter out cancelled orders for most calculations
      const nonCancelledOrders = orders.filter(o => o.status !== 'cancelled');
      const cancelledOrders = orders.filter(o => o.status === 'cancelled');
      
      // Order counts by status
      const ordersNew = orders.filter(o => o.status === 'new').length;
      const ordersProcessing = orders.filter(o => o.status === 'processing').length;
      const ordersConfirmed = orders.filter(o => o.status === 'confirmed').length;
      const ordersCompleted = orders.filter(o => o.status === 'completed').length;
      const ordersCancelled = cancelledOrders.length;
      
      // Total revenue (from non-cancelled orders)
      const totalRevenue = nonCancelledOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
      
      // Payment method breakdown
      const cashOrders = nonCancelledOrders.filter(o => o.payment_method === 'cash' || !o.payment_method);
      const nasiyaOrders = nonCancelledOrders.filter(o => o.payment_method === 'nasiya');
      const cashAmount = cashOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
      const nasiyaAmount = nasiyaOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
      
      // For nasiya orders, paid amount comes from nasiya_payments (already calculated above)
      // For cash orders, consider them fully paid
      const paidAmount = cashAmount + paymentsAmountInRange;
      const salesRemainingDebt = nasiyaAmount - paymentsAmountInRange;
      
      // Calculate profit from order items (only from non-cancelled orders)
      const nonCancelledOrderIds = new Set(nonCancelledOrders.map(o => o.id));
      const profitableItems = orderItems.filter(item => 
        item.order && nonCancelledOrderIds.has(item.order.id)
      );
      const totalProfit = profitableItems.reduce((sum, item) => {
        const profit = (Number(item.price) - Number(item.purchase_price || 0)) * item.quantity;
        return sum + profit;
      }, 0);
      
      // Sales by day for chart
      const salesByDayMap: Record<string, { amount: number; count: number }> = {};
      nonCancelledOrders.forEach(o => {
        const day = format(new Date(o.created_at), 'dd.MM');
        if (!salesByDayMap[day]) salesByDayMap[day] = { amount: 0, count: 0 };
        salesByDayMap[day].amount += Number(o.total_amount || 0);
        salesByDayMap[day].count += 1;
      });
      const salesByDay = Object.entries(salesByDayMap).map(([day, data]) => ({
        day,
        amount: data.amount,
        count: data.count,
      }));
      
      // Payment method pie chart data
      const salesByPaymentMethod = [
        { name: 'Naqd savdo', value: cashAmount, color: '#22c55e' },
        { name: 'Nasiya savdo', value: nasiyaAmount, color: '#f97316' },
      ].filter(item => item.value > 0);
      
      // Orders by status pie chart data
      const ordersByStatus = [
        { name: 'Yangi', value: ordersNew, color: '#3b82f6' },
        { name: 'Jarayonda', value: ordersProcessing, color: '#f59e0b' },
        { name: 'Tasdiqlangan', value: ordersConfirmed, color: '#10b981' },
        { name: 'Yakunlangan', value: ordersCompleted, color: '#6b7280' },
        { name: 'Bekor qilingan', value: ordersCancelled, color: '#ef4444' },
      ].filter(item => item.value > 0);
      
      // Recent orders (last 10)
      const recentOrders = orders.slice(0, 10).map(o => ({
        id: o.id,
        customer_name: o.customer_name,
        phone: o.phone,
        total_amount: o.total_amount,
        status: o.status,
        payment_method: o.payment_method || 'cash',
        created_at: o.created_at,
      }));

      return {
        inventory: {
          totalProducts,
          totalStock,
          totalValue,
          lowStockCount: lowStockProducts.length,
          outOfStockCount: outOfStockProducts.length,
          lowStockProducts: lowStockProducts.slice(0, 10),
          stockIn: stockInData,
          stockOut: stockOutData,
          // Legacy aliases
          todayIn: stockInData,
          todayOut: stockOutData,
          movementsByDay,
        },
        sales: {
          totalOrders: nonCancelledOrders.length,
          totalRevenue,
          paidAmount,
          nasiyaAmount,
          remainingDebt: salesRemainingDebt > 0 ? salesRemainingDebt : 0,
          ordersNew,
          ordersProcessing,
          ordersConfirmed,
          ordersCompleted,
          ordersCancelled,
          cashOrders: cashOrders.length,
          cashAmount,
          nasiyaOrders: nasiyaOrders.length,
          totalProfit,
          salesByDay,
          salesByPaymentMethod,
          ordersByStatus,
          recentOrders,
        },
        credit: {
          totalCustomers: customers.length,
          activeCustomers: activeCustomerIds.size,
          totalContracts: contracts.length,
          activeContracts: activeContracts.length,
          overdueContracts: overdueContracts.length,
          closedContracts: closedContracts.length,
          cancelledContracts: cancelledContracts.length,
          totalContractValue,
          totalPaidAmount,
          remainingDebt,
          collectionRate,
          contractsInRange,
          customersInRange: uniqueCustomersInRange,
          paymentsInRange,
          paymentsAmountInRange,
          overduePayments: overdueSchedules.slice(0, 10) as any,
          topDebtors,
          paymentsByDay,
          contractStatusData,
        },
        expenses: {
          totalAmount: totalExpensesAmount,
          count: expenses.length,
          byType: expensesByType,
        },
        supplierDebts: {
          totalDebt: (supplierDebtsRes.data || []).reduce((sum, d) => sum + Number(d.remaining_debt || 0), 0),
          debtCount: (supplierDebtsRes.data || []).length,
          debts: (supplierDebtsRes.data || []).slice(0, 10).map(d => ({
            id: d.id,
            supplier: d.supplier || 'Noma\'lum yetkazib beruvchi',
            product_name: (d.product as any)?.name_uz || 'Noma\'lum mahsulot',
            total_amount: Number(d.total_amount || 0),
            paid_amount: Number(d.paid_amount || 0),
            remaining_debt: Number(d.remaining_debt || 0),
            stock_date: d.stock_date || '',
          })),
        },
        brands: brandsRes.count || 0,
        categories: categoriesRes.count || 0,
        pendingCustomers,
        productsByBrand,
      } as UnifiedDashboardData;
    },
    refetchInterval: 30000, // Refetch every 30 seconds for real-time updates
    staleTime: 10000, // Consider data stale after 10 seconds
  });

  return { data, isLoading, error, refetch };
};

// Utility function for formatting prices
export const formatPrice = (price: number, locale: 'uz' | 'ru' | 'en' = 'uz') => {
  return new Intl.NumberFormat('uz-UZ').format(price) + " so'm";
};

export const formatShortPrice = (price: number) => {
  if (price >= 1000000000) {
    return (price / 1000000000).toFixed(1) + ' mlrd';
  }
  if (price >= 1000000) {
    return (price / 1000000).toFixed(1) + ' mln';
  }
  if (price >= 1000) {
    return (price / 1000).toFixed(0) + 'K';
  }
  return price.toString();
};

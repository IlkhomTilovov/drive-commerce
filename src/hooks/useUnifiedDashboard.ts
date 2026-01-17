import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { startOfDay, endOfDay, subDays, format } from 'date-fns';

export interface UnifiedDashboardData {
  // Inventory metrics (derived from products and stock_movements)
  inventory: {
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
    todayIn: { count: number; quantity: number; value: number };
    todayOut: { count: number; quantity: number; value: number };
    movementsByDay: Array<{ day: string; Kirim: number; Chiqim: number }>;
  };
  
  // Credit metrics (derived from contracts and payments)
  credit: {
    totalCustomers: number;
    activeCustomers: number;
    totalContracts: number;
    activeContracts: number;
    overdueContracts: number;
    closedContracts: number;
    cancelledContracts: number;
    // All amounts calculated from source data
    totalContractValue: number;
    totalPaidAmount: number;
    remainingDebt: number;
    collectionRate: number;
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
  
  // Common
  brands: number;
  categories: number;
  pendingCustomers: number;
  productsByBrand: Array<{ id: string; name: string; value: number }>;
}

export const useUnifiedDashboard = (period: number = 30) => {
  const today = new Date();
  const todayStart = startOfDay(today).toISOString();
  const todayEnd = endOfDay(today).toISOString();
  const periodStart = subDays(today, period).toISOString();

  // Fetch all base data in parallel
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['unified-dashboard', period],
    queryFn: async () => {
      const [
        brandsRes,
        categoriesRes,
        productsRes,
        stockMovementsRes,
        contractsRes,
        paymentsRes,
        scheduleRes,
        customersRes,
      ] = await Promise.all([
        // Brands count
        supabase.from('brands').select('id', { count: 'exact', head: true }),
        // Categories count
        supabase.from('categories').select('id', { count: 'exact', head: true }),
        // Products with details
        supabase.from('products').select(`
          id, name_uz, sku, quantity, min_stock_level, purchase_price, selling_price,
          brand:brands(name_uz),
          category:categories(name_uz)
        `),
        // Stock movements for charts and today stats
        supabase.from('stock_movements').select('*')
          .gte('created_at', periodStart)
          .order('created_at', { ascending: true }),
        // Contracts - exclude cancelled from financial calculations
        supabase.from('nasiya_contracts').select('*, customer:customers(full_name, phone)'),
        // Confirmed payments only
        supabase.from('nasiya_payments').select('*')
          .eq('status', 'confirmed')
          .gte('created_at', periodStart)
          .order('created_at', { ascending: true }),
        // Overdue payment schedules
        supabase.from('payment_schedule').select(`
          *,
          contract:nasiya_contracts(
            contract_number,
            customer:customers(full_name, phone)
          )
        `).eq('status', 'overdue').order('due_date'),
        // Customers for credit section
        supabase.from('customers').select('*'),
      ]);

      const products = productsRes.data || [];
      const stockMovements = stockMovementsRes.data || [];
      const contracts = contractsRes.data || [];
      const payments = paymentsRes.data || [];
      const overdueSchedules = scheduleRes.data || [];
      const customers = customersRes.data || [];

      // =====================
      // INVENTORY CALCULATIONS (from products and stock_movements)
      // =====================
      const totalProducts = products.length;
      const totalStock = products.reduce((sum, p) => sum + (p.quantity || 0), 0);
      const totalValue = products.reduce((sum, p) => 
        sum + ((p.quantity || 0) * Number(p.purchase_price || 0)), 0);
      
      const lowStockProducts = products.filter(p => p.quantity > 0 && p.quantity <= p.min_stock_level);
      const outOfStockProducts = products.filter(p => p.quantity === 0);

      // Today's movements
      const todayMovements = stockMovements.filter(m => {
        const moveDate = new Date(m.created_at);
        return moveDate >= new Date(todayStart) && moveDate <= new Date(todayEnd);
      });
      
      const todayIn = todayMovements.filter(m => m.movement_type === 'in');
      const todayOut = todayMovements.filter(m => m.movement_type === 'out');

      // Group movements by day for chart
      const movementsByDayMap: Record<string, { in: number; out: number }> = {};
      stockMovements.forEach(m => {
        const day = format(new Date(m.created_at), 'dd.MM');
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
      
      // Only include active and overdue contracts in financial calculations
      // Cancelled contracts are excluded from debt calculations
      const activeContracts = contracts.filter(c => c.status === 'active');
      const overdueContracts = contracts.filter(c => c.status === 'overdue');
      const closedContracts = contracts.filter(c => c.status === 'closed');
      const cancelledContracts = contracts.filter(c => c.status === 'cancelled');
      
      // Calculate total contract value (only from non-cancelled contracts)
      const nonCancelledContracts = contracts.filter(c => c.status !== 'cancelled');
      const totalContractValue = nonCancelledContracts.reduce((sum, c) => 
        sum + Number(c.total_amount || 0), 0);
      
      // Calculate total paid from confirmed payments
      const totalPaidAmount = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
      
      // Calculate remaining debt from non-cancelled contracts
      const remainingDebt = nonCancelledContracts.reduce((sum, c) => 
        sum + Number(c.remaining_amount || 0), 0);
      
      // Collection rate
      const collectionRate = totalContractValue > 0 
        ? (totalPaidAmount / totalContractValue) * 100 
        : 0;

      // Payments by day for chart
      const paymentsByDayMap: Record<string, number> = {};
      payments.forEach(p => {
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

      // Calculate remaining debt per customer from contracts (not from cached values)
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

      return {
        inventory: {
          totalProducts,
          totalStock,
          totalValue,
          lowStockCount: lowStockProducts.length,
          outOfStockCount: outOfStockProducts.length,
          lowStockProducts: lowStockProducts.slice(0, 10),
          todayIn: {
            count: todayIn.length,
            quantity: todayIn.reduce((sum, m) => sum + m.quantity, 0),
            value: todayIn.reduce((sum, m) => sum + (m.total_amount || m.quantity * (m.purchase_price || 0)), 0),
          },
          todayOut: {
            count: todayOut.length,
            quantity: todayOut.reduce((sum, m) => sum + m.quantity, 0),
            value: todayOut.reduce((sum, m) => sum + (m.total_amount || 0), 0),
          },
          movementsByDay,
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
          overduePayments: overdueSchedules.slice(0, 10) as any,
          topDebtors,
          paymentsByDay,
          contractStatusData,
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

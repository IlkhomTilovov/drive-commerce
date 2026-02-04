import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate } from 'react-router-dom';
import { 
  Building2, 
  FolderTree, 
  Package, 
  Warehouse, 
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  PackageX,
  DollarSign,
  Eye,
  TrendingUp,
  ChevronRight,
  Activity,
  Calendar,
  UserPlus,
  Clock,
  CreditCard,
  Users,
  FileText,
  TrendingDown,
  Receipt,
  ShoppingCart,
  Banknote,
  BadgeCheck,
  CircleDollarSign,
  Wallet,
  Truck,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
  Area,
  AreaChart,
} from 'recharts';
import { format, startOfMonth } from 'date-fns';
import { useUnifiedDashboard, formatPrice, formatShortPrice, DateRange } from '@/hooks/useUnifiedDashboard';
import { usePaymentDetails, useDebtDetails } from '@/hooks/usePaymentDebtDetails';
import { DateRangeFilter, DateRangePreset, getDateRangeFromPreset } from '@/components/admin/DateRangeFilter';
import { PaymentDetailsDrawer } from '@/components/admin/PaymentDetailsDrawer';
import { DebtDetailsDrawer } from '@/components/admin/DebtDetailsDrawer';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';

const COLORS = ['#f97316', '#3b82f6', '#22c55e', '#eab308', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#6366f1'];

interface StockMovement {
  id: string;
  created_at: string;
  stock_date: string | null;
  movement_type: 'in' | 'out';
  quantity: number;
  purchase_price: number | null;
  total_amount: number | null;
  reason: string | null;
  reason_in: string | null;
  supplier: string | null;
  document_number: string | null;
  comment: string | null;
  product: {
    name_uz: string;
    sku: string;
    brand?: { name_uz: string } | null;
    category?: { name_uz: string } | null;
  } | null;
}

const reasonInLabels: Record<string, string> = {
  supplier_purchase: 'Yetkazib beruvchidan xarid',
  returned_product: 'Qaytarilgan mahsulot',
  warehouse_refill: 'Ombor to\'ldirish',
  inventory_adjustment: 'Inventarizatsiya',
  other: 'Boshqa',
};

const reasonOutLabels: Record<string, string> = {
  sale: 'Sotish',
  damaged: 'Shikastlangan',
  transfer: "O'tkazma",
  other: 'Boshqa',
};

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [selectedMovement, setSelectedMovement] = useState<StockMovement | null>(null);
  
  // Payment/Debt drawer states
  const [paymentDrawerOpen, setPaymentDrawerOpen] = useState(false);
  const [debtDrawerOpen, setDebtDrawerOpen] = useState(false);
  
  // Date range state - default to last 30 days
  const [datePreset, setDatePreset] = useState<DateRangePreset>('last30days');
  const [dateRange, setDateRange] = useState<DateRange>(getDateRangeFromPreset('last30days'));

  // Use unified dashboard data with date range
  const { data: dashboardData, isLoading: dataLoading } = useUnifiedDashboard(dateRange);
  
  // Payment and debt details (lazy loaded when drawer opens)
  const { data: paymentDetails, isLoading: paymentLoading } = usePaymentDetails(dateRange, paymentDrawerOpen);
  const { data: debtDetails, isLoading: debtLoading } = useDebtDetails(debtDrawerOpen);

  // Recent stock movements (separate query for detail modal)
  const { data: recentMovements } = useQuery({
    queryKey: ['recent-stock-movements'],
    queryFn: async () => {
      const { data } = await supabase
        .from('stock_movements')
        .select(`
          *,
          product:products(name_uz, sku, brand:brands(name_uz), category:categories(name_uz))
        `)
        .order('created_at', { ascending: false })
        .limit(8);

      return data as StockMovement[];
    },
  });

  const getReasonLabel = (movement: StockMovement) => {
    if (movement.movement_type === 'in') {
      return movement.reason_in ? reasonInLabels[movement.reason_in] || movement.reason_in : '-';
    }
    return movement.reason ? reasonOutLabels[movement.reason] || movement.reason : '-';
  };

  // Get date range label for display
  const getDateRangeLabel = () => {
    if (datePreset === 'this_month') return 'Joriy oy';
    if (datePreset === 'today') return 'Bugun';
    if (datePreset === 'yesterday') return 'Kecha';
    if (datePreset === 'last7days') return "So'nggi 7 kun";
    if (datePreset === 'last30days') return "So'nggi 30 kun";
    return `${format(dateRange.from, 'dd.MM.yyyy')} - ${format(dateRange.to, 'dd.MM.yyyy')}`;
  };

  // KPI Cards - Date Independent (real-time) - filter out zero values
  const kpiCards = [
    {
      title: 'Brendlar',
      value: dashboardData?.brands || 0,
      icon: Building2,
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/30',
      onClick: () => navigate('/admin/brands'),
    },
    {
      title: 'Kategoriyalar',
      value: dashboardData?.categories || 0,
      icon: FolderTree,
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/30',
      onClick: () => navigate('/admin/categories'),
    },
    {
      title: 'Mahsulotlar',
      value: dashboardData?.inventory.totalProducts || 0,
      icon: Package,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
      borderColor: 'border-primary/30',
      onClick: () => navigate('/admin/products'),
    },
    {
      title: 'Umumiy zaxira',
      value: dashboardData?.inventory.totalStock || 0,
      icon: Warehouse,
      color: 'text-violet-500',
      bgColor: 'bg-violet-500/10',
      borderColor: 'border-violet-500/30',
      onClick: () => navigate('/admin/inventory'),
      dateIndependent: true,
    },
  ].filter(card => {
    const numericValue = typeof card.value === 'number' ? card.value : parseInt(String(card.value), 10);
    return numericValue > 0;
  });

  // Alert Cards - Mixed (some real-time, some date-filtered) - filter out zero values for date-independent cards
  const alertCards = [
    {
      title: 'Kam qolgan',
      value: dashboardData?.inventory.lowStockCount || 0,
      icon: AlertTriangle,
      color: 'text-warning',
      bgColor: 'bg-warning/10',
      borderColor: 'border-warning/30',
      onClick: () => navigate('/admin/products?filter=low-stock'),
      dateIndependent: true,
    },
    {
      title: 'Tugagan',
      value: dashboardData?.inventory.outOfStockCount || 0,
      icon: PackageX,
      color: 'text-destructive',
      bgColor: 'bg-destructive/10',
      borderColor: 'border-destructive/30',
      onClick: () => navigate('/admin/products?filter=out-of-stock'),
      dateIndependent: true,
    },
    {
      title: 'Kirim',
      value: `${dashboardData?.inventory.stockIn.count || 0} / +${dashboardData?.inventory.stockIn.quantity || 0}`,
      subValue: dashboardData?.inventory.stockIn.value ? formatPrice(dashboardData.inventory.stockIn.value, 'uz') : '0 so\'m',
      icon: ArrowDownToLine,
      color: 'text-success',
      bgColor: 'bg-success/10',
      borderColor: 'border-success/30',
      onClick: () => navigate('/admin/inventory?type=in'),
    },
    {
      title: 'Chiqim',
      value: `${dashboardData?.inventory.stockOut.count || 0} / -${dashboardData?.inventory.stockOut.quantity || 0}`,
      subValue: dashboardData?.inventory.stockOut.value ? formatPrice(dashboardData.inventory.stockOut.value, 'uz') : '0 so\'m',
      icon: ArrowUpFromLine,
      color: 'text-destructive',
      bgColor: 'bg-destructive/10',
      borderColor: 'border-destructive/30',
      onClick: () => navigate('/admin/inventory?type=out'),
    },
  ].filter(card => {
    // Hide date-independent cards (Kam qolgan, Tugagan) if their value is 0
    if (card.dateIndependent) {
      const numericValue = typeof card.value === 'number' ? card.value : 0;
      return numericValue > 0;
    }
    return true;
  });

  // Credit summary cards - Date filtered
  const creditCards = [
    {
      title: 'Nasiya mijozlar',
      value: dashboardData?.credit.totalCustomers || 0,
      subValue: `${dashboardData?.credit.activeCustomers || 0} faol`,
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/30',
      onClick: () => navigate('/admin/nasiya/customers'),
    },
    {
      title: 'Shartnomalar',
      value: dashboardData?.credit.totalContracts || 0,
      subValue: `${dashboardData?.credit.activeContracts || 0} faol`,
      icon: FileText,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
      borderColor: 'border-primary/30',
      onClick: () => navigate('/admin/nasiya/contracts'),
    },
    {
      title: 'Jami nasiya',
      value: formatShortPrice(dashboardData?.credit.totalContractValue || 0),
      subValue: `Yig'ildi: ${formatShortPrice(dashboardData?.credit.totalPaidAmount || 0)}`,
      icon: CreditCard,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/30',
      onClick: () => navigate('/admin/nasiya/analytics'),
    },
    {
      title: 'Qolgan qarz',
      value: formatShortPrice(dashboardData?.credit.remainingDebt || 0),
      subValue: `${(dashboardData?.credit.collectionRate || 0).toFixed(1)}% yig'ildi`,
      icon: TrendingDown,
      color: dashboardData?.credit.remainingDebt ? 'text-destructive' : 'text-success',
      bgColor: dashboardData?.credit.remainingDebt ? 'bg-destructive/10' : 'bg-success/10',
      borderColor: dashboardData?.credit.remainingDebt ? 'border-destructive/30' : 'border-success/30',
      onClick: () => navigate('/admin/nasiya/analytics'),
    },
  ];

  // Sales summary cards - Date filtered (from orders)
  const salesCards = [
    {
      title: 'Jami savdo',
      value: formatShortPrice(dashboardData?.sales?.totalRevenue || 0),
      subValue: `${dashboardData?.sales?.totalOrders || 0} ta buyurtma`,
      icon: ShoppingCart,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
      borderColor: 'border-primary/30',
      onClick: () => navigate('/admin/orders'),
    },
    {
      title: 'Naqd savdo',
      value: formatShortPrice(dashboardData?.sales?.cashAmount || 0),
      subValue: `${dashboardData?.sales?.cashOrders || 0} ta buyurtma`,
      icon: Banknote,
      color: 'text-success',
      bgColor: 'bg-success/10',
      borderColor: 'border-success/30',
      onClick: () => navigate('/admin/orders?payment=cash'),
    },
    {
      title: 'Nasiya savdo',
      value: formatShortPrice(dashboardData?.sales?.nasiyaAmount || 0),
      subValue: `${dashboardData?.sales?.nasiyaOrders || 0} ta buyurtma`,
      icon: CreditCard,
      color: 'text-warning',
      bgColor: 'bg-warning/10',
      borderColor: 'border-warning/30',
      onClick: () => navigate('/admin/orders?payment=nasiya'),
    },
    {
      title: 'Sof foyda',
      value: formatShortPrice(dashboardData?.sales?.totalProfit || 0),
      subValue: 'Sotish - Tan narxi',
      icon: TrendingUp,
      color: (dashboardData?.sales?.totalProfit || 0) >= 0 ? 'text-success' : 'text-destructive',
      bgColor: (dashboardData?.sales?.totalProfit || 0) >= 0 ? 'bg-success/10' : 'bg-destructive/10',
      borderColor: (dashboardData?.sales?.totalProfit || 0) >= 0 ? 'border-success/30' : 'border-destructive/30',
      onClick: () => navigate('/admin/orders'),
    },
  ];

  // Payment status cards - now clickable with drawer support
  const paymentStatusCards = [
    {
      title: "To'langan",
      value: formatShortPrice(dashboardData?.sales?.paidAmount || 0),
      rawValue: dashboardData?.sales?.paidAmount || 0,
      icon: BadgeCheck,
      color: 'text-success',
      bgColor: 'bg-success/10',
      borderColor: 'border-success/30',
      onClick: () => setPaymentDrawerOpen(true),
      clickable: true,
    },
    {
      title: 'Qarzdorlik',
      // NOTE: Use total outstanding debt (all active contracts), not the date-range net debt
      value: formatShortPrice(dashboardData?.credit?.remainingDebt || 0),
      rawValue: dashboardData?.credit?.remainingDebt || 0,
      icon: Wallet,
      color: (dashboardData?.credit?.remainingDebt || 0) > 0 ? 'text-destructive' : 'text-success',
      bgColor: (dashboardData?.credit?.remainingDebt || 0) > 0 ? 'bg-destructive/10' : 'bg-success/10',
      borderColor: (dashboardData?.credit?.remainingDebt || 0) > 0 ? 'border-destructive/30' : 'border-success/30',
      badge: (dashboardData?.credit?.remainingDebt || 0) === 0 ? 'Qarz yo\'q' : undefined,
      onClick: () => setDebtDrawerOpen(true),
      clickable: true,
    },
  ];

  // Finance summary cards - Expenses (Date filtered)
  const financeCards = [
    {
      title: 'Jami rasxod',
      value: formatShortPrice(dashboardData?.expenses?.totalAmount || 0),
      subValue: `${dashboardData?.expenses?.count || 0} ta tranzaksiya`,
      icon: Receipt,
      color: 'text-destructive',
      bgColor: 'bg-destructive/10',
      borderColor: 'border-destructive/30',
      onClick: () => navigate('/admin/expenses'),
    },
    {
      title: 'Sof balans',
      value: formatShortPrice(
        (dashboardData?.sales?.totalRevenue || 0) - (dashboardData?.expenses?.totalAmount || 0)
      ),
      subValue: 'Savdo - Rasxod',
      icon: CircleDollarSign,
      color: ((dashboardData?.sales?.totalRevenue || 0) - (dashboardData?.expenses?.totalAmount || 0)) >= 0 
        ? 'text-success' 
        : 'text-destructive',
      bgColor: ((dashboardData?.sales?.totalRevenue || 0) - (dashboardData?.expenses?.totalAmount || 0)) >= 0 
        ? 'bg-success/10' 
        : 'bg-destructive/10',
      borderColor: ((dashboardData?.sales?.totalRevenue || 0) - (dashboardData?.expenses?.totalAmount || 0)) >= 0 
        ? 'border-success/30' 
        : 'border-destructive/30',
      onClick: () => navigate('/admin/expenses'),
    },
  ];

  return (
    <>
      <Helmet>
        <title>Dashboard | Admin Panel</title>
      </Helmet>

      <div className="space-y-6">
        {/* Supplier Debt Alert Banner */}
        {dashboardData?.supplierDebts && dashboardData.supplierDebts.totalDebt > 0 && (
          <Card 
            className="border-2 border-red-500/50 bg-gradient-to-r from-red-500/10 to-red-500/5 cursor-pointer hover:shadow-lg transition-all"
            onClick={() => navigate('/admin/inventory?type=in&filter=debt')}
          >
            <CardContent className="flex items-center justify-between p-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/20 animate-pulse">
                  <Truck className="h-6 w-6 text-red-600" />
                </div>
                <div>
                  <p className="font-semibold text-red-800 dark:text-red-300">
                    Yetkazib beruvchilarga qarzingiz bor!
                  </p>
                  <p className="text-sm text-red-600 dark:text-red-400">
                    {dashboardData.supplierDebts.debtCount} ta kirim bo'yicha jami{' '}
                    <strong>{formatPrice(dashboardData.supplierDebts.totalDebt)}</strong> qarz to'lanmagan
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2 text-red-600 hover:text-red-700 hover:bg-red-100 dark:hover:bg-red-900/30"
                  onClick={(e) => {
                    e.stopPropagation();
                    // Hide the alert temporarily (could save to localStorage for persistence)
                    const alertElement = e.currentTarget.closest('.border-red-500\\/50');
                    if (alertElement) {
                      (alertElement as HTMLElement).style.display = 'none';
                    }
                  }}
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </Button>
                <Badge variant="outline" className="bg-red-100 text-red-700 border-red-300 dark:bg-red-950 dark:text-red-300 gap-1">
                  <DollarSign className="h-3 w-3" />
                  Qarzdor
                </Badge>
                <ChevronRight className="h-5 w-5 text-red-500" />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Pending Customers Alert Banner */}
        {dashboardData?.pendingCustomers && dashboardData.pendingCustomers > 0 && (
          <Card 
            className="border-2 border-amber-500/50 bg-gradient-to-r from-amber-500/10 to-amber-500/5 cursor-pointer hover:shadow-lg transition-all"
            onClick={() => navigate('/admin/nasiya/pending')}
          >
            <CardContent className="flex items-center justify-between p-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/20 animate-pulse">
                  <UserPlus className="h-6 w-6 text-amber-600" />
                </div>
                <div>
                  <p className="font-semibold text-amber-800 dark:text-amber-300">
                    {dashboardData.pendingCustomers} ta mijoz tasdiqlash kutmoqda
                  </p>
                  <p className="text-sm text-amber-600 dark:text-amber-400">
                    Yangi ro'yxatdan o'tgan mijozlarni ko'rish va tasdiqlash
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-950 dark:text-amber-300 gap-1">
                  <Clock className="h-3 w-3" />
                  Kutilmoqda
                </Badge>
                <ChevronRight className="h-5 w-5 text-amber-500" />
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">Ombor va nasiya statistikasi</p>
          </div>
          <div className="flex items-center gap-3">
            <DateRangeFilter
              dateRange={dateRange}
              onDateRangeChange={setDateRange}
              preset={datePreset}
              onPresetChange={setDatePreset}
            />
          </div>
        </div>

        {/* Selected Date Range Indicator */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span>Ko'rsatilmoqda: <strong className="text-foreground">{getDateRangeLabel()}</strong></span>
          <span className="text-xs">({format(dateRange.from, 'dd.MM.yyyy')} - {format(dateRange.to, 'dd.MM.yyyy')})</span>
        </div>

        {/* Main KPI Cards - Real-time Inventory */}
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
            <Activity className="h-3 w-3" /> Real-time ma'lumotlar
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpiCards.map((stat) => (
              <Card 
                key={stat.title} 
                className={cn(
                  "cursor-pointer transition-all hover:shadow-md hover:scale-[1.02] border-2",
                  stat.borderColor
                )}
                onClick={stat.onClick}
              >
                <CardContent className="flex items-center gap-4 p-5">
                  <div className={cn("flex h-12 w-12 items-center justify-center rounded-xl", stat.bgColor)}>
                    <stat.icon className={cn("h-6 w-6", stat.color)} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">{stat.title}</p>
                    {dataLoading ? (
                      <Skeleton className="h-8 w-16" />
                    ) : (
                      <p className="font-display text-2xl font-bold">{typeof stat.value === 'number' ? stat.value.toLocaleString() : stat.value}</p>
                    )}
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground/50" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Alert & Stock Movement Cards - Mixed */}
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
            <Warehouse className="h-3 w-3" /> Ombor harakati ({getDateRangeLabel()})
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {alertCards.map((stat) => (
              <Card 
                key={stat.title} 
                className={cn(
                  "cursor-pointer transition-all hover:shadow-md hover:scale-[1.02] border",
                  stat.borderColor
                )}
                onClick={stat.onClick}
              >
                <CardContent className="flex items-center gap-3 p-4">
                  <div className={cn("flex h-10 w-10 items-center justify-center rounded-lg", stat.bgColor)}>
                    <stat.icon className={cn("h-5 w-5", stat.color)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground">{stat.title}</p>
                    <p className="font-display text-lg font-bold truncate">{stat.value}</p>
                    {stat.subValue && (
                      <p className="text-xs text-muted-foreground">{stat.subValue}</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Sales Summary Cards - Date filtered (from orders) */}
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
            <ShoppingCart className="h-3 w-3" /> Savdo statistikasi ({getDateRangeLabel()})
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {salesCards.map((stat) => (
              <Card 
                key={stat.title} 
                className={cn(
                  "cursor-pointer transition-all hover:shadow-md hover:scale-[1.02] border-2",
                  stat.borderColor
                )}
                onClick={stat.onClick}
              >
                <CardContent className="flex items-center gap-4 p-5">
                  <div className={cn("flex h-12 w-12 items-center justify-center rounded-xl", stat.bgColor)}>
                    <stat.icon className={cn("h-6 w-6", stat.color)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-muted-foreground">{stat.title}</p>
                    {dataLoading ? (
                      <Skeleton className="h-8 w-24" />
                    ) : (
                      <p className="font-display text-2xl font-bold truncate">{stat.value}</p>
                    )}
                    {stat.subValue && (
                      <p className="text-xs text-muted-foreground">{stat.subValue}</p>
                    )}
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground/50" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Payment Status Summary with Donut Chart */}
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
            <BadgeCheck className="h-3 w-3" /> To'lov holati ({getDateRangeLabel()})
          </p>
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Payment Status Cards with integrated mini chart */}
            <div className="lg:col-span-2 grid gap-4 sm:grid-cols-2">
              {paymentStatusCards.map((stat) => (
                <Card 
                  key={stat.title} 
                  className={cn(
                    "transition-all border-2 cursor-pointer hover:shadow-md hover:scale-[1.02]",
                    stat.borderColor
                  )}
                  onClick={stat.onClick}
                >
                  <CardContent className="flex items-center gap-4 p-5">
                    <div className={cn("flex h-12 w-12 items-center justify-center rounded-xl", stat.bgColor)}>
                      <stat.icon className={cn("h-6 w-6", stat.color)} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-muted-foreground">{stat.title}</p>
                      {dataLoading ? (
                        <Skeleton className="h-8 w-24" />
                      ) : (
                        <p className="font-display text-2xl font-bold truncate">{stat.value}</p>
                      )}
                      {stat.badge && (
                        <Badge variant="default" className="mt-1 bg-success hover:bg-success/90">
                          {stat.badge}
                        </Badge>
                      )}
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted-foreground/50" />
                  </CardContent>
                </Card>
              ))}
            </div>
            
            {/* Payment Distribution Donut Chart */}
            <Card className="border-2 border-primary/30">
              <CardHeader className="pb-0 pt-4">
                <CardTitle className="text-sm flex items-center gap-2">
                  <CircleDollarSign className="h-4 w-4 text-primary" />
                  To'lov taqsimoti
                </CardTitle>
              </CardHeader>
              <CardContent className="pb-4">
                {(() => {
                  const paidAmount = dashboardData?.sales?.paidAmount || 0;
                  // Use total outstanding debt so it works even when the debt drawer isn't opened (lazy-loaded)
                  const debtAmount = dashboardData?.credit?.remainingDebt || 0;
                  const totalAmount = paidAmount + debtAmount;
                  
                  if (totalAmount === 0) {
                    return (
                      <div className="flex h-[160px] items-center justify-center">
                        <p className="text-muted-foreground text-sm">Ma'lumot yo'q</p>
                      </div>
                    );
                  }
                  
                  const paymentDistributionData = [
                    { 
                      name: "To'langan", 
                      value: paidAmount, 
                      color: 'hsl(var(--success))',
                      percent: ((paidAmount / totalAmount) * 100).toFixed(0)
                    },
                    { 
                      name: 'Qarzdorlik', 
                      value: debtAmount, 
                      color: 'hsl(var(--destructive))',
                      percent: ((debtAmount / totalAmount) * 100).toFixed(0)
                    },
                  ].filter(item => item.value > 0);
                  
                  return (
                    <ResponsiveContainer width="100%" height={160}>
                      <PieChart>
                        <Pie
                          data={paymentDistributionData}
                          cx="50%"
                          cy="50%"
                          innerRadius={35}
                          outerRadius={60}
                          fill="#8884d8"
                          paddingAngle={3}
                          dataKey="value"
                          label={({ name, percent }) => `${name} (${percent}%)`}
                          labelLine={false}
                        >
                          {paymentDistributionData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(value: number) => [formatPrice(value, 'uz'), 'Summa']}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  );
                })()}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Sales by Payment Method (Naqd vs Nasiya) */}
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
            <ShoppingCart className="h-3 w-3" /> Savdo turi bo'yicha taqsimot
          </p>
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Naqd and Nasiya cards */}
            <div className="lg:col-span-2 grid gap-4 sm:grid-cols-2">
              <Card 
                className="cursor-pointer transition-all hover:shadow-md hover:scale-[1.02] border-2 border-success/30"
                onClick={() => navigate('/admin/orders?payment=cash')}
              >
                <CardContent className="flex items-center gap-4 p-5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success/10">
                    <Banknote className="h-6 w-6 text-success" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-muted-foreground">Naqd savdo</p>
                    {dataLoading ? (
                      <Skeleton className="h-8 w-24" />
                    ) : (
                      <p className="font-display text-2xl font-bold truncate">
                        {formatShortPrice(dashboardData?.sales?.cashAmount || 0)}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {dashboardData?.sales?.cashOrders || 0} ta buyurtma
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground/50" />
                </CardContent>
              </Card>
              
              <Card 
                className="cursor-pointer transition-all hover:shadow-md hover:scale-[1.02] border-2 border-warning/30"
                onClick={() => navigate('/admin/orders?payment=nasiya')}
              >
                <CardContent className="flex items-center gap-4 p-5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning/10">
                    <CreditCard className="h-6 w-6 text-warning" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-muted-foreground">Nasiya savdo</p>
                    {dataLoading ? (
                      <Skeleton className="h-8 w-24" />
                    ) : (
                      <p className="font-display text-2xl font-bold truncate">
                        {formatShortPrice(dashboardData?.sales?.nasiyaAmount || 0)}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {dashboardData?.sales?.nasiyaOrders || 0} ta buyurtma
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground/50" />
                </CardContent>
              </Card>
            </div>
            
            {/* Sales Distribution Donut Chart */}
            <Card className="border-2 border-primary/30">
              <CardHeader className="pb-0 pt-4">
                <CardTitle className="text-sm flex items-center gap-2">
                  <CircleDollarSign className="h-4 w-4 text-primary" />
                  Savdo taqsimoti
                </CardTitle>
              </CardHeader>
              <CardContent className="pb-4">
                {dashboardData?.sales?.salesByPaymentMethod && dashboardData.sales.salesByPaymentMethod.length > 0 ? (
                  <ResponsiveContainer width="100%" height={160}>
                    <PieChart>
                      <Pie
                        data={dashboardData.sales.salesByPaymentMethod}
                        cx="50%"
                        cy="50%"
                        innerRadius={35}
                        outerRadius={60}
                        fill="#8884d8"
                        paddingAngle={3}
                        dataKey="value"
                        label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                        labelLine={false}
                      >
                        {dashboardData.sales.salesByPaymentMethod.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: number) => [formatPrice(value, 'uz'), 'Summa']}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-[160px] items-center justify-center">
                    <p className="text-muted-foreground text-sm">Ma'lumot yo'q</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Credit Summary Cards */}
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
            <CreditCard className="h-3 w-3" /> Nasiya statistikasi
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {creditCards.map((stat) => (
              <Card 
                key={stat.title} 
                className={cn(
                  "cursor-pointer transition-all hover:shadow-md hover:scale-[1.02] border",
                  stat.borderColor
                )}
                onClick={stat.onClick}
              >
                <CardContent className="flex items-center gap-3 p-4">
                  <div className={cn("flex h-10 w-10 items-center justify-center rounded-lg", stat.bgColor)}>
                    <stat.icon className={cn("h-5 w-5", stat.color)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground">{stat.title}</p>
                    <p className="font-display text-lg font-bold truncate">{stat.value}</p>
                    {stat.subValue && (
                      <p className="text-xs text-muted-foreground">{stat.subValue}</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Finance Summary Cards - Date filtered */}
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
            <Receipt className="h-3 w-3" /> Moliya ({getDateRangeLabel()})
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {financeCards.map((stat) => (
              <Card 
                key={stat.title} 
                className={cn(
                  "cursor-pointer transition-all hover:shadow-md hover:scale-[1.02] border",
                  stat.borderColor
                )}
                onClick={stat.onClick}
              >
                <CardContent className="flex items-center gap-3 p-4">
                  <div className={cn("flex h-10 w-10 items-center justify-center rounded-lg", stat.bgColor)}>
                    <stat.icon className={cn("h-5 w-5", stat.color)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground">{stat.title}</p>
                    <p className="font-display text-lg font-bold truncate">{stat.value}</p>
                    {stat.subValue && (
                      <p className="text-xs text-muted-foreground">{stat.subValue}</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
            <DollarSign className="h-3 w-3" /> Joriy holat (real-time)
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Warehouse Value */}
            <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <DollarSign className="h-5 w-5 text-primary" />
                  Ombor qiymati
                </CardTitle>
                <CardDescription>Barcha mahsulotlarning umumiy qiymati</CardDescription>
              </CardHeader>
              <CardContent>
                {dataLoading ? (
                  <Skeleton className="h-14 w-64" />
                ) : (
                  <p className="font-display text-4xl font-bold text-primary">
                    {formatPrice(dashboardData?.inventory.totalValue || 0, 'uz')}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Low Stock Alert Panel */}
            <Card className={cn(
              "border-2",
              (dashboardData?.inventory.lowStockCount || 0) > 0 ? "border-warning/50" : "border-muted"
            )}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className={cn("h-5 w-5", (dashboardData?.inventory.lowStockCount || 0) > 0 ? "text-warning" : "text-muted-foreground")} />
                  <div>
                    <CardTitle className="text-lg">Kam qolgan mahsulotlar</CardTitle>
                    <CardDescription>{dashboardData?.inventory.lowStockCount || 0} ta mahsulot kam qolgan</CardDescription>
                  </div>
                </div>
                {(dashboardData?.inventory.lowStockProducts?.length || 0) > 0 && (
                  <Button variant="ghost" size="sm" onClick={() => navigate('/admin/products?filter=low-stock')}>
                    Hammasi
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                )}
              </CardHeader>
              <CardContent className="max-h-[200px] overflow-y-auto">
                {dashboardData?.inventory.lowStockProducts && dashboardData.inventory.lowStockProducts.length > 0 ? (
                  <div className="space-y-2">
                    {dashboardData.inventory.lowStockProducts.slice(0, 5).map((product) => (
                      <div 
                        key={product.id} 
                        className="flex items-center justify-between rounded-lg bg-muted/50 p-3 cursor-pointer hover:bg-muted transition-colors"
                        onClick={() => navigate(`/admin/products?search=${product.sku}`)}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate">{product.name_uz}</p>
                          <p className="text-xs text-muted-foreground">{product.sku}</p>
                        </div>
                        <div className="flex items-center gap-2 ml-2">
                          <Badge variant={product.quantity === 0 ? 'destructive' : 'secondary'} className="whitespace-nowrap">
                            {product.quantity} / {product.min_stock_level}
                          </Badge>
                          <div className={cn(
                            "h-2 w-2 rounded-full",
                            product.quantity === 0 ? "bg-destructive" : "bg-warning"
                          )} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-6 text-muted-foreground">
                    <Package className="h-8 w-8 mb-2 opacity-50" />
                    <p>Kam qolgan mahsulot yo'q</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Sales Charts Row */}
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Daily Sales Area Chart */}
          <Card className="border-2 border-primary/20">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Kunlik savdo
                </CardTitle>
                <CardDescription>Savdo hajmi dinamikasi ({getDateRangeLabel()})</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate('/admin/orders')}>
                Buyurtmalar
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              {dashboardData?.sales?.salesByDay && dashboardData.sales.salesByDay.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={dashboardData.sales.salesByDay}>
                    <defs>
                      <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                    <YAxis 
                      tick={{ fontSize: 12 }} 
                      tickFormatter={(value) => formatShortPrice(value)}
                    />
                    <Tooltip 
                      formatter={(value: number, name: string) => {
                        if (name === 'amount') return [formatPrice(value, 'uz'), 'Summa'];
                        return [value, 'Buyurtmalar'];
                      }}
                      labelFormatter={(label) => `Kun: ${label}`}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="amount" 
                      stroke="hsl(var(--primary))" 
                      fillOpacity={1} 
                      fill="url(#colorSales)" 
                      strokeWidth={2}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="count" 
                      stroke="hsl(var(--success))" 
                      strokeWidth={2}
                      dot={{ fill: 'hsl(var(--success))', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-[280px] items-center justify-center">
                  <p className="text-muted-foreground">Ma'lumot yo'q</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Orders by Status Pie Chart */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5 text-primary" />
                  Buyurtmalar holati
                </CardTitle>
                <CardDescription>Status bo'yicha taqsimot</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate('/admin/orders')}>
                Hammasi
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              {dashboardData?.sales?.ordersByStatus && dashboardData.sales.ordersByStatus.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={dashboardData.sales.ordersByStatus}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    >
                      {dashboardData.sales.ordersByStatus.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number) => [`${value} ta buyurtma`, 'Soni']}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-[280px] items-center justify-center">
                  <p className="text-muted-foreground">Ma'lumot yo'q</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Inventory Charts Row */}
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Products by Brand Pie Chart */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg">Brendlar bo'yicha mahsulotlar</CardTitle>
                <CardDescription>Har bir brenddagi mahsulotlar soni</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate('/admin/brands')}>
                Brendlar
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              {dashboardData?.productsByBrand && dashboardData.productsByBrand.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={dashboardData.productsByBrand}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                      onClick={(data) => navigate(`/admin/products?brand=${data.id}`)}
                      style={{ cursor: 'pointer' }}
                    >
                      {dashboardData.productsByBrand.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number) => [`${value} ta mahsulot`, 'Soni']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-[280px] items-center justify-center">
                  <p className="text-muted-foreground">Ma'lumot yo'q</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Stock IN/OUT Line Chart */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg">Ombor harakatlari ({getDateRangeLabel()})</CardTitle>
                <CardDescription>Kirim va chiqim statistikasi</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate('/admin/inventory')}>
                Tarix
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              {dashboardData?.inventory.movementsByDay && dashboardData.inventory.movementsByDay.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={dashboardData.inventory.movementsByDay}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Kirim" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Chiqim" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-[280px] items-center justify-center">
                  <p className="text-muted-foreground">Ma'lumot yo'q</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              <div>
                <CardTitle className="text-lg">So'nggi ombor harakatlari</CardTitle>
                <CardDescription>Oxirgi kirim va chiqimlar</CardDescription>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate('/admin/inventory')}>
              Barcha tarix
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            {recentMovements && recentMovements.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {recentMovements.map((movement) => (
                  <div 
                    key={movement.id} 
                    className={cn(
                      "flex items-center justify-between rounded-lg border p-3 cursor-pointer transition-all hover:shadow-md",
                      movement.movement_type === 'in' 
                        ? "border-success/30 bg-success/5 hover:bg-success/10" 
                        : "border-destructive/30 bg-destructive/5 hover:bg-destructive/10"
                    )}
                    onClick={() => setSelectedMovement(movement)}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {movement.movement_type === 'in' ? (
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-success/20 shrink-0">
                          <ArrowDownToLine className="h-4 w-4 text-success" />
                        </div>
                      ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-destructive/20 shrink-0">
                          <ArrowUpFromLine className="h-4 w-4 text-destructive" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-medium truncate">{movement.product?.name_uz}</p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(movement.created_at), 'dd.MM.yyyy')}
                        </p>
                      </div>
                    </div>
                    <Badge 
                      className={cn(
                        "shrink-0 ml-2",
                        movement.movement_type === 'in' ? "bg-success hover:bg-success/90" : ""
                      )}
                      variant={movement.movement_type === 'in' ? 'default' : 'destructive'}
                    >
                      {movement.movement_type === 'in' ? '+' : '-'}{movement.quantity}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                <Activity className="h-8 w-8 mb-2 opacity-50" />
                <p>Hozircha harakatlar yo'q</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Movement Detail Modal */}
      <Dialog open={!!selectedMovement} onOpenChange={() => setSelectedMovement(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedMovement?.movement_type === 'in' ? (
                <Badge className="bg-success">
                  <ArrowDownToLine className="mr-1 h-3 w-3" />
                  Kirim
                </Badge>
              ) : (
                <Badge variant="destructive">
                  <ArrowUpFromLine className="mr-1 h-3 w-3" />
                  Chiqim
                </Badge>
              )}
              Harakat tafsilotlari
            </DialogTitle>
          </DialogHeader>

          {selectedMovement && (
            <div className="space-y-4">
              <div className="rounded-lg border bg-muted/30 p-4">
                <h4 className="font-semibold text-lg">{selectedMovement.product?.name_uz}</h4>
                <p className="font-mono text-sm text-muted-foreground">{selectedMovement.product?.sku}</p>
                <div className="mt-2 flex gap-2">
                  {selectedMovement.product?.brand && (
                    <Badge variant="outline">{selectedMovement.product.brand.name_uz}</Badge>
                  )}
                  {selectedMovement.product?.category && (
                    <Badge variant="outline">{selectedMovement.product.category.name_uz}</Badge>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Sana va vaqt</Label>
                  <p className="font-medium">
                    {format(new Date(selectedMovement.stock_date || selectedMovement.created_at), 'dd.MM.yyyy HH:mm')}
                  </p>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Miqdor</Label>
                  <p className={cn(
                    "text-lg font-bold",
                    selectedMovement.movement_type === 'in' ? 'text-success' : 'text-destructive'
                  )}>
                    {selectedMovement.movement_type === 'in' ? '+' : '-'}{selectedMovement.quantity} dona
                  </p>
                </div>

                {selectedMovement.purchase_price && (
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Birlik narxi</Label>
                    <p className="font-medium">{formatPrice(selectedMovement.purchase_price, 'uz')}</p>
                  </div>
                )}

                {selectedMovement.total_amount && (
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Jami summa</Label>
                    <p className="font-medium text-primary">{formatPrice(selectedMovement.total_amount, 'uz')}</p>
                  </div>
                )}

                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Sabab</Label>
                  <p className="font-medium">{getReasonLabel(selectedMovement)}</p>
                </div>

                {selectedMovement.supplier && (
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Yetkazib beruvchi</Label>
                    <p className="font-medium">{selectedMovement.supplier}</p>
                  </div>
                )}

                {selectedMovement.document_number && (
                  <div className="space-y-1 col-span-2">
                    <Label className="text-xs text-muted-foreground">Hujjat raqami</Label>
                    <p className="font-mono font-medium">{selectedMovement.document_number}</p>
                  </div>
                )}
              </div>

              {selectedMovement.comment && (
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Izoh</Label>
                  <p className="rounded-md border bg-muted/30 p-3 text-sm">{selectedMovement.comment}</p>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => {
                    setSelectedMovement(null);
                    navigate('/admin/inventory');
                  }}
                >
                  <Eye className="mr-2 h-4 w-4" />
                  Barcha tarixni ko'rish
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Payment Details Drawer */}
      <PaymentDetailsDrawer
        open={paymentDrawerOpen}
        onOpenChange={setPaymentDrawerOpen}
        payments={paymentDetails || []}
        totalAmount={dashboardData?.sales?.paidAmount || 0}
        isLoading={paymentLoading}
      />

      {/* Debt Details Drawer */}
      <DebtDetailsDrawer
        open={debtDrawerOpen}
        onOpenChange={setDebtDrawerOpen}
        debts={debtDetails || []}
        totalDebt={debtDetails?.reduce((sum, d) => sum + d.remaining_debt, 0) || 0}
        supplierDebts={dashboardData?.supplierDebts?.debts || []}
        totalSupplierDebt={dashboardData?.supplierDebts?.totalDebt || 0}
        isLoading={debtLoading}
      />
    </>
  );
};

export default Dashboard;

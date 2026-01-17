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
  Clock
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPrice, cn } from '@/lib/utils';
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
  LineChart,
  Line,
  Legend,
} from 'recharts';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';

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

  const today = new Date();
  const todayStart = startOfDay(today).toISOString();
  const todayEnd = endOfDay(today).toISOString();

  // Main statistics
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const [brandsRes, categoriesRes, productsRes] = await Promise.all([
        supabase.from('brands').select('id', { count: 'exact', head: true }),
        supabase.from('categories').select('id', { count: 'exact', head: true }),
        supabase.from('products').select('id, quantity, min_stock_level, purchase_price'),
      ]);

      const products = productsRes.data || [];
      const totalStock = products.reduce((sum, p) => sum + (p.quantity || 0), 0);
      const lowStockProducts = products.filter(p => p.quantity > 0 && p.quantity <= p.min_stock_level);
      const outOfStockProducts = products.filter(p => p.quantity === 0);
      const totalValue = products.reduce((sum, p) => sum + ((p.quantity || 0) * Number(p.purchase_price || 0)), 0);

      return {
        brands: brandsRes.count || 0,
        categories: categoriesRes.count || 0,
        products: products.length,
        totalStock,
        lowStockCount: lowStockProducts.length,
        outOfStockCount: outOfStockProducts.length,
        totalValue,
      };
    },
  });

  // Pending customers count
  const { data: pendingCustomersCount } = useQuery({
    queryKey: ['pending-customers-count'],
    queryFn: async () => {
      const { count, error } = await supabase
        .from('customers')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending');
      
      if (error) throw error;
      return count || 0;
    },
  });

  // Today's stock movements
  const { data: todayStats } = useQuery({
    queryKey: ['today-stock-stats'],
    queryFn: async () => {
      const { data } = await supabase
        .from('stock_movements')
        .select('movement_type, quantity, purchase_price, total_amount')
        .gte('created_at', todayStart)
        .lte('created_at', todayEnd);

      const movements = data || [];
      const inMovements = movements.filter(m => m.movement_type === 'in');
      const outMovements = movements.filter(m => m.movement_type === 'out');

      return {
        inCount: inMovements.length,
        inQuantity: inMovements.reduce((sum, m) => sum + m.quantity, 0),
        inValue: inMovements.reduce((sum, m) => sum + (m.total_amount || m.quantity * (m.purchase_price || 0)), 0),
        outCount: outMovements.length,
        outQuantity: outMovements.reduce((sum, m) => sum + m.quantity, 0),
        outValue: outMovements.reduce((sum, m) => sum + (m.total_amount || 0), 0),
      };
    },
  });

  // Low stock products
  const { data: lowStockProducts } = useQuery({
    queryKey: ['low-stock-products'],
    queryFn: async () => {
      const { data } = await supabase
        .from('products')
        .select(`
          id, name_uz, sku, quantity, min_stock_level,
          brand:brands(name_uz),
          category:categories(name_uz)
        `)
        .order('quantity', { ascending: true })
        .limit(10);

      return data?.filter(p => p.quantity <= p.min_stock_level) || [];
    },
  });

  // Products by brand for pie chart
  const { data: productsByBrand } = useQuery({
    queryKey: ['products-by-brand'],
    queryFn: async () => {
      const { data } = await supabase
        .from('brands')
        .select(`id, name_uz, products:products(id)`);

      return data?.map(b => ({
        id: b.id,
        name: b.name_uz,
        value: b.products?.length || 0,
      })).filter(b => b.value > 0) || [];
    },
  });

  // Stock movements for last 30 days chart
  const { data: movementsByDay } = useQuery({
    queryKey: ['movements-by-day'],
    queryFn: async () => {
      const thirtyDaysAgo = subDays(new Date(), 30).toISOString();
      const { data } = await supabase
        .from('stock_movements')
        .select('movement_type, quantity, created_at')
        .gte('created_at', thirtyDaysAgo)
        .order('created_at', { ascending: true });

      // Group by day
      const grouped: Record<string, { in: number; out: number }> = {};
      (data || []).forEach(m => {
        const day = format(new Date(m.created_at), 'dd.MM');
        if (!grouped[day]) grouped[day] = { in: 0, out: 0 };
        if (m.movement_type === 'in') {
          grouped[day].in += m.quantity;
        } else {
          grouped[day].out += m.quantity;
        }
      });

      return Object.entries(grouped).map(([day, values]) => ({
        day,
        Kirim: values.in,
        Chiqim: values.out,
      }));
    },
  });

  // Recent stock movements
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

  // KPI Cards
  const kpiCards = [
    {
      title: 'Brendlar',
      value: stats?.brands || 0,
      icon: Building2,
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/30',
      onClick: () => navigate('/admin/brands'),
    },
    {
      title: 'Kategoriyalar',
      value: stats?.categories || 0,
      icon: FolderTree,
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/30',
      onClick: () => navigate('/admin/categories'),
    },
    {
      title: 'Mahsulotlar',
      value: stats?.products || 0,
      icon: Package,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
      borderColor: 'border-primary/30',
      onClick: () => navigate('/admin/products'),
    },
    {
      title: 'Umumiy zaxira',
      value: stats?.totalStock || 0,
      icon: Warehouse,
      color: 'text-violet-500',
      bgColor: 'bg-violet-500/10',
      borderColor: 'border-violet-500/30',
      onClick: () => navigate('/admin/inventory'),
    },
  ];

  const alertCards = [
    {
      title: 'Kam qolgan',
      value: stats?.lowStockCount || 0,
      icon: AlertTriangle,
      color: 'text-warning',
      bgColor: 'bg-warning/10',
      borderColor: 'border-warning/30',
      onClick: () => navigate('/admin/products?filter=low-stock'),
    },
    {
      title: 'Tugagan',
      value: stats?.outOfStockCount || 0,
      icon: PackageX,
      color: 'text-destructive',
      bgColor: 'bg-destructive/10',
      borderColor: 'border-destructive/30',
      onClick: () => navigate('/admin/products?filter=out-of-stock'),
    },
    {
      title: 'Bugun kirim',
      value: `${todayStats?.inCount || 0} / +${todayStats?.inQuantity || 0}`,
      subValue: todayStats?.inValue ? formatPrice(todayStats.inValue, 'uz') : '0 so\'m',
      icon: ArrowDownToLine,
      color: 'text-success',
      bgColor: 'bg-success/10',
      borderColor: 'border-success/30',
      onClick: () => navigate('/admin/inventory?type=in&date=today'),
    },
    {
      title: 'Bugun chiqim',
      value: `${todayStats?.outCount || 0} / -${todayStats?.outQuantity || 0}`,
      subValue: todayStats?.outValue ? formatPrice(todayStats.outValue, 'uz') : '0 so\'m',
      icon: ArrowUpFromLine,
      color: 'text-destructive',
      bgColor: 'bg-destructive/10',
      borderColor: 'border-destructive/30',
      onClick: () => navigate('/admin/inventory?type=out&date=today'),
    },
  ];

  return (
    <>
      <Helmet>
        <title>Dashboard | Admin Panel</title>
      </Helmet>

      <div className="space-y-6">
        {/* Pending Customers Alert Banner */}
        {pendingCustomersCount && pendingCustomersCount > 0 && (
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
                    {pendingCustomersCount} ta mijoz tasdiqlash kutmoqda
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

        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">Ombor va mahsulotlar statistikasi</p>
          </div>
          <Badge variant="outline" className="gap-1">
            <Calendar className="h-3 w-3" />
            {format(new Date(), 'dd.MM.yyyy')}
          </Badge>
        </div>

        {/* Main KPI Cards */}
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
                  {statsLoading ? (
                    <Skeleton className="h-8 w-16" />
                  ) : (
                    <p className="font-display text-2xl font-bold">{stat.value.toLocaleString()}</p>
                  )}
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground/50" />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Alert & Today Stats Cards */}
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

        {/* Warehouse Value & Low Stock */}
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
              {statsLoading ? (
                <Skeleton className="h-14 w-64" />
              ) : (
                <p className="font-display text-4xl font-bold text-primary">
                  {formatPrice(stats?.totalValue || 0, 'uz')}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Low Stock Alert Panel */}
          <Card className={cn(
            "border-2",
            (stats?.lowStockCount || 0) > 0 ? "border-warning/50" : "border-muted"
          )}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className={cn("h-5 w-5", (stats?.lowStockCount || 0) > 0 ? "text-warning" : "text-muted-foreground")} />
                <div>
                  <CardTitle className="text-lg">Kam qolgan mahsulotlar</CardTitle>
                  <CardDescription>{stats?.lowStockCount || 0} ta mahsulot kam qolgan</CardDescription>
                </div>
              </div>
              {(lowStockProducts?.length || 0) > 0 && (
                <Button variant="ghost" size="sm" onClick={() => navigate('/admin/products?filter=low-stock')}>
                  Hammasi
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              )}
            </CardHeader>
            <CardContent className="max-h-[200px] overflow-y-auto">
              {lowStockProducts && lowStockProducts.length > 0 ? (
                <div className="space-y-2">
                  {lowStockProducts.slice(0, 5).map((product) => (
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

        {/* Charts Row */}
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
              {productsByBrand && productsByBrand.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={productsByBrand}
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
                      {productsByBrand.map((_, index) => (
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
                <CardTitle className="text-lg">Ombor harakatlari (30 kun)</CardTitle>
                <CardDescription>Kirim va chiqim statistikasi</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate('/admin/inventory')}>
                Tarix
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              {movementsByDay && movementsByDay.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={movementsByDay}>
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
    </>
  );
};

export default Dashboard;

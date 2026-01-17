import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format, subDays, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  ShoppingCart, 
  Package, 
  Users,
  Calendar,
  Download,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  LineChart,
  Line,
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
} from 'recharts';
import { cn, formatPrice } from '@/lib/utils';

const COLORS = ['#f97316', '#3b82f6', '#22c55e', '#eab308', '#ef4444', '#8b5cf6'];

const Analytics: React.FC = () => {
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'custom'>('week');
  const [dateFrom, setDateFrom] = useState(format(subDays(new Date(), 7), 'yyyy-MM-dd'));
  const [dateTo, setDateTo] = useState(format(new Date(), 'yyyy-MM-dd'));

  const getDateRange = () => {
    const today = new Date();
    switch (period) {
      case 'today':
        return { from: format(today, 'yyyy-MM-dd'), to: format(today, 'yyyy-MM-dd') };
      case 'week':
        return { from: format(subDays(today, 7), 'yyyy-MM-dd'), to: format(today, 'yyyy-MM-dd') };
      case 'month':
        return { from: format(startOfMonth(today), 'yyyy-MM-dd'), to: format(endOfMonth(today), 'yyyy-MM-dd') };
      case 'custom':
        return { from: dateFrom, to: dateTo };
    }
  };

  const range = getDateRange();

  // Main analytics data
  const { data: analytics, isLoading } = useQuery({
    queryKey: ['sales-analytics', period, dateFrom, dateTo],
    queryFn: async () => {
      const { from, to } = range;
      
      // Current period orders
      const { data: orders } = await supabase
        .from('orders')
        .select('id, total_amount, status, created_at, delivery_type')
        .gte('created_at', `${from}T00:00:00`)
        .lte('created_at', `${to}T23:59:59`);

      // Previous period for comparison
      const daysDiff = Math.ceil((new Date(to).getTime() - new Date(from).getTime()) / (1000 * 60 * 60 * 24)) + 1;
      const prevFrom = format(subDays(new Date(from), daysDiff), 'yyyy-MM-dd');
      const prevTo = format(subDays(new Date(from), 1), 'yyyy-MM-dd');

      const { data: prevOrders } = await supabase
        .from('orders')
        .select('id, total_amount, status')
        .gte('created_at', `${prevFrom}T00:00:00`)
        .lte('created_at', `${prevTo}T23:59:59`);

      // Order items for product analysis
      const { data: orderItems } = await supabase
        .from('order_items')
        .select(`
          quantity,
          subtotal,
          product_name,
          product_id,
          orders!inner(created_at, status)
        `)
        .gte('orders.created_at', `${from}T00:00:00`)
        .lte('orders.created_at', `${to}T23:59:59`)
        .not('orders.status', 'eq', 'cancelled');

      const currentOrders = orders || [];
      const previousOrders = prevOrders || [];
      const items = orderItems || [];

      // Calculate metrics
      const totalOrders = currentOrders.filter(o => o.status !== 'cancelled').length;
      const totalRevenue = currentOrders
        .filter(o => o.status !== 'cancelled')
        .reduce((sum, o) => sum + Number(o.total_amount), 0);
      const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
      const totalProductsSold = items.reduce((sum, i) => sum + i.quantity, 0);

      // Previous period metrics for comparison
      const prevTotalOrders = previousOrders.filter(o => o.status !== 'cancelled').length;
      const prevTotalRevenue = previousOrders
        .filter(o => o.status !== 'cancelled')
        .reduce((sum, o) => sum + Number(o.total_amount), 0);

      // Growth calculations
      const ordersGrowth = prevTotalOrders > 0 
        ? ((totalOrders - prevTotalOrders) / prevTotalOrders) * 100 
        : 0;
      const revenueGrowth = prevTotalRevenue > 0 
        ? ((totalRevenue - prevTotalRevenue) / prevTotalRevenue) * 100 
        : 0;

      // Delivery type breakdown (using delivery_type instead of payment_method)
      const paymentMethods = currentOrders.reduce((acc, o) => {
        const method = o.delivery_type || 'pickup';
        acc[method] = (acc[method] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      // Top products
      const productSales = items.reduce((acc, item) => {
        if (!acc[item.product_id]) {
          acc[item.product_id] = { 
            name: item.product_name, 
            quantity: 0, 
            revenue: 0 
          };
        }
        acc[item.product_id].quantity += item.quantity;
        acc[item.product_id].revenue += Number(item.subtotal);
        return acc;
      }, {} as Record<string, { name: string; quantity: number; revenue: number }>);

      const topProducts = Object.entries(productSales)
        .map(([id, data]) => ({ id, ...data }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);

      return {
        totalOrders,
        totalRevenue,
        avgOrderValue,
        totalProductsSold,
        ordersGrowth,
        revenueGrowth,
        paymentMethods,
        topProducts,
        cancelledOrders: currentOrders.filter(o => o.status === 'cancelled').length,
        completedOrders: currentOrders.filter(o => o.status === 'completed').length,
      };
    },
  });

  // Daily revenue chart data
  const { data: dailyData } = useQuery({
    queryKey: ['daily-revenue', period, dateFrom, dateTo],
    queryFn: async () => {
      const { from, to } = range;
      
      const { data: orders } = await supabase
        .from('orders')
        .select('total_amount, created_at, status')
        .gte('created_at', `${from}T00:00:00`)
        .lte('created_at', `${to}T23:59:59`)
        .not('status', 'eq', 'cancelled');

      const grouped: Record<string, { revenue: number; orders: number }> = {};
      (orders || []).forEach(o => {
        const day = format(new Date(o.created_at), 'dd.MM');
        if (!grouped[day]) grouped[day] = { revenue: 0, orders: 0 };
        grouped[day].revenue += Number(o.total_amount);
        grouped[day].orders += 1;
      });

      return Object.entries(grouped).map(([day, data]) => ({
        day,
        revenue: data.revenue,
        orders: data.orders,
      }));
    },
  });

  // Top customers - using orders aggregation since customers table is new
  const { data: topCustomers } = useQuery({
    queryKey: ['top-customers'],
    queryFn: async () => {
      const { data } = await supabase
        .from('orders')
        .select('customer_name, phone, total_amount, status')
        .not('status', 'eq', 'cancelled');
      
      // Aggregate by phone
      const customerMap: Record<string, { full_name: string; phone: string; total_orders: number; total_spent: number }> = {};
      (data || []).forEach(o => {
        if (!customerMap[o.phone]) {
          customerMap[o.phone] = { full_name: o.customer_name, phone: o.phone, total_orders: 0, total_spent: 0 };
        }
        customerMap[o.phone].total_orders += 1;
        customerMap[o.phone].total_spent += Number(o.total_amount);
      });
      
      return Object.values(customerMap)
        .sort((a, b) => b.total_spent - a.total_spent)
        .slice(0, 10)
        .map((c, i) => ({ id: String(i), ...c }));
    },
  });

  const exportToExcel = () => {
    // Simple CSV export
    const headers = ['Ko\'rsatkich', 'Qiymat'];
    const rows = [
      ['Jami buyurtmalar', analytics?.totalOrders || 0],
      ['Jami daromad', analytics?.totalRevenue || 0],
      ["O'rtacha buyurtma", analytics?.avgOrderValue || 0],
      ['Sotilgan mahsulotlar', analytics?.totalProductsSold || 0],
    ];
    
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `analytics-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
  };

  const paymentMethodLabels: Record<string, string> = {
    pickup: 'Olib ketish',
    delivery: 'Yetkazib berish',
  };

  const paymentChartData = analytics?.paymentMethods 
    ? Object.entries(analytics.paymentMethods).map(([method, count]) => ({
        name: paymentMethodLabels[method] || method,
        value: count,
      }))
    : [];

  return (
    <>
      <Helmet>
        <title>Sotuvlar analitikasi | Admin Panel</title>
      </Helmet>

      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold">Sotuvlar analitikasi</h1>
            <p className="text-muted-foreground">Biznes ko'rsatkichlarini tahlil qiling</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <Select value={period} onValueChange={(v) => setPeriod(v as typeof period)}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Bugun</SelectItem>
                <SelectItem value="week">Hafta</SelectItem>
                <SelectItem value="month">Oy</SelectItem>
                <SelectItem value="custom">Boshqa</SelectItem>
              </SelectContent>
            </Select>

            {period === 'custom' && (
              <>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-40"
                />
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-40"
                />
              </>
            )}

            <Button variant="outline" onClick={exportToExcel}>
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-2 border-primary/20">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Jami daromad</CardTitle>
              <DollarSign className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatPrice(analytics?.totalRevenue || 0, 'uz')}
              </div>
              <div className={cn(
                "flex items-center text-xs",
                (analytics?.revenueGrowth || 0) >= 0 ? "text-green-500" : "text-red-500"
              )}>
                {(analytics?.revenueGrowth || 0) >= 0 ? (
                  <ArrowUp className="mr-1 h-3 w-3" />
                ) : (
                  <ArrowDown className="mr-1 h-3 w-3" />
                )}
                {Math.abs(analytics?.revenueGrowth || 0).toFixed(1)}% oldingi davrga nisbatan
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Buyurtmalar</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics?.totalOrders || 0}</div>
              <div className={cn(
                "flex items-center text-xs",
                (analytics?.ordersGrowth || 0) >= 0 ? "text-green-500" : "text-red-500"
              )}>
                {(analytics?.ordersGrowth || 0) >= 0 ? (
                  <ArrowUp className="mr-1 h-3 w-3" />
                ) : (
                  <ArrowDown className="mr-1 h-3 w-3" />
                )}
                {Math.abs(analytics?.ordersGrowth || 0).toFixed(1)}%
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">O'rtacha buyurtma</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatPrice(analytics?.avgOrderValue || 0, 'uz')}
              </div>
              <p className="text-xs text-muted-foreground">
                {analytics?.completedOrders || 0} yakunlangan
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Sotilgan mahsulotlar</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics?.totalProductsSold || 0}</div>
              <p className="text-xs text-muted-foreground">
                {analytics?.cancelledOrders || 0} bekor qilingan
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Daily Revenue Chart */}
          <Card className="col-span-full lg:col-span-1">
            <CardHeader>
              <CardTitle>Kunlik daromad</CardTitle>
              <CardDescription>Tanlangan davr bo'yicha daromad dinamikasi</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={dailyData || []}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="day" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip 
                    formatter={(value: number) => formatPrice(value, 'uz')}
                    labelClassName="text-foreground"
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))' 
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="revenue" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    dot={{ fill: 'hsl(var(--primary))' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Orders Count Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Buyurtmalar soni</CardTitle>
              <CardDescription>Kunlik buyurtmalar</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={dailyData || []}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="day" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))' 
                    }}
                  />
                  <Bar dataKey="orders" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Payment Methods */}
          <Card>
            <CardHeader>
              <CardTitle>To'lov usullari</CardTitle>
              <CardDescription>Buyurtmalar to'lov usuli bo'yicha</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={paymentChartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {paymentChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Top Products */}
          <Card>
            <CardHeader>
              <CardTitle>Top mahsulotlar</CardTitle>
              <CardDescription>Eng ko'p sotilgan mahsulotlar</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mahsulot</TableHead>
                    <TableHead className="text-right">Miqdor</TableHead>
                    <TableHead className="text-right">Daromad</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {analytics?.topProducts?.slice(0, 5).map((product, index) => (
                    <TableRow key={product.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="h-6 w-6 rounded-full p-0 justify-center">
                            {index + 1}
                          </Badge>
                          <span className="truncate max-w-[150px]">{product.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">{product.quantity}</TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatPrice(product.revenue, 'uz')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        {/* Top Customers */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Top mijozlar
            </CardTitle>
            <CardDescription>Eng ko'p xarid qilgan mijozlar</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Ism</TableHead>
                  <TableHead>Telefon</TableHead>
                  <TableHead className="text-right">Buyurtmalar</TableHead>
                  <TableHead className="text-right">Jami sarflangan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topCustomers?.map((customer, index) => (
                  <TableRow key={customer.id}>
                    <TableCell>
                      <Badge variant={index < 3 ? 'default' : 'outline'}>{index + 1}</Badge>
                    </TableCell>
                    <TableCell className="font-medium">{customer.full_name}</TableCell>
                    <TableCell>{customer.phone}</TableCell>
                    <TableCell className="text-right">{customer.total_orders}</TableCell>
                    <TableCell className="text-right font-semibold text-primary">
                      {formatPrice(customer.total_spent, 'uz')}
                    </TableCell>
                  </TableRow>
                ))}
                {(!topCustomers || topCustomers.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                      Mijozlar topilmadi
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default Analytics;

import React from 'react';
import { Helmet } from 'react-helmet-async';
import { 
  Building2, 
  FolderTree, 
  Package, 
  Warehouse, 
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  ArrowDownToLine,
  ArrowUpFromLine
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPrice } from '@/lib/utils';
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
} from 'recharts';

const COLORS = ['#f97316', '#3b82f6', '#22c55e', '#eab308', '#ef4444', '#8b5cf6'];

const Dashboard: React.FC = () => {
  // Statistikalar
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const [brandsRes, categoriesRes, productsRes] = await Promise.all([
        supabase.from('brands').select('id', { count: 'exact', head: true }),
        supabase.from('categories').select('id', { count: 'exact', head: true }),
        supabase.from('products').select('id, quantity, min_stock_level, selling_price'),
      ]);

      const products = productsRes.data || [];
      const totalStock = products.reduce((sum, p) => sum + (p.quantity || 0), 0);
      const lowStockProducts = products.filter(p => p.quantity <= p.min_stock_level);
      const totalValue = products.reduce((sum, p) => sum + (p.quantity * Number(p.selling_price)), 0);

      return {
        brands: brandsRes.count || 0,
        categories: categoriesRes.count || 0,
        products: products.length,
        totalStock,
        lowStockCount: lowStockProducts.length,
        totalValue,
      };
    },
  });

  // Kam qolgan mahsulotlar
  const { data: lowStockProducts } = useQuery({
    queryKey: ['low-stock-products'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select(`
          id, name_uz, sku, quantity, min_stock_level,
          brand:brands(name_uz),
          category:categories(name_uz)
        `)
        .lte('quantity', 10)
        .order('quantity', { ascending: true })
        .limit(5);

      if (error) throw error;
      return data;
    },
  });

  // Brendlar bo'yicha mahsulotlar
  const { data: productsByBrand } = useQuery({
    queryKey: ['products-by-brand'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('brands')
        .select(`
          name_uz,
          products:products(id)
        `);

      if (error) throw error;
      return data?.map(b => ({
        name: b.name_uz,
        value: b.products?.length || 0,
      })).filter(b => b.value > 0) || [];
    },
  });

  // So'nggi stock harakatlari
  const { data: recentMovements } = useQuery({
    queryKey: ['recent-stock-movements'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('stock_movements')
        .select(`
          id, movement_type, quantity, created_at,
          product:products(name_uz, sku)
        `)
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) throw error;
      return data;
    },
  });

  const statsCards = [
    {
      title: 'Brendlar',
      value: stats?.brands || 0,
      icon: Building2,
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
    },
    {
      title: 'Kategoriyalar',
      value: stats?.categories || 0,
      icon: FolderTree,
      color: 'text-green-500',
      bgColor: 'bg-green-500/10',
    },
    {
      title: 'Mahsulotlar',
      value: stats?.products || 0,
      icon: Package,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      title: 'Umumiy zaxira',
      value: stats?.totalStock || 0,
      icon: Warehouse,
      color: 'text-purple-500',
      bgColor: 'bg-purple-500/10',
    },
  ];

  return (
    <>
      <Helmet>
        <title>Dashboard | Admin Panel</title>
      </Helmet>

      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Ombor va mahsulotlar statistikasi</p>
        </div>

        {/* Statistika kartochkalari */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statsCards.map((stat) => (
            <Card key={stat.title}>
              <CardContent className="flex items-center gap-4 p-6">
                <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${stat.bgColor}`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{stat.title}</p>
                  {statsLoading ? (
                    <Skeleton className="h-8 w-16" />
                  ) : (
                    <p className="font-display text-2xl font-bold">{stat.value.toLocaleString()}</p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Ogohlantirish va umumiy qiymat */}
        <div className="grid gap-4 md:grid-cols-2">
          {/* Kam qolgan mahsulotlar ogohlantirishi */}
          <Card className="border-warning/50">
            <CardHeader className="flex flex-row items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              <div>
                <CardTitle className="text-lg">Kam qolgan mahsulotlar</CardTitle>
                <CardDescription>{stats?.lowStockCount || 0} ta mahsulot kam qolgan</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {lowStockProducts && lowStockProducts.length > 0 ? (
                <div className="space-y-3">
                  {lowStockProducts.map((product) => (
                    <div key={product.id} className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
                      <div>
                        <p className="font-medium">{product.name_uz}</p>
                        <p className="text-xs text-muted-foreground">{product.sku}</p>
                      </div>
                      <Badge variant={product.quantity === 0 ? 'destructive' : 'secondary'}>
                        {product.quantity} dona
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">Kam qolgan mahsulot yo'q</p>
              )}
            </CardContent>
          </Card>

          {/* Umumiy qiymat */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Ombor qiymati</CardTitle>
              <CardDescription>Barcha mahsulotlarning umumiy qiymati</CardDescription>
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-12 w-48" />
              ) : (
                <p className="font-display text-3xl font-bold text-primary">
                  {formatPrice(stats?.totalValue || 0, 'uz')}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Grafiklar */}
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Brendlar bo'yicha */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Brendlar bo'yicha mahsulotlar</CardTitle>
            </CardHeader>
            <CardContent>
              {productsByBrand && productsByBrand.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={productsByBrand}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    >
                      {productsByBrand.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-[250px] items-center justify-center">
                  <p className="text-muted-foreground">Ma'lumot yo'q</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* So'nggi harakatlar */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">So'nggi ombor harakatlari</CardTitle>
            </CardHeader>
            <CardContent>
              {recentMovements && recentMovements.length > 0 ? (
                <div className="space-y-3">
                  {recentMovements.map((movement) => (
                    <div key={movement.id} className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
                      <div className="flex items-center gap-3">
                        {movement.movement_type === 'in' ? (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-success/10">
                            <ArrowDownToLine className="h-4 w-4 text-success" />
                          </div>
                        ) : (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-destructive/10">
                            <ArrowUpFromLine className="h-4 w-4 text-destructive" />
                          </div>
                        )}
                        <div>
                          <p className="font-medium">{movement.product?.name_uz}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(movement.created_at).toLocaleDateString('uz-UZ')}
                          </p>
                        </div>
                      </div>
                      <Badge variant={movement.movement_type === 'in' ? 'default' : 'secondary'}>
                        {movement.movement_type === 'in' ? '+' : '-'}{movement.quantity}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">Hozircha harakatlar yo'q</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
};

export default Dashboard;

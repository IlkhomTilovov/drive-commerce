import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { AlertTriangle, Check, Package, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from 'sonner';

interface StockAlert {
  id: string;
  product_id: string;
  alert_type: string;
  is_resolved: boolean;
  resolved_at: string | null;
  created_at: string;
  product: {
    name_uz: string;
    sku: string;
    quantity: number;
    min_stock_level: number;
    brand: { name_uz: string } | null;
    category: { name_uz: string } | null;
  };
}

const StockAlerts: React.FC = () => {
  const queryClient = useQueryClient();

  // Using any type since stock_alerts table is new
  const { data: alerts, isLoading } = useQuery({
    queryKey: ['stock-alerts'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('stock_alerts')
        .select(`
          *,
          product:products(
            name_uz,
            sku,
            quantity,
            min_stock_level,
            brand:brands(name_uz),
            category:categories(name_uz)
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as StockAlert[];
    },
  });

  const resolveMutation = useMutation({
    mutationFn: async (alertId: string) => {
      const { error } = await (supabase as any)
        .from('stock_alerts')
        .update({ 
          is_resolved: true, 
          resolved_at: new Date().toISOString() 
        })
        .eq('id', alertId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-alerts'] });
      toast.success('Ogohlantirish yechildi deb belgilandi');
    },
    onError: () => {
      toast.error('Xatolik yuz berdi');
    },
  });

  const unresolvedAlerts = alerts?.filter(a => !a.is_resolved) || [];
  const resolvedAlerts = alerts?.filter(a => a.is_resolved) || [];

  const alertTypeLabels: Record<string, string> = {
    low_stock: 'Kam qolgan',
    out_of_stock: 'Tugagan',
  };

  return (
    <>
      <Helmet>
        <title>Zaxira ogohlantirishlari | Admin Panel</title>
      </Helmet>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Zaxira ogohlantirishlari</h1>
            <p className="text-muted-foreground">Kam qolgan va tugagan mahsulotlar</p>
          </div>
          <Badge variant={unresolvedAlerts.length > 0 ? 'destructive' : 'secondary'} className="text-lg px-4 py-2">
            {unresolvedAlerts.length} ta faol ogohlantirish
          </Badge>
        </div>

        {/* Active Alerts */}
        <Card className="border-warning/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-warning">
              <AlertTriangle className="h-5 w-5" />
              Faol ogohlantirishlar
            </CardTitle>
            <CardDescription>Bu mahsulotlarni zaxira qilish kerak</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mahsulot</TableHead>
                  <TableHead>Brend / Kategoriya</TableHead>
                  <TableHead className="text-center">Joriy / Min</TableHead>
                  <TableHead>Turi</TableHead>
                  <TableHead>Sana</TableHead>
                  <TableHead className="text-right">Amallar</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      Yuklanmoqda...
                    </TableCell>
                  </TableRow>
                ) : unresolvedAlerts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <Check className="h-8 w-8 text-green-500" />
                        <p>Barcha mahsulotlar yetarli miqdorda</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  unresolvedAlerts.map((alert) => (
                    <TableRow key={alert.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{alert.product?.name_uz}</p>
                          <p className="text-sm text-muted-foreground font-mono">{alert.product?.sku}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <p>{alert.product?.brand?.name_uz}</p>
                          <p className="text-muted-foreground">{alert.product?.category?.name_uz}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge 
                          variant={alert.product?.quantity === 0 ? 'destructive' : 'secondary'}
                          className="font-mono"
                        >
                          {alert.product?.quantity} / {alert.product?.min_stock_level}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {alertTypeLabels[alert.alert_type] || alert.alert_type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {format(new Date(alert.created_at), 'dd.MM.yyyy HH:mm')}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="sm" asChild>
                            <Link to="/admin/stock-in">
                              Kirim
                              <ArrowRight className="ml-1 h-3 w-3" />
                            </Link>
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => resolveMutation.mutate(alert.id)}
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Resolved Alerts */}
        {resolvedAlerts.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Check className="h-5 w-5 text-green-500" />
                Yechilgan ogohlantirishlar
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mahsulot</TableHead>
                    <TableHead>Turi</TableHead>
                    <TableHead>Yaratilgan</TableHead>
                    <TableHead>Yechilgan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {resolvedAlerts.slice(0, 10).map((alert) => (
                    <TableRow key={alert.id} className="opacity-60">
                      <TableCell>
                        <div>
                          <p className="font-medium">{alert.product?.name_uz}</p>
                          <p className="text-sm text-muted-foreground font-mono">{alert.product?.sku}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {alertTypeLabels[alert.alert_type] || alert.alert_type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {format(new Date(alert.created_at), 'dd.MM.yyyy HH:mm')}
                      </TableCell>
                      <TableCell>
                        {alert.resolved_at && format(new Date(alert.resolved_at), 'dd.MM.yyyy HH:mm')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
};

export default StockAlerts;

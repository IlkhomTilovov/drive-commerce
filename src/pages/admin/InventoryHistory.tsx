import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { ArrowDownToLine, ArrowUpFromLine, Search, Loader2, Download } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { formatPrice } from '@/lib/utils';

const InventoryHistory: React.FC = () => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const { data: movements, isLoading } = useQuery({
    queryKey: ['stock-movements', search, typeFilter],
    queryFn: async () => {
      let query = supabase
        .from('stock_movements')
        .select(`
          *,
          product:products(
            name_uz, sku,
            brand:brands(name_uz),
            category:categories(name_uz)
          )
        `)
        .order('created_at', { ascending: false })
        .limit(100);

      if (typeFilter && typeFilter !== 'all') {
        query = query.eq('movement_type', typeFilter as 'in' | 'out');
      }

      const { data, error } = await query;
      if (error) throw error;

      // Client-side search
      if (search) {
        const searchLower = search.toLowerCase();
        return data.filter(m =>
          m.product?.name_uz?.toLowerCase().includes(searchLower) ||
          m.product?.sku?.toLowerCase().includes(searchLower)
        );
      }

      return data;
    },
  });

  const reasonLabels: Record<string, string> = {
    sale: 'Sotish',
    damaged: 'Shikastlangan',
    transfer: "O'tkazma",
    other: 'Boshqa',
  };

  const handleExport = () => {
    if (!movements) return;

    const headers = ['Sana', 'Mahsulot', 'Artikul', 'Turi', 'Miqdor', 'Sabab', 'Izoh'];
    const rows = movements.map(m => [
      new Date(m.created_at).toLocaleDateString('uz-UZ'),
      m.product?.name_uz || '',
      m.product?.sku || '',
      m.movement_type === 'in' ? 'Kirim' : 'Chiqim',
      m.quantity,
      m.reason ? reasonLabels[m.reason] || m.reason : '-',
      m.comment || '-',
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `inventar_tarixi_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <Helmet>
        <title>Inventar tarixi | Admin Panel</title>
      </Helmet>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold">Inventar tarixi</h1>
            <p className="text-muted-foreground">Barcha ombor harakatlari</p>
          </div>
          <Button onClick={handleExport} variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            Excelga eksport
          </Button>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Mahsulot qidirish..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Turi" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Hammasi</SelectItem>
                  <SelectItem value="in">Kirim</SelectItem>
                  <SelectItem value="out">Chiqim</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sana</TableHead>
                      <TableHead>Turi</TableHead>
                      <TableHead>Mahsulot</TableHead>
                      <TableHead>Artikul</TableHead>
                      <TableHead>Miqdor</TableHead>
                      <TableHead>Narx</TableHead>
                      <TableHead>Sabab</TableHead>
                      <TableHead>Izoh</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {movements?.map((movement) => (
                      <TableRow key={movement.id}>
                        <TableCell className="whitespace-nowrap">
                          {new Date(movement.created_at).toLocaleDateString('uz-UZ')}
                          <span className="ml-2 text-xs text-muted-foreground">
                            {new Date(movement.created_at).toLocaleTimeString('uz-UZ', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </TableCell>
                        <TableCell>
                          {movement.movement_type === 'in' ? (
                            <Badge className="gap-1 bg-success">
                              <ArrowDownToLine className="h-3 w-3" />
                              Kirim
                            </Badge>
                          ) : (
                            <Badge variant="destructive" className="gap-1">
                              <ArrowUpFromLine className="h-3 w-3" />
                              Chiqim
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="font-medium">
                          {movement.product?.name_uz}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {movement.product?.sku}
                        </TableCell>
                        <TableCell>
                          <span className={movement.movement_type === 'in' ? 'text-success' : 'text-destructive'}>
                            {movement.movement_type === 'in' ? '+' : '-'}{movement.quantity}
                          </span>
                        </TableCell>
                        <TableCell>
                          {movement.purchase_price
                            ? formatPrice(movement.purchase_price, 'uz')
                            : '-'}
                        </TableCell>
                        <TableCell>
                          {movement.reason ? reasonLabels[movement.reason] || movement.reason : '-'}
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate">
                          {movement.comment || '-'}
                        </TableCell>
                      </TableRow>
                    ))}
                    {movements?.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                          Harakatlar topilmadi
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default InventoryHistory;

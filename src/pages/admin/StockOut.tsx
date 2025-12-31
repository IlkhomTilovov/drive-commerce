import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { ArrowUpFromLine, Loader2, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

const reasons = [
  { value: 'sale', label: 'Sotish' },
  { value: 'damaged', label: 'Shikastlangan' },
  { value: 'transfer', label: "O'tkazma" },
  { value: 'other', label: 'Boshqa' },
];

const StockOut: React.FC = () => {
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState<string>('');
  const [comment, setComment] = useState('');
  const [productSearch, setProductSearch] = useState('');

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: products } = useQuery({
    queryKey: ['products-for-stock-out', productSearch],
    queryFn: async () => {
      let query = supabase
        .from('products')
        .select('id, name_uz, sku, quantity')
        .gt('quantity', 0)
        .order('name_uz')
        .limit(50);

      if (productSearch) {
        query = query.or(`name_uz.ilike.%${productSearch}%,sku.ilike.%${productSearch}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const selectedProduct = products?.find(p => p.id === productId);

  const stockOutMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('stock_movements').insert({
        product_id: productId,
        movement_type: 'out',
        quantity: parseInt(quantity),
        reason: reason as 'sale' | 'damaged' | 'transfer' | 'other',
        comment: comment || null,
        created_by: user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products-for-stock-out'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['recent-stock-movements'] });
      setProductId('');
      setQuantity('');
      setReason('');
      setComment('');
      toast({ title: 'Chiqim muvaffaqiyatli amalga oshirildi!' });
    },
    onError: (error: Error) => {
      toast({ variant: 'destructive', title: 'Xatolik', description: error.message });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId || !quantity || !reason) {
      toast({ variant: 'destructive', title: "Barcha maydonlarni to'ldiring" });
      return;
    }

    const qty = parseInt(quantity);
    if (selectedProduct && qty > selectedProduct.quantity) {
      toast({ variant: 'destructive', title: 'Yetarli zaxira mavjud emas' });
      return;
    }

    stockOutMutation.mutate();
  };

  return (
    <>
      <Helmet>
        <title>Chiqim (Stock OUT) | Admin Panel</title>
      </Helmet>

      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold">Chiqim (Stock OUT)</h1>
          <p className="text-muted-foreground">Ombordan mahsulot chiqarish</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ArrowUpFromLine className="h-5 w-5 text-destructive" />
                Yangi chiqim
              </CardTitle>
              <CardDescription>Ombordan mahsulot chiqaring</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Mahsulotni qidirish</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Nom yoki artikul..."
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Mahsulot *</Label>
                  <Select value={productId} onValueChange={setProductId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Mahsulotni tanlang" />
                    </SelectTrigger>
                    <SelectContent>
                      {products?.map((product) => (
                        <SelectItem key={product.id} value={product.id}>
                          {product.name_uz} ({product.sku}) - {product.quantity} dona
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Miqdor *</Label>
                    <Input
                      type="number"
                      min="1"
                      max={selectedProduct?.quantity || 0}
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      placeholder="0"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Sabab *</Label>
                    <Select value={reason} onValueChange={setReason}>
                      <SelectTrigger>
                        <SelectValue placeholder="Sababni tanlang" />
                      </SelectTrigger>
                      <SelectContent>
                        {reasons.map((r) => (
                          <SelectItem key={r.value} value={r.value}>
                            {r.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Izoh</Label>
                  <Textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Qo'shimcha izoh..."
                    rows={3}
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full gap-2"
                  variant="destructive"
                  disabled={stockOutMutation.isPending}
                >
                  {stockOutMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowUpFromLine className="h-4 w-4" />
                  )}
                  Chiqimni amalga oshirish
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Selected Product Info */}
          {selectedProduct && (
            <Card>
              <CardHeader>
                <CardTitle>Tanlangan mahsulot</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Nomi</p>
                  <p className="font-medium">{selectedProduct.name_uz}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Artikul</p>
                  <p className="font-medium">{selectedProduct.sku}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Joriy zaxira</p>
                  <p className="font-display text-2xl font-bold text-primary">
                    {selectedProduct.quantity} dona
                  </p>
                </div>
                {quantity && parseInt(quantity) <= selectedProduct.quantity && (
                  <div className="rounded-lg bg-destructive/10 p-4">
                    <p className="text-sm text-muted-foreground">Chiqimdan keyin</p>
                    <p className="font-display text-2xl font-bold text-destructive">
                      {selectedProduct.quantity - parseInt(quantity || '0')} dona
                    </p>
                  </div>
                )}
                {quantity && parseInt(quantity) > selectedProduct.quantity && (
                  <div className="rounded-lg bg-destructive/10 p-4">
                    <p className="text-destructive">Yetarli zaxira mavjud emas!</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </>
  );
};

export default StockOut;

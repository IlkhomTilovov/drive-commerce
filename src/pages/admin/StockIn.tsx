import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { ArrowDownToLine, Loader2, Search } from 'lucide-react';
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

const StockIn: React.FC = () => {
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [supplier, setSupplier] = useState('');
  const [comment, setComment] = useState('');
  const [productSearch, setProductSearch] = useState('');

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: products } = useQuery({
    queryKey: ['products-for-stock', productSearch],
    queryFn: async () => {
      let query = supabase
        .from('products')
        .select('id, name_uz, sku, quantity')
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

  const stockInMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('stock_movements').insert({
        product_id: productId,
        movement_type: 'in',
        quantity: parseInt(quantity),
        purchase_price: purchasePrice ? parseFloat(purchasePrice) : null,
        supplier: supplier || null,
        comment: comment || null,
        created_by: user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products-for-stock'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['recent-stock-movements'] });
      setProductId('');
      setQuantity('');
      setPurchasePrice('');
      setSupplier('');
      setComment('');
      toast({ title: 'Kirim muvaffaqiyatli amalga oshirildi!' });
    },
    onError: (error: Error) => {
      toast({ variant: 'destructive', title: 'Xatolik', description: error.message });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId || !quantity) {
      toast({ variant: 'destructive', title: 'Mahsulot va miqdorni tanlang' });
      return;
    }
    stockInMutation.mutate();
  };

  return (
    <>
      <Helmet>
        <title>Kirim (Stock IN) | Admin Panel</title>
      </Helmet>

      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold">Kirim (Stock IN)</h1>
          <p className="text-muted-foreground">Omborga mahsulot kiritish</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ArrowDownToLine className="h-5 w-5 text-success" />
                Yangi kirim
              </CardTitle>
              <CardDescription>Omborga mahsulot qo'shing</CardDescription>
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
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      placeholder="0"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Kelish narxi</Label>
                    <Input
                      type="number"
                      min="0"
                      value={purchasePrice}
                      onChange={(e) => setPurchasePrice(e.target.value)}
                      placeholder="0"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Yetkazib beruvchi</Label>
                  <Input
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    placeholder="Yetkazib beruvchi nomi"
                  />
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
                  className="w-full gap-2 bg-success hover:bg-success/90"
                  disabled={stockInMutation.isPending}
                >
                  {stockInMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowDownToLine className="h-4 w-4" />
                  )}
                  Kirimni amalga oshirish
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
                {quantity && (
                  <div className="rounded-lg bg-success/10 p-4">
                    <p className="text-sm text-muted-foreground">Kirimdan keyin</p>
                    <p className="font-display text-2xl font-bold text-success">
                      {selectedProduct.quantity + parseInt(quantity || '0')} dona
                    </p>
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

export default StockIn;

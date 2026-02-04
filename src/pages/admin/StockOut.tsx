import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { ArrowUpFromLine, Loader2, Search, Package, AlertTriangle, Hash, Calendar, FileText, MessageSquare, ArrowRight, CheckCircle2, DollarSign } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';

const reasons = [
  { value: 'sale', label: 'Sotish / Sale', description: 'Mijozga sotish' },
  { value: 'damaged', label: 'Shikastlangan / Damaged', description: 'Nosoz yoki buzilgan mahsulot' },
  { value: 'transfer', label: "O'tkazma / Transfer", description: "Boshqa omborga o'tkazish" },
  { value: 'other', label: 'Boshqa / Other', description: 'Boshqa sabab' },
];

const StockOut: React.FC = () => {
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [reason, setReason] = useState<string>('');
  const [stockDate, setStockDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [documentNumber, setDocumentNumber] = useState('');
  const [comment, setComment] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ['products-for-stock-out', productSearch],
    queryFn: async () => {
      let query = supabase
        .from('products')
        .select('id, name_uz, name_ru, name_en, sku, quantity, min_stock_level, selling_price')
        .gt('quantity', 0)
        .order('name_uz')
        .limit(50);

      if (productSearch) {
        query = query.or(`name_uz.ilike.%${productSearch}%,name_ru.ilike.%${productSearch}%,sku.ilike.%${productSearch}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  // Auto-fill selling price when product is selected
  React.useEffect(() => {
    if (productId && products) {
      const product = products.find(p => p.id === productId);
      if (product && product.selling_price) {
        setSellingPrice(product.selling_price.toString());
      }
    }
  }, [productId, products]);

  const selectedProduct = products?.find(p => p.id === productId);
  const parsedQuantity = parseInt(quantity) || 0;
  const remainingStock = selectedProduct ? selectedProduct.quantity - parsedQuantity : 0;
  const isLowStock = selectedProduct && remainingStock < selectedProduct.min_stock_level;
  const isInvalidQuantity = parsedQuantity > (selectedProduct?.quantity || 0);
  const selectedReason = reasons.find(r => r.value === reason);

  const parsedSellingPrice = parseFloat(sellingPrice) || 0;

  const stockOutMutation = useMutation({
    mutationFn: async () => {
      const insertData = {
        product_id: productId,
        movement_type: 'out' as const,
        quantity: parsedQuantity,
        selling_price: parsedSellingPrice,
        reason: reason as 'sale' | 'damaged' | 'transfer' | 'other',
        stock_date: stockDate,
        document_number: documentNumber || null,
        comment: comment || null,
        created_by: user?.id,
      };

      const { error } = await supabase.from('stock_movements').insert(insertData as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products-for-stock-out'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['recent-stock-movements'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      resetForm();
      toast({ 
        title: 'Chiqim muvaffaqiyatli amalga oshirildi!',
        description: `${parsedQuantity} dona mahsulot ombordan chiqarildi.`
      });
    },
    onError: (error: Error) => {
      toast({ variant: 'destructive', title: 'Xatolik', description: error.message });
    },
  });

  const resetForm = () => {
    setProductId('');
    setQuantity('');
    setSellingPrice('');
    setReason('');
    setStockDate(format(new Date(), 'yyyy-MM-dd'));
    setDocumentNumber('');
    setComment('');
    setProductSearch('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!productId || !quantity || !reason) {
      toast({ variant: 'destructive', title: "Barcha majburiy maydonlarni to'ldiring" });
      return;
    }

    if (parsedQuantity <= 0) {
      toast({ variant: 'destructive', title: 'Miqdor 0 dan katta bo\'lishi kerak' });
      return;
    }

    if (isInvalidQuantity) {
      toast({ variant: 'destructive', title: 'Yetarli zaxira mavjud emas' });
      return;
    }

    setShowConfirmDialog(true);
  };

  const handleConfirm = () => {
    setShowConfirmDialog(false);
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
          <p className="text-muted-foreground">Ombordan mahsulot chiqarish va harakatni qayd etish</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Form - Takes 2 columns */}
          <Card className="lg:col-span-2">
            <CardHeader className="border-b bg-muted/30">
              <CardTitle className="flex items-center gap-2">
                <ArrowUpFromLine className="h-5 w-5 text-destructive" />
                Yangi chiqim
              </CardTitle>
              <CardDescription>Ombordan mahsulot chiqaring va tafsilotlarni kiriting</CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Section 1: Product Selection */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Package className="h-4 w-4" />
                    <span>1. Mahsulotni tanlang</span>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        placeholder="Mahsulot nomi yoki artikul bo'yicha qidirish..."
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        className="pl-10"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Mahsulot *</Label>
                      <Select value={productId} onValueChange={setProductId}>
                        <SelectTrigger className={!productId ? 'text-muted-foreground' : ''}>
                          <SelectValue placeholder="Mahsulotni tanlang" />
                        </SelectTrigger>
                        <SelectContent>
                          {productsLoading ? (
                            <div className="flex items-center justify-center py-4">
                              <Loader2 className="h-4 w-4 animate-spin" />
                            </div>
                          ) : products?.length === 0 ? (
                            <div className="py-4 text-center text-sm text-muted-foreground">
                              Mahsulot topilmadi
                            </div>
                          ) : (
                            products?.map((product) => (
                              <SelectItem key={product.id} value={product.id}>
                                <div className="flex items-center gap-2">
                                  <span className="font-medium">{product.name_uz}</span>
                                  <span className="text-muted-foreground">({product.sku})</span>
                                  <span className="ml-auto rounded bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                                    {product.quantity} dona
                                  </span>
                                </div>
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Section 2: Stock Out Details */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <FileText className="h-4 w-4" />
                    <span>2. Chiqim tafsilotlari</span>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="quantity">Miqdor *</Label>
                      <div className="relative">
                        <Hash className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="quantity"
                          type="number"
                          min="1"
                          max={selectedProduct?.quantity || 0}
                          value={quantity}
                          onChange={(e) => setQuantity(e.target.value)}
                          placeholder="0"
                          className={`pl-10 ${isInvalidQuantity ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                          required
                        />
                      </div>
                      {isInvalidQuantity && (
                        <p className="text-xs text-destructive flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          Maksimal: {selectedProduct?.quantity} dona
                        </p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Sabab *</Label>
                      <Select value={reason} onValueChange={setReason}>
                        <SelectTrigger className={!reason ? 'text-muted-foreground' : ''}>
                          <SelectValue placeholder="Sababni tanlang" />
                        </SelectTrigger>
                        <SelectContent>
                          {reasons.map((r) => (
                            <SelectItem key={r.value} value={r.value}>
                              <div className="flex flex-col">
                                <span>{r.label}</span>
                                <span className="text-xs text-muted-foreground">{r.description}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="sellingPrice">Chiqish narxi (1 dona) *</Label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="sellingPrice"
                          type="number"
                          min="0"
                          step="0.01"
                          value={sellingPrice}
                          onChange={(e) => setSellingPrice(e.target.value)}
                          placeholder="0"
                          className="pl-10"
                          required
                        />
                      </div>
                      {selectedProduct && parsedSellingPrice > 0 && parsedQuantity > 0 && (
                        <p className="text-xs text-muted-foreground">
                          Jami: {(parsedSellingPrice * parsedQuantity).toLocaleString()} so'm
                        </p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Sabab *</Label>
                      <Select value={reason} onValueChange={setReason}>
                        <SelectTrigger className={!reason ? 'text-muted-foreground' : ''}>
                          <SelectValue placeholder="Sababni tanlang" />
                        </SelectTrigger>
                        <SelectContent>
                          {reasons.map((r) => (
                            <SelectItem key={r.value} value={r.value}>
                              <div className="flex flex-col">
                                <span>{r.label}</span>
                                <span className="text-xs text-muted-foreground">{r.description}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="stockDate">Chiqim sanasi</Label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="stockDate"
                          type="date"
                          value={stockDate}
                          onChange={(e) => setStockDate(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="documentNumber">Buyurtma / Hujjat raqami</Label>
                      <div className="relative">
                        <FileText className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="documentNumber"
                          value={documentNumber}
                          onChange={(e) => setDocumentNumber(e.target.value)}
                          placeholder="ORD-001, INV-123..."
                          className="pl-10"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="comment">Izoh / Qo'shimcha ma'lumot</Label>
                    <div className="relative">
                      <MessageSquare className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Textarea
                        id="comment"
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Chiqim haqida qo'shimcha ma'lumot..."
                        rows={3}
                        className="pl-10 resize-none"
                      />
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Action Buttons */}
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                    className="flex-1"
                  >
                    Tozalash
                  </Button>
                  <Button
                    type="submit"
                    variant="destructive"
                    className="flex-1 gap-2"
                    disabled={stockOutMutation.isPending || !productId || !quantity || !reason || isInvalidQuantity}
                  >
                    {stockOutMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ArrowUpFromLine className="h-4 w-4" />
                    )}
                    Chiqimni tasdiqlash
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Right Panel - Stock Preview */}
          <div className="space-y-4">
            {/* Selected Product Summary */}
            {selectedProduct ? (
              <Card>
                <CardHeader className="border-b bg-muted/30 pb-3">
                  <CardTitle className="text-base">Tanlangan mahsulot</CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-3">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Mahsulot nomi</p>
                    <p className="font-medium">{selectedProduct.name_uz}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Artikul (SKU)</p>
                    <p className="font-mono text-sm">{selectedProduct.sku}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Joriy zaxira</p>
                    <p className="font-display text-2xl font-bold text-primary">
                      {selectedProduct.quantity} <span className="text-sm font-normal">dona</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Sotish narxi (standart)</p>
                    <p className="font-medium text-success">
                      {selectedProduct.selling_price?.toLocaleString() || 0} so'm
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <Package className="h-12 w-12 text-muted-foreground/30 mb-3" />
                  <p className="text-muted-foreground text-sm">
                    Mahsulotni tanlang
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Stock Preview */}
            {selectedProduct && parsedQuantity > 0 && (
              <Card className={isInvalidQuantity ? 'border-destructive' : isLowStock ? 'border-orange-500' : 'border-primary'}>
                <CardHeader className={`pb-3 ${isInvalidQuantity ? 'bg-destructive/10' : isLowStock ? 'bg-orange-500/10' : 'bg-primary/10'}`}>
                  <CardTitle className="text-base flex items-center gap-2">
                    {isInvalidQuantity ? (
                      <AlertTriangle className="h-4 w-4 text-destructive" />
                    ) : (
                      <ArrowUpFromLine className="h-4 w-4" />
                    )}
                    Zaxira ko'rinishi
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground mb-1">Joriy</p>
                      <p className="font-display text-xl font-bold">{selectedProduct.quantity}</p>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <span className="text-destructive font-medium">-{parsedQuantity}</span>
                      <ArrowRight className="h-4 w-4" />
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground mb-1">Qolgani</p>
                      <p className={`font-display text-xl font-bold ${isInvalidQuantity ? 'text-destructive' : isLowStock ? 'text-orange-500' : 'text-primary'}`}>
                        {isInvalidQuantity ? 'Xato!' : remainingStock}
                      </p>
                    </div>
                  </div>

                  {isInvalidQuantity && (
                    <div className="rounded-lg bg-destructive/10 p-3 text-center">
                      <p className="text-sm text-destructive font-medium">
                        Yetarli zaxira mavjud emas!
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Maksimal chiqarish mumkin: {selectedProduct.quantity} dona
                      </p>
                    </div>
                  )}

                  {!isInvalidQuantity && isLowStock && (
                    <div className="rounded-lg bg-orange-500/10 p-3 text-center">
                      <p className="text-sm text-orange-600 font-medium flex items-center justify-center gap-1">
                        <AlertTriangle className="h-4 w-4" />
                        Past zaxira ogohlantirishi
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Minimal zaxira: {selectedProduct.min_stock_level} dona
                      </p>
                    </div>
                  )}

                  {!isInvalidQuantity && !isLowStock && (
                    <div className="rounded-lg bg-primary/10 p-3 text-center">
                      <p className="text-sm text-primary font-medium flex items-center justify-center gap-1">
                        <CheckCircle2 className="h-4 w-4" />
                        Zaxira yetarli
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Reason Preview */}
            {selectedReason && (
              <Card className="bg-muted/30">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Chiqim sababi</p>
                  <p className="font-medium">{selectedReason.label}</p>
                  <p className="text-xs text-muted-foreground">{selectedReason.description}</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <ArrowUpFromLine className="h-5 w-5 text-destructive" />
              Chiqimni tasdiqlaysizmi?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4">
                <p>Quyidagi chiqimni amalga oshirishni tasdiqlang:</p>
                
                <div className="rounded-lg bg-muted p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Mahsulot:</span>
                    <span className="font-medium text-foreground">{selectedProduct?.name_uz}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Artikul:</span>
                    <span className="font-mono text-foreground">{selectedProduct?.sku}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Miqdor:</span>
                    <span className="font-bold text-destructive">-{parsedQuantity} dona</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Chiqish narxi (1 dona):</span>
                    <span className="font-medium text-foreground">{parsedSellingPrice.toLocaleString()} so'm</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Jami summa:</span>
                    <span className="font-bold text-success">{(parsedSellingPrice * parsedQuantity).toLocaleString()} so'm</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Sabab:</span>
                    <span className="text-foreground">{selectedReason?.label}</span>
                  </div>
                  {documentNumber && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Hujjat:</span>
                      <span className="text-foreground">{documentNumber}</span>
                    </div>
                  )}
                  <Separator className="my-2" />
                  <div className="flex justify-between font-medium">
                    <span className="text-muted-foreground">Qolgan zaxira:</span>
                    <span className={isLowStock ? 'text-orange-500' : 'text-primary'}>{remainingStock} dona</span>
                  </div>
                </div>

                {isLowStock && (
                  <div className="rounded-lg bg-orange-500/10 p-3 text-center">
                    <p className="text-sm text-orange-600 font-medium flex items-center justify-center gap-1">
                      <AlertTriangle className="h-4 w-4" />
                      Bu chiqimdan keyin zaxira kam bo'ladi
                    </p>
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-2"
            >
              <CheckCircle2 className="h-4 w-4" />
              Tasdiqlash
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default StockOut;

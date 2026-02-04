import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { ArrowDownToLine, Loader2, Search, Package, TrendingUp, Calculator, AlertTriangle, CheckCircle2, Calendar, FileText, Truck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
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

const STOCK_IN_REASONS = [
  { value: 'supplier_purchase', label: "Yetkazib beruvchidan xarid" },
  { value: 'returned_product', label: "Qaytarilgan mahsulot" },
  { value: 'warehouse_refill', label: "Ombor to'ldirish" },
  { value: 'inventory_adjustment', label: "Inventarizatsiya tuzatish" },
  { value: 'other', label: "Boshqa" },
] as const;

const StockIn: React.FC = () => {
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [supplier, setSupplier] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [reasonIn, setReasonIn] = useState<string>('');
  const [stockDate, setStockDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [comment, setComment] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ['products-for-stock', productSearch],
    queryFn: async () => {
      let query = supabase
        .from('products')
        .select('id, name_uz, sku, quantity, min_stock_level, purchase_price')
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
  const quantityNum = parseInt(quantity || '0');
  const priceNum = parseFloat(purchasePrice || '0');
  const paidAmountNum = parseFloat(paidAmount || '0');
  const totalAmount = quantityNum * priceNum;
  const remainingDebt = Math.max(0, totalAmount - paidAmountNum);
  const isPaidExceeded = paidAmountNum > totalAmount && totalAmount > 0;
  const isFullyPaid = totalAmount > 0 && remainingDebt === 0 && !isPaidExceeded;
  const newStock = (selectedProduct?.quantity || 0) + quantityNum;

  const stockInMutation = useMutation({
    mutationFn: async () => {
      // Using type assertion since new columns may not be in generated types yet
      const insertData = {
        product_id: productId,
        movement_type: 'in' as const,
        quantity: quantityNum,
        purchase_price: priceNum > 0 ? priceNum : 0,
        total_amount: totalAmount > 0 ? totalAmount : 0,
        paid_amount: paidAmountNum > 0 ? paidAmountNum : 0,
        remaining_debt: remainingDebt > 0 ? remainingDebt : 0,
        payment_status: remainingDebt > 0 ? 'pending' : 'paid',
        supplier: supplier || null,
        document_number: documentNumber || null,
        reason_in: reasonIn || null,
        stock_date: stockDate ? new Date(stockDate).toISOString() : new Date().toISOString(),
        comment: comment || null,
        created_by: user?.id,
      };
      const { error } = await supabase.from('stock_movements').insert(insertData as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products-for-stock'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['recent-stock-movements'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      resetForm();
      toast({
        title: 'Kirim muvaffaqiyatli!',
        description: `${quantityNum} dona mahsulot omborga qo'shildi.`,
      });
    },
    onError: (error: Error) => {
      toast({ variant: 'destructive', title: 'Xatolik', description: error.message });
    },
  });

  const resetForm = () => {
    setProductId('');
    setQuantity('');
    setPurchasePrice('');
    setPaidAmount('');
    setSupplier('');
    setDocumentNumber('');
    setReasonIn('');
    setStockDate(format(new Date(), 'yyyy-MM-dd'));
    setComment('');
    setProductSearch('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!productId) {
      toast({ variant: 'destructive', title: 'Mahsulotni tanlang' });
      return;
    }
    if (!quantity || quantityNum <= 0) {
      toast({ variant: 'destructive', title: 'Miqdor 0 dan katta bo\'lishi kerak' });
      return;
    }
    if (!purchasePrice || priceNum <= 0) {
      toast({ variant: 'destructive', title: 'Kelish narxini kiriting' });
      return;
    }
    
    if (isPaidExceeded) {
      toast({ variant: 'destructive', title: 'To\'langan summa jami summadan oshib ketdi' });
      return;
    }
    
    setShowConfirmDialog(true);
  };

  const confirmStockIn = () => {
    setShowConfirmDialog(false);
    stockInMutation.mutate();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('uz-UZ').format(amount) + ' so\'m';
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

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Form - Left Side (2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-primary" />
                  Mahsulot tanlash
                </CardTitle>
                <CardDescription>Omborga kiritmoqchi bo'lgan mahsulotni tanlang</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Mahsulotni qidirish</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Nom yoki artikul bo'yicha qidiring..."
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Mahsulot *</Label>
                  <Select value={productId} onValueChange={setProductId}>
                    <SelectTrigger className="h-auto py-3">
                      <SelectValue placeholder="Mahsulotni tanlang" />
                    </SelectTrigger>
                    <SelectContent>
                      {productsLoading && (
                        <div className="p-2 text-center text-muted-foreground">Yuklanmoqda...</div>
                      )}
                      {products?.length === 0 && (
                        <div className="p-2 text-center text-muted-foreground">Mahsulot topilmadi</div>
                      )}
                      {products?.map((product) => (
                        <SelectItem key={product.id} value={product.id} className="py-3">
                          <div className="flex flex-col">
                            <span className="font-medium">{product.name_uz}</span>
                            <span className="text-sm text-muted-foreground">
                              {product.sku} • Zaxira: {product.quantity} dona
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedProduct && (
                  <div className="rounded-lg border bg-muted/30 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{selectedProduct.name_uz}</p>
                        <p className="text-sm text-muted-foreground">SKU: {selectedProduct.sku}</p>
                      </div>
                      <Badge variant={selectedProduct.quantity <= selectedProduct.min_stock_level ? "destructive" : "secondary"}>
                        {selectedProduct.quantity} dona
                      </Badge>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5 text-primary" />
                  Kirim ma'lumotlari
                </CardTitle>
                <CardDescription>Miqdor, narx va hujjat ma'lumotlarini kiriting</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Miqdor *</Label>
                      <Input
                        type="number"
                        min="1"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        placeholder="0"
                        className="text-lg font-medium"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Kelish narxi (dona) *</Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={purchasePrice}
                        onChange={(e) => setPurchasePrice(e.target.value)}
                        placeholder="0"
                        className="text-lg font-medium"
                        required
                      />
                    </div>
                  </div>

                  {quantityNum > 0 && priceNum > 0 && (
                    <div className="space-y-3">
                      <div className="rounded-lg bg-primary/5 border border-primary/20 p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Jami summa:</span>
                          <span className="font-display text-xl font-bold text-primary">
                            {formatCurrency(totalAmount)}
                          </span>
                        </div>
                      </div>
                      
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label>To'langan summa</Label>
                          <Input
                            type="number"
                            min="0"
                            max={totalAmount}
                            step="0.01"
                            value={paidAmount}
                            onChange={(e) => setPaidAmount(e.target.value)}
                            placeholder="0"
                            className={cn(
                              "text-lg font-medium",
                              isPaidExceeded && "border-destructive focus-visible:ring-destructive"
                            )}
                          />
                          {isPaidExceeded && (
                            <p className="text-xs text-destructive">To'langan summa jami summadan oshib ketdi</p>
                          )}
                        </div>
                        <div className="space-y-2">
                          <Label>Qolgan qarz</Label>
                          <div className={cn(
                            "flex h-10 w-full items-center rounded-md border px-3 py-2 text-lg font-medium",
                            isFullyPaid ? "bg-success/10 border-success text-success" : "bg-muted border-input"
                          )}>
                            {formatCurrency(remainingDebt)}
                          </div>
                        </div>
                      </div>
                      
                      {/* Payment Status Badge */}
                      <div className={cn(
                        "flex items-center gap-2 p-3 rounded-lg",
                        isFullyPaid ? "bg-success/10 text-success" : remainingDebt > 0 ? "bg-warning/10 text-warning" : ""
                      )}>
                        {isFullyPaid ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            <span className="text-sm font-medium">Qarz qolmadi - To'liq to'langan</span>
                          </>
                        ) : remainingDebt > 0 ? (
                          <>
                            <AlertTriangle className="h-4 w-4" />
                            <span className="text-sm font-medium">Qarzdor - {formatCurrency(remainingDebt)} qarz bor</span>
                          </>
                        ) : null}
                      </div>
                    </div>
                  )}

                  <Separator />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <Truck className="h-4 w-4" />
                        Kirim sababi
                      </Label>
                      <Select value={reasonIn} onValueChange={setReasonIn}>
                        <SelectTrigger>
                          <SelectValue placeholder="Sababni tanlang" />
                        </SelectTrigger>
                        <SelectContent>
                          {STOCK_IN_REASONS.map((reason) => (
                            <SelectItem key={reason.value} value={reason.value}>
                              {reason.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        Kirim sanasi
                      </Label>
                      <Input
                        type="date"
                        value={stockDate}
                        onChange={(e) => setStockDate(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Yetkazib beruvchi</Label>
                      <Input
                        value={supplier}
                        onChange={(e) => setSupplier(e.target.value)}
                        placeholder="Yetkazib beruvchi nomi"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        Hujjat / Faktura raqami
                      </Label>
                      <Input
                        value={documentNumber}
                        onChange={(e) => setDocumentNumber(e.target.value)}
                        placeholder="INV-001"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Izoh / Qo'shimcha ma'lumot</Label>
                    <Textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Qo'shimcha izoh yozing..."
                      rows={3}
                    />
                  </div>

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
                      className="flex-1 gap-2 bg-success hover:bg-success/90"
                      disabled={stockInMutation.isPending || !productId || !quantity || !purchasePrice}
                    >
                      {stockInMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ArrowDownToLine className="h-4 w-4" />
                      )}
                      Kirimni tasdiqlash
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Stock Preview - Right Side (1 col) */}
          <div className="space-y-6">
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-success" />
                  Zaxira ko'rinishi
                </CardTitle>
                <CardDescription>Kirimdan oldin va keyin holat</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {!selectedProduct ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Package className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>Mahsulotni tanlang</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-4">
                      <div className="text-center pb-4 border-b">
                        <p className="text-sm text-muted-foreground mb-1">Tanlangan mahsulot</p>
                        <p className="font-medium text-lg">{selectedProduct.name_uz}</p>
                        <p className="text-sm text-muted-foreground">{selectedProduct.sku}</p>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                          <span className="text-sm text-muted-foreground">Joriy zaxira</span>
                          <span className="font-display text-xl font-bold">
                            {selectedProduct.quantity} <span className="text-sm font-normal">dona</span>
                          </span>
                        </div>

                        {quantityNum > 0 && (
                          <>
                            <div className="flex items-center justify-center">
                              <div className="flex items-center gap-2 text-success">
                                <ArrowDownToLine className="h-4 w-4" />
                                <span className="text-sm font-medium">+{quantityNum} dona</span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between p-4 rounded-lg bg-success/10 border-2 border-success/30">
                              <span className="text-sm font-medium text-success">Yangi zaxira</span>
                              <span className="font-display text-2xl font-bold text-success">
                                {newStock} <span className="text-sm font-normal">dona</span>
                              </span>
                            </div>
                          </>
                        )}
                      </div>

                      {selectedProduct.quantity <= selectedProduct.min_stock_level && (
                        <div className="flex items-start gap-2 p-3 rounded-lg bg-warning/10 text-warning">
                          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                          <div className="text-sm">
                            <p className="font-medium">Kam zaxira!</p>
                            <p className="text-xs opacity-80">
                              Minimal: {selectedProduct.min_stock_level} dona
                            </p>
                          </div>
                        </div>
                      )}

                      {quantityNum > 0 && newStock > selectedProduct.min_stock_level && selectedProduct.quantity <= selectedProduct.min_stock_level && (
                        <div className="flex items-start gap-2 p-3 rounded-lg bg-success/10 text-success">
                          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                          <div className="text-sm">
                            <p className="font-medium">Zaxira yetarli bo'ladi</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {quantityNum > 0 && priceNum > 0 && (
                      <div className="pt-4 border-t space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Miqdor:</span>
                          <span>{quantityNum} dona</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Dona narxi:</span>
                          <span>{formatCurrency(priceNum)}</span>
                        </div>
                        <Separator />
                        <div className="flex justify-between font-medium">
                          <span>Jami:</span>
                          <span className="text-primary">{formatCurrency(totalAmount)}</span>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Kirimni tasdiqlaysizmi?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4">
                <p>Quyidagi ma'lumotlar bilan kirim amalga oshiriladi:</p>
                {selectedProduct && (
                  <div className="rounded-lg bg-muted p-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Mahsulot:</span>
                      <span className="font-medium">{selectedProduct.name_uz}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Miqdor:</span>
                      <span className="font-medium text-success">+{quantityNum} dona</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Jami summa:</span>
                      <span className="font-medium">{formatCurrency(totalAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">To'langan:</span>
                      <span className="font-medium">{formatCurrency(paidAmountNum)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Qolgan qarz:</span>
                      <span className={cn("font-medium", isFullyPaid ? "text-success" : "text-warning")}>
                        {formatCurrency(remainingDebt)}
                      </span>
                    </div>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Holat:</span>
                      <Badge variant={isFullyPaid ? "default" : "secondary"} className={isFullyPaid ? "bg-success" : "bg-warning"}>
                        {isFullyPaid ? "To'liq to'langan" : "Qarzdor"}
                      </Badge>
                    </div>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Yangi zaxira:</span>
                      <span className="font-bold text-success">{newStock} dona</span>
                    </div>
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmStockIn}
              className="bg-success hover:bg-success/90"
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Tasdiqlash
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default StockIn;

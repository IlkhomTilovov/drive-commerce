import React, { useState } from 'react';
import { format } from 'date-fns';
import { 
  BadgeCheck, 
  Calendar, 
  Package, 
  Receipt, 
  User, 
  DollarSign, 
  ChevronRight, 
  Eye, 
  ArrowUpFromLine,
  CreditCard,
  Banknote
} from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatPrice } from '@/hooks/useUnifiedDashboard';
import { ContractDetailModal } from './ContractDetailModal';
import { StockOutDetailModal } from './StockOutDetailModal';

interface ProductInfo {
  name: string;
  price: number;
  quantity: number;
}

interface StockOutDetails {
  product_id?: string;
  product_sku?: string;
  brand_name?: string;
  category_name?: string;
  document_number?: string | null;
  comment?: string | null;
}

interface PaymentItem {
  id: string;
  contract_id?: string;
  stock_out_id?: string;
  contract_number: string;
  customer_name: string;
  product_names: string[];
  products: ProductInfo[];
  amount: number;
  payment_method: string;
  created_at: string;
  status: string;
  type?: 'nasiya_payment' | 'stock_out';
  stock_out_details?: StockOutDetails;
}

interface PaymentDetailsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payments: PaymentItem[];
  totalAmount: number;
  isLoading?: boolean;
}

const paymentMethodLabels: Record<string, string> = {
  cash: 'Naqd',
  card: 'Karta',
  bank: 'Bank',
};

export const PaymentDetailsDrawer: React.FC<PaymentDetailsDrawerProps> = ({
  open,
  onOpenChange,
  payments,
  totalAmount,
  isLoading,
}) => {
  const [selectedContractId, setSelectedContractId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedStockOut, setSelectedStockOut] = useState<PaymentItem | null>(null);
  const [isStockOutModalOpen, setIsStockOutModalOpen] = useState(false);

  const handleCardClick = (payment: PaymentItem) => {
    if (payment.contract_id) {
      setSelectedContractId(payment.contract_id);
      setIsModalOpen(true);
    }
  };

  const handleStockOutClick = (payment: PaymentItem) => {
    setSelectedStockOut(payment);
    setIsStockOutModalOpen(true);
  };

  // Separate payments by type
  const nasiyaPayments = payments.filter(p => p.type === 'nasiya_payment' || !p.type);
  const stockOutPayments = payments.filter(p => p.type === 'stock_out');

  const nasiyaTotal = nasiyaPayments.reduce((sum, p) => sum + p.amount, 0);
  const stockOutTotal = stockOutPayments.reduce((sum, p) => sum + p.amount, 0);

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-lg">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2 text-success">
              <BadgeCheck className="h-5 w-5" />
              To'langan summa tafsiloti
            </SheetTitle>
            <SheetDescription>
              Barcha to'lovlar ro'yxati va mahsulot ma'lumotlari
            </SheetDescription>
          </SheetHeader>

          {/* Total Summary */}
          <div className="mt-4 rounded-lg bg-success/10 border border-success/30 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Jami to'langan</span>
              <Badge variant="default" className="bg-success hover:bg-success/90">
                <DollarSign className="h-3 w-3 mr-1" />
                To'langan
              </Badge>
            </div>
            <p className="text-3xl font-bold text-success mt-1">{formatPrice(totalAmount)}</p>
            {nasiyaTotal > 0 && stockOutTotal > 0 && (
              <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                <span>Nasiya to'lovlar: {formatPrice(nasiyaTotal)}</span>
                <span>Chiqim sotuvlar: {formatPrice(stockOutTotal)}</span>
              </div>
            )}
          </div>

          <Separator className="my-4" />

          {/* Tabs for Payment Types */}
          <Tabs defaultValue="nasiya" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="nasiya" className="gap-2">
                <CreditCard className="h-4 w-4" />
                Nasiya to'lovlar
                {nasiyaPayments.length > 0 && (
                  <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                    {nasiyaPayments.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="stockout" className="gap-2">
                <Banknote className="h-4 w-4" />
                Chiqim sotuvlar
                {stockOutPayments.length > 0 && (
                  <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                    {stockOutPayments.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            {/* Nasiya Payments Tab */}
            <TabsContent value="nasiya" className="mt-4">
              <ScrollArea className="h-[calc(100vh-380px)]">
                <div className="space-y-3 pr-4">
                  {isLoading ? (
                    <div className="flex items-center justify-center h-32">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                    </div>
                  ) : nasiyaPayments.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
                      <Receipt className="h-8 w-8 mb-2" />
                      <p>Nasiya to'lovlari topilmadi</p>
                    </div>
                  ) : (
                    nasiyaPayments.map((payment) => (
                      <div
                        key={payment.id}
                        className="rounded-lg border bg-card p-4 hover:shadow-md hover:border-success/50 transition-all cursor-pointer group"
                        onClick={() => handleCardClick(payment)}
                      >
                        {/* Header */}
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-success/20">
                              <Receipt className="h-4 w-4 text-success" />
                            </div>
                            <span className="font-mono text-sm font-medium">
                              #{payment.contract_number}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-success border-success/50">
                              {paymentMethodLabels[payment.payment_method] || payment.payment_method}
                            </Badge>
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted opacity-0 group-hover:opacity-100 transition-opacity">
                              <Eye className="h-4 w-4 text-muted-foreground" />
                            </div>
                          </div>
                        </div>

                        {/* Customer */}
                        <div className="flex items-center gap-2 text-sm mb-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{payment.customer_name}</span>
                        </div>

                        {/* Products with prices */}
                        <div className="flex items-start gap-2 text-sm mb-2">
                          <Package className="h-4 w-4 text-muted-foreground mt-0.5" />
                          <div className="flex-1 space-y-1">
                            {payment.products && payment.products.length > 0 ? (
                              payment.products.map((product, idx) => (
                                <div key={idx} className="flex items-center justify-between bg-muted/50 rounded px-2 py-1">
                                  <div className="flex items-center gap-2">
                                    <span className="font-medium text-xs">{product.name}</span>
                                    <Badge variant="outline" className="text-xs">
                                      {product.quantity} dona
                                    </Badge>
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    <span className="text-foreground font-medium">{formatPrice(product.price)}</span>
                                    <span className="mx-1">×</span>
                                    <span>{product.quantity}</span>
                                    <span className="mx-1">=</span>
                                    <span className="text-primary font-semibold">{formatPrice(product.price * product.quantity)}</span>
                                  </div>
                                </div>
                              ))
                            ) : payment.product_names.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {payment.product_names.map((name, idx) => (
                                  <Badge key={idx} variant="secondary" className="text-xs">
                                    {name}
                                  </Badge>
                                ))}
                              </div>
                            ) : (
                              <span className="text-muted-foreground">Mahsulot yo'q</span>
                            )}
                          </div>
                        </div>

                        {/* Amount and Date */}
                        <div className="flex items-center justify-between mt-3 pt-3 border-t">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            {format(new Date(payment.created_at), 'dd.MM.yyyy HH:mm')}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-success">
                              {formatPrice(payment.amount)}
                            </span>
                            <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>

            {/* Stock Out Sales Tab */}
            <TabsContent value="stockout" className="mt-4">
              <ScrollArea className="h-[calc(100vh-380px)]">
                <div className="space-y-3 pr-4">
                  {isLoading ? (
                    <div className="flex items-center justify-center h-32">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                    </div>
                  ) : stockOutPayments.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
                      <ArrowUpFromLine className="h-8 w-8 mb-2" />
                      <p>Chiqim sotuvlari topilmadi</p>
                    </div>
                  ) : (
                    stockOutPayments.map((payment) => (
                      <div
                        key={payment.id}
                        className="rounded-lg border border-orange-500/30 bg-card p-4 hover:shadow-md hover:border-orange-500/50 transition-all cursor-pointer group"
                        onClick={() => handleStockOutClick(payment)}
                      >
                        {/* Header */}
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500/20">
                              <ArrowUpFromLine className="h-4 w-4 text-orange-600" />
                            </div>
                            <span className="font-medium text-sm">
                              Chiqim sotuv
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge 
                              variant="outline"
                              className="text-orange-600 border-orange-500/50 bg-orange-500/10"
                            >
                              Naqd sotuv
                            </Badge>
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted opacity-0 group-hover:opacity-100 transition-opacity">
                              <Eye className="h-4 w-4 text-muted-foreground" />
                            </div>
                          </div>
                        </div>

                        {/* Products with prices */}
                        <div className="flex items-start gap-2 text-sm mb-2">
                          <Package className="h-4 w-4 text-muted-foreground mt-0.5" />
                          <div className="flex-1 space-y-1">
                            {payment.products && payment.products.length > 0 ? (
                              payment.products.map((product, idx) => (
                                <div key={idx} className="flex items-center justify-between bg-muted/50 rounded px-2 py-1">
                                  <div className="flex items-center gap-2">
                                    <span className="font-medium text-xs">{product.name}</span>
                                    <Badge variant="outline" className="text-xs">
                                      {product.quantity} dona
                                    </Badge>
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    <span className="text-foreground font-medium">{formatPrice(product.price)}</span>
                                    <span className="mx-1">×</span>
                                    <span>{product.quantity}</span>
                                    <span className="mx-1">=</span>
                                    <span className="text-orange-600 font-semibold">{formatPrice(product.price * product.quantity)}</span>
                                  </div>
                                </div>
                              ))
                            ) : payment.product_names.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {payment.product_names.map((name, idx) => (
                                  <Badge key={idx} variant="secondary" className="text-xs">
                                    {name}
                                  </Badge>
                                ))}
                              </div>
                            ) : (
                              <span className="text-muted-foreground">Mahsulot yo'q</span>
                            )}
                          </div>
                        </div>

                        {/* Amount and Date */}
                        <div className="flex items-center justify-between mt-3 pt-3 border-t">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            {format(new Date(payment.created_at), 'dd.MM.yyyy HH:mm')}
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="text-right">
                              <p className="text-xs text-muted-foreground">Sotuv summasi</p>
                              <span className="font-bold text-orange-600">
                                {formatPrice(payment.amount)}
                              </span>
                            </div>
                            <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </SheetContent>
      </Sheet>

      <ContractDetailModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        contractId={selectedContractId}
      />

      <StockOutDetailModal
        open={isStockOutModalOpen}
        onOpenChange={setIsStockOutModalOpen}
        stockOut={selectedStockOut ? {
          id: selectedStockOut.id,
          products: selectedStockOut.products,
          amount: selectedStockOut.amount,
          created_at: selectedStockOut.created_at,
          stock_out_details: selectedStockOut.stock_out_details,
        } : null}
      />
    </>
  );
};

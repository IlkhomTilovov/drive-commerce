import React, { useState } from 'react';
import { format } from 'date-fns';
import { BadgeCheck, Calendar, Package, Receipt, User, DollarSign, ChevronRight, Eye, ArrowUpFromLine } from 'lucide-react';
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
import { formatPrice } from '@/hooks/useUnifiedDashboard';
import { ContractDetailModal } from './ContractDetailModal';

interface ProductInfo {
  name: string;
  price: number;
  quantity: number;
}

interface PaymentItem {
  id: string;
  contract_id?: string;
  contract_number: string;
  customer_name: string;
  product_names: string[];
  products: ProductInfo[];
  amount: number;
  payment_method: string;
  created_at: string;
  status: string;
  type?: 'nasiya_payment' | 'stock_out';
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

  const handleCardClick = (payment: PaymentItem) => {
    if (payment.contract_id) {
      setSelectedContractId(payment.contract_id);
      setIsModalOpen(true);
    }
  };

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
          </div>

          <Separator className="my-4" />

          {/* Payments List */}
          <ScrollArea className="h-[calc(100vh-280px)]">
            <div className="space-y-3 pr-4">
              {isLoading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
              ) : payments.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
                  <Receipt className="h-8 w-8 mb-2" />
                  <p>To'lovlar topilmadi</p>
                </div>
              ) : (
                payments.map((payment) => (
                  <div
                    key={payment.id}
                    className={`rounded-lg border bg-card p-4 hover:shadow-md transition-all ${
                      payment.type === 'stock_out' 
                        ? 'hover:border-orange-500/50 cursor-default' 
                        : 'hover:border-success/50 cursor-pointer'
                    } group`}
                    onClick={() => payment.type !== 'stock_out' && handleCardClick(payment)}
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className={`flex h-8 w-8 items-center justify-center rounded-full ${
                          payment.type === 'stock_out' ? 'bg-orange-500/20' : 'bg-success/20'
                        }`}>
                          {payment.type === 'stock_out' ? (
                            <ArrowUpFromLine className="h-4 w-4 text-orange-500" />
                          ) : (
                            <Receipt className="h-4 w-4 text-success" />
                          )}
                        </div>
                        <span className="font-mono text-sm font-medium">
                          {payment.type === 'stock_out' ? 'Chiqim' : `#${payment.contract_number}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge 
                          variant="outline" 
                          className={payment.type === 'stock_out' 
                            ? 'text-orange-500 border-orange-500/50' 
                            : 'text-success border-success/50'
                          }
                        >
                          {payment.type === 'stock_out' ? 'Sotuv' : (paymentMethodLabels[payment.payment_method] || payment.payment_method)}
                        </Badge>
                        {payment.type !== 'stock_out' && (
                          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted opacity-0 group-hover:opacity-100 transition-opacity">
                            <Eye className="h-4 w-4 text-muted-foreground" />
                          </div>
                        )}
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
                        <span className={`font-bold ${payment.type === 'stock_out' ? 'text-orange-500' : 'text-success'}`}>
                          {formatPrice(payment.amount)}
                        </span>
                        {payment.type !== 'stock_out' && (
                          <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      <ContractDetailModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        contractId={selectedContractId}
      />
    </>
  );
};

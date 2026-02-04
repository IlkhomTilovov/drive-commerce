import React, { useState } from 'react';
import { format } from 'date-fns';
import { 
  AlertCircle, 
  Calendar, 
  CreditCard, 
  Package, 
  User, 
  Wallet, 
  DollarSign, 
  Phone, 
  ChevronRight, 
  Eye,
  Truck,
  Building2,
  FileText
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
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatPrice } from '@/hooks/useUnifiedDashboard';
import { ContractDetailModal } from './ContractDetailModal';
import { SupplierDebtDetailModal } from './SupplierDebtDetailModal';

interface DebtItem {
  id: string;
  contract_number: string;
  customer_name: string;
  customer_phone: string;
  product_names: string[];
  total_amount: number;
  paid_amount: number;
  remaining_debt: number;
  last_payment_date: string | null;
  status: string;
}

interface SupplierDebtItem {
  id: string;
  supplier: string;
  product_name: string;
  total_amount: number;
  paid_amount: number;
  remaining_debt: number;
  stock_date: string;
  document_number?: string | null;
}

interface DebtDetailsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  debts: DebtItem[];
  totalDebt: number;
  supplierDebts?: SupplierDebtItem[];
  totalSupplierDebt?: number;
  isLoading?: boolean;
}

export const DebtDetailsDrawer: React.FC<DebtDetailsDrawerProps> = ({
  open,
  onOpenChange,
  debts,
  totalDebt,
  supplierDebts = [],
  totalSupplierDebt = 0,
  isLoading,
}) => {
  const [selectedContractId, setSelectedContractId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSupplierDebt, setSelectedSupplierDebt] = useState<SupplierDebtItem | null>(null);
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);

  const handleCardClick = (debt: DebtItem) => {
    setSelectedContractId(debt.id);
    setIsModalOpen(true);
  };

  const handleSupplierCardClick = (debt: SupplierDebtItem) => {
    setSelectedSupplierDebt(debt);
    setIsSupplierModalOpen(true);
  };

  const grandTotal = totalDebt + totalSupplierDebt;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-lg">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2 text-destructive">
              <Wallet className="h-5 w-5" />
              Qarzdorlik tafsiloti
            </SheetTitle>
            <SheetDescription>
              Mijoz va yetkazib beruvchi qarzlari
            </SheetDescription>
          </SheetHeader>

          {/* Total Summary */}
          {grandTotal > 0 ? (
            <div className="mt-4 rounded-lg bg-destructive/10 border border-destructive/30 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Jami qarz</span>
                <Badge variant="destructive" className="gap-1">
                  <AlertCircle className="h-3 w-3" />
                  Qarzdor
                </Badge>
              </div>
              <p className="text-3xl font-bold text-destructive mt-1">{formatPrice(grandTotal)}</p>
              {totalDebt > 0 && totalSupplierDebt > 0 && (
                <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                  <span>Mijozlar: {formatPrice(totalDebt)}</span>
                  <span>Yetkazib beruvchilar: {formatPrice(totalSupplierDebt)}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-4 rounded-lg bg-success/10 border border-success/30 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Holat</span>
                <Badge variant="default" className="bg-success hover:bg-success/90 gap-1">
                  <DollarSign className="h-3 w-3" />
                  To'liq to'langan
                </Badge>
              </div>
              <p className="text-xl font-bold text-success mt-1">Qarz yo'q</p>
            </div>
          )}

          <Separator className="my-4" />

          {/* Tabs for Customer and Supplier Debts */}
          <Tabs defaultValue="customers" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="customers" className="gap-2">
                <User className="h-4 w-4" />
                Mijozlar
                {debts.length > 0 && (
                  <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                    {debts.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="suppliers" className="gap-2">
                <Truck className="h-4 w-4" />
                Yetkazuvchilar
                {supplierDebts.length > 0 && (
                  <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                    {supplierDebts.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            {/* Customer Debts Tab */}
            <TabsContent value="customers" className="mt-4">
              <ScrollArea className="h-[calc(100vh-380px)]">
                <div className="space-y-3 pr-4">
                  {isLoading ? (
                    <div className="flex items-center justify-center h-32">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                    </div>
                  ) : debts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-32 text-success">
                      <DollarSign className="h-8 w-8 mb-2" />
                      <p className="font-medium">Mijoz qarzlari yo'q</p>
                    </div>
                  ) : (
                    debts.map((debt) => {
                      const paidPercentage = debt.total_amount > 0 
                        ? (debt.paid_amount / debt.total_amount) * 100 
                        : 0;

                      return (
                        <div
                          key={debt.id}
                          className="group relative rounded-2xl border-0 bg-gradient-to-br from-card via-card to-muted/20 p-4 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden"
                        >
                          {/* Decorative gradient border */}
                          <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-orange-500/20 via-destructive/20 to-orange-500/20 opacity-0 group-hover:opacity-100 transition-opacity -z-10" />
                          <div className="absolute inset-[1px] rounded-2xl bg-card" />
                          
                          {/* Content */}
                          <div className="relative">
                            {/* Header */}
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-md">
                                  <CreditCard className="h-5 w-5 text-white" />
                                </div>
                                <div>
                                  <span className="font-semibold text-foreground">
                                    {debt.customer_name}
                                  </span>
                                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <Package className="h-3 w-3" />
                                    {debt.product_names.length > 0 
                                      ? debt.product_names[0] 
                                      : 'Mahsulot yo\'q'}
                                  </div>
                                </div>
                              </div>
                              <Badge 
                                variant={debt.status === 'overdue' ? 'destructive' : 'outline'}
                                className={`${debt.status !== 'overdue' 
                                  ? 'bg-orange-500/10 text-orange-600 border-orange-500/30' 
                                  : 'bg-destructive/10'} font-medium`}
                              >
                                {debt.status === 'overdue' ? "Muddati o'tgan" : 'Qarzdor'}
                              </Badge>
                            </div>

                            {/* Progress Section */}
                            <div className="mb-4">
                              <div className="flex items-center justify-between text-xs mb-1.5">
                                <span className="text-muted-foreground font-medium">To'langan</span>
                                <span className="font-bold text-primary">{paidPercentage.toFixed(0)}%</span>
                              </div>
                              <div className="relative h-2.5 rounded-full bg-muted/50 overflow-hidden">
                                <div 
                                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full transition-all duration-500"
                                  style={{ width: `${paidPercentage}%` }}
                                />
                              </div>
                              <div className="flex items-center justify-between text-xs mt-1.5">
                                <span className="font-semibold text-blue-600">{formatPrice(debt.paid_amount)}</span>
                                <span className="text-muted-foreground">/ {formatPrice(debt.total_amount)}</span>
                              </div>
                            </div>

                            {/* Footer */}
                            <div className="flex items-center justify-between pt-3 border-t border-border/50">
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Calendar className="h-3.5 w-3.5" />
                                <span>
                                  Kirim sanasi: {debt.last_payment_date 
                                    ? format(new Date(debt.last_payment_date), 'dd.MM.yyyy')
                                    : format(new Date(), 'dd.MM.yyyy')}
                                </span>
                              </div>
                              <div className="text-right">
                                <p className="text-xs text-muted-foreground">Qolgan qarz</p>
                                <span className="text-lg font-bold text-emerald-600">
                                  {formatPrice(debt.remaining_debt)}
                                </span>
                              </div>
                            </div>

                            {/* View Button */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCardClick(debt);
                              }}
                              className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-primary to-primary/80 text-primary-foreground font-medium text-sm shadow-md hover:shadow-lg hover:opacity-90 active:scale-[0.98] transition-all duration-200"
                            >
                              <Eye className="h-4 w-4" />
                              Ko'rish
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </ScrollArea>
            </TabsContent>

            {/* Supplier Debts Tab */}
            <TabsContent value="suppliers" className="mt-4">
              <ScrollArea className="h-[calc(100vh-380px)]">
                <div className="space-y-3 pr-4">
                  {isLoading ? (
                    <div className="flex items-center justify-center h-32">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                    </div>
                  ) : supplierDebts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-32 text-success">
                      <DollarSign className="h-8 w-8 mb-2" />
                      <p className="font-medium">Yetkazib beruvchi qarzlari yo'q</p>
                    </div>
                  ) : (
                    supplierDebts.map((debt) => {
                      const paidPercentage = debt.total_amount > 0 
                        ? (debt.paid_amount / debt.total_amount) * 100 
                        : 0;

                      return (
                        <div
                          key={debt.id}
                          className="group relative rounded-2xl border-0 bg-gradient-to-br from-card via-card to-muted/20 p-4 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden"
                        >
                          {/* Decorative gradient border */}
                          <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-orange-500/20 via-amber-500/20 to-orange-500/20 opacity-0 group-hover:opacity-100 transition-opacity -z-10" />
                          <div className="absolute inset-[1px] rounded-2xl bg-card" />
                          
                          {/* Content */}
                          <div className="relative">
                            {/* Header */}
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 shadow-md">
                                  <Truck className="h-5 w-5 text-white" />
                                </div>
                                <div>
                                  <span className="font-semibold text-foreground">
                                    {debt.supplier || 'Noma\'lum yetkazuvchi'}
                                  </span>
                                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <Package className="h-3 w-3" />
                                    {debt.product_name}
                                  </div>
                                </div>
                              </div>
                              <Badge 
                                variant="outline"
                                className="bg-orange-500/10 text-orange-600 border-orange-500/30 font-medium"
                              >
                                Qarzdor
                              </Badge>
                            </div>

                            {/* Progress Section */}
                            <div className="mb-4">
                              <div className="flex items-center justify-between text-xs mb-1.5">
                                <span className="text-muted-foreground font-medium">To'langan</span>
                                <span className="font-bold text-primary">{paidPercentage.toFixed(0)}%</span>
                              </div>
                              <div className="relative h-2.5 rounded-full bg-muted/50 overflow-hidden">
                                <div 
                                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full transition-all duration-500"
                                  style={{ width: `${paidPercentage}%` }}
                                />
                              </div>
                              <div className="flex items-center justify-between text-xs mt-1.5">
                                <span className="font-semibold text-blue-600">{formatPrice(debt.paid_amount)}</span>
                                <span className="text-muted-foreground">/ {formatPrice(debt.total_amount)}</span>
                              </div>
                            </div>

                            {/* Footer */}
                            <div className="flex items-center justify-between pt-3 border-t border-border/50">
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Calendar className="h-3.5 w-3.5" />
                                <span>Kirim sanasi: {format(new Date(debt.stock_date), 'dd.MM.yyyy')}</span>
                              </div>
                              <div className="text-right">
                                <p className="text-xs text-muted-foreground">Qolgan qarz</p>
                                <span className="text-lg font-bold text-emerald-600">
                                  {formatPrice(debt.remaining_debt)}
                                </span>
                              </div>
                            </div>

                            {/* View Button */}
                            <button
                              onClick={() => handleSupplierCardClick(debt)}
                              className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-medium text-sm shadow-md hover:shadow-lg hover:opacity-90 active:scale-[0.98] transition-all duration-200"
                            >
                              <Eye className="h-4 w-4" />
                              Ko'rish
                            </button>
                          </div>
                        </div>
                      );
                    })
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

      <SupplierDebtDetailModal
        open={isSupplierModalOpen}
        onOpenChange={setIsSupplierModalOpen}
        debt={selectedSupplierDebt}
      />
    </>
  );
};

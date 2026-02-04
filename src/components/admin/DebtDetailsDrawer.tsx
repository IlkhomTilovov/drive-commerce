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

  const handleCardClick = (debt: DebtItem) => {
    setSelectedContractId(debt.id);
    setIsModalOpen(true);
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
                          className="rounded-lg border border-destructive/30 bg-card p-4 hover:shadow-md hover:border-destructive/50 transition-all cursor-pointer group"
                          onClick={() => handleCardClick(debt)}
                        >
                          {/* Header */}
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-destructive/20">
                                <CreditCard className="h-4 w-4 text-destructive" />
                              </div>
                              <span className="font-mono text-sm font-medium">
                                #{debt.contract_number}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge 
                                variant={debt.status === 'overdue' ? 'destructive' : 'outline'}
                                className={debt.status !== 'overdue' ? 'text-warning border-warning/50' : ''}
                              >
                                {debt.status === 'overdue' ? "Muddati o'tgan" : 'Faol'}
                              </Badge>
                              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted opacity-0 group-hover:opacity-100 transition-opacity">
                                <Eye className="h-4 w-4 text-muted-foreground" />
                              </div>
                            </div>
                          </div>

                          {/* Customer */}
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2 text-sm">
                              <User className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium">{debt.customer_name}</span>
                            </div>
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Phone className="h-3 w-3" />
                              {debt.customer_phone}
                            </div>
                          </div>

                          {/* Products */}
                          <div className="flex items-start gap-2 text-sm mb-3">
                            <Package className="h-4 w-4 text-muted-foreground mt-0.5" />
                            <div className="flex-1">
                              {debt.product_names.length > 0 ? (
                                <div className="flex flex-wrap gap-1">
                                  {debt.product_names.map((name, idx) => (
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

                          {/* Progress */}
                          <div className="mb-3">
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="text-muted-foreground">To'langan</span>
                              <span className="font-medium">{paidPercentage.toFixed(0)}%</span>
                            </div>
                            <Progress value={paidPercentage} className="h-2" />
                            <div className="flex items-center justify-between text-xs mt-1">
                              <span className="text-success">{formatPrice(debt.paid_amount)}</span>
                              <span className="text-muted-foreground">/ {formatPrice(debt.total_amount)}</span>
                            </div>
                          </div>

                          {/* Remaining Debt */}
                          <div className="flex items-center justify-between mt-3 pt-3 border-t">
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              {debt.last_payment_date 
                                ? `Oxirgi to'lov: ${format(new Date(debt.last_payment_date), 'dd.MM.yyyy')}`
                                : "To'lov qilinmagan"
                              }
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="text-right">
                                <p className="text-xs text-muted-foreground">Qolgan qarz</p>
                                <span className="font-bold text-destructive">
                                  {formatPrice(debt.remaining_debt)}
                                </span>
                              </div>
                              <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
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
                          className="rounded-lg border border-orange-500/30 bg-card p-4 hover:shadow-md hover:border-orange-500/50 transition-all"
                        >
                          {/* Header */}
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500/20">
                                <Truck className="h-4 w-4 text-orange-600" />
                              </div>
                              <div>
                                <span className="font-medium text-sm">
                                  {debt.supplier || 'Noma\'lum yetkazuvchi'}
                                </span>
                                {debt.document_number && (
                                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <FileText className="h-3 w-3" />
                                    {debt.document_number}
                                  </div>
                                )}
                              </div>
                            </div>
                            <Badge 
                              variant="outline"
                              className="text-orange-600 border-orange-500/50 bg-orange-500/10"
                            >
                              Qarzdor
                            </Badge>
                          </div>

                          {/* Product */}
                          <div className="flex items-center gap-2 text-sm mb-3">
                            <Package className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{debt.product_name}</span>
                          </div>

                          {/* Progress */}
                          <div className="mb-3">
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="text-muted-foreground">To'langan</span>
                              <span className="font-medium">{paidPercentage.toFixed(0)}%</span>
                            </div>
                            <Progress value={paidPercentage} className="h-2" />
                            <div className="flex items-center justify-between text-xs mt-1">
                              <span className="text-success">{formatPrice(debt.paid_amount)}</span>
                              <span className="text-muted-foreground">/ {formatPrice(debt.total_amount)}</span>
                            </div>
                          </div>

                          {/* Footer */}
                          <div className="flex items-center justify-between mt-3 pt-3 border-t">
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              Kirim sanasi: {format(new Date(debt.stock_date), 'dd.MM.yyyy')}
                            </div>
                            <div className="text-right">
                              <p className="text-xs text-muted-foreground">Qolgan qarz</p>
                              <span className="font-bold text-orange-600">
                                {formatPrice(debt.remaining_debt)}
                              </span>
                            </div>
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
    </>
  );
};

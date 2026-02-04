import React from 'react';
import { format } from 'date-fns';
import { 
  Truck, 
  Package, 
  Calendar, 
  FileText, 
  Wallet,
  TrendingUp,
  Receipt,
  Sparkles
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { formatPrice } from '@/lib/utils';

interface SupplierDebtDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  debt: {
    id: string;
    supplier: string;
    product_name: string;
    total_amount: number;
    paid_amount: number;
    remaining_debt: number;
    stock_date: string;
    document_number?: string | null;
  } | null;
}

export const SupplierDebtDetailModal: React.FC<SupplierDebtDetailModalProps> = ({
  open,
  onOpenChange,
  debt,
}) => {
  if (!debt) return null;

  const paidPercentage = debt.total_amount > 0 
    ? (debt.paid_amount / debt.total_amount) * 100 
    : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden border-0 shadow-2xl">
        {/* Header with gradient background */}
        <div className="relative bg-gradient-to-br from-orange-500 via-amber-500 to-orange-400 p-6 text-white">
          <div className="absolute inset-0 opacity-50" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='30' height='30' viewBox='0 0 30 30' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='2' cy='2' r='1' fill='white' fill-opacity='0.1'/%3E%3C/svg%3E\")" }} />
          
          <DialogHeader className="relative z-10">
            <div className="flex items-center justify-between">
              <DialogTitle className="flex items-center gap-3 text-white text-xl font-bold">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm shadow-lg">
                  <Truck className="h-6 w-6" />
                </div>
                <div>
                  <span className="block">Yetkazuvchi qarzi</span>
                  <span className="text-sm font-normal text-white/80">To'lov tafsiloti</span>
                </div>
              </DialogTitle>
            </div>
          </DialogHeader>

          {/* Status Badge */}
          <div className="relative z-10 mt-4 flex items-center gap-2">
            <Badge className="bg-white/20 text-white border-white/30 backdrop-blur-sm gap-1.5 px-4 py-1.5 text-sm font-medium hover:bg-white/30 transition-colors">
              <Sparkles className="h-4 w-4" />
              Qarzdor
            </Badge>
            <Badge variant="outline" className="bg-white/10 text-white border-white/20 backdrop-blur-sm gap-1.5 px-3 py-1.5 text-sm">
              <TrendingUp className="h-3.5 w-3.5" />
              {paidPercentage.toFixed(0)}% to'langan
            </Badge>
          </div>
        </div>

        <div className="p-6 space-y-5 bg-gradient-to-b from-background to-muted/30">
          {/* Supplier Info Card */}
          <div className="group relative rounded-2xl border bg-card p-5 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            
            <div className="relative flex items-start gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-orange-100 to-amber-50 dark:from-orange-900/30 dark:to-amber-800/20 shadow-sm">
                <Truck className="h-7 w-7 text-orange-600 dark:text-orange-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-lg text-foreground leading-tight">
                  {debt.supplier || "Noma'lum yetkazuvchi"}
                </p>
                <div className="flex items-center gap-1.5 mt-2">
                  <Package className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {debt.product_name}
                  </span>
                </div>
              </div>
            </div>

            {/* Document Number */}
            {debt.document_number && (
              <div className="relative flex items-center gap-2 mt-4 pt-4 border-t border-border/50">
                <Badge variant="secondary" className="gap-1.5 px-3 py-1 bg-slate-50 text-slate-700 dark:bg-slate-900/30 dark:text-slate-300 border-0">
                  <FileText className="h-3.5 w-3.5" />
                  {debt.document_number}
                </Badge>
              </div>
            )}
          </div>

          {/* Amount Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="group relative rounded-xl border bg-card p-4 text-center shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <p className="relative text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Jami summa</p>
              <p className="relative text-xl font-bold text-foreground">
                {formatPrice(debt.total_amount)}
              </p>
            </div>
            <div className="group relative rounded-xl border bg-card p-4 text-center shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <p className="relative text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">To'langan</p>
              <p className="relative text-xl font-bold text-emerald-600">
                {formatPrice(debt.paid_amount)}
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="rounded-xl border bg-card p-4 shadow-sm">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-muted-foreground font-medium">To'lov jarayoni</span>
              <span className="font-bold text-primary">{paidPercentage.toFixed(0)}%</span>
            </div>
            <div className="relative h-3 rounded-full bg-muted/50 overflow-hidden">
              <div 
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full transition-all duration-500"
                style={{ width: `${paidPercentage}%` }}
              />
            </div>
          </div>

          {/* Remaining Debt - Hero Section */}
          <div className="relative rounded-2xl overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-400" />
            <div className="absolute inset-0" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='2' cy='2' r='1' fill='white' fill-opacity='0.1'/%3E%3C/svg%3E\")" }} />
            <div className="relative p-6 text-center text-white">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Wallet className="h-5 w-5 text-white/80" />
                <p className="text-sm font-medium text-white/80 uppercase tracking-wider">
                  Qolgan qarz
                </p>
              </div>
              <p className="text-4xl font-bold tracking-tight">
                {formatPrice(debt.remaining_debt)}
              </p>
            </div>
          </div>

          {/* Date Info */}
          <div className="flex items-center justify-center gap-2.5 py-2 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground bg-muted/50 px-4 py-2 rounded-full">
              <Calendar className="h-4 w-4 text-orange-500" />
              <span>Kirim sanasi:</span>
              <span className="font-semibold text-foreground">
                {format(new Date(debt.stock_date), 'dd.MM.yyyy')}
              </span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

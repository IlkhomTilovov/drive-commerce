import React from 'react';
import { format } from 'date-fns';
import { 
  Receipt, 
  Calendar, 
  Wallet,
  User,
  FileText,
  CreditCard,
  Check,
  Clock,
  Sparkles
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { formatPrice } from '@/lib/utils';

type ExpenseType = 'rent' | 'salary' | 'transport' | 'advertising' | 'utilities' | 'tax' | 'delivery' | 'office_expenses' | 'other';
type PaymentMethodType = 'cash' | 'card' | 'bank';
type ExpenseStatus = 'pending' | 'confirmed';

const expenseTypeLabels: Record<string, string> = {
  rent: 'Ijara',
  salary: 'Ish haqi',
  transport: 'Transport',
  advertising: 'Reklama',
  tax: 'Soliq',
  delivery: 'Yetkazib berish',
  office_expenses: 'Ofis xarajatlari',
  utilities: 'Kommunal',
  supplier_debt: 'Yetkazuvchi qarzi',
  other: 'Boshqa',
};

const paymentMethodLabels: Record<PaymentMethodType, string> = {
  cash: 'Naqd',
  card: 'Karta',
  bank: "Bank o'tkazmasi",
};

interface ExpenseDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense: {
    id: string;
    expense_type: ExpenseType;
    amount: number;
    expense_date: string;
    description: string;
    payment_method: PaymentMethodType;
    status: ExpenseStatus;
    created_by_name?: string;
    confirmed_by_name?: string;
    confirmed_at?: string | null;
    created_at: string;
  } | null;
}

export const ExpenseDetailModal: React.FC<ExpenseDetailModalProps> = ({
  open,
  onOpenChange,
  expense,
}) => {
  if (!expense) return null;

  const isConfirmed = expense.status === 'confirmed';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden border-0 shadow-2xl">
        {/* Header with gradient background */}
        <div className="relative bg-gradient-to-br from-destructive via-red-500 to-orange-500 p-6 text-white">
          <div className="absolute inset-0 opacity-50" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='30' height='30' viewBox='0 0 30 30' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='2' cy='2' r='1' fill='white' fill-opacity='0.1'/%3E%3C/svg%3E\")" }} />
          
          <DialogHeader className="relative z-10">
            <div className="flex items-center justify-between">
              <DialogTitle className="flex items-center gap-3 text-white text-xl font-bold">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm shadow-lg">
                  <Receipt className="h-6 w-6" />
                </div>
                <div>
                  <span className="block">Rasxod tafsiloti</span>
                  <span className="text-sm font-normal text-white/80">
                    {expenseTypeLabels[expense.expense_type]}
                  </span>
                </div>
              </DialogTitle>
            </div>
          </DialogHeader>

          {/* Status Badge */}
          <div className="relative z-10 mt-4 flex items-center gap-2">
            <Badge className={`${isConfirmed ? 'bg-emerald-500/30 border-emerald-300/50' : 'bg-amber-500/30 border-amber-300/50'} text-white backdrop-blur-sm gap-1.5 px-4 py-1.5 text-sm font-medium`}>
              {isConfirmed ? <Check className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
              {isConfirmed ? 'Tasdiqlangan' : 'Kutilmoqda'}
            </Badge>
          </div>
        </div>

        <div className="p-6 space-y-5 bg-gradient-to-b from-background to-muted/30">
          {/* Expense Info Card */}
          <div className="group relative rounded-2xl border bg-card p-5 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-destructive/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            
            <div className="relative space-y-4">
              {/* Description */}
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted/50">
                  <FileText className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Izoh</p>
                  <p className="font-medium text-foreground">{expense.description}</p>
                </div>
              </div>

              {/* Payment Method */}
              <div className="flex items-center gap-3 pt-3 border-t border-border/50">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10">
                  <CreditCard className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">To'lov usuli</p>
                  <p className="font-semibold text-foreground">{paymentMethodLabels[expense.payment_method]}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Amount - Hero Section */}
          <div className="relative rounded-2xl overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-destructive via-red-500 to-orange-500" />
            <div className="absolute inset-0" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='2' cy='2' r='1' fill='white' fill-opacity='0.1'/%3E%3C/svg%3E\")" }} />
            <div className="relative p-6 text-center text-white">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Wallet className="h-5 w-5 text-white/80" />
                <p className="text-sm font-medium text-white/80 uppercase tracking-wider">
                  Rasxod summasi
                </p>
              </div>
              <p className="text-4xl font-bold tracking-tight">
                -{formatPrice(expense.amount)}
              </p>
            </div>
          </div>

          {/* Meta Info Grid */}
          <div className="grid grid-cols-2 gap-3">
            {/* Date */}
            <div className="group relative rounded-xl border bg-card p-4 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <Calendar className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Sana</p>
                  <p className="font-bold text-foreground">
                    {format(new Date(expense.expense_date), 'dd.MM.yyyy')}
                  </p>
                </div>
              </div>
            </div>

            {/* Created By */}
            <div className="group relative rounded-xl border bg-card p-4 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10">
                  <User className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Kim kiritgan</p>
                  <p className="font-bold text-foreground">
                    {expense.created_by_name || "Noma'lum"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Confirmed Info */}
          {isConfirmed && expense.confirmed_at && (
            <div className="flex items-center justify-center gap-2.5 py-2 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground bg-emerald-500/10 px-4 py-2 rounded-full">
                <Check className="h-4 w-4 text-emerald-500" />
                <span>Tasdiqlangan:</span>
                <span className="font-semibold text-emerald-600">
                  {format(new Date(expense.confirmed_at), 'dd.MM.yyyy HH:mm')}
                </span>
                {expense.confirmed_by_name && (
                  <span className="text-muted-foreground">
                    ({expense.confirmed_by_name})
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

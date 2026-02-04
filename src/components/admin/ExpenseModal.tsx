import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { CalendarIcon, Receipt, Loader2, Truck, Package, AlertCircle, Eye } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { formatPrice } from '@/lib/utils';
import { SupplierDebtDetailModal } from './SupplierDebtDetailModal';

type ExpenseType = 'rent' | 'salary' | 'transport' | 'advertising' | 'utilities' | 'tax' | 'delivery' | 'office_expenses' | 'supplier_debt' | 'other';
type PaymentMethodType = 'cash' | 'card' | 'bank';

const expenseTypeLabels: Record<ExpenseType, string> = {
  rent: 'Ijara',
  salary: 'Ish haqi',
  transport: 'Transport',
  advertising: 'Reklama',
  tax: 'Soliq',
  delivery: 'Yetkazib berish',
  office_expenses: 'Ofis xarajatlari',
  utilities: 'Kommunal',
  supplier_debt: 'Yetkazuvchiga qarz to\'lash',
  other: 'Boshqa',
};

const paymentMethodLabels: Record<PaymentMethodType, string> = {
  cash: 'Naqd',
  card: 'Karta',
  bank: 'Bank o\'tkazmasi',
};

interface SupplierDebt {
  id: string;
  supplier: string;
  product_name: string;
  total_amount: number;
  paid_amount: number;
  remaining_debt: number;
  stock_date: string;
}

interface ExpenseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ExpenseModal: React.FC<ExpenseModalProps> = ({ open, onOpenChange }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Form state
  const [expenseType, setExpenseType] = useState<ExpenseType>('other');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState<Date>(new Date());
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('cash');
  const [selectedDebtId, setSelectedDebtId] = useState<string | null>(null);
  const [viewingDebtId, setViewingDebtId] = useState<string | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  // Fetch supplier debts
  const { data: supplierDebts = [], isLoading: isLoadingDebts } = useQuery({
    queryKey: ['supplier-debts-for-expense'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('stock_movements')
        .select(`
          id, supplier, total_amount, paid_amount, remaining_debt, stock_date,
          product:products(name_uz)
        `)
        .eq('movement_type', 'in')
        .gt('remaining_debt', 0)
        .order('stock_date', { ascending: false });

      if (error) throw error;
      
      return (data || []).map(d => ({
        id: d.id,
        supplier: d.supplier || "Noma'lum yetkazuvchi",
        product_name: (d.product as any)?.name_uz || "Noma'lum mahsulot",
        total_amount: Number(d.total_amount || 0),
        paid_amount: Number(d.paid_amount || 0),
        remaining_debt: Number(d.remaining_debt || 0),
        stock_date: d.stock_date || '',
      })) as SupplierDebt[];
    },
    enabled: open && expenseType === 'supplier_debt',
  });

  // When debt is selected, update amount and description
  useEffect(() => {
    if (selectedDebtId && expenseType === 'supplier_debt') {
      const debt = supplierDebts.find(d => d.id === selectedDebtId);
      if (debt) {
        setAmount(debt.remaining_debt.toString());
        setDescription(`${debt.supplier} ga qarz to'lash - ${debt.product_name}`);
      }
    }
  }, [selectedDebtId, supplierDebts, expenseType]);

  // Reset form
  const resetForm = () => {
    setExpenseType('other');
    setAmount('');
    setExpenseDate(new Date());
    setDescription('');
    setPaymentMethod('cash');
    setSelectedDebtId(null);
  };

  // Create expense mutation
  const createMutation = useMutation({
    mutationFn: async () => {
      const parsedAmount = parseFloat(amount);

      // Supplier debt payments must update the stock movement reliably.
      // This runs via a backend function to avoid permission/RLS issues and prevent mismatched UI.
      if (expenseType === 'supplier_debt' && selectedDebtId) {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (!token) throw new Error('Avtorizatsiya topilmadi. Qayta kiring.');

        const { data, error } = await supabase.functions.invoke('pay-supplier-debt', {
          body: {
            debtId: selectedDebtId,
            amount: parsedAmount,
            expense_date: format(expenseDate, 'yyyy-MM-dd'),
            description: description.trim(),
            payment_method: paymentMethod,
          },
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (error) throw error;
        if ((data as any)?.error) throw new Error((data as any).error);
        return;
      }

      // Normal expenses
      // Map supplier_debt to 'other' for database (since supplier_debt is not in enum)
      const dbExpenseType = expenseType === 'supplier_debt' ? 'other' : expenseType;
      const { error } = await supabase.from('expenses').insert({
        expense_type: dbExpenseType,
        amount: parsedAmount,
        expense_date: format(expenseDate, 'yyyy-MM-dd'),
        description: description.trim(),
        payment_method: paymentMethod,
        status: 'pending',
        created_by: user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['supplier-debts'] });
      queryClient.invalidateQueries({ queryKey: ['supplier-debts-for-expense'] });
      queryClient.invalidateQueries({ queryKey: ['unified-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      // Invalidate specific debt detail modal cache
      if (selectedDebtId) {
        queryClient.invalidateQueries({ queryKey: ['supplier-debt-detail', selectedDebtId] });
      }
      toast({
        title: 'Muvaffaqiyatli',
        description: expenseType === 'supplier_debt' 
          ? 'Qarz to\'lovi muvaffaqiyatli amalga oshirildi'
          : 'Rasxod muvaffaqiyatli qo\'shildi',
      });
      resetForm();
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: 'Xatolik',
        description: error.message || 'Rasxod qo\'shishda xatolik yuz berdi',
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!amount || parseFloat(amount) <= 0) {
      toast({
        title: 'Xatolik',
        description: 'Iltimos, to\'g\'ri summa kiriting',
        variant: 'destructive',
      });
      return;
    }
    
    if (!description.trim()) {
      toast({
        title: 'Xatolik',
        description: 'Iltimos, izoh kiriting',
        variant: 'destructive',
      });
      return;
    }

    if (expenseType === 'supplier_debt' && !selectedDebtId) {
      toast({
        title: 'Xatolik',
        description: 'Iltimos, qarz tanlang',
        variant: 'destructive',
      });
      return;
    }

    // Validate payment amount doesn't exceed remaining debt
    if (expenseType === 'supplier_debt' && selectedDebtId) {
      const debt = supplierDebts.find(d => d.id === selectedDebtId);
      if (debt && parseFloat(amount) > debt.remaining_debt) {
        toast({
          title: 'Xatolik',
          description: `To'lov summasi qolgan qarzdan (${formatPrice(debt.remaining_debt)}) oshib ketdi`,
          variant: 'destructive',
        });
        return;
      }
    }

    createMutation.mutate();
  };

  const handleExpenseTypeChange = (value: ExpenseType) => {
    setExpenseType(value);
    if (value !== 'supplier_debt') {
      setSelectedDebtId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5" />
            Yangi rasxod
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto flex-1 pr-2">
          {/* Expense Type */}
          <div className="space-y-2">
            <Label htmlFor="expense-type">Rasxod turi *</Label>
            <Select value={expenseType} onValueChange={(v) => handleExpenseTypeChange(v as ExpenseType)}>
              <SelectTrigger>
                <SelectValue placeholder="Rasxod turini tanlang" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(expenseTypeLabels).map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    <span className="flex items-center gap-2">
                      {key === 'supplier_debt' && <Truck className="h-4 w-4 text-orange-500" />}
                      {label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Supplier Debt Selection */}
          {expenseType === 'supplier_debt' && (
            <div className="space-y-2">
              <Label>Qarzni tanlang *</Label>
              {isLoadingDebts ? (
                <div className="flex items-center justify-center p-4">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : supplierDebts.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-6 rounded-lg border border-dashed bg-muted/20">
                  <AlertCircle className="h-8 w-8 text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground text-center">
                    Yetkazuvchilarga qarz yo'q
                  </p>
                </div>
              ) : (
                <ScrollArea className="h-[200px] rounded-lg border">
                  <div className="p-2 space-y-2">
                    {supplierDebts.map((debt) => {
                      const paidPercentage = debt.total_amount > 0 
                        ? (debt.paid_amount / debt.total_amount) * 100 
                        : 0;
                      const isSelected = selectedDebtId === debt.id;

                      return (
                        <div
                          key={debt.id}
                          onClick={() => setSelectedDebtId(debt.id)}
                          className={cn(
                            "p-3 rounded-lg border cursor-pointer transition-all",
                            isSelected 
                              ? "border-primary bg-primary/5 shadow-sm" 
                              : "border-border hover:border-primary/50 hover:bg-muted/50"
                          )}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <div className={cn(
                                "flex h-8 w-8 items-center justify-center rounded-lg",
                                isSelected ? "bg-primary text-primary-foreground" : "bg-orange-500/10"
                              )}>
                                <Truck className={cn(
                                  "h-4 w-4",
                                  isSelected ? "text-primary-foreground" : "text-orange-600"
                                )} />
                              </div>
                              <div>
                                <p className="font-medium text-sm">{debt.supplier}</p>
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <Package className="h-3 w-3" />
                                  {debt.product_name}
                                </div>
                              </div>
                            </div>
                            <Badge variant={isSelected ? "default" : "outline"} className="text-xs">
                              {formatPrice(debt.remaining_debt)}
                            </Badge>
                          </div>
                          
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-muted-foreground">To'langan</span>
                              <span className="font-medium">{paidPercentage.toFixed(0)}%</span>
                            </div>
                            <Progress value={paidPercentage} className="h-1.5" />
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-emerald-600">{formatPrice(debt.paid_amount)}</span>
                              <span className="text-muted-foreground">/ {formatPrice(debt.total_amount)}</span>
                            </div>
                          </div>

                          {/* View Button */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setViewingDebtId(debt.id);
                              setIsViewModalOpen(true);
                            }}
                            className="mt-3 w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 text-white font-medium text-xs shadow-sm hover:shadow-md hover:opacity-90 active:scale-[0.98] transition-all duration-200"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Ko'rish
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>
              )}
            </div>
          )}

          {/* Amount */}
          <div className="space-y-2">
            <Label htmlFor="amount">Summa *</Label>
          <Input
              id="amount"
              type="number"
              placeholder="Miqdorni kiriting"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min="0"
              step="1"
              required
            />
            {expenseType === 'supplier_debt' && selectedDebtId && (
              <p className="text-xs text-muted-foreground">
                Qolgan qarz: {formatPrice(supplierDebts.find(d => d.id === selectedDebtId)?.remaining_debt || 0)}
              </p>
            )}
          </div>

          {/* Date */}
          <div className="space-y-2">
            <Label>Sana *</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !expenseDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {expenseDate ? format(expenseDate, 'dd.MM.yyyy') : 'Sanani tanlang'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 pointer-events-auto" align="start">
                <Calendar
                  mode="single"
                  selected={expenseDate}
                  onSelect={(date) => date && setExpenseDate(date)}
                  disabled={(date) => date > new Date()}
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Payment Method */}
          <div className="space-y-2">
            <Label htmlFor="payment-method">To'lov usuli *</Label>
            <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as PaymentMethodType)}>
              <SelectTrigger>
                <SelectValue placeholder="To'lov usulini tanlang" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(paymentMethodLabels).map(([key, label]) => (
                  <SelectItem key={key} value={key}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Izoh *</Label>
            <Textarea
              id="description"
              placeholder="Rasxod haqida izoh yozing..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              required
            />
          </div>

          {/* Created By (Read-only) */}
          <div className="space-y-2">
            <Label>Rasxodni kirituvchi</Label>
            <Input
              value={user?.email || 'Noma\'lum'}
              disabled
              className="bg-muted"
            />
            <p className="text-xs text-muted-foreground">
              Avtomatik aniqlanadi va o'zgartirib bo'lmaydi
            </p>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 sticky bottom-0 bg-background pb-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Bekor qilish
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Saqlash
            </Button>
          </div>
        </form>
      </DialogContent>

      {/* Supplier Debt Detail Modal */}
      <SupplierDebtDetailModal
        open={isViewModalOpen}
        onOpenChange={setIsViewModalOpen}
        debtId={viewingDebtId}
      />
    </Dialog>
  );
};

import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { CalendarIcon, Receipt, Loader2 } from 'lucide-react';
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
import { cn } from '@/lib/utils';

type ExpenseType = 'rent' | 'salary' | 'transport' | 'advertising' | 'utilities' | 'tax' | 'delivery' | 'office_expenses' | 'other';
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
  other: 'Boshqa',
};

const paymentMethodLabels: Record<PaymentMethodType, string> = {
  cash: 'Naqd',
  card: 'Karta',
  bank: 'Bank o\'tkazmasi',
};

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

  // Reset form
  const resetForm = () => {
    setExpenseType('other');
    setAmount('');
    setExpenseDate(new Date());
    setDescription('');
    setPaymentMethod('cash');
  };

  // Create expense mutation
  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('expenses').insert({
        expense_type: expenseType,
        amount: parseFloat(amount),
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
      toast({
        title: 'Muvaffaqiyatli',
        description: 'Rasxod muvaffaqiyatli qo\'shildi',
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

    createMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5" />
            Yangi rasxod
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Expense Type */}
          <div className="space-y-2">
            <Label htmlFor="expense-type">Rasxod turi *</Label>
            <Select value={expenseType} onValueChange={(v) => setExpenseType(v as ExpenseType)}>
              <SelectTrigger>
                <SelectValue placeholder="Rasxod turini tanlang" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(expenseTypeLabels).map(([key, label]) => (
                  <SelectItem key={key} value={key}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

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
              step="1000"
              required
            />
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
          <div className="flex justify-end gap-3 pt-4">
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
    </Dialog>
  );
};

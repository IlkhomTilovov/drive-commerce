import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { AlertTriangle, Ban, Package, DollarSign, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';

interface Contract {
  id: string;
  contract_number: string;
  customer_id: string;
  total_amount: number;
  initial_payment: number;
  remaining_amount: number;
  monthly_payment: number;
  duration_months: number;
  start_date: string;
  end_date: string;
  status: string;
  order_id?: string | null;
}

interface ContractCancellationDialogProps {
  contract: Contract | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const CANCELLATION_REASONS = [
  { value: 'defect', label: 'Mahsulot nuqsoni (brak)' },
  { value: 'wrong_product', label: 'Noto\'g\'ri mahsulot yetkazildi' },
  { value: 'incomplete', label: 'To\'liq yetkazib berilmagan' },
  { value: 'customer_request', label: 'Mijoz so\'rovi' },
  { value: 'admin_decision', label: 'Admin qarori' },
  { value: 'other', label: 'Boshqa sabab' },
];

const ContractCancellationDialog: React.FC<ContractCancellationDialogProps> = ({
  contract,
  open,
  onOpenChange,
  onSuccess
}) => {
  const queryClient = useQueryClient();
  const [step, setStep] = useState<'reason' | 'confirm'>('reason');
  const [selectedReason, setSelectedReason] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('uz-UZ').format(price) + ' so\'m';
  };

  const cancelContractMutation = useMutation({
    mutationFn: async () => {
      if (!contract || !selectedReason) {
        throw new Error('Shartnoma va sabab tanlanishi shart');
      }

      const reasonLabel = CANCELLATION_REASONS.find(r => r.value === selectedReason)?.label || selectedReason;
      const fullReason = additionalNotes 
        ? `${reasonLabel}: ${additionalNotes}` 
        : reasonLabel;

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Foydalanuvchi topilmadi');

      // Call the database function
      const { data, error } = await supabase.rpc('cancel_nasiya_contract', {
        p_contract_id: contract.id,
        p_cancellation_reason: fullReason,
        p_cancelled_by: user.id
      });

      if (error) throw error;

      // Check result
      const result = data as { success: boolean; error?: string; message?: string; refundable_amount?: number };
      if (!result.success) {
        throw new Error(result.error || 'Noma\'lum xatolik');
      }

      return result;
    },
    onSuccess: (result) => {
      toast.success('Shartnoma muvaffaqiyatli bekor qilindi', {
        description: result.refundable_amount && result.refundable_amount > 0 
          ? `Qaytarilishi kerak: ${formatPrice(result.refundable_amount)}` 
          : undefined
      });
      
      // Invalidate all related queries
      queryClient.invalidateQueries({ queryKey: ['nasiya-contracts'] });
      queryClient.invalidateQueries({ queryKey: ['nasiya-customers'] });
      queryClient.invalidateQueries({ queryKey: ['customer-contracts-full'] });
      queryClient.invalidateQueries({ queryKey: ['customer-payments'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      
      handleClose();
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error('Xatolik: ' + error.message);
    },
  });

  const handleClose = () => {
    setStep('reason');
    setSelectedReason('');
    setAdditionalNotes('');
    onOpenChange(false);
  };

  const handleProceed = () => {
    if (!selectedReason) {
      toast.error('Bekor qilish sababini tanlang');
      return;
    }
    setStep('confirm');
  };

  if (!contract) return null;

  const isClosedOrCancelled = contract.status === 'closed' || contract.status === 'cancelled';

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-lg">
        {step === 'reason' ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2 text-destructive">
                <Ban className="h-5 w-5" />
                Shartnomani bekor qilish
              </AlertDialogTitle>
              <AlertDialogDescription>
                Shartnoma: <strong>{contract.contract_number}</strong>
              </AlertDialogDescription>
            </AlertDialogHeader>

            {isClosedOrCancelled ? (
              <div className="py-4">
                <div className="flex items-center gap-2 p-4 bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 rounded-lg">
                  <AlertTriangle className="h-5 w-5" />
                  <span>
                    {contract.status === 'cancelled' 
                      ? 'Bu shartnoma allaqachon bekor qilingan' 
                      : 'Yopilgan shartnomani bekor qilib bo\'lmaydi'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Bekor qilish sababi *</Label>
                  <Select value={selectedReason} onValueChange={setSelectedReason}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sababni tanlang" />
                    </SelectTrigger>
                    <SelectContent>
                      {CANCELLATION_REASONS.map((reason) => (
                        <SelectItem key={reason.value} value={reason.value}>
                          {reason.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Qo'shimcha izoh</Label>
                  <Textarea
                    value={additionalNotes}
                    onChange={(e) => setAdditionalNotes(e.target.value)}
                    placeholder="Ixtiyoriy qo'shimcha ma'lumot..."
                    rows={2}
                  />
                </div>

                <Card className="bg-muted/50">
                  <CardContent className="pt-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Shartnoma summasi:</span>
                      <span className="font-medium">{formatPrice(Number(contract.total_amount))}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Boshlang'ich to'lov:</span>
                      <span className="font-medium text-green-600">{formatPrice(Number(contract.initial_payment))}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Qolgan qarz:</span>
                      <span className="font-medium text-red-600">{formatPrice(Number(contract.remaining_amount))}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            <AlertDialogFooter>
              <AlertDialogCancel onClick={handleClose}>Yopish</AlertDialogCancel>
              {!isClosedOrCancelled && (
                <AlertDialogAction
                  onClick={handleProceed}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  disabled={!selectedReason}
                >
                  Davom etish
                </AlertDialogAction>
              )}
            </AlertDialogFooter>
          </>
        ) : (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-5 w-5" />
                OGOHLANTIRISH: Qaytarib bo'lmaydi!
              </AlertDialogTitle>
              <AlertDialogDescription className="text-base">
                Ushbu amal qaytarib bo'lmaydi. Quyidagi o'zgarishlar amalga oshiriladi:
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="space-y-3 py-4">
              <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-950 rounded-lg">
                <DollarSign className="h-5 w-5 text-red-600 mt-0.5" />
                <div>
                  <p className="font-medium text-red-700 dark:text-red-300">Moliyaviy rollback</p>
                  <p className="text-sm text-red-600 dark:text-red-400">
                    Barcha to'lovlar bekor qilinadi va mijoz qarzidan ayiriladi
                  </p>
                </div>
              </div>

              {contract.order_id && (
                <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-950 rounded-lg">
                  <Package className="h-5 w-5 text-amber-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-amber-700 dark:text-amber-300">Inventar rollback</p>
                    <p className="text-sm text-amber-600 dark:text-amber-400">
                      Sotilgan mahsulotlar ombor zahirasiga qaytariladi
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <RotateCcw className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <p className="font-medium text-blue-700 dark:text-blue-300">Buyurtma holati</p>
                  <p className="text-sm text-blue-600 dark:text-blue-400">
                    {contract.order_id ? 'Bog\'langan buyurtma "bekor qilingan" deb belgilanadi' : 'Buyurtma yo\'q'}
                  </p>
                </div>
              </div>

              <div className="mt-4 p-3 border-2 border-destructive rounded-lg">
                <p className="text-center font-medium text-destructive">
                  Siz "{CANCELLATION_REASONS.find(r => r.value === selectedReason)?.label}" sababini tanladingiz
                </p>
                {additionalNotes && (
                  <p className="text-center text-sm text-muted-foreground mt-1">
                    Izoh: {additionalNotes}
                  </p>
                )}
              </div>
            </div>

            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setStep('reason')}>
                Orqaga
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => cancelContractMutation.mutate()}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                disabled={cancelContractMutation.isPending}
              >
                {cancelContractMutation.isPending ? (
                  'Bekor qilinmoqda...'
                ) : (
                  <>
                    <Ban className="h-4 w-4 mr-2" />
                    Shartnomani bekor qilish
                  </>
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default ContractCancellationDialog;

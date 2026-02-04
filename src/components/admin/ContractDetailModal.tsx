import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { FileText, User, Phone, Calendar, Package, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { formatPrice } from '@/hooks/useUnifiedDashboard';

interface ContractDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contractId: string | null;
}

interface OrderItem {
  id: string;
  product_name: string;
  product_sku: string;
  price: number;
  quantity: number;
  subtotal: number;
}

interface PaymentScheduleItem {
  id: string;
  due_date: string;
  amount: number;
  paid_amount: number;
  status: string;
}

interface ContractDetail {
  id: string;
  contract_number: string;
  customer_name: string;
  customer_phone: string;
  start_date: string;
  end_date: string;
  duration_months: number;
  total_amount: number;
  initial_payment: number;
  monthly_payment: number;
  remaining_amount: number;
  status: string;
  order_items: OrderItem[];
  payment_schedule: PaymentScheduleItem[];
}

const useContractDetail = (contractId: string | null) => {
  return useQuery({
    queryKey: ['contract-detail', contractId],
    queryFn: async (): Promise<ContractDetail | null> => {
      if (!contractId) return null;

      // Fetch contract with customer info
      const { data: contract, error: contractError } = await supabase
        .from('nasiya_contracts')
        .select(`
          id,
          contract_number,
          start_date,
          end_date,
          duration_months,
          total_amount,
          initial_payment,
          monthly_payment,
          remaining_amount,
          status,
          order_id,
          customer:customers(full_name, phone)
        `)
        .eq('id', contractId)
        .single();

      if (contractError || !contract) return null;

      const customer = contract.customer as any;

      // Fetch order items
      let orderItems: OrderItem[] = [];
      if (contract.order_id) {
        const { data: items } = await supabase
          .from('order_items')
          .select('id, product_name, product_sku, price, quantity, subtotal')
          .eq('order_id', contract.order_id);
        
        orderItems = (items || []).map(item => ({
          id: item.id,
          product_name: item.product_name,
          product_sku: item.product_sku,
          price: Number(item.price),
          quantity: item.quantity,
          subtotal: Number(item.subtotal),
        }));
      }

      // Fetch payment schedule
      const { data: schedule } = await supabase
        .from('payment_schedule')
        .select('id, due_date, amount, paid_amount, status')
        .eq('contract_id', contractId)
        .order('due_date', { ascending: true });

      const paymentSchedule: PaymentScheduleItem[] = (schedule || []).map(item => ({
        id: item.id,
        due_date: item.due_date,
        amount: Number(item.amount),
        paid_amount: Number(item.paid_amount),
        status: item.status,
      }));

      return {
        id: contract.id,
        contract_number: contract.contract_number,
        customer_name: customer?.full_name || 'Noma\'lum',
        customer_phone: customer?.phone || '',
        start_date: contract.start_date,
        end_date: contract.end_date,
        duration_months: contract.duration_months,
        total_amount: Number(contract.total_amount),
        initial_payment: Number(contract.initial_payment),
        monthly_payment: Number(contract.monthly_payment),
        remaining_amount: Number(contract.remaining_amount),
        status: contract.status,
        order_items: orderItems,
        payment_schedule: paymentSchedule,
      };
    },
    enabled: !!contractId,
  });
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'paid':
    case 'To\'langan':
      return <Badge className="bg-success hover:bg-success/90">To'langan</Badge>;
    case 'pending':
      return <Badge variant="outline" className="text-warning border-warning/50">Kutilmoqda</Badge>;
    case 'overdue':
      return <Badge variant="destructive">Muddati o'tgan</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
};

export const ContractDetailModal: React.FC<ContractDetailModalProps> = ({
  open,
  onOpenChange,
  contractId,
}) => {
  const { data: contract, isLoading } = useContractDetail(contractId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] p-0">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Shartnoma: {contract?.contract_number || '...'}
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            Shartnoma tafsilotlari, mahsulotlar va to'lov jadvali
          </p>
        </DialogHeader>

        <ScrollArea className="max-h-[calc(90vh-100px)]">
          <div className="p-6 pt-4 space-y-6">
            {isLoading ? (
              <div className="flex items-center justify-center h-40">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
              </div>
            ) : contract ? (
              <>
                {/* Customer and Duration Info */}
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Mijoz</p>
                    <p className="font-semibold">{contract.customer_name}</p>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                      <Phone className="h-3 w-3" />
                      {contract.customer_phone}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Muddat</p>
                    <p className="font-semibold">
                      {format(new Date(contract.start_date), 'dd.MM.yyyy')} - {format(new Date(contract.end_date), 'dd.MM.yyyy')}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {contract.duration_months} oy
                    </p>
                  </div>
                </div>

                {/* Products Table */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Package className="h-4 w-4 text-muted-foreground" />
                    <h3 className="font-medium">Mahsulotlar ({contract.order_items.length})</h3>
                  </div>
                  <div className="border rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead>Mahsulot</TableHead>
                          <TableHead>SKU</TableHead>
                          <TableHead className="text-right">Narx</TableHead>
                          <TableHead className="text-center">Soni</TableHead>
                          <TableHead className="text-right">Jami</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {contract.order_items.length > 0 ? (
                          contract.order_items.map((item) => (
                            <TableRow key={item.id}>
                              <TableCell className="font-medium">{item.product_name}</TableCell>
                              <TableCell className="font-mono text-xs text-muted-foreground">
                                {item.product_sku}
                              </TableCell>
                              <TableCell className="text-right">{formatPrice(item.price)}</TableCell>
                              <TableCell className="text-center">{item.quantity} ta</TableCell>
                              <TableCell className="text-right font-medium">{formatPrice(item.subtotal)}</TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center text-muted-foreground py-6">
                              Mahsulotlar topilmadi
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-4 gap-3">
                  <div className="rounded-lg border bg-muted/30 p-3">
                    <p className="text-xs text-muted-foreground">Jami</p>
                    <p className="text-lg font-bold">{formatPrice(contract.total_amount)}</p>
                  </div>
                  <div className="rounded-lg border bg-muted/30 p-3">
                    <p className="text-xs text-muted-foreground">Boshlang'ich</p>
                    <p className="text-lg font-bold text-primary">{formatPrice(contract.initial_payment)}</p>
                  </div>
                  <div className="rounded-lg border bg-muted/30 p-3">
                    <p className="text-xs text-muted-foreground">Oylik</p>
                    <p className="text-lg font-bold text-blue-600">{formatPrice(contract.monthly_payment)}</p>
                  </div>
                  <div className="rounded-lg border bg-muted/30 p-3">
                    <p className="text-xs text-muted-foreground">Qolgan</p>
                    <p className={`text-lg font-bold ${contract.remaining_amount > 0 ? 'text-destructive' : 'text-success'}`}>
                      {formatPrice(contract.remaining_amount)}
                    </p>
                  </div>
                </div>

                {/* Payment Schedule */}
                {contract.payment_schedule.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <h3 className="font-medium">To'lov jadvali</h3>
                    </div>
                    <div className="border rounded-lg overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/50">
                            <TableHead>Sana</TableHead>
                            <TableHead className="text-right">Summa</TableHead>
                            <TableHead className="text-right">To'langan</TableHead>
                            <TableHead className="text-center">Holat</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {contract.payment_schedule.map((item) => (
                            <TableRow key={item.id}>
                              <TableCell>{format(new Date(item.due_date), 'dd.MM.yyyy')}</TableCell>
                              <TableCell className="text-right">{formatPrice(item.amount)}</TableCell>
                              <TableCell className={`text-right ${item.paid_amount > 0 ? 'text-success' : ''}`}>
                                {formatPrice(item.paid_amount)}
                              </TableCell>
                              <TableCell className="text-center">
                                {getStatusBadge(item.status)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-40 text-muted-foreground">
                <FileText className="h-8 w-8 mb-2" />
                <p>Shartnoma topilmadi</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Search, Plus, Check, X, DollarSign, Clock } from 'lucide-react';
import { format } from 'date-fns';

interface Payment {
  id: string;
  customer_id: string;
  contract_id: string;
  amount: number;
  payment_method: string;
  status: string;
  notes: string | null;
  confirmed_by: string | null;
  confirmed_at: string | null;
  created_at: string;
  customer?: {
    full_name: string;
    phone: string;
  };
  contract?: {
    contract_number: string;
  };
}

const NasiyaPayments = () => {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const [newPayment, setNewPayment] = useState({
    customer_id: '',
    contract_id: '',
    amount: '',
    payment_method: 'cash',
    notes: '',
  });

  const { data: payments, isLoading } = useQuery({
    queryKey: ['nasiya-payments', statusFilter],
    queryFn: async () => {
      let query = supabase
        .from('nasiya_payments')
        .select(`
          *,
          customer:customers(full_name, phone),
          contract:nasiya_contracts(contract_number)
        `)
        .order('created_at', { ascending: false });

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Payment[];
    },
  });

  const { data: customers } = useQuery({
    queryKey: ['customers-with-contracts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('customers')
        .select('id, full_name, phone')
        .eq('status', 'active')
        .gt('remaining_debt', 0)
        .order('full_name');
      if (error) throw error;
      return data;
    },
  });

  const { data: customerContracts } = useQuery({
    queryKey: ['customer-active-contracts', newPayment.customer_id],
    queryFn: async () => {
      if (!newPayment.customer_id) return [];
      const { data, error } = await supabase
        .from('nasiya_contracts')
        .select('id, contract_number, remaining_amount')
        .eq('customer_id', newPayment.customer_id)
        .in('status', ['active', 'overdue'])
        .order('created_at');
      if (error) throw error;
      return data;
    },
    enabled: !!newPayment.customer_id,
  });

  const createPaymentMutation = useMutation({
    mutationFn: async (payment: typeof newPayment) => {
      const { data, error } = await supabase
        .from('nasiya_payments')
        .insert({
          customer_id: payment.customer_id,
          contract_id: payment.contract_id,
          amount: Number(payment.amount),
          payment_method: payment.payment_method,
          notes: payment.notes || null,
          status: 'pending',
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nasiya-payments'] });
      toast.success('To\'lov muvaffaqiyatli qo\'shildi. Tasdiqlash kutilmoqda.');
      setIsAddDialogOpen(false);
      setNewPayment({
        customer_id: '',
        contract_id: '',
        amount: '',
        payment_method: 'cash',
        notes: '',
      });
    },
    onError: (error: any) => {
      toast.error('Xatolik: ' + error.message);
    },
  });

  const confirmPaymentMutation = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'confirm' | 'reject' }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('nasiya_payments')
        .update({
          status: action === 'confirm' ? 'confirmed' : 'rejected',
          confirmed_by: user?.id,
          confirmed_at: new Date().toISOString(),
        })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_, { action }) => {
      queryClient.invalidateQueries({ queryKey: ['nasiya-payments'] });
      queryClient.invalidateQueries({ queryKey: ['nasiya-customers'] });
      queryClient.invalidateQueries({ queryKey: ['nasiya-contracts'] });
      toast.success(action === 'confirm' ? 'To\'lov tasdiqlandi' : 'To\'lov rad etildi');
    },
    onError: (error: any) => {
      toast.error('Xatolik: ' + error.message);
    },
  });

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('uz-UZ').format(price) + ' so\'m';
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="text-yellow-600 border-yellow-600"><Clock className="mr-1 h-3 w-3" />Kutilmoqda</Badge>;
      case 'confirmed':
        return <Badge variant="default" className="bg-green-600"><Check className="mr-1 h-3 w-3" />Tasdiqlangan</Badge>;
      case 'rejected':
        return <Badge variant="destructive"><X className="mr-1 h-3 w-3" />Rad etilgan</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getPaymentMethodLabel = (method: string) => {
    switch (method) {
      case 'cash':
        return 'Naqd';
      case 'bank_transfer':
        return "Bank o'tkazmasi";
      case 'card':
        return 'Karta';
      default:
        return method;
    }
  };

  // Stats
  const pendingPayments = payments?.filter(p => p.status === 'pending') || [];
  const confirmedPayments = payments?.filter(p => p.status === 'confirmed') || [];
  const totalConfirmed = confirmedPayments.reduce((sum, p) => sum + Number(p.amount), 0);
  const totalPending = pendingPayments.reduce((sum, p) => sum + Number(p.amount), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Nasiya To'lovlari</h1>
          <p className="text-muted-foreground">To'lovlarni boshqarish va tasdiqlash</p>
        </div>
        <Button onClick={() => setIsAddDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Yangi to'lov
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Jami to'lovlar</CardDescription>
            <CardTitle className="text-2xl">{payments?.length || 0}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-yellow-200 bg-yellow-50 dark:bg-yellow-950/20">
          <CardHeader className="pb-2">
            <CardDescription>Kutilmoqda</CardDescription>
            <CardTitle className="text-2xl text-yellow-600">{pendingPayments.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{formatPrice(totalPending)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tasdiqlangan</CardDescription>
            <CardTitle className="text-2xl text-green-600">{confirmedPayments.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{formatPrice(totalConfirmed)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Bugun tasdiqlangan</CardDescription>
            <CardTitle className="text-2xl">
              {formatPrice(
                confirmedPayments
                  .filter(p => new Date(p.confirmed_at!).toDateString() === new Date().toDateString())
                  .reduce((sum, p) => sum + Number(p.amount), 0)
              )}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filter */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Holat" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Barchasi</SelectItem>
                <SelectItem value="pending">Kutilmoqda</SelectItem>
                <SelectItem value="confirmed">Tasdiqlangan</SelectItem>
                <SelectItem value="rejected">Rad etilgan</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sana</TableHead>
                <TableHead>Mijoz</TableHead>
                <TableHead>Shartnoma</TableHead>
                <TableHead className="text-right">Summa</TableHead>
                <TableHead>Usul</TableHead>
                <TableHead>Holat</TableHead>
                <TableHead className="text-right">Amallar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    Yuklanmoqda...
                  </TableCell>
                </TableRow>
              ) : payments?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    To'lovlar topilmadi
                  </TableCell>
                </TableRow>
              ) : (
                payments?.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell>{format(new Date(payment.created_at), 'dd.MM.yyyy HH:mm')}</TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{payment.customer?.full_name}</p>
                        <p className="text-sm text-muted-foreground">{payment.customer?.phone}</p>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono">{payment.contract?.contract_number}</TableCell>
                    <TableCell className="text-right font-medium">
                      {formatPrice(Number(payment.amount))}
                    </TableCell>
                    <TableCell>{getPaymentMethodLabel(payment.payment_method)}</TableCell>
                    <TableCell>{getStatusBadge(payment.status)}</TableCell>
                    <TableCell className="text-right">
                      {payment.status === 'pending' && (
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-green-600 hover:text-green-700 hover:bg-green-100"
                            onClick={() => confirmPaymentMutation.mutate({ id: payment.id, action: 'confirm' })}
                            disabled={confirmPaymentMutation.isPending}
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-red-600 hover:text-red-700 hover:bg-red-100"
                            onClick={() => confirmPaymentMutation.mutate({ id: payment.id, action: 'reject' })}
                            disabled={confirmPaymentMutation.isPending}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                      {payment.status !== 'pending' && payment.confirmed_at && (
                        <span className="text-sm text-muted-foreground">
                          {format(new Date(payment.confirmed_at), 'dd.MM HH:mm')}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add Payment Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Yangi to'lov qo'shish</DialogTitle>
            <DialogDescription>
              Nasiya to'lovi ma'lumotlarini kiriting
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Mijoz *</Label>
              <Select 
                value={newPayment.customer_id} 
                onValueChange={(value) => setNewPayment({ ...newPayment, customer_id: value, contract_id: '' })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Mijozni tanlang" />
                </SelectTrigger>
                <SelectContent>
                  {customers?.map((customer) => (
                    <SelectItem key={customer.id} value={customer.id}>
                      {customer.full_name} - {customer.phone}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {newPayment.customer_id && (
              <div className="space-y-2">
                <Label>Shartnoma *</Label>
                <Select 
                  value={newPayment.contract_id} 
                  onValueChange={(value) => setNewPayment({ ...newPayment, contract_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Shartnomani tanlang" />
                  </SelectTrigger>
                  <SelectContent>
                    {customerContracts?.map((contract) => (
                      <SelectItem key={contract.id} value={contract.id}>
                        {contract.contract_number} - Qarz: {formatPrice(Number(contract.remaining_amount))}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="amount">To'lov summasi *</Label>
              <Input
                id="amount"
                type="number"
                value={newPayment.amount}
                onChange={(e) => setNewPayment({ ...newPayment, amount: e.target.value })}
                placeholder="1000000"
              />
            </div>

            <div className="space-y-2">
              <Label>To'lov usuli</Label>
              <Select 
                value={newPayment.payment_method} 
                onValueChange={(value) => setNewPayment({ ...newPayment, payment_method: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Naqd</SelectItem>
                  <SelectItem value="bank_transfer">Bank o'tkazmasi</SelectItem>
                  <SelectItem value="card">Karta</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Izoh</Label>
              <Textarea
                id="notes"
                value={newPayment.notes}
                onChange={(e) => setNewPayment({ ...newPayment, notes: e.target.value })}
                placeholder="Qo'shimcha ma'lumot"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Bekor qilish
            </Button>
            <Button 
              onClick={() => createPaymentMutation.mutate(newPayment)}
              disabled={!newPayment.customer_id || !newPayment.contract_id || !newPayment.amount || createPaymentMutation.isPending}
            >
              {createPaymentMutation.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default NasiyaPayments;

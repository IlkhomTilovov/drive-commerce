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
import { toast } from 'sonner';
import { Search, Plus, Eye, FileText, Calendar, DollarSign, Ban, Package, Trash2 } from 'lucide-react';
import { format, addMonths } from 'date-fns';
import ContractCancellationDialog from '@/components/admin/ContractCancellationDialog';

interface OrderItem {
  id: string;
  product_name: string;
  product_sku: string;
  quantity: number;
  price: number;
  subtotal: number;
}

interface Contract {
  id: string;
  contract_number: string;
  customer_id: string;
  order_id: string | null;
  total_amount: number;
  initial_payment: number;
  remaining_amount: number;
  monthly_payment: number;
  duration_months: number;
  start_date: string;
  end_date: string;
  status: string;
  notes: string | null;
  created_at: string;
  cancellation_reason?: string | null;
  cancelled_by?: string | null;
  cancelled_at?: string | null;
  refundable_amount?: number;
  customer?: {
    full_name: string;
    phone: string;
  };
  order_items?: OrderItem[];
}

interface PaymentSchedule {
  id: string;
  due_date: string;
  amount: number;
  paid_amount: number;
  status: string;
}

const NasiyaContracts = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [contractToCancel, setContractToCancel] = useState<Contract | null>(null);
  const [isCancellationDialogOpen, setIsCancellationDialogOpen] = useState(false);
  const [contractToDelete, setContractToDelete] = useState<Contract | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const [newContract, setNewContract] = useState({
    customer_id: '',
    total_amount: '',
    initial_payment: '0',
    duration_months: '3',
  });

  const { data: contracts, isLoading } = useQuery({
    queryKey: ['nasiya-contracts', search, statusFilter],
    queryFn: async () => {
      let query = supabase
        .from('nasiya_contracts')
        .select(`
          *,
          customer:customers(full_name, phone)
        `)
        .order('created_at', { ascending: false });

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      if (search) {
        query = query.ilike('contract_number', `%${search}%`);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Fetch order items for each contract that has an order_id
      const contractsWithItems = await Promise.all(
        (data as Contract[]).map(async (contract) => {
          if (contract.order_id) {
            const { data: items } = await supabase
              .from('order_items')
              .select('id, product_name, product_sku, quantity, price, subtotal')
              .eq('order_id', contract.order_id);
            return { ...contract, order_items: items || [] };
          }
          return { ...contract, order_items: [] };
        })
      );

      return contractsWithItems as Contract[];
    },
  });

  const { data: customers } = useQuery({
    queryKey: ['customers-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('customers')
        .select('id, full_name, phone')
        .eq('status', 'active')
        .order('full_name');
      if (error) throw error;
      return data;
    },
  });

  const { data: paymentSchedule } = useQuery({
    queryKey: ['payment-schedule', selectedContract?.id],
    queryFn: async () => {
      if (!selectedContract) return [];
      const { data, error } = await supabase
        .from('payment_schedule')
        .select('*')
        .eq('contract_id', selectedContract.id)
        .order('due_date');
      if (error) throw error;
      return data as PaymentSchedule[];
    },
    enabled: !!selectedContract,
  });

  const createContractMutation = useMutation({
    mutationFn: async (contract: typeof newContract) => {
      const totalAmount = Number(contract.total_amount);
      const initialPayment = Number(contract.initial_payment);
      const durationMonths = Number(contract.duration_months);
      const remainingAmount = totalAmount - initialPayment;
      const monthlyPayment = remainingAmount / durationMonths;
      const startDate = new Date();
      const endDate = addMonths(startDate, durationMonths);

      // Generate contract number
      const { data: contractNumber } = await supabase.rpc('generate_contract_number');

      // Create contract
      const { data: newContractData, error: contractError } = await supabase
        .from('nasiya_contracts')
        .insert({
          contract_number: contractNumber,
          customer_id: contract.customer_id,
          total_amount: totalAmount,
          initial_payment: initialPayment,
          remaining_amount: remainingAmount,
          monthly_payment: monthlyPayment,
          duration_months: durationMonths,
          start_date: startDate.toISOString().split('T')[0],
          end_date: endDate.toISOString().split('T')[0],
        })
        .select()
        .single();

      if (contractError) throw contractError;

      // Create payment schedule
      const scheduleItems = [];
      for (let i = 1; i <= durationMonths; i++) {
        const dueDate = addMonths(startDate, i);
        scheduleItems.push({
          contract_id: newContractData.id,
          due_date: dueDate.toISOString().split('T')[0],
          amount: monthlyPayment,
        });
      }

      const { error: scheduleError } = await supabase
        .from('payment_schedule')
        .insert(scheduleItems);

      if (scheduleError) throw scheduleError;

      // Update customer debt
      const { data: currentCustomer } = await supabase
        .from('customers')
        .select('total_debt, remaining_debt, total_paid')
        .eq('id', contract.customer_id)
        .single();

      if (currentCustomer) {
        await supabase
          .from('customers')
          .update({
            total_debt: Number(currentCustomer.total_debt) + totalAmount,
            remaining_debt: Number(currentCustomer.remaining_debt) + remainingAmount,
            total_paid: Number(currentCustomer.total_paid) + initialPayment,
          })
          .eq('id', contract.customer_id);
      }

      return newContractData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nasiya-contracts'] });
      queryClient.invalidateQueries({ queryKey: ['nasiya-customers'] });
      toast.success('Shartnoma muvaffaqiyatli yaratildi');
      setIsCreateDialogOpen(false);
      setNewContract({
        customer_id: '',
        total_amount: '',
        initial_payment: '0',
        duration_months: '3',
      });
    },
    onError: (error: any) => {
      toast.error('Xatolik: ' + error.message);
    },
  });

  // Delete contract mutation
  const deleteContractMutation = useMutation({
    mutationFn: async (contractId: string) => {
      // Delete payment schedule first (foreign key constraint)
      const { error: scheduleError } = await supabase
        .from('payment_schedule')
        .delete()
        .eq('contract_id', contractId);
      if (scheduleError) throw scheduleError;

      // Delete payments
      const { error: paymentsError } = await supabase
        .from('nasiya_payments')
        .delete()
        .eq('contract_id', contractId);
      if (paymentsError) throw paymentsError;

      // Delete contract
      const { error } = await supabase
        .from('nasiya_contracts')
        .delete()
        .eq('id', contractId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nasiya-contracts'] });
      queryClient.invalidateQueries({ queryKey: ['nasiya-customers'] });
      queryClient.invalidateQueries({ queryKey: ['unified-dashboard'] });
      toast.success('Shartnoma muvaffaqiyatli o\'chirildi');
      setIsDeleteDialogOpen(false);
      setContractToDelete(null);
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
      case 'active':
        return <Badge variant="default">Faol</Badge>;
      case 'closed':
        return <Badge variant="secondary">Yopilgan</Badge>;
      case 'overdue':
        return <Badge variant="destructive">Muddati o'tgan</Badge>;
      case 'cancelled':
        return <Badge variant="destructive" className="bg-red-600 text-white">Bekor qilingan</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const handleViewContract = (contract: Contract) => {
    setSelectedContract(contract);
    setIsDetailDialogOpen(true);
  };

  // Calculate remaining amount from form
  const calculateRemaining = () => {
    const total = Number(newContract.total_amount) || 0;
    const initial = Number(newContract.initial_payment) || 0;
    return total - initial;
  };

  const calculateMonthly = () => {
    const remaining = calculateRemaining();
    const months = Number(newContract.duration_months) || 1;
    return remaining / months;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Nasiya Shartnomalar</h1>
          <p className="text-muted-foreground">Barcha nasiya shartnomalari</p>
        </div>
        <Button onClick={() => setIsCreateDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Yangi shartnoma
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Jami shartnomalar</CardDescription>
            <CardTitle className="text-2xl">{contracts?.length || 0}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Faol</CardDescription>
            <CardTitle className="text-2xl text-green-600">
              {contracts?.filter(c => c.status === 'active').length || 0}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Muddati o'tgan</CardDescription>
            <CardTitle className="text-2xl text-red-600">
              {contracts?.filter(c => c.status === 'overdue').length || 0}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Jami nasiya summasi</CardDescription>
            <CardTitle className="text-xl">
              {formatPrice(contracts?.reduce((sum, c) => sum + Number(c.total_amount), 0) || 0)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Shartnoma raqami bo'yicha qidirish..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Holat" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Barchasi</SelectItem>
                <SelectItem value="active">Faol</SelectItem>
                <SelectItem value="closed">Yopilgan</SelectItem>
                <SelectItem value="overdue">Muddati o'tgan</SelectItem>
                <SelectItem value="cancelled">Bekor qilingan</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Shartnoma №</TableHead>
                <TableHead>Mijoz</TableHead>
                <TableHead>Mahsulotlar</TableHead>
                <TableHead className="text-right">Jami summa</TableHead>
                <TableHead className="text-right">Qolgan qarz</TableHead>
                <TableHead>Muddat</TableHead>
                <TableHead>Holat</TableHead>
                <TableHead className="text-right">Amallar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    Yuklanmoqda...
                  </TableCell>
                </TableRow>
              ) : contracts?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    Shartnomalar topilmadi
                  </TableCell>
                </TableRow>
              ) : (
                contracts?.map((contract) => (
                  <TableRow 
                    key={contract.id} 
                    className={contract.status === 'cancelled' ? 'bg-destructive/5 opacity-75' : ''}
                  >
                    <TableCell className="font-mono">
                      {contract.contract_number}
                      {contract.status === 'cancelled' && contract.cancelled_at && (
                        <p className="text-xs text-destructive mt-0.5">
                          Bekor qilingan: {format(new Date(contract.cancelled_at), 'dd.MM.yy')}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{contract.customer?.full_name}</p>
                        <p className="text-sm text-muted-foreground">{contract.customer?.phone}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {contract.order_items && contract.order_items.length > 0 ? (
                        <div className="space-y-1">
                          {contract.order_items.slice(0, 2).map((item, idx) => (
                            <div key={idx} className="flex items-center gap-1">
                              <Package className="h-3 w-3 text-muted-foreground" />
                              <span className="text-sm truncate max-w-[150px]" title={item.product_name}>
                                {item.product_name}
                              </span>
                              <Badge variant="secondary" className="text-xs">
                                {item.quantity}x
                              </Badge>
                            </div>
                          ))}
                          {contract.order_items.length > 2 && (
                            <Badge variant="outline" className="text-xs">
                              +{contract.order_items.length - 2} ta boshqa
                            </Badge>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">{formatPrice(Number(contract.total_amount))}</TableCell>
                    <TableCell className={`text-right font-medium ${contract.status === 'cancelled' ? 'text-muted-foreground line-through' : 'text-destructive'}`}>
                      {formatPrice(Number(contract.remaining_amount))}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm">
                        <Calendar className="h-3 w-3" />
                        {format(new Date(contract.start_date), 'dd.MM.yy')} - {format(new Date(contract.end_date), 'dd.MM.yy')}
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(contract.status)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleViewContract(contract)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {contract.status !== 'cancelled' && contract.status !== 'closed' && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => {
                              setContractToCancel(contract);
                              setIsCancellationDialogOpen(true);
                            }}
                            title="Shartnomani bekor qilish"
                          >
                            <Ban className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => {
                            setContractToDelete(contract);
                            setIsDeleteDialogOpen(true);
                          }}
                          title="Shartnomani o'chirish"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create Contract Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Yangi shartnoma yaratish</DialogTitle>
            <DialogDescription>
              Nasiya shartnomasi ma'lumotlarini kiriting
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Mijoz *</Label>
              <Select 
                value={newContract.customer_id} 
                onValueChange={(value) => setNewContract({ ...newContract, customer_id: value })}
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
            <div className="space-y-2">
              <Label htmlFor="total_amount">Umumiy summa *</Label>
              <Input
                id="total_amount"
                type="number"
                value={newContract.total_amount}
                onChange={(e) => setNewContract({ ...newContract, total_amount: e.target.value })}
                placeholder="10000000"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="initial_payment">Boshlang'ich to'lov</Label>
              <Input
                id="initial_payment"
                type="number"
                value={newContract.initial_payment}
                onChange={(e) => setNewContract({ ...newContract, initial_payment: e.target.value })}
                placeholder="0"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="duration_months">Muddat (oy)</Label>
              <Select 
                value={newContract.duration_months} 
                onValueChange={(value) => setNewContract({ ...newContract, duration_months: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 oy</SelectItem>
                  <SelectItem value="2">2 oy</SelectItem>
                  <SelectItem value="3">3 oy</SelectItem>
                  <SelectItem value="6">6 oy</SelectItem>
                  <SelectItem value="12">12 oy</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Preview */}
            {newContract.total_amount && (
              <Card className="bg-muted">
                <CardContent className="pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Qolgan summa:</span>
                    <span className="font-medium">{formatPrice(calculateRemaining())}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Oylik to'lov:</span>
                    <span className="font-medium">{formatPrice(calculateMonthly())}</span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              Bekor qilish
            </Button>
            <Button 
              onClick={() => createContractMutation.mutate(newContract)}
              disabled={!newContract.customer_id || !newContract.total_amount || createContractMutation.isPending}
            >
              {createContractMutation.isPending ? 'Yaratilmoqda...' : 'Yaratish'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Contract Detail Dialog */}
      <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Shartnoma: {selectedContract?.contract_number}
            </DialogTitle>
            <DialogDescription>
              Shartnoma tafsilotlari, mahsulotlar va to'lov jadvali
            </DialogDescription>
          </DialogHeader>
          {selectedContract && (
            <div className="space-y-6">
              {/* Contract Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Mijoz</p>
                  <p className="font-medium">{selectedContract.customer?.full_name}</p>
                  <p className="text-sm">{selectedContract.customer?.phone}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Muddat</p>
                  <p className="font-medium">
                    {format(new Date(selectedContract.start_date), 'dd.MM.yyyy')} - {format(new Date(selectedContract.end_date), 'dd.MM.yyyy')}
                  </p>
                  <p className="text-sm">{selectedContract.duration_months} oy</p>
                </div>
              </div>

              {/* Products Section */}
              {selectedContract.order_items && selectedContract.order_items.length > 0 && (
                <div>
                  <h4 className="font-medium mb-3 flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    Mahsulotlar ({selectedContract.order_items.length})
                  </h4>
                  <div className="border rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Mahsulot</TableHead>
                          <TableHead>SKU</TableHead>
                          <TableHead className="text-right">Narx</TableHead>
                          <TableHead className="text-right">Soni</TableHead>
                          <TableHead className="text-right">Jami</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedContract.order_items.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">{item.product_name}</TableCell>
                            <TableCell className="font-mono text-sm">{item.product_sku}</TableCell>
                            <TableCell className="text-right">{formatPrice(Number(item.price))}</TableCell>
                            <TableCell className="text-right">{item.quantity} ta</TableCell>
                            <TableCell className="text-right font-medium">{formatPrice(Number(item.subtotal))}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              {/* Amount Summary */}
              <div className="grid grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Jami</CardDescription>
                    <CardTitle className="text-lg">{formatPrice(Number(selectedContract.total_amount))}</CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Boshlang'ich</CardDescription>
                    <CardTitle className="text-lg text-primary">
                      {formatPrice(Number(selectedContract.initial_payment))}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Oylik</CardDescription>
                    <CardTitle className="text-lg">{formatPrice(Number(selectedContract.monthly_payment))}</CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Qolgan</CardDescription>
                    <CardTitle className="text-lg text-destructive">
                      {formatPrice(Number(selectedContract.remaining_amount))}
                    </CardTitle>
                  </CardHeader>
                </Card>
              </div>

              {/* Payment Schedule */}
              <div>
                <h4 className="font-medium mb-2">To'lov jadvali</h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sana</TableHead>
                      <TableHead className="text-right">Summa</TableHead>
                      <TableHead className="text-right">To'langan</TableHead>
                      <TableHead>Holat</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paymentSchedule?.map((schedule) => (
                      <TableRow key={schedule.id}>
                        <TableCell>{format(new Date(schedule.due_date), 'dd.MM.yyyy')}</TableCell>
                        <TableCell className="text-right">{formatPrice(Number(schedule.amount))}</TableCell>
                        <TableCell className="text-right text-primary">
                          {formatPrice(Number(schedule.paid_amount))}
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant={
                              schedule.status === 'paid' ? 'secondary' : 
                              schedule.status === 'overdue' ? 'destructive' : 
                              schedule.status === 'partial' ? 'outline' : 'default'
                            }
                          >
                            {schedule.status === 'pending' ? 'Kutilmoqda' :
                             schedule.status === 'paid' ? 'To\'langan' :
                             schedule.status === 'partial' ? 'Qisman' : 'Muddati o\'tgan'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Contract Cancellation Dialog */}
      <ContractCancellationDialog
        contract={contractToCancel}
        open={isCancellationDialogOpen}
        onOpenChange={(open) => {
          setIsCancellationDialogOpen(open);
          if (!open) setContractToCancel(null);
        }}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['nasiya-contracts'] });
          queryClient.invalidateQueries({ queryKey: ['nasiya-customers'] });
        }}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              Shartnomani o'chirish
            </DialogTitle>
            <DialogDescription>
              Haqiqatan ham <strong>{contractToDelete?.contract_number}</strong> raqamli shartnomani o'chirmoqchimisiz? 
              Bu amal qaytarilmaydi va barcha bog'liq to'lovlar ham o'chiriladi.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setIsDeleteDialogOpen(false);
                setContractToDelete(null);
              }}
            >
              Bekor qilish
            </Button>
            <Button
              variant="destructive"
              onClick={() => contractToDelete && deleteContractMutation.mutate(contractToDelete.id)}
              disabled={deleteContractMutation.isPending}
            >
              {deleteContractMutation.isPending ? 'O\'chirilmoqda...' : 'O\'chirish'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default NasiyaContracts;

import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, startOfMonth, endOfDay } from 'date-fns';
import {
  Plus,
  Receipt,
  CalendarIcon,
  Filter,
  Check,
  Clock,
  User,
  Search,
  Eye,
  Trash2,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { ExpenseModal } from '@/components/admin/ExpenseModal';
import { ExpenseDetailModal } from '@/components/admin/ExpenseDetailModal';

// Type definitions
type ExpenseType = 'rent' | 'salary' | 'transport' | 'advertising' | 'utilities' | 'tax' | 'delivery' | 'office_expenses' | 'other';
type PaymentMethodType = 'cash' | 'card' | 'bank';
type ExpenseStatus = 'pending' | 'confirmed';

interface Expense {
  id: string;
  expense_type: ExpenseType;
  amount: number;
  expense_date: string;
  description: string;
  payment_method: PaymentMethodType;
  status: ExpenseStatus;
  created_by: string | null;
  confirmed_by: string | null;
  confirmed_at: string | null;
  created_at: string;
  updated_at: string;
}

interface AdminProfile {
  user_id: string;
  full_name: string;
}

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
  bank: 'Bank o\'tkazmasi',
};

const statusLabels: Record<ExpenseStatus, string> = {
  pending: 'Kutilmoqda',
  confirmed: 'Tasdiqlangan',
};

export const formatPrice = (price: number) => {
  return new Intl.NumberFormat('uz-UZ').format(price) + " so'm";
};

const ExpensesManagement: React.FC = () => {
  const { user, isSuperAdmin } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<ExpenseType | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<ExpenseStatus | 'all'>('all');
  const [createdByFilter, setCreatedByFilter] = useState<string>('all');
  const [startDate, setStartDate] = useState<Date>(startOfMonth(new Date()));
  const [endDate, setEndDate] = useState<Date>(new Date());
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // Fetch expenses
  const { data: expenses = [], isLoading: expensesLoading } = useQuery({
    queryKey: ['expenses', startDate, endDate, typeFilter, statusFilter, createdByFilter],
    queryFn: async () => {
      let query = supabase
        .from('expenses')
        .select('*')
        .gte('expense_date', format(startDate, 'yyyy-MM-dd'))
        .lte('expense_date', format(endOfDay(endDate), 'yyyy-MM-dd'))
        .order('expense_date', { ascending: false });

      if (typeFilter !== 'all') {
        query = query.eq('expense_type', typeFilter);
      }
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      if (createdByFilter !== 'all') {
        query = query.eq('created_by', createdByFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Expense[];
    },
  });

  // Fetch admin profiles for creator names
  const { data: adminProfiles = [] } = useQuery({
    queryKey: ['admin-profiles-for-expenses'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admin_profiles')
        .select('user_id, full_name');
      if (error) throw error;
      return data as AdminProfile[];
    },
  });

  // Get admin name by user_id
  const getAdminName = (userId: string | null) => {
    if (!userId) return '-';
    const admin = adminProfiles.find(a => a.user_id === userId);
    return admin?.full_name || 'Noma\'lum';
  };

  // Confirm expense mutation
  const confirmMutation = useMutation({
    mutationFn: async (expenseId: string) => {
      const { error } = await supabase
        .from('expenses')
        .update({
          status: 'confirmed' as ExpenseStatus,
          confirmed_by: user?.id,
          confirmed_at: new Date().toISOString(),
        })
        .eq('id', expenseId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['unified-dashboard'] });
      toast({
        title: 'Muvaffaqiyatli',
        description: 'Rasxod tasdiqlandi',
      });
    },
    onError: () => {
      toast({
        title: 'Xatolik',
        description: 'Rasxodni tasdiqlashda xatolik yuz berdi',
        variant: 'destructive',
      });
    },
  });

  // Delete expense mutation
  const deleteMutation = useMutation({
    mutationFn: async (expenseId: string) => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('Not authenticated');
      }

      const { data, error } = await supabase.functions.invoke('delete-expense', {
        body: { expense_id: expenseId },
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['unified-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['supplier-debts'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      toast({
        title: 'Muvaffaqiyatli',
        description: 'Rasxod o\'chirildi',
      });
      setIsDeleteDialogOpen(false);
      setExpenseToDelete(null);
    },
    onError: (error: Error) => {
      console.error('Delete expense error:', error);
      const errorMessage = error.message || 'Rasxodni o\'chirishda xatolik yuz berdi';
      // If expense was already deleted, just close dialog and refresh
      if (errorMessage.includes('not found') || errorMessage.includes('topilmadi')) {
        queryClient.invalidateQueries({ queryKey: ['expenses'] });
        setIsDeleteDialogOpen(false);
        setExpenseToDelete(null);
        return;
      }
      toast({
        title: 'Xatolik',
        description: errorMessage,
        variant: 'destructive',
      });
    },
  });

  // Filter expenses by search query
  const filteredExpenses = expenses.filter(expense =>
    expense.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Calculate totals
  const totalAmount = filteredExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const confirmedAmount = filteredExpenses
    .filter(e => e.status === 'confirmed')
    .reduce((sum, e) => sum + Number(e.amount), 0);
  const pendingAmount = filteredExpenses
    .filter(e => e.status === 'pending')
    .reduce((sum, e) => sum + Number(e.amount), 0);

  return (
    <>
      <Helmet>
        <title>Rasxodlar | Admin Panel</title>
      </Helmet>

      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold">Rasxodlar</h1>
            <p className="text-muted-foreground">Moliyaviy rasxodlarni boshqarish</p>
          </div>
          <Button onClick={() => setIsModalOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Yangi rasxod
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Jami rasxod
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{formatPrice(totalAmount)}</p>
            </CardContent>
          </Card>
          <Card className="border-green-500/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Check className="h-4 w-4 text-green-500" />
                Tasdiqlangan
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-green-600">{formatPrice(confirmedAmount)}</p>
            </CardContent>
          </Card>
          <Card className="border-amber-500/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-500" />
                Kutilmoqda
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-amber-600">{formatPrice(pendingAmount)}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Filter className="h-4 w-4" />
              Filtrlar
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Izoh bo'yicha qidirish..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>

              {/* Date Range - Start */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="justify-start text-left font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(startDate, 'dd.MM.yyyy')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 pointer-events-auto" align="start">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={(date) => date && setStartDate(date)}
                    disabled={(date) => date > new Date()}
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>

              {/* Date Range - End */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="justify-start text-left font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(endDate, 'dd.MM.yyyy')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 pointer-events-auto" align="start">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={(date) => date && setEndDate(date)}
                    disabled={(date) => date > new Date() || date < startDate}
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>

              {/* Expense Type Filter */}
              <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as ExpenseType | 'all')}>
                <SelectTrigger>
                  <SelectValue placeholder="Rasxod turi" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Barcha turlar</SelectItem>
                  {Object.entries(expenseTypeLabels).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Status Filter */}
              <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as ExpenseStatus | 'all')}>
                <SelectTrigger>
                  <SelectValue placeholder="Holat" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Barcha holatlar</SelectItem>
                  <SelectItem value="pending">Kutilmoqda</SelectItem>
                  <SelectItem value="confirmed">Tasdiqlangan</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Expenses Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5" />
              Rasxodlar ro'yxati
              <Badge variant="secondary" className="ml-2">{filteredExpenses.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {expensesLoading ? (
              <div className="text-center py-8 text-muted-foreground">Yuklanmoqda...</div>
            ) : filteredExpenses.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Receipt className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Rasxodlar topilmadi</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sana</TableHead>
                      <TableHead>Rasxod turi</TableHead>
                      <TableHead className="text-right">Summa</TableHead>
                      <TableHead>To'lov usuli</TableHead>
                      <TableHead>Izoh</TableHead>
                      <TableHead>Kim kiritgan</TableHead>
                      <TableHead>Holat</TableHead>
                      <TableHead className="text-right">Amallar</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredExpenses.map((expense) => (
                      <TableRow key={expense.id}>
                        <TableCell className="font-medium">
                          {format(new Date(expense.expense_date), 'dd.MM.yyyy')}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {expenseTypeLabels[expense.expense_type]}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-semibold text-destructive">
                          -{formatPrice(expense.amount)}
                        </TableCell>
                        <TableCell>
                          {paymentMethodLabels[expense.payment_method]}
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate" title={expense.description}>
                          {expense.description}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">{getAdminName(expense.created_by)}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {expense.status === 'confirmed' ? (
                            <Badge className="bg-green-500/10 text-green-600 border-green-500/30">
                              <Check className="h-3 w-3 mr-1" />
                              Tasdiqlangan
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/30">
                              <Clock className="h-3 w-3 mr-1" />
                              Kutilmoqda
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              className="gap-1"
                              onClick={() => {
                                setSelectedExpense({
                                  ...expense,
                                  created_by_name: getAdminName(expense.created_by),
                                  confirmed_by_name: expense.confirmed_by ? getAdminName(expense.confirmed_by) : undefined,
                                } as any);
                                setIsDetailModalOpen(true);
                              }}
                            >
                              <Eye className="h-3 w-3" />
                              Ko'rish
                            </Button>
                            {expense.status === 'pending' && isSuperAdmin && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="gap-1"
                                onClick={() => confirmMutation.mutate(expense.id)}
                                disabled={confirmMutation.isPending}
                              >
                                <Check className="h-3 w-3" />
                                Tasdiqlash
                              </Button>
                            )}
                            {isSuperAdmin && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="gap-1 text-destructive hover:text-destructive hover:bg-destructive/10"
                                onClick={() => {
                                  setExpenseToDelete(expense);
                                  setIsDeleteDialogOpen(true);
                                }}
                              >
                                <Trash2 className="h-3 w-3" />
                                O'chirish
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Expense Modal */}
      <ExpenseModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
      />

      {/* Expense Detail Modal */}
      <ExpenseDetailModal
        open={isDetailModalOpen}
        onOpenChange={setIsDetailModalOpen}
        expense={selectedExpense}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              Rasxodni o'chirish
            </DialogTitle>
            <DialogDescription>
              Haqiqatan ham <strong>{expenseToDelete?.description}</strong> rasxodini o'chirmoqchimisiz? 
              Bu amal qaytarilmaydi.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setIsDeleteDialogOpen(false);
                setExpenseToDelete(null);
              }}
            >
              Bekor qilish
            </Button>
            <Button
              variant="destructive"
              onClick={() => expenseToDelete && deleteMutation.mutate(expenseToDelete.id)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? 'O\'chirilmoqda...' : 'O\'chirish'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ExpensesManagement;

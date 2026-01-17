import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { 
  User, FileText, CreditCard, LogOut, ArrowLeft, Calendar, 
  AlertCircle, CheckCircle, Clock, Banknote, HandCoins, Loader2, Send
} from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from 'sonner';
import { useCustomerAuth } from '@/contexts/CustomerAuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';

interface PaymentFormData {
  contractId: string;
  amount: string;
  paymentMethod: 'cash' | 'transfer' | 'card';
  notes: string;
}

const CustomerCabinet: React.FC = () => {
  const { user, customer, isLoading: authLoading, signOut, refreshCustomer, isBlocked } = useCustomerAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [selectedContract, setSelectedContract] = useState<any>(null);
  const [paymentForm, setPaymentForm] = useState<PaymentFormData>({
    contractId: '',
    amount: '',
    paymentMethod: 'cash',
    notes: '',
  });

  useEffect(() => {
    if (!authLoading) {
      // Redirect if not logged in, blocked, pending, or rejected
      if (!user || isBlocked || !customer || customer.status === 'pending' || customer.status === 'rejected') {
        navigate('/customer-auth');
      }
    }
  }, [authLoading, user, isBlocked, customer, navigate]);

  // Fetch contracts
  const { data: contracts, isLoading: contractsLoading } = useQuery({
    queryKey: ['customer-contracts', customer?.id],
    queryFn: async () => {
      if (!customer?.id) return [];
      const { data, error } = await supabase
        .from('nasiya_contracts')
        .select('*')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!customer?.id,
  });

  // Fetch payment schedule
  const { data: paymentSchedule } = useQuery({
    queryKey: ['customer-payment-schedule', customer?.id],
    queryFn: async () => {
      if (!customer?.id || !contracts?.length) return [];
      const contractIds = contracts.map(c => c.id);
      const { data, error } = await supabase
        .from('payment_schedule')
        .select('*, nasiya_contracts(contract_number)')
        .in('contract_id', contractIds)
        .order('due_date', { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!contracts?.length,
  });

  // Fetch payments
  const { data: payments, refetch: refetchPayments } = useQuery({
    queryKey: ['customer-payments', customer?.id],
    queryFn: async () => {
      if (!customer?.id) return [];
      const { data, error } = await supabase
        .from('nasiya_payments')
        .select('*, nasiya_contracts(contract_number)')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!customer?.id,
  });

  // Payment submission mutation
  const submitPaymentMutation = useMutation({
    mutationFn: async (data: PaymentFormData) => {
      if (!customer?.id) throw new Error('Customer not found');
      
      const { error } = await supabase
        .from('nasiya_payments')
        .insert({
          customer_id: customer.id,
          contract_id: data.contractId,
          amount: parseFloat(data.amount),
          payment_method: data.paymentMethod,
          notes: data.notes || null,
          status: 'pending',
        });

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(
        language === 'uz' 
          ? 'To\'lov so\'rovi yuborildi. Administrator tasdiqlashi kutilmoqda.' 
          : language === 'ru' 
          ? 'Запрос на оплату отправлен. Ожидается подтверждение администратора.'
          : 'Payment request submitted. Awaiting admin confirmation.'
      );
      setPaymentDialogOpen(false);
      setPaymentForm({ contractId: '', amount: '', paymentMethod: 'cash', notes: '' });
      setSelectedContract(null);
      refetchPayments();
      refreshCustomer();
    },
    onError: (error: any) => {
      toast.error(error.message || 'To\'lovni yuborishda xatolik');
    },
  });

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('uz-UZ').format(price) + " so'm";
  };

  const texts = {
    uz: {
      title: 'Shaxsiy Kabinet',
      overview: 'Umumiy',
      contracts: 'Shartnomalar',
      payments: 'To\'lovlar',
      schedule: 'To\'lov jadvali',
      logout: 'Chiqish',
      totalDebt: 'Umumiy qarz',
      totalPaid: 'To\'langan',
      remainingDebt: 'Qoldiq qarz',
      activeContracts: 'Faol shartnomalar',
      noContracts: 'Shartnomalar mavjud emas',
      noPayments: 'To\'lovlar mavjud emas',
      noSchedule: 'To\'lov jadvali mavjud emas',
      contractNumber: 'Shartnoma raqami',
      amount: 'Summa',
      status: 'Status',
      dueDate: 'Muddat',
      paidAmount: 'To\'langan',
      date: 'Sana',
      method: 'Usul',
      cash: 'Naqd',
      card: 'Karta',
      transfer: 'O\'tkazma',
      active: 'Faol',
      closed: 'Yopilgan',
      overdue: 'Muddati o\'tgan',
      pending: 'Kutilmoqda',
      paid: 'To\'langan',
      partial: 'Qisman',
      confirmed: 'Tasdiqlangan',
      rejected: 'Rad etilgan',
      backToHome: 'Bosh sahifa',
      makePayment: 'To\'ladim',
      paymentDialog: 'To\'lov yuborish',
      paymentDialogDesc: 'To\'lov ma\'lumotlarini kiriting. Administrator tasdiqlangandan keyin qarzingiz kamayadi.',
      selectContract: 'Shartnomani tanlang',
      paymentAmount: 'To\'lov summasi',
      paymentMethod: 'To\'lov usuli',
      notes: 'Izoh (ixtiyoriy)',
      submit: 'Yuborish',
      cancel: 'Bekor qilish',
      remaining: 'Qoldiq',
      monthly: 'Oylik',
      profileInfo: 'Profil ma\'lumotlari',
      fullName: 'To\'liq ism',
      phone: 'Telefon',
      city: 'Shahar',
      address: 'Manzil',
      loading: 'Yuklanmoqda...',
      actions: 'Amallar',
    },
    ru: {
      title: 'Личный Кабинет',
      overview: 'Обзор',
      contracts: 'Договоры',
      payments: 'Платежи',
      schedule: 'График платежей',
      logout: 'Выход',
      totalDebt: 'Общий долг',
      totalPaid: 'Оплачено',
      remainingDebt: 'Остаток долга',
      activeContracts: 'Активные договоры',
      noContracts: 'Нет договоров',
      noPayments: 'Нет платежей',
      noSchedule: 'Нет графика платежей',
      contractNumber: 'Номер договора',
      amount: 'Сумма',
      status: 'Статус',
      dueDate: 'Срок',
      paidAmount: 'Оплачено',
      date: 'Дата',
      method: 'Способ',
      cash: 'Наличные',
      card: 'Карта',
      transfer: 'Перевод',
      active: 'Активный',
      closed: 'Закрыт',
      overdue: 'Просрочен',
      pending: 'Ожидает',
      paid: 'Оплачен',
      partial: 'Частично',
      confirmed: 'Подтвержден',
      rejected: 'Отклонен',
      backToHome: 'На главную',
      makePayment: 'Оплатил',
      paymentDialog: 'Отправить платеж',
      paymentDialogDesc: 'Введите данные платежа. После подтверждения администратором ваш долг уменьшится.',
      selectContract: 'Выберите договор',
      paymentAmount: 'Сумма платежа',
      paymentMethod: 'Способ оплаты',
      notes: 'Комментарий (необязательно)',
      submit: 'Отправить',
      cancel: 'Отмена',
      remaining: 'Остаток',
      monthly: 'Ежемесячно',
      profileInfo: 'Информация профиля',
      fullName: 'Полное имя',
      phone: 'Телефон',
      city: 'Город',
      address: 'Адрес',
      loading: 'Загрузка...',
      actions: 'Действия',
    },
    en: {
      title: 'Personal Cabinet',
      overview: 'Overview',
      contracts: 'Contracts',
      payments: 'Payments',
      schedule: 'Payment Schedule',
      logout: 'Logout',
      totalDebt: 'Total Debt',
      totalPaid: 'Total Paid',
      remainingDebt: 'Remaining Debt',
      activeContracts: 'Active Contracts',
      noContracts: 'No contracts found',
      noPayments: 'No payments found',
      noSchedule: 'No payment schedule found',
      contractNumber: 'Contract Number',
      amount: 'Amount',
      status: 'Status',
      dueDate: 'Due Date',
      paidAmount: 'Paid Amount',
      date: 'Date',
      method: 'Method',
      cash: 'Cash',
      card: 'Card',
      transfer: 'Transfer',
      active: 'Active',
      closed: 'Closed',
      overdue: 'Overdue',
      pending: 'Pending',
      paid: 'Paid',
      partial: 'Partial',
      confirmed: 'Confirmed',
      rejected: 'Rejected',
      backToHome: 'Back to Home',
      makePayment: 'I Paid',
      paymentDialog: 'Submit Payment',
      paymentDialogDesc: 'Enter payment details. Your debt will be reduced after admin confirmation.',
      selectContract: 'Select contract',
      paymentAmount: 'Payment amount',
      paymentMethod: 'Payment method',
      notes: 'Notes (optional)',
      submit: 'Submit',
      cancel: 'Cancel',
      remaining: 'Remaining',
      monthly: 'Monthly',
      profileInfo: 'Profile Information',
      fullName: 'Full Name',
      phone: 'Phone',
      city: 'City',
      address: 'Address',
      loading: 'Loading...',
      actions: 'Actions',
    },
  };

  const t = texts[language];

  const getContractStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge variant="default">{t.active}</Badge>;
      case 'closed':
        return <Badge variant="outline">{t.closed}</Badge>;
      case 'overdue':
        return <Badge variant="destructive">{t.overdue}</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getScheduleStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <Badge variant="outline" className="gap-1"><CheckCircle className="h-3 w-3" />{t.paid}</Badge>;
      case 'overdue':
        return <Badge variant="destructive" className="gap-1"><AlertCircle className="h-3 w-3" />{t.overdue}</Badge>;
      case 'partial':
        return <Badge variant="secondary" className="gap-1"><Clock className="h-3 w-3" />{t.partial}</Badge>;
      default:
        return <Badge variant="default" className="gap-1"><Clock className="h-3 w-3" />{t.pending}</Badge>;
    }
  };

  const getPaymentStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <Badge variant="outline" className="gap-1 bg-green-500/10 text-green-600 border-green-500/20"><CheckCircle className="h-3 w-3" />{t.confirmed}</Badge>;
      case 'rejected':
        return <Badge variant="destructive" className="gap-1"><AlertCircle className="h-3 w-3" />{t.rejected}</Badge>;
      default:
        return <Badge variant="secondary" className="gap-1"><Clock className="h-3 w-3" />{t.pending}</Badge>;
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const openPaymentDialog = (contract: any) => {
    setSelectedContract(contract);
    setPaymentForm({
      contractId: contract.id,
      amount: '',
      paymentMethod: 'cash',
      notes: '',
    });
    setPaymentDialogOpen(true);
  };

  const handlePaymentSubmit = () => {
    if (!paymentForm.contractId || !paymentForm.amount) {
      toast.error(
        language === 'uz' 
          ? 'Barcha maydonlarni to\'ldiring' 
          : language === 'ru' 
          ? 'Заполните все поля'
          : 'Fill in all fields'
      );
      return;
    }

    const amount = parseFloat(paymentForm.amount);
    if (isNaN(amount) || amount <= 0) {
      toast.error(
        language === 'uz' 
          ? 'To\'g\'ri summa kiriting' 
          : language === 'ru' 
          ? 'Введите правильную сумму'
          : 'Enter a valid amount'
      );
      return;
    }

    submitPaymentMutation.mutate(paymentForm);
  };

  if (authLoading || !customer) {
    return (
      <Layout>
        <div className="container py-16 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>{t.loading}</p>
        </div>
      </Layout>
    );
  }

  const activeContracts = contracts?.filter(c => c.status === 'active') || [];
  const activeContractsCount = activeContracts.length;

  return (
    <Layout>
      <Helmet>
        <title>{t.title} | AutoParts</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <section className="border-b border-border bg-gradient-dark py-8">
        <div className="container">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" asChild>
                <Link to="/">
                  <ArrowLeft className="h-5 w-5" />
                </Link>
              </Button>
              <div>
                <h1 className="font-display text-2xl md:text-3xl font-bold">{t.title}</h1>
                <p className="text-muted-foreground">{customer.full_name}</p>
              </div>
            </div>
            <Button variant="outline" onClick={handleLogout} className="gap-2">
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">{t.logout}</span>
            </Button>
          </div>
        </div>
      </section>

      <section className="py-8">
        <div className="container">
          <Tabs defaultValue="overview" className="space-y-6">
            <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
              <TabsTrigger value="overview" className="gap-2">
                <User className="h-4 w-4" />
                <span className="hidden sm:inline">{t.overview}</span>
              </TabsTrigger>
              <TabsTrigger value="contracts" className="gap-2">
                <FileText className="h-4 w-4" />
                <span className="hidden sm:inline">{t.contracts}</span>
              </TabsTrigger>
              <TabsTrigger value="schedule" className="gap-2">
                <Calendar className="h-4 w-4" />
                <span className="hidden sm:inline">{t.schedule}</span>
              </TabsTrigger>
              <TabsTrigger value="payments" className="gap-2">
                <CreditCard className="h-4 w-4" />
                <span className="hidden sm:inline">{t.payments}</span>
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
              {/* Stats Cards */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-lg bg-blue-500/10">
                        <Banknote className="h-6 w-6 text-blue-500" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">{t.totalDebt}</p>
                        <p className="text-2xl font-bold">{formatPrice(customer.total_debt)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-lg bg-green-500/10">
                        <CheckCircle className="h-6 w-6 text-green-500" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">{t.totalPaid}</p>
                        <p className="text-2xl font-bold text-green-600">{formatPrice(customer.total_paid)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-lg bg-orange-500/10">
                        <AlertCircle className="h-6 w-6 text-orange-500" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">{t.remainingDebt}</p>
                        <p className="text-2xl font-bold text-orange-600">{formatPrice(customer.remaining_debt)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-lg bg-primary/10">
                        <FileText className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">{t.activeContracts}</p>
                        <p className="text-2xl font-bold">{activeContractsCount}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Quick Payment Button for Active Contracts */}
              {activeContractsCount > 0 && (
                <Card className="border-primary/20 bg-primary/5">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-primary">
                      <HandCoins className="h-5 w-5" />
                      {t.makePayment}
                    </CardTitle>
                    <CardDescription>
                      {language === 'uz' 
                        ? 'Shartnomani tanlab to\'lov yuborish' 
                        : language === 'ru' 
                        ? 'Выберите договор для отправки платежа'
                        : 'Select a contract to submit payment'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {activeContracts.map((contract) => (
                        <Button 
                          key={contract.id} 
                          variant="outline" 
                          onClick={() => openPaymentDialog(contract)}
                          className="gap-2"
                        >
                          <Send className="h-4 w-4" />
                          {contract.contract_number}
                        </Button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Profile Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    {t.profileInfo}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-sm text-muted-foreground">{t.fullName}</p>
                      <p className="font-medium">{customer.full_name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">{t.phone}</p>
                      <p className="font-medium">{customer.phone}</p>
                    </div>
                    {customer.city && (
                      <div>
                        <p className="text-sm text-muted-foreground">{t.city}</p>
                        <p className="font-medium">{customer.city}</p>
                      </div>
                    )}
                    {customer.address && (
                      <div>
                        <p className="text-sm text-muted-foreground">{t.address}</p>
                        <p className="font-medium">{customer.address}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Contracts Tab */}
            <TabsContent value="contracts">
              <Card>
                <CardHeader>
                  <CardTitle>{t.contracts}</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {contractsLoading ? (
                    <div className="p-8 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                    </div>
                  ) : !contracts?.length ? (
                    <div className="p-8 text-center text-muted-foreground">{t.noContracts}</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>{t.contractNumber}</TableHead>
                            <TableHead>{t.amount}</TableHead>
                            <TableHead>{t.monthly}</TableHead>
                            <TableHead>{t.remaining}</TableHead>
                            <TableHead>{t.dueDate}</TableHead>
                            <TableHead>{t.status}</TableHead>
                            <TableHead>{t.actions}</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {contracts.map((contract) => (
                            <TableRow key={contract.id}>
                              <TableCell className="font-mono font-bold">{contract.contract_number}</TableCell>
                              <TableCell>{formatPrice(contract.total_amount)}</TableCell>
                              <TableCell>{formatPrice(contract.monthly_payment)}</TableCell>
                              <TableCell className="text-orange-600 font-semibold">{formatPrice(contract.remaining_amount)}</TableCell>
                              <TableCell>{format(new Date(contract.end_date), 'dd.MM.yyyy')}</TableCell>
                              <TableCell>{getContractStatusBadge(contract.status)}</TableCell>
                              <TableCell>
                                {contract.status === 'active' && (
                                  <Button 
                                    size="sm" 
                                    variant="outline" 
                                    onClick={() => openPaymentDialog(contract)}
                                    className="gap-1"
                                  >
                                    <HandCoins className="h-3 w-3" />
                                    {t.makePayment}
                                  </Button>
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Schedule Tab */}
            <TabsContent value="schedule">
              <Card>
                <CardHeader>
                  <CardTitle>{t.schedule}</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {!paymentSchedule?.length ? (
                    <div className="p-8 text-center text-muted-foreground">{t.noSchedule}</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>{t.contractNumber}</TableHead>
                            <TableHead>{t.dueDate}</TableHead>
                            <TableHead>{t.amount}</TableHead>
                            <TableHead>{t.paidAmount}</TableHead>
                            <TableHead>{t.status}</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {paymentSchedule.map((schedule: any) => (
                            <TableRow key={schedule.id}>
                              <TableCell className="font-mono text-sm">
                                {schedule.nasiya_contracts?.contract_number}
                              </TableCell>
                              <TableCell>{format(new Date(schedule.due_date), 'dd.MM.yyyy')}</TableCell>
                              <TableCell>{formatPrice(schedule.amount)}</TableCell>
                              <TableCell className="text-green-600">
                                {schedule.paid_amount > 0 ? formatPrice(schedule.paid_amount) : '-'}
                              </TableCell>
                              <TableCell>{getScheduleStatusBadge(schedule.status)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Payments Tab */}
            <TabsContent value="payments">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>{t.payments}</CardTitle>
                  {activeContractsCount > 0 && (
                    <Select 
                      onValueChange={(value) => {
                        const contract = activeContracts.find(c => c.id === value);
                        if (contract) openPaymentDialog(contract);
                      }}
                    >
                      <SelectTrigger className="w-auto">
                        <Button variant="default" size="sm" className="gap-2" asChild>
                          <span>
                            <HandCoins className="h-4 w-4" />
                            {t.makePayment}
                          </span>
                        </Button>
                      </SelectTrigger>
                      <SelectContent>
                        {activeContracts.map((contract) => (
                          <SelectItem key={contract.id} value={contract.id}>
                            {contract.contract_number} - {formatPrice(contract.remaining_amount)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </CardHeader>
                <CardContent className="p-0">
                  {!payments?.length ? (
                    <div className="p-8 text-center text-muted-foreground">{t.noPayments}</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>{t.date}</TableHead>
                            <TableHead>{t.contractNumber}</TableHead>
                            <TableHead>{t.amount}</TableHead>
                            <TableHead>{t.method}</TableHead>
                            <TableHead>{t.status}</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {payments.map((payment: any) => (
                            <TableRow key={payment.id}>
                              <TableCell>{format(new Date(payment.created_at), 'dd.MM.yyyy HH:mm')}</TableCell>
                              <TableCell className="font-mono text-sm">
                                {payment.nasiya_contracts?.contract_number}
                              </TableCell>
                              <TableCell className="font-semibold text-green-600">
                                {formatPrice(payment.amount)}
                              </TableCell>
                              <TableCell>
                                {payment.payment_method === 'cash' ? t.cash : payment.payment_method === 'transfer' ? t.transfer : t.card}
                              </TableCell>
                              <TableCell>
                                {getPaymentStatusBadge(payment.status)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </section>

      {/* Payment Dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <HandCoins className="h-5 w-5 text-primary" />
              {t.paymentDialog}
            </DialogTitle>
            <DialogDescription>
              {t.paymentDialogDesc}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {selectedContract && (
              <div className="p-3 rounded-lg bg-muted">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">{t.contractNumber}:</span>
                  <span className="font-mono font-bold">{selectedContract.contract_number}</span>
                </div>
                <div className="flex justify-between items-center mt-1">
                  <span className="text-sm text-muted-foreground">{t.remaining}:</span>
                  <span className="font-semibold text-orange-600">{formatPrice(selectedContract.remaining_amount)}</span>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="payment-amount">{t.paymentAmount} *</Label>
              <Input
                id="payment-amount"
                type="number"
                value={paymentForm.amount}
                onChange={(e) => setPaymentForm(prev => ({ ...prev, amount: e.target.value }))}
                placeholder="100000"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="payment-method">{t.paymentMethod}</Label>
              <Select 
                value={paymentForm.paymentMethod}
                onValueChange={(value: 'cash' | 'transfer' | 'card') => setPaymentForm(prev => ({ ...prev, paymentMethod: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">{t.cash}</SelectItem>
                  <SelectItem value="transfer">{t.transfer}</SelectItem>
                  <SelectItem value="card">{t.card}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="payment-notes">{t.notes}</Label>
              <Textarea
                id="payment-notes"
                value={paymentForm.notes}
                onChange={(e) => setPaymentForm(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="..."
                rows={2}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setPaymentDialogOpen(false)}>
              {t.cancel}
            </Button>
            <Button 
              onClick={handlePaymentSubmit} 
              disabled={submitPaymentMutation.isPending}
              className="gap-2"
            >
              {submitPaymentMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {t.submit}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

export default CustomerCabinet;

import React, { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { 
  User, FileText, CreditCard, LogOut, ArrowLeft, Calendar, 
  AlertCircle, CheckCircle, Clock, Banknote 
} from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useCustomerAuth } from '@/contexts/CustomerAuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';

const CustomerCabinet: React.FC = () => {
  const { user, customer, isLoading: authLoading, signOut } = useCustomerAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/customer-auth');
    }
  }, [authLoading, user, navigate]);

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
  const { data: payments } = useQuery({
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
      active: 'Faol',
      closed: 'Yopilgan',
      overdue: 'Muddati o\'tgan',
      pending: 'Kutilmoqda',
      paid: 'To\'langan',
      partial: 'Qisman',
      confirmed: 'Tasdiqlangan',
      backToHome: 'Bosh sahifa',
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
      active: 'Активный',
      closed: 'Закрыт',
      overdue: 'Просрочен',
      pending: 'Ожидает',
      paid: 'Оплачен',
      partial: 'Частично',
      confirmed: 'Подтвержден',
      backToHome: 'На главную',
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
      active: 'Active',
      closed: 'Closed',
      overdue: 'Overdue',
      pending: 'Pending',
      paid: 'Paid',
      partial: 'Partial',
      confirmed: 'Confirmed',
      backToHome: 'Back to Home',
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

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  if (authLoading || !customer) {
    return (
      <Layout>
        <div className="container py-16 text-center">
          <p>Yuklanmoqda...</p>
        </div>
      </Layout>
    );
  }

  const activeContracts = contracts?.filter(c => c.status === 'active').length || 0;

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
                        <p className="text-2xl font-bold">{activeContracts}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Profile Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Profil ma'lumotlari
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-sm text-muted-foreground">To'liq ism</p>
                      <p className="font-medium">{customer.full_name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Telefon</p>
                      <p className="font-medium">{customer.phone}</p>
                    </div>
                    {customer.city && (
                      <div>
                        <p className="text-sm text-muted-foreground">Shahar</p>
                        <p className="font-medium">{customer.city}</p>
                      </div>
                    )}
                    {customer.address && (
                      <div>
                        <p className="text-sm text-muted-foreground">Manzil</p>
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
                    <div className="p-8 text-center">Yuklanmoqda...</div>
                  ) : !contracts?.length ? (
                    <div className="p-8 text-center text-muted-foreground">{t.noContracts}</div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t.contractNumber}</TableHead>
                          <TableHead>{t.amount}</TableHead>
                          <TableHead>Oylik to'lov</TableHead>
                          <TableHead>Qoldiq</TableHead>
                          <TableHead>{t.dueDate}</TableHead>
                          <TableHead>{t.status}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {contracts.map((contract) => (
                          <TableRow key={contract.id}>
                            <TableCell className="font-mono font-bold">{contract.contract_number}</TableCell>
                            <TableCell>{formatPrice(contract.total_amount)}</TableCell>
                            <TableCell>{formatPrice(contract.monthly_payment)}</TableCell>
                            <TableCell className="text-orange-600">{formatPrice(contract.remaining_amount)}</TableCell>
                            <TableCell>{format(new Date(contract.end_date), 'dd.MM.yyyy')}</TableCell>
                            <TableCell>{getContractStatusBadge(contract.status)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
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
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Payments Tab */}
            <TabsContent value="payments">
              <Card>
                <CardHeader>
                  <CardTitle>{t.payments}</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {!payments?.length ? (
                    <div className="p-8 text-center text-muted-foreground">{t.noPayments}</div>
                  ) : (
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
                              {payment.payment_method === 'cash' ? t.cash : t.card}
                            </TableCell>
                            <TableCell>
                              <Badge variant={payment.status === 'confirmed' ? 'outline' : 'default'}>
                                {payment.status === 'confirmed' ? t.confirmed : t.pending}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </section>
    </Layout>
  );
};

export default CustomerCabinet;
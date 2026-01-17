import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend
} from 'recharts';
import { format, subDays, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';
import { TrendingUp, TrendingDown, Users, FileText, DollarSign, AlertTriangle } from 'lucide-react';

const NasiyaAnalytics = () => {
  const [period, setPeriod] = useState<string>('30');

  const startDate = subDays(new Date(), Number(period));

  // Fetch all nasiya data
  const { data: customers } = useQuery({
    queryKey: ['nasiya-analytics-customers'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('customers')
        .select('*');
      if (error) throw error;
      return data;
    },
  });

  const { data: contracts } = useQuery({
    queryKey: ['nasiya-analytics-contracts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('nasiya_contracts')
        .select('*, customer:customers(full_name, phone)');
      if (error) throw error;
      return data;
    },
  });

  const { data: payments } = useQuery({
    queryKey: ['nasiya-analytics-payments', period],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('nasiya_payments')
        .select('*, customer:customers(full_name)')
        .gte('created_at', startDate.toISOString())
        .eq('status', 'confirmed')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const { data: overdueSchedules } = useQuery({
    queryKey: ['overdue-schedules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payment_schedule')
        .select(`
          *,
          contract:nasiya_contracts(
            contract_number,
            customer:customers(full_name, phone)
          )
        `)
        .eq('status', 'overdue')
        .order('due_date');
      if (error) throw error;
      return data;
    },
  });

  // Calculate statistics
  const totalCustomers = customers?.length || 0;
  const activeCustomers = customers?.filter(c => c.status === 'active').length || 0;
  const totalContracts = contracts?.length || 0;
  const activeContracts = contracts?.filter(c => c.status === 'active').length || 0;
  const overdueContracts = contracts?.filter(c => c.status === 'overdue').length || 0;
  
  const totalDebt = customers?.reduce((sum, c) => sum + Number(c.total_debt), 0) || 0;
  const totalPaid = customers?.reduce((sum, c) => sum + Number(c.total_paid), 0) || 0;
  const remainingDebt = customers?.reduce((sum, c) => sum + Number(c.remaining_debt), 0) || 0;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('uz-UZ').format(price) + ' so\'m';
  };

  const formatShortPrice = (price: number) => {
    if (price >= 1000000000) {
      return (price / 1000000000).toFixed(1) + ' mlrd';
    }
    if (price >= 1000000) {
      return (price / 1000000).toFixed(1) + ' mln';
    }
    if (price >= 1000) {
      return (price / 1000).toFixed(0) + 'K';
    }
    return price.toString();
  };

  // Prepare chart data - payments by day
  const paymentsByDay = payments?.reduce((acc, payment) => {
    const date = format(new Date(payment.created_at), 'dd.MM');
    acc[date] = (acc[date] || 0) + Number(payment.amount);
    return acc;
  }, {} as Record<string, number>) || {};

  const paymentChartData = Object.entries(paymentsByDay).map(([date, amount]) => ({
    date,
    amount,
  }));

  // Contract status distribution
  const contractStatusData = [
    { name: 'Faol', value: activeContracts, color: '#22c55e' },
    { name: "Muddati o'tgan", value: overdueContracts, color: '#ef4444' },
    { name: 'Yopilgan', value: contracts?.filter(c => c.status === 'closed').length || 0, color: '#6b7280' },
  ].filter(item => item.value > 0);

  // Top customers by debt
  const topDebtors = [...(customers || [])]
    .filter(c => Number(c.remaining_debt) > 0)
    .sort((a, b) => Number(b.remaining_debt) - Number(a.remaining_debt))
    .slice(0, 5);

  // Payment collection rate
  const collectionRate = totalDebt > 0 ? ((totalPaid / totalDebt) * 100).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Nasiya Analitika</h1>
          <p className="text-muted-foreground">Nasiya tizimi bo'yicha batafsil statistika</p>
        </div>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Davr" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Oxirgi 7 kun</SelectItem>
            <SelectItem value="30">Oxirgi 30 kun</SelectItem>
            <SelectItem value="90">Oxirgi 90 kun</SelectItem>
            <SelectItem value="365">Oxirgi 1 yil</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Main Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Jami Mijozlar</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCustomers}</div>
            <p className="text-xs text-muted-foreground">
              {activeCustomers} faol
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Shartnomalar</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalContracts}</div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-green-600">{activeContracts} faol</span>
              {overdueContracts > 0 && (
                <span className="text-red-600">{overdueContracts} muddati o'tgan</span>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Jami Nasiya</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatShortPrice(totalDebt)}</div>
            <p className="text-xs text-muted-foreground">
              Yig'ildi: {formatShortPrice(totalPaid)} ({collectionRate}%)
            </p>
          </CardContent>
        </Card>

        <Card className={remainingDebt > 0 ? 'border-red-200 bg-red-50 dark:bg-red-950/20' : ''}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Qolgan Qarz</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{formatShortPrice(remainingDebt)}</div>
            <p className="text-xs text-muted-foreground">
              Yig'ilishi kerak
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Payment Trend */}
        <Card>
          <CardHeader>
            <CardTitle>To'lovlar dinamikasi</CardTitle>
            <CardDescription>Kunlik to'lovlar</CardDescription>
          </CardHeader>
          <CardContent>
            {paymentChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={paymentChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis tickFormatter={formatShortPrice} fontSize={12} />
                  <Tooltip 
                    formatter={(value: number) => formatPrice(value)}
                    labelFormatter={(label) => `Sana: ${label}`}
                  />
                  <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                Bu davrda to'lovlar yo'q
              </div>
            )}
          </CardContent>
        </Card>

        {/* Contract Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Shartnomalar holati</CardTitle>
            <CardDescription>Status bo'yicha taqsimot</CardDescription>
          </CardHeader>
          <CardContent>
            {contractStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={contractStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {contractStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => value + ' ta'} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                Shartnomalar mavjud emas
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tables Row */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Top Debtors */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Eng katta qarzlar
            </CardTitle>
            <CardDescription>Qolgan qarz bo'yicha top 5 mijoz</CardDescription>
          </CardHeader>
          <CardContent>
            {topDebtors.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mijoz</TableHead>
                    <TableHead className="text-right">Qolgan qarz</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topDebtors.map((customer, index) => (
                    <TableRow key={customer.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-medium">
                            {index + 1}
                          </div>
                          <div>
                            <p className="font-medium">{customer.full_name}</p>
                            <p className="text-sm text-muted-foreground">{customer.phone}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-medium text-red-600">
                        {formatPrice(Number(customer.remaining_debt))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                Qarzli mijozlar yo'q
              </p>
            )}
          </CardContent>
        </Card>

        {/* Overdue Payments */}
        <Card className={overdueSchedules && overdueSchedules.length > 0 ? 'border-red-200' : ''}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Muddati o'tgan to'lovlar
            </CardTitle>
            <CardDescription>Kechiktirilgan to'lovlar ro'yxati</CardDescription>
          </CardHeader>
          <CardContent>
            {overdueSchedules && overdueSchedules.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mijoz</TableHead>
                    <TableHead>Sana</TableHead>
                    <TableHead className="text-right">Summa</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {overdueSchedules.slice(0, 5).map((schedule: any) => (
                    <TableRow key={schedule.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{schedule.contract?.customer?.full_name}</p>
                          <p className="text-xs text-muted-foreground">{schedule.contract?.contract_number}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="destructive">
                          {format(new Date(schedule.due_date), 'dd.MM.yyyy')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatPrice(Number(schedule.amount))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                Muddati o'tgan to'lovlar yo'q ✓
              </p>
            )}
            {overdueSchedules && overdueSchedules.length > 5 && (
              <p className="text-sm text-muted-foreground text-center mt-4">
                +{overdueSchedules.length - 5} ta muddati o'tgan to'lov
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>To'lov yig'ish samaradorligi</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-green-500 transition-all duration-500" 
                    style={{ width: `${Math.min(Number(collectionRate), 100)}%` }}
                  />
                </div>
              </div>
              <span className="text-2xl font-bold">{collectionRate}%</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>O'rtacha shartnoma summasi</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatPrice(totalContracts > 0 ? totalDebt / totalContracts : 0)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>O'rtacha to'lov (bu davr)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatPrice(payments && payments.length > 0 
                ? payments.reduce((sum, p) => sum + Number(p.amount), 0) / payments.length 
                : 0
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default NasiyaAnalytics;

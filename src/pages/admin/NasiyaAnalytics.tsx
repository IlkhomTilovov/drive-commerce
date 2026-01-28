import React, { useState, useMemo } from 'react';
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
} from 'recharts';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';
import { TrendingUp, TrendingDown, Users, FileText, DollarSign, AlertTriangle } from 'lucide-react';
import { useUnifiedDashboard, formatPrice, formatShortPrice, DateRange } from '@/hooks/useUnifiedDashboard';

const NasiyaAnalytics = () => {
  const [period, setPeriod] = useState<string>('30');

  // Convert period to date range
  const dateRange = useMemo<DateRange>(() => {
    const today = new Date();
    const days = Number(period);
    return {
      from: startOfDay(subDays(today, days - 1)),
      to: endOfDay(today),
    };
  }, [period]);

  // Use unified dashboard data - all metrics derived from source tables
  const { data: dashboardData, isLoading } = useUnifiedDashboard(dateRange);

  const credit = dashboardData?.credit;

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

      {/* Main Stats - Calculated from source tables */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Jami Mijozlar</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{credit?.totalCustomers || 0}</div>
            <p className="text-xs text-muted-foreground">
              {credit?.activeCustomers || 0} faol
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Shartnomalar</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{credit?.totalContracts || 0}</div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-green-600">{credit?.activeContracts || 0} faol</span>
              {(credit?.overdueContracts || 0) > 0 && (
                <span className="text-red-600">{credit?.overdueContracts} muddati o'tgan</span>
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
            <div className="text-2xl font-bold">{formatShortPrice(credit?.totalContractValue || 0)}</div>
            <p className="text-xs text-muted-foreground">
              Yig'ildi: {formatShortPrice(credit?.totalPaidAmount || 0)} ({(credit?.collectionRate || 0).toFixed(1)}%)
            </p>
          </CardContent>
        </Card>

        <Card className={(credit?.remainingDebt || 0) > 0 ? 'border-red-200 bg-red-50 dark:bg-red-950/20' : ''}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Qolgan Qarz</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{formatShortPrice(credit?.remainingDebt || 0)}</div>
            <p className="text-xs text-muted-foreground">
              Yig'ilishi kerak
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Payment Trend - Derived from nasiya_payments */}
        <Card>
          <CardHeader>
            <CardTitle>To'lovlar dinamikasi</CardTitle>
            <CardDescription>Kunlik to'lovlar (tasdiqlangan)</CardDescription>
          </CardHeader>
          <CardContent>
            {credit?.paymentsByDay && credit.paymentsByDay.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={credit.paymentsByDay}>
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

        {/* Contract Status Distribution - Derived from nasiya_contracts */}
        <Card>
          <CardHeader>
            <CardTitle>Shartnomalar holati</CardTitle>
            <CardDescription>Status bo'yicha taqsimot</CardDescription>
          </CardHeader>
          <CardContent>
            {credit?.contractStatusData && credit.contractStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={credit.contractStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {credit.contractStatusData.map((entry, index) => (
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
        {/* Top Debtors - Calculated from contracts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Eng katta qarzlar
            </CardTitle>
            <CardDescription>Qolgan qarz bo'yicha top 5 mijoz (shartnomalardan hisoblangan)</CardDescription>
          </CardHeader>
          <CardContent>
            {credit?.topDebtors && credit.topDebtors.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mijoz</TableHead>
                    <TableHead className="text-right">Qolgan qarz</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {credit.topDebtors.map((customer, index) => (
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
                        {formatPrice(customer.remainingDebt)}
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

        {/* Overdue Payments - From payment_schedule */}
        <Card className={(credit?.overduePayments?.length || 0) > 0 ? 'border-red-200' : ''}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Muddati o'tgan to'lovlar
            </CardTitle>
            <CardDescription>Kechiktirilgan to'lovlar ro'yxati</CardDescription>
          </CardHeader>
          <CardContent>
            {credit?.overduePayments && credit.overduePayments.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mijoz</TableHead>
                    <TableHead>Sana</TableHead>
                    <TableHead className="text-right">Summa</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {credit.overduePayments.slice(0, 5).map((schedule) => (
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
            {credit?.overduePayments && credit.overduePayments.length > 5 && (
              <p className="text-sm text-muted-foreground text-center mt-4">
                +{credit.overduePayments.length - 5} ta muddati o'tgan to'lov
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Summary Cards - Derived metrics */}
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
                    style={{ width: `${Math.min(credit?.collectionRate || 0, 100)}%` }}
                  />
                </div>
              </div>
              <span className="text-2xl font-bold">{(credit?.collectionRate || 0).toFixed(1)}%</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>O'rtacha shartnoma summasi</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatPrice((credit?.totalContracts || 0) > 0 
                ? (credit?.totalContractValue || 0) / (credit?.totalContracts || 1) 
                : 0
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Bekor qilingan shartnomalar</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {credit?.cancelledContracts || 0}
              <span className="text-sm font-normal text-muted-foreground ml-2">ta</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default NasiyaAnalytics;

import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { ArrowLeft, Package, MapPin, User, Phone, Mail, MessageSquare, CreditCard, FileText, Calendar, Banknote, RotateCcw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
import { toast } from 'sonner';

const statusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  new: { label: 'Yangi', variant: 'default' },
  processing: { label: "Ko'rib chiqilmoqda", variant: 'secondary' },
  confirmed: { label: 'Tasdiqlangan', variant: 'default' },
  completed: { label: 'Yakunlangan', variant: 'outline' },
  cancelled: { label: 'Bekor qilingan', variant: 'destructive' },
};

const contractStatusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  active: { label: 'Faol', variant: 'default' },
  closed: { label: 'Yopilgan', variant: 'outline' },
  overdue: { label: 'Muddati o\'tgan', variant: 'destructive' },
  cancelled: { label: 'Bekor qilingan', variant: 'destructive' },
};

const OrderDetail: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);

  const { data: order, isLoading } = useQuery({
    queryKey: ['admin-order', orderId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!orderId,
  });

  const { data: orderItems } = useQuery({
    queryKey: ['admin-order-items', orderId],
    queryFn: async () => {
      // Use RPC function to get items with profit (admin-only fields protected by the function)
      const { data, error } = await supabase
        .rpc('get_order_items_with_profit', { p_order_id: orderId });
      if (error) throw error;
      return data as Array<{
        id: string;
        order_id: string;
        product_id: string;
        product_name: string;
        product_sku: string;
        quantity: number;
        purchase_price: number;
        price: number;
        subtotal: number;
        profit: number;
        created_at: string;
      }>;
    },
    enabled: !!orderId,
  });

  // Fetch nasiya contract if exists
  const { data: nasiyaContract } = useQuery({
    queryKey: ['admin-order-contract', orderId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('nasiya_contracts')
        .select(`
          *,
          customers (
            id,
            full_name,
            phone,
            passport_series,
            passport_number
          )
        `)
        .eq('order_id', orderId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!orderId,
  });

  // Fetch payment schedule if contract exists
  const { data: paymentSchedule } = useQuery({
    queryKey: ['admin-contract-schedule', nasiyaContract?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payment_schedule')
        .select('*')
        .eq('contract_id', nasiyaContract?.id)
        .order('due_date', { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!nasiyaContract?.id,
  });

  // Status update with inventory management
  const updateStatusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      const currentStatus = order?.status;
      
      // If cancelling, restore inventory
      if (newStatus === 'cancelled' && currentStatus !== 'cancelled' && orderItems) {
        const { data: { user } } = await supabase.auth.getUser();
        
        // Restore inventory for each item
        for (const item of orderItems) {
          // Create stock_movement for inventory restoration
          await supabase.from('stock_movements').insert({
            product_id: item.product_id,
            movement_type: 'in',
            quantity: item.quantity,
            reason_in: 'returned_product',
            comment: `Buyurtma bekor qilindi: ${orderId}`,
            created_by: user?.id,
          });
        }
        
        // If order has nasiya contract, cancel it too
        if (nasiyaContract && nasiyaContract.status !== 'cancelled') {
          await supabase.from('nasiya_contracts').update({
            status: 'cancelled',
            cancellation_reason: 'Buyurtma bekor qilindi',
            cancelled_at: new Date().toISOString(),
            cancelled_by: user?.id,
          }).eq('id', nasiyaContract.id);
        }
      }

      // Update order status
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus })
        .eq('id', orderId);
      if (error) throw error;
    },
    onSuccess: (_, newStatus) => {
      queryClient.invalidateQueries({ queryKey: ['admin-order', orderId] });
      queryClient.invalidateQueries({ queryKey: ['admin-order-items', orderId] });
      queryClient.invalidateQueries({ queryKey: ['admin-order-contract', orderId] });
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['unified-dashboard'] });
      
      if (newStatus === 'cancelled') {
        toast.success('Buyurtma bekor qilindi. Inventar tiklandi.');
      } else {
        toast.success('Status yangilandi');
      }
      setCancelDialogOpen(false);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Xatolik yuz berdi');
    },
  });

  // Handle status change with confirmation for cancellation
  const handleStatusChange = (newStatus: string) => {
    if (newStatus === 'cancelled') {
      setCancelDialogOpen(true);
    } else {
      updateStatusMutation.mutate(newStatus);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('uz-UZ').format(price) + " so'm";
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p>Yuklanmoqda...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p>Buyurtma topilmadi</p>
        <Button onClick={() => navigate('/admin/orders')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Orqaga
        </Button>
      </div>
    );
  }

  const status = statusConfig[order.status] || statusConfig.new;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => navigate('/admin/orders')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Orqaga
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Buyurtma #{order.id.slice(0, 8)}</h1>
            <p className="text-muted-foreground">
              {format(new Date(order.created_at), 'dd.MM.yyyy HH:mm')}
            </p>
          </div>
        </div>
        <Badge variant={status.variant} className="text-base px-4 py-2">
          {status.label}
        </Badge>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Customer Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Mijoz ma'lumotlari
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">{order.customer_name}</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <a href={`tel:${order.phone}`} className="text-primary hover:underline">
                {order.phone}
              </a>
            </div>
            {order.email && (
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <a href={`mailto:${order.email}`} className="text-primary hover:underline">
                  {order.email}
                </a>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Delivery Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Yetkazib berish
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <span className="text-sm text-muted-foreground">Turi:</span>
              <p className="font-medium">
                {order.delivery_type === 'pickup' ? 'Olib ketish' : 'Kuryer orqali'}
              </p>
            </div>
            {order.city && (
              <div>
                <span className="text-sm text-muted-foreground">Shahar:</span>
                <p className="font-medium">{order.city}</p>
              </div>
            )}
            {order.address && (
              <div>
                <span className="text-sm text-muted-foreground">Manzil:</span>
                <p className="font-medium">{order.address}</p>
              </div>
            )}
            {order.comment && (
              <div className="flex items-start gap-3 pt-2 border-t">
                <MessageSquare className="h-4 w-4 text-muted-foreground mt-0.5" />
                <p className="text-sm">{order.comment}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Status Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Status boshqaruvi
            {order.status === 'cancelled' && (
              <Badge variant="destructive" className="ml-2">Bekor qilingan</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Select
              value={order.status}
              onValueChange={handleStatusChange}
              disabled={order.status === 'cancelled'}
            >
              <SelectTrigger className="w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="new">Yangi</SelectItem>
                <SelectItem value="processing">Ko'rib chiqilmoqda</SelectItem>
                <SelectItem value="confirmed">Tasdiqlangan</SelectItem>
                <SelectItem value="completed">Yakunlangan</SelectItem>
                <SelectItem value="cancelled">Bekor qilish</SelectItem>
              </SelectContent>
            </Select>
            {updateStatusMutation.isPending && (
              <span className="text-sm text-muted-foreground">Saqlanmoqda...</span>
            )}
          </div>
          {order.status !== 'cancelled' && (
            <p className="text-xs text-muted-foreground mt-2">
              <AlertTriangle className="inline h-3 w-3 mr-1" />
              Buyurtmani bekor qilsangiz, inventar tiklanadi
            </p>
          )}
        </CardContent>
      </Card>

      {/* Order Items */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Buyurtma mahsulotlari
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mahsulot</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead className="text-right">Sotib olingan</TableHead>
                <TableHead className="text-right">Sotish narxi</TableHead>
                <TableHead className="text-right">Miqdor</TableHead>
                <TableHead className="text-right">Jami</TableHead>
                <TableHead className="text-right">Foyda</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orderItems?.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.product_name}</TableCell>
                  <TableCell className="font-mono text-sm">{item.product_sku}</TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {formatPrice(item.purchase_price)}
                  </TableCell>
                  <TableCell className="text-right">{formatPrice(item.price)}</TableCell>
                  <TableCell className="text-right">{item.quantity}</TableCell>
                  <TableCell className="text-right font-semibold">
                    {formatPrice(item.subtotal)}
                  </TableCell>
                  <TableCell className="text-right font-semibold text-emerald-600 dark:text-emerald-400">
                    +{formatPrice(item.profit)}
                  </TableCell>
                </TableRow>
              ))}
              {/* Total profit row */}
              {orderItems && orderItems.length > 0 && (
                <TableRow className="bg-muted/50 font-bold">
                  <TableCell colSpan={5}></TableCell>
                  <TableCell className="text-right">Jami:</TableCell>
                  <TableCell className="text-right text-emerald-600 dark:text-emerald-400">
                    +{formatPrice(orderItems.reduce((sum, item) => sum + item.profit, 0))}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Order Summary */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">To'lov usuli</p>
              <div className="flex items-center gap-2">
                {order.payment_method === 'nasiya' ? (
                  <>
                    <CreditCard className="h-4 w-4 text-primary" />
                    <span className="font-medium">Nasiya (bo'lib to'lash)</span>
                  </>
                ) : (
                  <>
                    <Banknote className="h-4 w-4 text-primary" />
                    <span className="font-medium">Naqd pul</span>
                  </>
                )}
              </div>
            </div>
            <div className="w-64 space-y-2">
              <div className="flex justify-between text-lg font-bold border-t pt-2">
                <span>Umumiy summa:</span>
                <span className="text-primary">{formatPrice(order.total_amount)}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Nasiya Contract Details */}
      {nasiyaContract && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Nasiya Shartnomasi
              </CardTitle>
              <Badge variant={contractStatusConfig[nasiyaContract.status]?.variant || 'default'}>
                {contractStatusConfig[nasiyaContract.status]?.label || nasiyaContract.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Contract Info Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Shartnoma raqami</p>
                <p className="font-bold text-lg">{nasiyaContract.contract_number}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Boshlanish sanasi</p>
                <p className="font-medium">{format(new Date(nasiyaContract.start_date), 'dd.MM.yyyy')}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Tugash sanasi</p>
                <p className="font-medium">{format(new Date(nasiyaContract.end_date), 'dd.MM.yyyy')}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Muddat</p>
                <p className="font-medium">{nasiyaContract.duration_months} oy</p>
              </div>
            </div>

            <Separator />

            {/* Customer Passport Info */}
            {nasiyaContract.customers && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Mijoz</p>
                  <p className="font-medium">{nasiyaContract.customers.full_name}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Pasport</p>
                  <p className="font-medium font-mono">
                    {nasiyaContract.customers.passport_series} {nasiyaContract.customers.passport_number}
                  </p>
                </div>
              </div>
            )}

            <Separator />

            {/* Financial Info */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="p-4 rounded-lg bg-background border">
                <p className="text-sm text-muted-foreground">Umumiy summa</p>
                <p className="font-bold text-lg">{formatPrice(nasiyaContract.total_amount)}</p>
              </div>
              <div className="p-4 rounded-lg bg-background border">
                <p className="text-sm text-muted-foreground">Boshlang'ich to'lov</p>
                <p className="font-bold text-lg text-green-600">{formatPrice(nasiyaContract.initial_payment)}</p>
              </div>
              <div className="p-4 rounded-lg bg-background border">
                <p className="text-sm text-muted-foreground">Oylik to'lov</p>
                <p className="font-bold text-lg">{formatPrice(nasiyaContract.monthly_payment)}</p>
              </div>
              <div className="p-4 rounded-lg bg-background border">
                <p className="text-sm text-muted-foreground">Qoldiq</p>
                <p className="font-bold text-lg text-orange-600">{formatPrice(nasiyaContract.remaining_amount)}</p>
              </div>
            </div>

            {/* Payment Schedule */}
            {paymentSchedule && paymentSchedule.length > 0 && (
              <>
                <Separator />
                <div>
                  <h4 className="font-semibold mb-4 flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    To'lov jadvali
                  </h4>
                  <div className="rounded-lg border overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>#</TableHead>
                          <TableHead>Sana</TableHead>
                          <TableHead className="text-right">Summa</TableHead>
                          <TableHead className="text-right">To'langan</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paymentSchedule.map((schedule, index) => {
                          const scheduleStatus = schedule.status === 'paid' 
                            ? { label: 'To\'langan', variant: 'outline' as const }
                            : schedule.status === 'overdue'
                            ? { label: 'Muddati o\'tgan', variant: 'destructive' as const }
                            : schedule.status === 'partial'
                            ? { label: 'Qisman', variant: 'secondary' as const }
                            : { label: 'Kutilmoqda', variant: 'default' as const };
                          
                          return (
                            <TableRow key={schedule.id}>
                              <TableCell>{index + 1}</TableCell>
                              <TableCell>{format(new Date(schedule.due_date), 'dd.MM.yyyy')}</TableCell>
                              <TableCell className="text-right">{formatPrice(schedule.amount)}</TableCell>
                              <TableCell className="text-right text-green-600">
                                {schedule.paid_amount > 0 ? formatPrice(schedule.paid_amount) : '-'}
                              </TableCell>
                              <TableCell>
                                <Badge variant={scheduleStatus.variant}>{scheduleStatus.label}</Badge>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </>
            )}

            {/* Action Button */}
            <div className="flex justify-end">
              <Button variant="outline" asChild>
                <Link to={`/admin/nasiya/contracts`}>
                  Barcha shartnomalarni ko'rish
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Cancellation Confirmation Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Buyurtmani bekor qilish
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>
                <strong>#{order?.id.slice(0, 8)}</strong> raqamli buyurtmani bekor qilmoqchimisiz?
              </p>
              <p className="text-destructive">
                Bu amal quyidagilarni amalga oshiradi:
              </p>
              <ul className="list-disc list-inside text-sm space-y-1">
                <li>Mahsulotlar inventarga qaytariladi</li>
                {nasiyaContract && (
                  <li>Nasiya shartnomasi bekor qilinadi</li>
                )}
                <li>Buyurtma statusini o'zgartirib bo'lmaydi</li>
              </ul>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => updateStatusMutation.mutate('cancelled')}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {updateStatusMutation.isPending ? "Bajarilmoqda..." : "Tasdiqlash"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default OrderDetail;

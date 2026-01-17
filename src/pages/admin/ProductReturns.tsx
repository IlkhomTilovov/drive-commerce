import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Check, X, RotateCcw, Package } from 'lucide-react';
import { format } from 'date-fns';

interface ProductReturn {
  id: string;
  order_id: string;
  order_item_id: string;
  product_id: string;
  quantity: number;
  return_amount: number;
  reason: string;
  reason_details: string | null;
  status: string;
  processed_by: string | null;
  processed_at: string | null;
  created_at: string;
  order?: {
    id: string;
    customer_name: string;
    phone: string;
  };
  product?: {
    name_uz: string;
    sku: string;
  };
}

interface OrderItem {
  id: string;
  product_id: string;
  product_name: string;
  product_sku: string;
  quantity: number;
  price: number;
  subtotal: number;
}

const ProductReturns = () => {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<string>('');
  const [selectedOrderItem, setSelectedOrderItem] = useState<OrderItem | null>(null);

  const [newReturn, setNewReturn] = useState({
    order_id: '',
    order_item_id: '',
    product_id: '',
    quantity: 1,
    return_amount: 0,
    reason: 'defect',
    reason_details: '',
  });

  const { data: returns, isLoading } = useQuery({
    queryKey: ['product-returns', statusFilter],
    queryFn: async () => {
      let query = supabase
        .from('product_returns')
        .select(`
          *,
          order:orders(id, customer_name, phone),
          product:products(name_uz, sku)
        `)
        .order('created_at', { ascending: false });

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as ProductReturn[];
    },
  });

  const { data: recentOrders } = useQuery({
    queryKey: ['recent-orders-for-return'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('id, customer_name, phone, created_at')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });

  const { data: orderItems } = useQuery({
    queryKey: ['order-items-for-return', selectedOrder],
    queryFn: async () => {
      if (!selectedOrder) return [];
      const { data, error } = await supabase
        .from('order_items')
        .select('id, product_id, product_name, product_sku, quantity, price, subtotal')
        .eq('order_id', selectedOrder);
      if (error) throw error;
      return data as OrderItem[];
    },
    enabled: !!selectedOrder,
  });

  const createReturnMutation = useMutation({
    mutationFn: async (returnData: typeof newReturn) => {
      const { data, error } = await supabase
        .from('product_returns')
        .insert({
          order_id: returnData.order_id,
          order_item_id: returnData.order_item_id,
          product_id: returnData.product_id,
          quantity: returnData.quantity,
          return_amount: returnData.return_amount,
          reason: returnData.reason,
          reason_details: returnData.reason_details || null,
          status: 'pending',
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['product-returns'] });
      toast.success('Qaytarish so\'rovi yaratildi');
      setIsCreateDialogOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast.error('Xatolik: ' + error.message);
    },
  });

  const processReturnMutation = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'approve' | 'reject' }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      // Get return details first
      const { data: returnData, error: fetchError } = await supabase
        .from('product_returns')
        .select('product_id, quantity, return_amount, order_id')
        .eq('id', id)
        .single();
      
      if (fetchError) throw fetchError;
      
      // Update return status
      const { error } = await supabase
        .from('product_returns')
        .update({
          status: action === 'approve' ? 'approved' : 'rejected',
          processed_by: user?.id,
          processed_at: new Date().toISOString(),
        })
        .eq('id', id);
      if (error) throw error;
      
      // If approved, restore inventory
      if (action === 'approve' && returnData) {
        // Create stock movement (return = stock in)
        const { error: stockError } = await supabase
          .from('stock_movements')
          .insert({
            product_id: returnData.product_id,
            movement_type: 'in',
            quantity: returnData.quantity,
            reason_in: 'returned_product',
            comment: `Mahsulot qaytarildi (Buyurtma ID: ${returnData.order_id})`,
            created_by: user?.id,
          });
        
        if (stockError) throw stockError;
        
        // Update product quantity
        const { data: product } = await supabase
          .from('products')
          .select('quantity')
          .eq('id', returnData.product_id)
          .single();
        
        if (product) {
          const { error: updateError } = await supabase
            .from('products')
            .update({ quantity: product.quantity + returnData.quantity })
            .eq('id', returnData.product_id);
          
          if (updateError) throw updateError;
        }
      }
    },
    onSuccess: (_, { action }) => {
      queryClient.invalidateQueries({ queryKey: ['product-returns'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success(action === 'approve' ? 'Qaytarish tasdiqlandi. Inventar yangilandi.' : 'Qaytarish rad etildi');
    },
    onError: (error: any) => {
      toast.error('Xatolik: ' + error.message);
    },
  });

  const resetForm = () => {
    setSelectedOrder('');
    setSelectedOrderItem(null);
    setNewReturn({
      order_id: '',
      order_item_id: '',
      product_id: '',
      quantity: 1,
      return_amount: 0,
      reason: 'defect',
      reason_details: '',
    });
  };

  const handleOrderSelect = (orderId: string) => {
    setSelectedOrder(orderId);
    setSelectedOrderItem(null);
    setNewReturn({
      ...newReturn,
      order_id: orderId,
      order_item_id: '',
      product_id: '',
      quantity: 1,
      return_amount: 0,
    });
  };

  const handleItemSelect = (itemId: string) => {
    const item = orderItems?.find(i => i.id === itemId);
    if (item) {
      setSelectedOrderItem(item);
      setNewReturn({
        ...newReturn,
        order_item_id: item.id,
        product_id: item.product_id,
        quantity: 1,
        return_amount: item.price,
      });
    }
  };

  const handleQuantityChange = (qty: number) => {
    if (selectedOrderItem && qty >= 1 && qty <= selectedOrderItem.quantity) {
      setNewReturn({
        ...newReturn,
        quantity: qty,
        return_amount: selectedOrderItem.price * qty,
      });
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('uz-UZ').format(price) + ' so\'m';
  };

  const getReasonLabel = (reason: string) => {
    switch (reason) {
      case 'defect':
        return 'Nuqson (Brak)';
      case 'wrong_product':
        return 'Noto\'g\'ri mahsulot';
      case 'incomplete':
        return 'To\'liq emas';
      case 'customer_request':
        return 'Mijoz so\'rovi';
      case 'other':
        return 'Boshqa';
      default:
        return reason;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="text-yellow-600 border-yellow-600">Kutilmoqda</Badge>;
      case 'approved':
        return <Badge variant="default" className="bg-green-600">Tasdiqlangan</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rad etilgan</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  // Stats
  const pendingReturns = returns?.filter(r => r.status === 'pending') || [];
  const approvedReturns = returns?.filter(r => r.status === 'approved') || [];
  const totalReturnAmount = approvedReturns.reduce((sum, r) => sum + Number(r.return_amount), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Mahsulot Qaytarishlari</h1>
          <p className="text-muted-foreground">Sotilgan mahsulotlarni qaytarish va brak boshqaruvi</p>
        </div>
        <Button onClick={() => setIsCreateDialogOpen(true)}>
          <RotateCcw className="mr-2 h-4 w-4" />
          Yangi qaytarish
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Jami qaytarishlar</CardDescription>
            <CardTitle className="text-2xl">{returns?.length || 0}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-yellow-200 bg-yellow-50 dark:bg-yellow-950/20">
          <CardHeader className="pb-2">
            <CardDescription>Kutilmoqda</CardDescription>
            <CardTitle className="text-2xl text-yellow-600">{pendingReturns.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tasdiqlangan</CardDescription>
            <CardTitle className="text-2xl text-green-600">{approvedReturns.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Qaytarilgan summa</CardDescription>
            <CardTitle className="text-xl text-red-600">{formatPrice(totalReturnAmount)}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filter & Table */}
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
                <SelectItem value="approved">Tasdiqlangan</SelectItem>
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
                <TableHead>Buyurtma</TableHead>
                <TableHead>Mahsulot</TableHead>
                <TableHead className="text-center">Miqdor</TableHead>
                <TableHead className="text-right">Summa</TableHead>
                <TableHead>Sabab</TableHead>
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
              ) : returns?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    Qaytarishlar topilmadi
                  </TableCell>
                </TableRow>
              ) : (
                returns?.map((returnItem) => (
                  <TableRow key={returnItem.id}>
                    <TableCell>{format(new Date(returnItem.created_at), 'dd.MM.yyyy')}</TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{returnItem.order?.customer_name}</p>
                        <p className="text-sm text-muted-foreground">{returnItem.order?.phone}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Package className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="font-medium">{returnItem.product?.name_uz}</p>
                          <p className="text-sm text-muted-foreground">{returnItem.product?.sku}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">{returnItem.quantity}</TableCell>
                    <TableCell className="text-right font-medium text-red-600">
                      {formatPrice(Number(returnItem.return_amount))}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="text-sm">{getReasonLabel(returnItem.reason)}</p>
                        {returnItem.reason_details && (
                          <p className="text-xs text-muted-foreground">{returnItem.reason_details}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(returnItem.status)}</TableCell>
                    <TableCell className="text-right">
                      {returnItem.status === 'pending' && (
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-green-600 hover:text-green-700 hover:bg-green-100"
                            onClick={() => processReturnMutation.mutate({ id: returnItem.id, action: 'approve' })}
                            disabled={processReturnMutation.isPending}
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-red-600 hover:text-red-700 hover:bg-red-100"
                            onClick={() => processReturnMutation.mutate({ id: returnItem.id, action: 'reject' })}
                            disabled={processReturnMutation.isPending}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create Return Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={(open) => { setIsCreateDialogOpen(open); if (!open) resetForm(); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Mahsulot qaytarish</DialogTitle>
            <DialogDescription>
              Qaytariladigan mahsulotni tanlang
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Buyurtma *</Label>
              <Select value={selectedOrder} onValueChange={handleOrderSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Buyurtmani tanlang" />
                </SelectTrigger>
                <SelectContent>
                  {recentOrders?.map((order) => (
                    <SelectItem key={order.id} value={order.id}>
                      {order.customer_name} - {order.phone} ({format(new Date(order.created_at), 'dd.MM.yy')})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedOrder && orderItems && orderItems.length > 0 && (
              <div className="space-y-2">
                <Label>Mahsulot *</Label>
                <Select value={newReturn.order_item_id} onValueChange={handleItemSelect}>
                  <SelectTrigger>
                    <SelectValue placeholder="Mahsulotni tanlang" />
                  </SelectTrigger>
                  <SelectContent>
                    {orderItems.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.product_name} ({item.product_sku}) - {item.quantity} dona
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {selectedOrderItem && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="quantity">Qaytariladigan miqdor (max: {selectedOrderItem.quantity})</Label>
                  <Input
                    id="quantity"
                    type="number"
                    min={1}
                    max={selectedOrderItem.quantity}
                    value={newReturn.quantity}
                    onChange={(e) => handleQuantityChange(Number(e.target.value))}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Sabab *</Label>
                  <Select 
                    value={newReturn.reason} 
                    onValueChange={(value) => setNewReturn({ ...newReturn, reason: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="defect">Nuqson (Brak)</SelectItem>
                      <SelectItem value="wrong_product">Noto'g'ri mahsulot</SelectItem>
                      <SelectItem value="incomplete">To'liq emas</SelectItem>
                      <SelectItem value="customer_request">Mijoz so'rovi</SelectItem>
                      <SelectItem value="other">Boshqa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reason_details">Tafsilotlar</Label>
                  <Textarea
                    id="reason_details"
                    value={newReturn.reason_details}
                    onChange={(e) => setNewReturn({ ...newReturn, reason_details: e.target.value })}
                    placeholder="Qaytarish sababi haqida qo'shimcha ma'lumot"
                  />
                </div>

                <Card className="bg-muted">
                  <CardContent className="pt-4">
                    <div className="flex justify-between">
                      <span>Qaytariladigan summa:</span>
                      <span className="font-medium text-red-600">{formatPrice(newReturn.return_amount)}</span>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsCreateDialogOpen(false); resetForm(); }}>
              Bekor qilish
            </Button>
            <Button 
              onClick={() => createReturnMutation.mutate(newReturn)}
              disabled={!newReturn.order_item_id || createReturnMutation.isPending}
            >
              {createReturnMutation.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProductReturns;

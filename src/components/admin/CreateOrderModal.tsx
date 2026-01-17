import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Search, Plus, Minus, Trash2, User, Package, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Product {
  id: string;
  name_uz: string;
  sku: string;
  selling_price: number;
  quantity: number;
}

interface Customer {
  id: string;
  full_name: string;
  phone: string;
  credit_limit: number | null;
  status: string;
}

interface OrderItem {
  product: Product;
  quantity: number;
}

interface CreateOrderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const CreateOrderModal: React.FC<CreateOrderModalProps> = ({ open, onOpenChange }) => {
  const queryClient = useQueryClient();
  const [customerTab, setCustomerTab] = useState<'existing' | 'new'>('existing');
  const [customerSearch, setCustomerSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer' | 'nasiya'>('cash');
  const [notes, setNotes] = useState('');
  
  // New customer form
  const [newCustomer, setNewCustomer] = useState({
    full_name: '',
    phone: '',
    city: '',
    address: '',
  });

  // Nasiya details
  const [nasiyaDetails, setNasiyaDetails] = useState({
    initial_payment: 0,
    duration_months: 3,
    passport_series: '',
    passport_number: '',
  });

  // Fetch customers
  const { data: customers } = useQuery({
    queryKey: ['admin-customers-search', customerSearch],
    queryFn: async () => {
      let query = supabase
        .from('customers')
        .select('id, full_name, phone, credit_limit, status')
        .eq('status', 'active')
        .order('full_name')
        .limit(20);

      if (customerSearch) {
        query = query.or(`full_name.ilike.%${customerSearch}%,phone.ilike.%${customerSearch}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Customer[];
    },
    enabled: open,
  });

  // Fetch products
  const { data: products } = useQuery({
    queryKey: ['admin-products-search', productSearch],
    queryFn: async () => {
      let query = supabase
        .from('products')
        .select('id, name_uz, sku, selling_price, quantity')
        .eq('is_active', true)
        .gt('quantity', 0)
        .order('name_uz')
        .limit(30);

      if (productSearch) {
        query = query.or(`name_uz.ilike.%${productSearch}%,sku.ilike.%${productSearch}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Product[];
    },
    enabled: open,
  });

  // Create order mutation
  const createOrderMutation = useMutation({
    mutationFn: async () => {
      // Validate
      if (customerTab === 'existing' && !selectedCustomer) {
        throw new Error('Mijozni tanlang');
      }
      if (customerTab === 'new' && (!newCustomer.full_name || !newCustomer.phone)) {
        throw new Error('Mijoz ismini va telefonini kiriting');
      }
      if (orderItems.length === 0) {
        throw new Error('Kamida bitta mahsulot qo\'shing');
      }

      // Prepare payload
      const payload: any = {
        items: orderItems.map(item => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
        payment_method: paymentMethod,
        delivery_type: 'pickup',
        comment: notes || undefined,
      };

      if (customerTab === 'existing' && selectedCustomer) {
        payload.customer_name = selectedCustomer.full_name;
        payload.phone = selectedCustomer.phone;
        payload.existing_customer_id = selectedCustomer.id;
      } else {
        payload.customer_name = newCustomer.full_name;
        payload.phone = newCustomer.phone;
        payload.city = newCustomer.city || undefined;
        payload.address = newCustomer.address || undefined;
      }

      // Nasiya details
      if (paymentMethod === 'nasiya') {
        if (!nasiyaDetails.passport_series || !nasiyaDetails.passport_number) {
          throw new Error('Nasiya uchun pasport ma\'lumotlarini kiriting');
        }
        payload.nasiya = {
          initial_payment: nasiyaDetails.initial_payment || 0,
          duration_months: nasiyaDetails.duration_months,
          passport_series: nasiyaDetails.passport_series,
          passport_number: nasiyaDetails.passport_number,
        };
      }

      const { data, error } = await supabase.functions.invoke('create-order', {
        body: payload,
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['unified-dashboard'] });
      toast.success('Buyurtma muvaffaqiyatli yaratildi');
      resetForm();
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Xatolik yuz berdi');
    },
  });

  const resetForm = () => {
    setSelectedCustomer(null);
    setOrderItems([]);
    setPaymentMethod('cash');
    setNotes('');
    setNewCustomer({ full_name: '', phone: '', city: '', address: '' });
    setNasiyaDetails({ initial_payment: 0, duration_months: 3, passport_series: '', passport_number: '' });
    setCustomerSearch('');
    setProductSearch('');
    setCustomerTab('existing');
  };

  const addProduct = (product: Product) => {
    const existing = orderItems.find(item => item.product.id === product.id);
    if (existing) {
      if (existing.quantity < product.quantity) {
        setOrderItems(orderItems.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        ));
      } else {
        toast.error(`Omborda faqat ${product.quantity} ta mavjud`);
      }
    } else {
      setOrderItems([...orderItems, { product, quantity: 1 }]);
    }
  };

  const updateQuantity = (productId: string, delta: number) => {
    setOrderItems(orderItems.map(item => {
      if (item.product.id === productId) {
        const newQty = item.quantity + delta;
        if (newQty < 1) return item;
        if (newQty > item.product.quantity) {
          toast.error(`Omborda faqat ${item.product.quantity} ta mavjud`);
          return item;
        }
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const removeItem = (productId: string) => {
    setOrderItems(orderItems.filter(item => item.product.id !== productId));
  };

  const totalAmount = orderItems.reduce((sum, item) => sum + (item.product.selling_price * item.quantity), 0);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('uz-UZ').format(price) + " so'm";
  };

  useEffect(() => {
    if (!open) {
      resetForm();
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Yangi buyurtma yaratish
          </DialogTitle>
          <DialogDescription>
            Mijozni tanlang, mahsulotlarni qo'shing va buyurtmani yarating
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Customer Selection */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Mijoz
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Tabs value={customerTab} onValueChange={(v) => setCustomerTab(v as 'existing' | 'new')}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="existing">Mavjud mijoz</TabsTrigger>
                    <TabsTrigger value="new">Yangi mijoz</TabsTrigger>
                  </TabsList>

                  <TabsContent value="existing" className="space-y-3 mt-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Telefon yoki ism qidirish..."
                        value={customerSearch}
                        onChange={(e) => setCustomerSearch(e.target.value)}
                        className="pl-10"
                      />
                    </div>

                    {selectedCustomer ? (
                      <div className="p-3 border rounded-lg bg-primary/5 border-primary/20">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">{selectedCustomer.full_name}</p>
                            <p className="text-sm text-muted-foreground">{selectedCustomer.phone}</p>
                          </div>
                          <Button variant="ghost" size="sm" onClick={() => setSelectedCustomer(null)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <ScrollArea className="h-[150px]">
                        <div className="space-y-1">
                          {customers?.map((customer) => (
                            <div
                              key={customer.id}
                              className="p-2 rounded-lg hover:bg-muted cursor-pointer transition-colors"
                              onClick={() => setSelectedCustomer(customer)}
                            >
                              <p className="font-medium text-sm">{customer.full_name}</p>
                              <p className="text-xs text-muted-foreground">{customer.phone}</p>
                            </div>
                          ))}
                          {customers?.length === 0 && (
                            <p className="text-center text-sm text-muted-foreground py-4">
                              Mijoz topilmadi
                            </p>
                          )}
                        </div>
                      </ScrollArea>
                    )}
                  </TabsContent>

                  <TabsContent value="new" className="space-y-3 mt-3">
                    <div className="space-y-2">
                      <Label>Ism *</Label>
                      <Input
                        value={newCustomer.full_name}
                        onChange={(e) => setNewCustomer({ ...newCustomer, full_name: e.target.value })}
                        placeholder="To'liq ism"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Telefon *</Label>
                      <Input
                        value={newCustomer.phone}
                        onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                        placeholder="+998..."
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-2">
                        <Label>Shahar</Label>
                        <Input
                          value={newCustomer.city}
                          onChange={(e) => setNewCustomer({ ...newCustomer, city: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Manzil</Label>
                        <Input
                          value={newCustomer.address}
                          onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })}
                        />
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

            {/* Product Selection */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  Mahsulotlar
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Mahsulot qidirish..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>

                <ScrollArea className="h-[200px]">
                  <div className="space-y-1">
                    {products?.map((product) => (
                      <div
                        key={product.id}
                        className="p-2 rounded-lg hover:bg-muted cursor-pointer transition-colors flex items-center justify-between"
                        onClick={() => addProduct(product)}
                      >
                        <div>
                          <p className="font-medium text-sm">{product.name_uz}</p>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">{product.sku}</span>
                            <Badge variant="outline" className="text-xs">
                              {product.quantity} ta
                            </Badge>
                          </div>
                        </div>
                        <span className="font-semibold text-sm text-primary">
                          {formatPrice(product.selling_price)}
                        </span>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>

          {/* Selected Items */}
          {orderItems.length > 0 && (
            <Card className="mt-4">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Tanlangan mahsulotlar</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {orderItems.map((item) => (
                    <div key={item.product.id} className="flex items-center justify-between p-2 border rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium text-sm">{item.product.name_uz}</p>
                        <p className="text-xs text-muted-foreground">{formatPrice(item.product.selling_price)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => updateQuantity(item.product.id, -1)}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-8 text-center font-medium">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => updateQuantity(item.product.id, 1)}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                        <span className="w-24 text-right font-semibold text-sm">
                          {formatPrice(item.product.selling_price * item.quantity)}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive"
                          onClick={() => removeItem(item.product.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                <Separator className="my-3" />
                <div className="flex justify-between items-center">
                  <span className="font-semibold">Jami summa:</span>
                  <span className="text-xl font-bold text-primary">{formatPrice(totalAmount)}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Payment & Notes */}
          <div className="grid gap-4 md:grid-cols-2 mt-4">
            <div className="space-y-2">
              <Label>To'lov usuli</Label>
              <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as any)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Naqd</SelectItem>
                  <SelectItem value="transfer">Pul o'tkazma</SelectItem>
                  <SelectItem value="nasiya">Nasiya (bo'lib to'lash)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Izoh</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Qo'shimcha izoh..."
                className="h-10"
              />
            </div>
          </div>

          {/* Nasiya Details */}
          {paymentMethod === 'nasiya' && (
            <Card className="mt-4 border-primary/20 bg-primary/5">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Nasiya ma'lumotlari</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-4">
                  <div className="space-y-2">
                    <Label>Boshlang'ich to'lov</Label>
                    <Input
                      type="number"
                      value={nasiyaDetails.initial_payment}
                      onChange={(e) => setNasiyaDetails({ ...nasiyaDetails, initial_payment: Number(e.target.value) })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Muddat (oy)</Label>
                    <Select
                      value={String(nasiyaDetails.duration_months)}
                      onValueChange={(v) => setNasiyaDetails({ ...nasiyaDetails, duration_months: Number(v) })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5, 6, 9, 12].map(m => (
                          <SelectItem key={m} value={String(m)}>{m} oy</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Pasport seriya *</Label>
                    <Input
                      value={nasiyaDetails.passport_series}
                      onChange={(e) => setNasiyaDetails({ ...nasiyaDetails, passport_series: e.target.value.toUpperCase() })}
                      placeholder="AB"
                      maxLength={2}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Pasport raqam *</Label>
                    <Input
                      value={nasiyaDetails.passport_number}
                      onChange={(e) => setNasiyaDetails({ ...nasiyaDetails, passport_number: e.target.value })}
                      placeholder="1234567"
                      maxLength={7}
                    />
                  </div>
                </div>
                {totalAmount > 0 && (
                  <div className="mt-4 p-3 rounded-lg bg-background border">
                    <div className="flex justify-between text-sm">
                      <span>Qoldiq summa:</span>
                      <span className="font-semibold">{formatPrice(totalAmount - nasiyaDetails.initial_payment)}</span>
                    </div>
                    <div className="flex justify-between text-sm mt-1">
                      <span>Oylik to'lov:</span>
                      <span className="font-semibold">
                        {formatPrice(Math.ceil((totalAmount - nasiyaDetails.initial_payment) / nasiyaDetails.duration_months))}
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Bekor qilish
          </Button>
          <Button
            onClick={() => createOrderMutation.mutate()}
            disabled={createOrderMutation.isPending || orderItems.length === 0}
          >
            {createOrderMutation.isPending ? 'Yaratilmoqda...' : 'Buyurtmani yaratish'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CreateOrderModal;

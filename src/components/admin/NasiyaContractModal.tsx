import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  User, 
  Package, 
  FileText,
  CreditCard,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Calendar
} from 'lucide-react';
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
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';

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
  passport_series?: string | null;
  passport_number?: string | null;
}

interface OrderItem {
  product: Product;
  quantity: number;
}

interface NasiyaContractModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preselectedCustomer?: Customer | null;
  onSuccess?: () => void;
}

const STEPS = [
  { id: 'customer', title: 'Mijoz', icon: User },
  { id: 'products', title: 'Mahsulotlar', icon: Package },
  { id: 'terms', title: 'Shartlar', icon: CreditCard },
  { id: 'confirm', title: 'Tasdiqlash', icon: CheckCircle },
];

const NasiyaContractModal: React.FC<NasiyaContractModalProps> = ({ 
  open, 
  onOpenChange, 
  preselectedCustomer,
  onSuccess 
}) => {
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(0);
  const [customerSearch, setCustomerSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  
  // Contract terms
  const [initialPaymentPercent, setInitialPaymentPercent] = useState(20);
  const [durationDays, setDurationDays] = useState(30);
  const [notes, setNotes] = useState('');
  
  // Customer form (for new customers)
  const [isNewCustomer, setIsNewCustomer] = useState(false);
  const [newCustomerData, setNewCustomerData] = useState({
    full_name: '',
    phone: '',
    passport_series: '',
    passport_number: '',
    city: '',
    address: '',
    date_of_birth: '',
    credit_limit: '10000000',
    risk_level: 'medium',
  });

  // Fetch customers
  const { data: customers } = useQuery({
    queryKey: ['nasiya-customers-search', customerSearch],
    queryFn: async () => {
      let query = supabase
        .from('customers')
        .select('id, full_name, phone, credit_limit, status, passport_series, passport_number')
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
    enabled: open && !isNewCustomer,
  });

  // Fetch products
  const { data: products } = useQuery({
    queryKey: ['nasiya-products-search', productSearch],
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
    enabled: open && currentStep >= 1,
  });

  // Create contract mutation
  const createContractMutation = useMutation({
    mutationFn: async () => {
      const user = await supabase.auth.getUser();
      const userId = user.data.user?.id;

      // Calculate amounts
      const totalAmount = orderItems.reduce((sum, item) => sum + (item.product.selling_price * item.quantity), 0);
      const initialPayment = Math.round(totalAmount * (initialPaymentPercent / 100));
      const remainingAmount = totalAmount - initialPayment;
      const dailyPayment = durationDays > 0 ? Math.round(remainingAmount / durationDays) : 0;
      const durationMonths = Math.ceil(durationDays / 30); // For schedule purposes

      let customerId = selectedCustomer?.id;

      // Create new customer if needed
      if (isNewCustomer) {
        if (!newCustomerData.full_name || !newCustomerData.phone) {
          throw new Error('Mijoz ismini va telefonini kiriting');
        }

        // Check duplicate phone
        const { data: existingCustomer } = await supabase
          .from('customers')
          .select('id')
          .eq('phone', newCustomerData.phone)
          .maybeSingle();

        if (existingCustomer) {
          throw new Error('Bu telefon raqami allaqachon ro\'yxatdan o\'tgan');
        }

        const { data: newCustomer, error: customerError } = await supabase
          .from('customers')
          .insert({
            full_name: newCustomerData.full_name,
            phone: newCustomerData.phone,
            passport_series: newCustomerData.passport_series || null,
            passport_number: newCustomerData.passport_number || null,
            city: newCustomerData.city || null,
            address: newCustomerData.address || null,
            date_of_birth: newCustomerData.date_of_birth || null,
            credit_limit: Number(newCustomerData.credit_limit) || 0,
            risk_level: newCustomerData.risk_level,
            status: 'active',
            created_by: userId,
          })
          .select()
          .single();

        if (customerError) throw customerError;
        customerId = newCustomer.id;
      }

      if (!customerId) {
        throw new Error('Mijozni tanlang');
      }

      // Validate stock
      for (const item of orderItems) {
        const { data: currentProduct } = await supabase
          .from('products')
          .select('quantity')
          .eq('id', item.product.id)
          .single();

        if (!currentProduct || currentProduct.quantity < item.quantity) {
          throw new Error(`${item.product.name_uz} uchun yetarli zaxira yo'q`);
        }
      }

      // Create order
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .insert({
          customer_id: customerId,
          customer_name: isNewCustomer ? newCustomerData.full_name : selectedCustomer!.full_name,
          phone: isNewCustomer ? newCustomerData.phone : selectedCustomer!.phone,
          total_amount: totalAmount,
          payment_method: 'nasiya',
          delivery_type: 'pickup',
          status: 'confirmed',
          comment: notes || null,
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // Create order items
      const orderItemsData = orderItems.map(item => ({
        order_id: orderData.id,
        product_id: item.product.id,
        product_name: item.product.name_uz,
        product_sku: item.product.sku,
        quantity: item.quantity,
        price: item.product.selling_price,
        subtotal: item.product.selling_price * item.quantity,
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItemsData);

      if (itemsError) throw itemsError;

      // Reduce stock and create stock movements
      for (const item of orderItems) {
        // Create stock movement
        const { error: movementError } = await supabase
          .from('stock_movements')
          .insert({
            product_id: item.product.id,
            movement_type: 'out',
            quantity: item.quantity,
            reason: 'sale',
            comment: `Nasiya sotish. Buyurtma: ${orderData.id}`,
            created_by: userId,
          });

        if (movementError) throw movementError;
      }

      // Generate contract number
      const { data: contractNumberData } = await supabase.rpc('generate_contract_number');
      const contractNumber = contractNumberData || `N-${Date.now()}`;

      // Create contract
      const startDate = new Date();
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + durationDays);

      const { data: contractData, error: contractError } = await supabase
        .from('nasiya_contracts')
        .insert({
          customer_id: customerId,
          order_id: orderData.id,
          contract_number: contractNumber,
          total_amount: totalAmount,
          initial_payment: initialPayment,
          remaining_amount: remainingAmount,
          monthly_payment: dailyPayment, // Using daily payment
          duration_months: durationDays, // Storing days instead
          start_date: startDate.toISOString().split('T')[0],
          end_date: endDate.toISOString().split('T')[0],
          status: 'active',
          notes: notes || null,
          created_by: userId,
        })
        .select()
        .single();

      if (contractError) throw contractError;

      // Create payment schedule (weekly intervals for day-based contracts)
      const scheduleItems = [];
      const weeklyPayment = durationDays >= 7 ? Math.round(remainingAmount / Math.ceil(durationDays / 7)) : dailyPayment;
      const numPayments = Math.ceil(durationDays / 7);
      
      for (let i = 1; i <= numPayments; i++) {
        const dueDate = new Date(startDate);
        dueDate.setDate(dueDate.getDate() + (i * 7));
        scheduleItems.push({
          contract_id: contractData.id,
          due_date: dueDate.toISOString().split('T')[0],
          amount: i === numPayments ? (remainingAmount - weeklyPayment * (numPayments - 1)) : weeklyPayment,
          paid_amount: 0,
          status: 'pending',
        });
      }

      const { error: scheduleError } = await supabase
        .from('payment_schedule')
        .insert(scheduleItems);

      if (scheduleError) throw scheduleError;

      // Record initial payment if any
      if (initialPayment > 0) {
        await supabase
          .from('nasiya_payments')
          .insert({
            customer_id: customerId,
            contract_id: contractData.id,
            amount: initialPayment,
            payment_method: 'cash',
            status: 'confirmed',
            notes: 'Boshlang\'ich to\'lov',
            confirmed_at: new Date().toISOString(),
            confirmed_by: userId,
          });
      }

      // Update customer debt
      const { data: currentCustomer } = await supabase
        .from('customers')
        .select('total_debt, remaining_debt, total_paid')
        .eq('id', customerId)
        .single();

      if (currentCustomer) {
        await supabase
          .from('customers')
          .update({
            total_debt: Number(currentCustomer.total_debt) + remainingAmount,
            remaining_debt: Number(currentCustomer.remaining_debt) + remainingAmount,
            total_paid: Number(currentCustomer.total_paid) + initialPayment,
          })
          .eq('id', customerId);
      }

      return contractData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nasiya-customers'] });
      queryClient.invalidateQueries({ queryKey: ['nasiya-contracts'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['unified-dashboard'] });
      toast.success('Nasiya shartnomasi muvaffaqiyatli yaratildi');
      resetForm();
      onOpenChange(false);
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error.message || 'Xatolik yuz berdi');
    },
  });

  const resetForm = () => {
    setCurrentStep(0);
    setSelectedCustomer(null);
    setOrderItems([]);
    setInitialPaymentPercent(20);
    setDurationDays(30);
    setNotes('');
    setCustomerSearch('');
    setProductSearch('');
    setIsNewCustomer(false);
    setNewCustomerData({
      full_name: '',
      phone: '',
      passport_series: '',
      passport_number: '',
      city: '',
      address: '',
      date_of_birth: '',
      credit_limit: '10000000',
      risk_level: 'medium',
    });
  };

  useEffect(() => {
    if (open) {
      if (preselectedCustomer) {
        setSelectedCustomer(preselectedCustomer);
        setCurrentStep(1);
      }
    } else {
      resetForm();
    }
  }, [open, preselectedCustomer]);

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
  const initialPayment = Math.round(totalAmount * (initialPaymentPercent / 100));
  const remainingAmount = totalAmount - initialPayment;
  const dailyPayment = durationDays > 0 ? Math.round(remainingAmount / durationDays) : 0;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('uz-UZ').format(price) + " so'm";
  };

  const canProceed = () => {
    switch (currentStep) {
      case 0:
        return selectedCustomer !== null || (isNewCustomer && newCustomerData.full_name && newCustomerData.phone);
      case 1:
        return orderItems.length > 0;
      case 2:
        return initialPaymentPercent >= 0 && durationDays >= 1;
      case 3:
        return true;
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Yangi nasiya shartnomasi
          </DialogTitle>
          <DialogDescription>
            Mijoz, mahsulotlar va to'lov shartlarini belgilang
          </DialogDescription>
        </DialogHeader>

        {/* Progress Steps */}
        <div className="px-2">
          <div className="flex items-center justify-between mb-2">
            {STEPS.map((step, index) => (
              <div 
                key={step.id} 
                className={`flex items-center gap-2 ${index <= currentStep ? 'text-primary' : 'text-muted-foreground'}`}
              >
                <div className={`h-8 w-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  index < currentStep ? 'bg-primary text-primary-foreground' :
                  index === currentStep ? 'bg-primary/20 text-primary border-2 border-primary' :
                  'bg-muted text-muted-foreground'
                }`}>
                  {index < currentStep ? <CheckCircle className="h-4 w-4" /> : index + 1}
                </div>
                <span className="text-sm font-medium hidden sm:inline">{step.title}</span>
              </div>
            ))}
          </div>
          <Progress value={(currentStep / (STEPS.length - 1)) * 100} className="h-1" />
        </div>

        <div className="flex-1 overflow-y-auto px-1 pb-4">
          {/* Step 1: Customer */}
          {currentStep === 0 && (
            <div className="space-y-4 py-4">
              <div className="flex gap-2 mb-4">
                <Button 
                  variant={!isNewCustomer ? 'default' : 'outline'} 
                  size="sm"
                  onClick={() => setIsNewCustomer(false)}
                >
                  Mavjud mijoz
                </Button>
                <Button 
                  variant={isNewCustomer ? 'default' : 'outline'} 
                  size="sm"
                  onClick={() => setIsNewCustomer(true)}
                >
                  Yangi mijoz
                </Button>
              </div>

              {!isNewCustomer ? (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Mijozni tanlang</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Ism yoki telefon..."
                        value={customerSearch}
                        onChange={(e) => setCustomerSearch(e.target.value)}
                        className="pl-10"
                      />
                    </div>

                    {selectedCustomer ? (
                      <div className="p-4 border rounded-lg bg-primary/5 border-primary/30">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-semibold">{selectedCustomer.full_name}</p>
                            <p className="text-sm text-muted-foreground">{selectedCustomer.phone}</p>
                            {selectedCustomer.credit_limit && (
                              <p className="text-xs text-muted-foreground mt-1">
                                Limit: {formatPrice(Number(selectedCustomer.credit_limit))}
                              </p>
                            )}
                          </div>
                          <Button variant="ghost" size="sm" onClick={() => setSelectedCustomer(null)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <ScrollArea className="h-[250px]">
                        <div className="space-y-1">
                          {customers?.map((customer) => (
                            <div
                              key={customer.id}
                              className="p-3 rounded-lg hover:bg-muted cursor-pointer transition-colors border"
                              onClick={() => setSelectedCustomer(customer)}
                            >
                              <p className="font-medium">{customer.full_name}</p>
                              <p className="text-sm text-muted-foreground">{customer.phone}</p>
                              {customer.credit_limit && (
                                <Badge variant="outline" className="mt-1">
                                  Limit: {formatPrice(Number(customer.credit_limit))}
                                </Badge>
                              )}
                            </div>
                          ))}
                          {customers?.length === 0 && (
                            <div className="text-center py-8 text-muted-foreground">
                              Mijoz topilmadi
                            </div>
                          )}
                        </div>
                      </ScrollArea>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Yangi mijoz ma'lumotlari</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>To'liq ism *</Label>
                        <Input
                          value={newCustomerData.full_name}
                          onChange={(e) => setNewCustomerData({ ...newCustomerData, full_name: e.target.value })}
                          placeholder="Ism Familiya"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Telefon *</Label>
                        <Input
                          value={newCustomerData.phone}
                          onChange={(e) => setNewCustomerData({ ...newCustomerData, phone: e.target.value })}
                          placeholder="+998..."
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Pasport seriyasi</Label>
                        <Input
                          value={newCustomerData.passport_series}
                          onChange={(e) => setNewCustomerData({ ...newCustomerData, passport_series: e.target.value.toUpperCase() })}
                          placeholder="AA"
                          maxLength={2}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Pasport raqami</Label>
                        <Input
                          value={newCustomerData.passport_number}
                          onChange={(e) => setNewCustomerData({ ...newCustomerData, passport_number: e.target.value })}
                          placeholder="1234567"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Shahar</Label>
                        <Input
                          value={newCustomerData.city}
                          onChange={(e) => setNewCustomerData({ ...newCustomerData, city: e.target.value })}
                          placeholder="Toshkent"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Tug'ilgan sana</Label>
                        <Input
                          type="date"
                          value={newCustomerData.date_of_birth}
                          onChange={(e) => setNewCustomerData({ ...newCustomerData, date_of_birth: e.target.value })}
                        />
                      </div>
                      <div className="col-span-2 space-y-2">
                        <Label>Manzil</Label>
                        <Input
                          value={newCustomerData.address}
                          onChange={(e) => setNewCustomerData({ ...newCustomerData, address: e.target.value })}
                          placeholder="Tuman, ko'cha, uy"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Kredit limiti (so'm)</Label>
                        <Input
                          type="number"
                          value={newCustomerData.credit_limit}
                          onChange={(e) => setNewCustomerData({ ...newCustomerData, credit_limit: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Risk darajasi</Label>
                        <Select 
                          value={newCustomerData.risk_level} 
                          onValueChange={(v) => setNewCustomerData({ ...newCustomerData, risk_level: v })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">Past</SelectItem>
                            <SelectItem value="medium">O'rta</SelectItem>
                            <SelectItem value="high">Yuqori</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Step 2: Products */}
          {currentStep === 1 && (
            <div className="space-y-4 py-4">
              {/* Selected Items - Show at top for visibility */}
              {orderItems.length > 0 && (
                <Card className="border-primary/30">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-primary" />
                      Tanlangan mahsulotlar ({orderItems.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 max-h-[200px] overflow-y-auto">
                      {orderItems.map((item) => (
                        <div key={item.product.id} className="flex items-center justify-between p-3 border rounded-lg bg-primary/5">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{item.product.name_uz}</p>
                            <p className="text-sm text-muted-foreground">{item.product.sku}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => updateQuantity(item.product.id, -1)}
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                              <span className="w-10 text-center font-semibold">{item.quantity}</span>
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => updateQuantity(item.product.id, 1)}
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                            </div>
                            <span className="w-28 text-right font-semibold">
                              {formatPrice(item.product.selling_price * item.quantity)}
                            </span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive"
                              onClick={() => removeItem(item.product.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <Separator className="my-4" />
                    <div className="flex justify-between items-center text-lg font-bold">
                      <span>Jami:</span>
                      <span className="text-primary">{formatPrice(totalAmount)}</span>
                    </div>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    Mahsulotlarni tanlang
                  </CardTitle>
                  <CardDescription>
                    Kamida bitta mahsulot tanlanishi shart
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Nomi yoki SKU bo'yicha qidirish..."
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      className="pl-10"
                    />
                  </div>

                  {/* Product list with proper scrolling - max 450px height */}
                  <div className="border rounded-lg max-h-[450px] overflow-y-auto">
                    <div className="p-2 space-y-1">
                      {products?.map((product) => {
                        const isSelected = orderItems.some(item => item.product.id === product.id);
                        const selectedItem = orderItems.find(item => item.product.id === product.id);
                        return (
                          <div
                            key={product.id}
                            className={`p-3 rounded-lg cursor-pointer transition-colors flex items-center justify-between ${
                              isSelected ? 'bg-primary/10 border border-primary/30' : 'hover:bg-muted border border-transparent'
                            }`}
                            onClick={() => addProduct(product)}
                          >
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{product.name_uz}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-xs text-muted-foreground font-mono">{product.sku}</span>
                                <Badge variant="outline" className="text-xs">
                                  Zaxira: {product.quantity} ta
                                </Badge>
                              </div>
                            </div>
                            <div className="text-right flex items-center gap-2">
                              <span className="font-semibold text-primary">
                                {formatPrice(product.selling_price)}
                              </span>
                              {isSelected && (
                                <Badge className="bg-green-600">
                                  {selectedItem?.quantity} ta
                                </Badge>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      {products?.length === 0 && (
                        <div className="text-center py-8 text-muted-foreground">
                          Mahsulot topilmadi
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {orderItems.length === 0 && (
                <div className="flex items-center gap-2 p-4 bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 rounded-lg">
                  <AlertCircle className="h-5 w-5" />
                  <span>Davom etish uchun kamida bitta mahsulot tanlang</span>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Terms */}
          {currentStep === 2 && (
            <div className="space-y-4 py-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">To'lov shartlari</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Boshlang'ich to'lov (%)</Label>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={initialPaymentPercent}
                        onChange={(e) => setInitialPaymentPercent(Number(e.target.value))}
                      />
                      <p className="text-sm text-muted-foreground">
                        = {formatPrice(initialPayment)}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label>Muddat (kun)</Label>
                      <Input
                        type="number"
                        min={1}
                        max={365}
                        value={durationDays}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (val >= 1 && val <= 365) {
                            setDurationDays(val);
                          } else if (val < 1) {
                            setDurationDays(1);
                          } else if (val > 365) {
                            setDurationDays(365);
                          }
                        }}
                        placeholder="Kunlar soni"
                      />
                      {durationDays > 365 && (
                        <p className="text-sm text-destructive">Maksimum 365 kun</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Izoh (ixtiyoriy)</Label>
                    <Textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Qo'shimcha ma'lumotlar..."
                      rows={3}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Auto-calculated dates and summary */}
              <Card className="border-primary/30 bg-primary/5">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Shartnoma tafsilotlari</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {/* Auto-calculated dates - READ ONLY */}
                    <div className="grid grid-cols-2 gap-4 pb-3 border-b">
                      <div>
                        <p className="text-sm text-muted-foreground">Boshlanish sanasi</p>
                        <p className="font-semibold flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          {new Date().toLocaleDateString('uz-UZ')}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Tugash sanasi</p>
                        <p className="font-semibold flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          {(() => {
                            const endDate = new Date();
                            endDate.setDate(endDate.getDate() + durationDays);
                            return endDate.toLocaleDateString('uz-UZ');
                          })()}
                        </p>
                      </div>
                    </div>

                    {/* Financial summary */}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Jami summa:</span>
                      <span className="font-semibold">{formatPrice(totalAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Boshlang'ich to'lov ({initialPaymentPercent}%):</span>
                      <span className="font-semibold text-green-600">{formatPrice(initialPayment)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Qolgan summa:</span>
                      <span className="font-semibold text-red-600">{formatPrice(remainingAmount)}</span>
                    </div>
                    <div className="flex justify-between text-lg">
                      <span className="font-medium">Kunlik to'lov:</span>
                      <span className="font-bold text-primary">{formatPrice(dailyPayment)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Step 4: Confirmation */}
          {currentStep === 3 && (
            <div className="space-y-4 py-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Mijoz
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold">
                        {isNewCustomer ? newCustomerData.full_name : selectedCustomer?.full_name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {isNewCustomer ? newCustomerData.phone : selectedCustomer?.phone}
                      </p>
                    </div>
                    {isNewCustomer && <Badge variant="secondary">Yangi mijoz</Badge>}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    Mahsulotlar ({orderItems.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {orderItems.map((item) => (
                      <div key={item.product.id} className="flex justify-between items-center py-2 border-b last:border-0">
                        <div>
                          <p className="font-medium">{item.product.name_uz}</p>
                          <p className="text-sm text-muted-foreground">{item.quantity} x {formatPrice(item.product.selling_price)}</p>
                        </div>
                        <span className="font-semibold">{formatPrice(item.product.selling_price * item.quantity)}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-primary/30 bg-primary/5">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <CreditCard className="h-4 w-4" />
                    Shartnoma shartlari
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Jami summa</p>
                      <p className="font-bold text-lg">{formatPrice(totalAmount)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Boshlang'ich to'lov</p>
                      <p className="font-bold text-lg text-green-600">{formatPrice(initialPayment)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Qolgan qarz</p>
                      <p className="font-bold text-lg text-red-600">{formatPrice(remainingAmount)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Kunlik to'lov ({durationDays} kun)</p>
                      <p className="font-bold text-lg text-primary">{formatPrice(dailyPayment)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="flex items-center gap-2 p-4 bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-300 rounded-lg">
                <CheckCircle className="h-5 w-5" />
                <span>Barcha ma'lumotlar to'g'riligini tekshiring va shartnomani yarating</span>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex-shrink-0 gap-2 border-t pt-4 bg-background">
          {currentStep > 0 && (
            <Button variant="outline" onClick={handleBack}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Orqaga
            </Button>
          )}
          
          {currentStep < STEPS.length - 1 ? (
            <Button onClick={handleNext} disabled={!canProceed()}>
              Davom etish
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          ) : (
            <Button 
              onClick={() => createContractMutation.mutate()} 
              disabled={createContractMutation.isPending}
            >
              {createContractMutation.isPending ? 'Yaratilmoqda...' : 'Shartnoma yaratish'}
              <CheckCircle className="h-4 w-4 ml-2" />
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default NasiyaContractModal;

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Loader2, Package, ArrowLeft, Truck, MapPin, CreditCard, Banknote, Calendar } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCart } from '@/contexts/CartContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatPrice } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { z } from 'zod';

const checkoutSchema = z.object({
  customer_name: z.string().min(3, 'Ism kamida 3 ta harf bo\'lishi kerak'),
  phone: z.string().min(9, 'Telefon raqami noto\'g\'ri'),
  email: z.string().email('Email noto\'g\'ri').optional().or(z.literal('')),
  city: z.string().optional(),
  address: z.string().optional(),
  delivery_type: z.enum(['pickup', 'courier']),
  comment: z.string().optional(),
  payment_method: z.enum(['cash', 'nasiya']),
  // Nasiya fields
  initial_payment: z.number().optional(),
  duration_months: z.number().min(1).max(24).optional(),
  passport_series: z.string().optional(),
  passport_number: z.string().optional(),
});

type CheckoutFormData = z.infer<typeof checkoutSchema>;

const Checkout: React.FC = () => {
  const { items, totalItems, totalPrice, clearCart } = useCart();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState<CheckoutFormData>({
    customer_name: '',
    phone: '',
    email: '',
    city: '',
    address: '',
    delivery_type: 'pickup',
    comment: '',
    payment_method: 'cash',
    initial_payment: 0,
    duration_months: 3,
    passport_series: '',
    passport_number: '',
  });

  const texts = {
    title: { uz: 'Buyurtma berish', ru: 'Оформление заказа', en: 'Checkout' },
    emptyTitle: { uz: "Savat bo'sh", ru: 'Корзина пуста', en: 'Cart is empty' },
    emptyDesc: {
      uz: "Buyurtma berish uchun avval savatga mahsulot qo'shing.",
      ru: 'Чтобы оформить заказ, добавьте товары в корзину.',
      en: 'Add items to your cart before checkout.',
    },
    goToProducts: { uz: "Mahsulotlarga o'tish", ru: 'Перейти к товарам', en: 'Go to Products' },
    backToCart: { uz: 'Savatga qaytish', ru: 'Вернуться в корзину', en: 'Back to Cart' },
    customerInfo: { uz: 'Mijoz ma\'lumotlari', ru: 'Данные клиента', en: 'Customer Information' },
    deliveryInfo: { uz: 'Yetkazib berish', ru: 'Доставка', en: 'Delivery' },
    paymentMethod: { uz: 'To\'lov usuli', ru: 'Способ оплаты', en: 'Payment Method' },
    nasiyaDetails: { uz: 'Nasiya shartlari', ru: 'Условия рассрочки', en: 'Installment Terms' },
    orderComment: { uz: 'Izoh', ru: 'Комментарий', en: 'Comment' },
    orderSummary: { uz: 'Buyurtma xulosasi', ru: 'Итого заказа', en: 'Order Summary' },
    name: { uz: 'Ism', ru: 'Имя', en: 'Full Name' },
    phone: { uz: 'Telefon', ru: 'Телефон', en: 'Phone' },
    email: { uz: 'Email (ixtiyoriy)', ru: 'Email (необязательно)', en: 'Email (optional)' },
    city: { uz: 'Shahar', ru: 'Город', en: 'City' },
    address: { uz: 'Manzil', ru: 'Адрес', en: 'Address' },
    pickup: { uz: 'O\'zim olib ketaman', ru: 'Самовывоз', en: 'Pickup' },
    courier: { uz: 'Kuryerga', ru: 'Курьером', en: 'Courier Delivery' },
    cash: { uz: 'Naqd pul', ru: 'Наличные', en: 'Cash' },
    nasiya: { uz: 'Nasiya (bo\'lib to\'lash)', ru: 'Рассрочка', en: 'Installment' },
    initialPayment: { uz: 'Boshlang\'ich to\'lov', ru: 'Первоначальный взнос', en: 'Initial Payment' },
    durationMonths: { uz: 'Muddat (oy)', ru: 'Срок (месяцев)', en: 'Duration (months)' },
    passportSeries: { uz: 'Pasport seriyasi', ru: 'Серия паспорта', en: 'Passport Series' },
    passportNumber: { uz: 'Pasport raqami', ru: 'Номер паспорта', en: 'Passport Number' },
    monthlyPayment: { uz: 'Oylik to\'lov', ru: 'Ежемесячный платёж', en: 'Monthly Payment' },
    remainingAmount: { uz: 'Qoldiq summa', ru: 'Остаток', en: 'Remaining Amount' },
    commentPlaceholder: { uz: 'Qo\'shimcha izoh...', ru: 'Дополнительный комментарий...', en: 'Additional notes...' },
    items: { uz: 'ta mahsulot', ru: 'товаров', en: 'items' },
    subtotal: { uz: 'Jami', ru: 'Подитог', en: 'Subtotal' },
    total: { uz: 'Umumiy summa', ru: 'Итого', en: 'Total' },
    placeOrder: { uz: 'Buyurtma berish', ru: 'Оформить заказ', en: 'Place Order' },
    processing: { uz: 'Jarayonda...', ru: 'Обработка...', en: 'Processing...' },
    successMessage: { uz: 'Buyurtma muvaffaqiyatli yaratildi!', ru: 'Заказ успешно создан!', en: 'Order placed successfully!' },
    nasiyaSuccessMessage: { uz: 'Buyurtma va nasiya shartnomasi yaratildi!', ru: 'Заказ и договор рассрочки созданы!', en: 'Order and installment contract created!' },
    errorMessage: { uz: 'Xatolik yuz berdi', ru: 'Произошла ошибка', en: 'An error occurred' },
  };

  // Calculate nasiya values
  const initialPayment = form.initial_payment || 0;
  const remainingAmount = Math.max(0, totalPrice - initialPayment);
  const durationMonths = form.duration_months || 3;
  const monthlyPayment = durationMonths > 0 ? Math.ceil(remainingAmount / durationMonths) : 0;

  const isEmpty = items.length === 0;

  const handleChange = (field: keyof CheckoutFormData, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    // Validate
    const result = checkoutSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        const field = err.path[0] as string;
        fieldErrors[field] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    // Validate courier delivery requires address
    if (form.delivery_type === 'courier' && !form.address?.trim()) {
      setErrors({ address: 'Kuryer uchun manzil majburiy' });
      return;
    }

    // Validate nasiya fields
    if (form.payment_method === 'nasiya') {
      if (!form.passport_series?.trim()) {
        setErrors({ passport_series: 'Pasport seriyasi majburiy' });
        return;
      }
      if (!form.passport_number?.trim()) {
        setErrors({ passport_number: 'Pasport raqami majburiy' });
        return;
      }
      if ((form.initial_payment || 0) > totalPrice) {
        setErrors({ initial_payment: 'Boshlang\'ich to\'lov jami summadan oshmasligi kerak' });
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const payload = {
        customer_name: form.customer_name,
        phone: form.phone,
        email: form.email || undefined,
        city: form.city || undefined,
        address: form.address || undefined,
        delivery_type: form.delivery_type,
        comment: form.comment || undefined,
        payment_method: form.payment_method,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        // Nasiya specific fields
        ...(form.payment_method === 'nasiya' && {
          nasiya: {
            initial_payment: form.initial_payment || 0,
            duration_months: form.duration_months || 3,
            passport_series: form.passport_series,
            passport_number: form.passport_number,
          },
        }),
      };

      const { data, error } = await supabase.functions.invoke('create-order', {
        body: payload,
      });

      if (error) {
        console.error('Order error:', error);
        toast.error(texts.errorMessage[language]);
        return;
      }

      if (data?.error) {
        toast.error(data.error);
        return;
      }

      // Success
      const successMsg = form.payment_method === 'nasiya' 
        ? texts.nasiyaSuccessMessage[language] 
        : texts.successMessage[language];
      toast.success(successMsg);
      clearCart();
      navigate('/thank-you', { 
        state: { 
          orderId: data.orderId,
          contractId: data.contractId,
          isNasiya: form.payment_method === 'nasiya',
        } 
      });
    } catch (err) {
      console.error('Unexpected error:', err);
      toast.error(texts.errorMessage[language]);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isEmpty) {
    return (
      <Layout>
        <Helmet>
          <title>{texts.title[language]} | AutoParts</title>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>

        <div className="container py-16">
          <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-8 text-center">
            <div className="mb-6 flex h-20 w-20 mx-auto items-center justify-center rounded-full bg-muted">
              <Package className="h-10 w-10 text-muted-foreground" />
            </div>
            <h1 className="mb-2 font-display text-2xl font-bold">{texts.emptyTitle[language]}</h1>
            <p className="mb-6 text-muted-foreground">{texts.emptyDesc[language]}</p>
            <Button asChild className="w-full">
              <Link to="/products">{texts.goToProducts[language]}</Link>
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <Helmet>
        <title>{texts.title[language]} | AutoParts</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      {/* Header */}
      <section className="border-b border-border bg-gradient-dark py-8">
        <div className="container">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" asChild>
              <Link to="/cart">
                <ArrowLeft className="h-5 w-5" />
              </Link>
            </Button>
            <h1 className="font-display text-3xl font-bold">{texts.title[language]}</h1>
          </div>
        </div>
      </section>

      <section className="py-8 lg:py-12">
        <div className="container">
          <form onSubmit={handleSubmit}>
            <div className="grid gap-8 lg:grid-cols-3">
              {/* Left: Form */}
              <div className="lg:col-span-2 space-y-6">
                {/* Customer Info */}
                <div className="rounded-xl border border-border bg-card p-6">
                  <h2 className="font-display text-lg font-bold mb-4">{texts.customerInfo[language]}</h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="customer_name">{texts.name[language]} *</Label>
                      <Input
                        id="customer_name"
                        value={form.customer_name}
                        onChange={(e) => handleChange('customer_name', e.target.value)}
                        placeholder={texts.name[language]}
                      />
                      {errors.customer_name && <p className="text-sm text-destructive">{errors.customer_name}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">{texts.phone[language]} *</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={form.phone}
                        onChange={(e) => handleChange('phone', e.target.value)}
                        placeholder="+998 90 123 45 67"
                      />
                      {errors.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="email">{texts.email[language]}</Label>
                      <Input
                        id="email"
                        type="email"
                        value={form.email}
                        onChange={(e) => handleChange('email', e.target.value)}
                        placeholder="email@example.com"
                      />
                      {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
                    </div>
                  </div>
                </div>

                {/* Delivery */}
                <div className="rounded-xl border border-border bg-card p-6">
                  <h2 className="font-display text-lg font-bold mb-4">{texts.deliveryInfo[language]}</h2>
                  <RadioGroup
                    value={form.delivery_type}
                    onValueChange={(val) => handleChange('delivery_type', val as 'pickup' | 'courier')}
                    className="space-y-3"
                  >
                    <div className="flex items-center space-x-3 rounded-lg border border-border p-4 cursor-pointer hover:bg-muted/50">
                      <RadioGroupItem value="pickup" id="pickup" />
                      <Label htmlFor="pickup" className="flex items-center gap-2 cursor-pointer flex-1">
                        <MapPin className="h-5 w-5 text-primary" />
                        {texts.pickup[language]}
                      </Label>
                    </div>
                    <div className="flex items-center space-x-3 rounded-lg border border-border p-4 cursor-pointer hover:bg-muted/50">
                      <RadioGroupItem value="courier" id="courier" />
                      <Label htmlFor="courier" className="flex items-center gap-2 cursor-pointer flex-1">
                        <Truck className="h-5 w-5 text-primary" />
                        {texts.courier[language]}
                      </Label>
                    </div>
                  </RadioGroup>

                  {form.delivery_type === 'courier' && (
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="city">{texts.city[language]}</Label>
                        <Input
                          id="city"
                          value={form.city}
                          onChange={(e) => handleChange('city', e.target.value)}
                          placeholder={texts.city[language]}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="address">{texts.address[language]} *</Label>
                        <Input
                          id="address"
                          value={form.address}
                          onChange={(e) => handleChange('address', e.target.value)}
                          placeholder={texts.address[language]}
                        />
                        {errors.address && <p className="text-sm text-destructive">{errors.address}</p>}
                      </div>
                    </div>
                  )}
                </div>

                {/* Payment Method */}
                <div className="rounded-xl border border-border bg-card p-6">
                  <h2 className="font-display text-lg font-bold mb-4">{texts.paymentMethod[language]}</h2>
                  <RadioGroup
                    value={form.payment_method}
                    onValueChange={(val) => handleChange('payment_method', val as 'cash' | 'nasiya')}
                    className="space-y-3"
                  >
                    <div className="flex items-center space-x-3 rounded-lg border border-border p-4 cursor-pointer hover:bg-muted/50">
                      <RadioGroupItem value="cash" id="cash" />
                      <Label htmlFor="cash" className="flex items-center gap-2 cursor-pointer flex-1">
                        <Banknote className="h-5 w-5 text-primary" />
                        {texts.cash[language]}
                      </Label>
                    </div>
                    <div className="flex items-center space-x-3 rounded-lg border border-border p-4 cursor-pointer hover:bg-muted/50">
                      <RadioGroupItem value="nasiya" id="nasiya" />
                      <Label htmlFor="nasiya" className="flex items-center gap-2 cursor-pointer flex-1">
                        <Calendar className="h-5 w-5 text-primary" />
                        {texts.nasiya[language]}
                      </Label>
                    </div>
                  </RadioGroup>

                  {/* Nasiya Details */}
                  {form.payment_method === 'nasiya' && (
                    <div className="mt-6 space-y-4 pt-4 border-t border-border">
                      <h3 className="font-medium text-muted-foreground">{texts.nasiyaDetails[language]}</h3>
                      
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="passport_series">{texts.passportSeries[language]} *</Label>
                          <Input
                            id="passport_series"
                            value={form.passport_series || ''}
                            onChange={(e) => handleChange('passport_series', e.target.value.toUpperCase())}
                            placeholder="AA"
                            maxLength={2}
                          />
                          {errors.passport_series && <p className="text-sm text-destructive">{errors.passport_series}</p>}
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="passport_number">{texts.passportNumber[language]} *</Label>
                          <Input
                            id="passport_number"
                            value={form.passport_number || ''}
                            onChange={(e) => handleChange('passport_number', e.target.value.replace(/\D/g, ''))}
                            placeholder="1234567"
                            maxLength={7}
                          />
                          {errors.passport_number && <p className="text-sm text-destructive">{errors.passport_number}</p>}
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="initial_payment">{texts.initialPayment[language]}</Label>
                          <Input
                            id="initial_payment"
                            type="number"
                            min={0}
                            max={totalPrice}
                            value={form.initial_payment || 0}
                            onChange={(e) => setForm(prev => ({ ...prev, initial_payment: Number(e.target.value) || 0 }))}
                            placeholder="0"
                          />
                          {errors.initial_payment && <p className="text-sm text-destructive">{errors.initial_payment}</p>}
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="duration_months">{texts.durationMonths[language]}</Label>
                          <Select 
                            value={String(form.duration_months || 3)}
                            onValueChange={(val) => setForm(prev => ({ ...prev, duration_months: Number(val) }))}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {[3, 6, 9, 12, 18, 24].map(months => (
                                <SelectItem key={months} value={String(months)}>
                                  {months} {language === 'uz' ? 'oy' : language === 'ru' ? 'мес.' : 'months'}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {/* Nasiya Summary */}
                      <div className="mt-4 p-4 rounded-lg bg-muted/50 space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">{texts.initialPayment[language]}:</span>
                          <span className="font-medium">{formatPrice(initialPayment, language)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">{texts.remainingAmount[language]}:</span>
                          <span className="font-medium">{formatPrice(remainingAmount, language)}</span>
                        </div>
                        <Separator className="my-2" />
                        <div className="flex justify-between">
                          <span className="font-medium">{texts.monthlyPayment[language]}:</span>
                          <span className="font-bold text-primary">{formatPrice(monthlyPayment, language)}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Comment */}
                <div className="rounded-xl border border-border bg-card p-6">
                  <h2 className="font-display text-lg font-bold mb-4">{texts.orderComment[language]}</h2>
                  <Textarea
                    value={form.comment}
                    onChange={(e) => handleChange('comment', e.target.value)}
                    placeholder={texts.commentPlaceholder[language]}
                    rows={3}
                  />
                </div>
              </div>

              {/* Right: Summary */}
              <div className="lg:col-span-1">
                <div className="sticky top-24 rounded-xl border border-border bg-card p-6 space-y-4">
                  <h2 className="font-display text-xl font-bold">{texts.orderSummary[language]}</h2>

                  <Separator />

                  {/* Products list */}
                  <div className="space-y-3 max-h-60 overflow-y-auto">
                    {items.map((item) => {
                      const itemName = language === 'uz' ? item.name_uz : language === 'ru' ? item.name_ru : item.name_en;
                      return (
                        <div key={item.id} className="flex justify-between text-sm">
                          <span className="text-muted-foreground line-clamp-1 flex-1">
                            {itemName} × {item.quantity}
                          </span>
                          <span className="font-medium ml-2">{formatPrice(item.price * item.quantity, language)}</span>
                        </div>
                      );
                    })}
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        {texts.subtotal[language]} ({totalItems} {texts.items[language]})
                      </span>
                      <span className="font-medium">{formatPrice(totalPrice, language)}</span>
                    </div>
                  </div>

                  <Separator />

                  <div className="flex justify-between text-lg font-bold">
                    <span>{texts.total[language]}</span>
                    <span className="text-primary">{formatPrice(totalPrice, language)}</span>
                  </div>

                  <Button type="submit" size="lg" className="w-full gap-2 bg-gradient-primary" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {texts.processing[language]}
                      </>
                    ) : (
                      texts.placeOrder[language]
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </section>
    </Layout>
  );
};

export default Checkout;

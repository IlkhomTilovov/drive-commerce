import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { User, CreditCard, Phone, Briefcase } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

const customerFormSchema = z.object({
  // Identity section
  full_name: z.string().min(3, 'Ism kamida 3 ta belgidan iborat bo\'lishi kerak').max(100),
  phone: z.string()
    .min(9, 'Telefon raqami noto\'g\'ri')
    .max(20)
    .regex(/^\+?[0-9]+$/, 'Faqat raqamlar kiritilsin'),
  date_of_birth: z.string().optional(),
  passport_series: z.string().max(2).optional(),
  passport_number: z.string().max(10).optional(),
  passport_issue_date: z.string().optional(),
  passport_issuing_authority: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  address: z.string().max(300).optional(),

  // Financial section
  credit_limit: z.string().optional(),
  max_credit_duration_months: z.string().optional(),
  initial_payment_percentage: z.string().optional(),
  risk_level: z.enum(['low', 'medium', 'high']).default('medium'),

  // Account control
  status: z.enum(['pending', 'active', 'blocked']).default('pending'),
  sms_verified: z.boolean().default(false),

  // Contact section
  secondary_phone: z.string().max(20).optional(),

  // Employment section
  workplace: z.string().max(200).optional(),
  position: z.string().max(100).optional(),
  monthly_income: z.string().optional(),
  housing_type: z.string().max(50).optional(),

  // Guarantor section
  guarantor_full_name: z.string().max(100).optional(),
  guarantor_phone: z.string().max(20).optional(),
  guarantor_address: z.string().max(300).optional(),

  notes: z.string().max(500).optional(),
});

export type CustomerFormValues = z.infer<typeof customerFormSchema>;

interface CustomerFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: CustomerFormValues) => void;
  isLoading?: boolean;
  defaultValues?: Partial<CustomerFormValues>;
  mode?: 'create' | 'edit';
}

const CustomerFormModal: React.FC<CustomerFormModalProps> = ({
  open,
  onOpenChange,
  onSubmit,
  isLoading = false,
  defaultValues,
  mode = 'create',
}) => {
  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: {
      full_name: '',
      phone: '',
      date_of_birth: '',
      passport_series: '',
      passport_number: '',
      passport_issue_date: '',
      passport_issuing_authority: '',
      city: '',
      address: '',
      credit_limit: '10000000',
      max_credit_duration_months: '12',
      initial_payment_percentage: '20',
      risk_level: 'medium',
      status: 'pending',
      sms_verified: false,
      secondary_phone: '',
      workplace: '',
      position: '',
      monthly_income: '',
      housing_type: '',
      guarantor_full_name: '',
      guarantor_phone: '',
      guarantor_address: '',
      notes: '',
      ...defaultValues,
    },
  });

  React.useEffect(() => {
    if (open && defaultValues) {
      form.reset({
        ...form.getValues(),
        ...defaultValues,
      });
    }
  }, [open, defaultValues]);

  const handleSubmit = (values: CustomerFormValues) => {
    onSubmit(values);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>
            {mode === 'create' ? 'Yangi kredit mijozi qo\'shish' : 'Mijoz ma\'lumotlarini tahrirlash'}
          </DialogTitle>
          <DialogDescription>
            Nasiya shartnomasi uchun to'liq ma'lumotlarni kiriting
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)}>
            <ScrollArea className="h-[60vh] pr-4">
              <Tabs defaultValue="identity" className="w-full">
                <TabsList className="grid w-full grid-cols-4 mb-4">
                  <TabsTrigger value="identity" className="text-xs sm:text-sm">
                    <User className="h-4 w-4 mr-1" />
                    <span className="hidden sm:inline">Shaxsiy</span>
                  </TabsTrigger>
                  <TabsTrigger value="finance" className="text-xs sm:text-sm">
                    <CreditCard className="h-4 w-4 mr-1" />
                    <span className="hidden sm:inline">Moliya</span>
                  </TabsTrigger>
                  <TabsTrigger value="contact" className="text-xs sm:text-sm">
                    <Phone className="h-4 w-4 mr-1" />
                    <span className="hidden sm:inline">Kontakt</span>
                  </TabsTrigger>
                  <TabsTrigger value="work" className="text-xs sm:text-sm">
                    <Briefcase className="h-4 w-4 mr-1" />
                    <span className="hidden sm:inline">Ish / Kafil</span>
                  </TabsTrigger>
                </TabsList>

                {/* Identity Tab */}
                <TabsContent value="identity" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="full_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>To'liq ism *</FormLabel>
                          <FormControl>
                            <Input placeholder="Ism Familiya Otasining ismi" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Telefon raqami *</FormLabel>
                          <FormControl>
                            <Input placeholder="+998901234567" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="date_of_birth"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tug'ilgan sana</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <FormField
                        control={form.control}
                        name="passport_series"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Pasport seriyasi</FormLabel>
                            <FormControl>
                              <Input placeholder="AA" maxLength={2} {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="passport_number"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Pasport raqami</FormLabel>
                            <FormControl>
                              <Input placeholder="1234567" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="passport_issue_date"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Pasport berilgan sana</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="passport_issuing_authority"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Pasport bergan organ</FormLabel>
                          <FormControl>
                            <Input placeholder="IIV Toshkent shahar" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="city"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Shahar</FormLabel>
                          <FormControl>
                            <Input placeholder="Toshkent" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem className="md:col-span-2">
                          <FormLabel>To'liq manzil</FormLabel>
                          <FormControl>
                            <Input placeholder="Tuman, ko'cha, uy, xonadon" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </TabsContent>

                {/* Finance Tab */}
                <TabsContent value="finance" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="credit_limit"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Kredit limiti (UZS)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="10000000" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="max_credit_duration_months"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Maksimal muddat (oy)</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="12" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="initial_payment_percentage"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Boshlang'ich to'lov (%)</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="20" min="0" max="100" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="risk_level"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Risk darajasi</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Tanlang" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="low">Past</SelectItem>
                              <SelectItem value="medium">O'rta</SelectItem>
                              <SelectItem value="high">Yuqori</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Hisob holati</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Tanlang" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="pending">Kutilmoqda</SelectItem>
                              <SelectItem value="active">Faol</SelectItem>
                              <SelectItem value="blocked">Bloklangan</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="monthly_income"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Oylik daromad (UZS)</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="5000000" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </TabsContent>

                {/* Contact Tab */}
                <TabsContent value="contact" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="secondary_phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Qo'shimcha telefon</FormLabel>
                          <FormControl>
                            <Input placeholder="+998901234567" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="housing_type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Uy-joy turi</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value || ''}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Tanlang" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="own">Shaxsiy</SelectItem>
                              <SelectItem value="rent">Ijara</SelectItem>
                              <SelectItem value="family">Oilaviy</SelectItem>
                              <SelectItem value="other">Boshqa</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem className="md:col-span-2">
                          <FormLabel>Qo'shimcha izoh</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Mijoz haqida qo'shimcha ma'lumot..."
                              className="min-h-[100px]"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </TabsContent>

                {/* Work & Guarantor Tab */}
                <TabsContent value="work" className="space-y-6">
                  <div>
                    <h4 className="font-medium mb-3 text-sm text-muted-foreground">ISH JOYI MA'LUMOTLARI</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="workplace"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Ish joyi</FormLabel>
                            <FormControl>
                              <Input placeholder="Kompaniya nomi" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="position"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Lavozimi</FormLabel>
                            <FormControl>
                              <Input placeholder="Direktor, menejer..." {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium mb-3 text-sm text-muted-foreground">KAFIL MA'LUMOTLARI</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="guarantor_full_name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Kafil ismi</FormLabel>
                            <FormControl>
                              <Input placeholder="Ism Familiya" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="guarantor_phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Kafil telefoni</FormLabel>
                            <FormControl>
                              <Input placeholder="+998901234567" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="guarantor_address"
                        render={({ field }) => (
                          <FormItem className="md:col-span-2">
                            <FormLabel>Kafil manzili</FormLabel>
                            <FormControl>
                              <Input placeholder="To'liq manzil" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </ScrollArea>

            <DialogFooter className="mt-4 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Bekor qilish
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Saqlanmoqda...' : mode === 'create' ? 'Qo\'shish' : 'Saqlash'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default CustomerFormModal;

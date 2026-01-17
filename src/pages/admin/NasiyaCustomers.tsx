import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Search, Plus, Eye, UserCheck, UserX, Phone, MapPin, CreditCard, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import CustomerFormModal, { CustomerFormValues } from '@/components/admin/CustomerFormModal';

interface Customer {
  id: string;
  full_name: string;
  phone: string;
  passport_number: string | null;
  passport_series: string | null;
  passport_issue_date: string | null;
  passport_issuing_authority: string | null;
  date_of_birth: string | null;
  address: string | null;
  city: string | null;
  total_debt: number;
  total_paid: number;
  remaining_debt: number;
  status: string;
  notes: string | null;
  created_at: string;
  credit_limit: number | null;
  max_credit_duration_months: number | null;
  initial_payment_percentage: number | null;
  risk_level: string | null;
  secondary_phone: string | null;
  workplace: string | null;
  position: string | null;
  monthly_income: number | null;
  housing_type: string | null;
  guarantor_full_name: string | null;
  guarantor_phone: string | null;
  guarantor_address: string | null;
  sms_verified: boolean;
}

const NasiyaCustomers = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);

  const { data: customers, isLoading } = useQuery({
    queryKey: ['nasiya-customers', search],
    queryFn: async () => {
      let query = supabase
        .from('customers')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (search) {
        query = query.or(`full_name.ilike.%${search}%,phone.ilike.%${search}%`);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data as Customer[];
    },
  });

  const { data: customerContracts } = useQuery({
    queryKey: ['customer-contracts', selectedCustomer?.id],
    queryFn: async () => {
      if (!selectedCustomer) return [];
      const { data, error } = await supabase
        .from('nasiya_contracts')
        .select('*')
        .eq('customer_id', selectedCustomer.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!selectedCustomer,
  });

  const createCustomerMutation = useMutation({
    mutationFn: async (customer: CustomerFormValues) => {
      // Check for duplicate phone
      const { data: existing } = await supabase
        .from('customers')
        .select('id')
        .eq('phone', customer.phone)
        .maybeSingle();

      if (existing) {
        throw new Error('Bu telefon raqami allaqachon ro\'yxatdan o\'tgan');
      }

      const { data, error } = await supabase
        .from('customers')
        .insert({
          full_name: customer.full_name,
          phone: customer.phone,
          date_of_birth: customer.date_of_birth || null,
          passport_series: customer.passport_series || null,
          passport_number: customer.passport_number || null,
          passport_issue_date: customer.passport_issue_date || null,
          passport_issuing_authority: customer.passport_issuing_authority || null,
          city: customer.city || null,
          address: customer.address || null,
          credit_limit: customer.credit_limit ? Number(customer.credit_limit) : 0,
          max_credit_duration_months: customer.max_credit_duration_months ? Number(customer.max_credit_duration_months) : 12,
          initial_payment_percentage: customer.initial_payment_percentage ? Number(customer.initial_payment_percentage) : 20,
          risk_level: customer.risk_level,
          status: customer.status,
          sms_verified: customer.sms_verified,
          secondary_phone: customer.secondary_phone || null,
          workplace: customer.workplace || null,
          position: customer.position || null,
          monthly_income: customer.monthly_income ? Number(customer.monthly_income) : null,
          housing_type: customer.housing_type || null,
          guarantor_full_name: customer.guarantor_full_name || null,
          guarantor_phone: customer.guarantor_phone || null,
          guarantor_address: customer.guarantor_address || null,
          notes: customer.notes || null,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nasiya-customers'] });
      toast.success('Mijoz muvaffaqiyatli qo\'shildi');
      setIsAddDialogOpen(false);
    },
    onError: (error: any) => {
      toast.error('Xatolik: ' + error.message);
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const newStatus = status === 'active' ? 'blocked' : 'active';
      const { error } = await supabase
        .from('customers')
        .update({ status: newStatus })
        .eq('id', id);
      if (error) throw error;
      return newStatus;
    },
    onSuccess: (newStatus) => {
      queryClient.invalidateQueries({ queryKey: ['nasiya-customers'] });
      toast.success(`Mijoz ${newStatus === 'active' ? 'faollashtirildi' : 'bloklandi'}`);
    },
    onError: (error: any) => {
      toast.error('Xatolik: ' + error.message);
    },
  });

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('uz-UZ').format(price) + ' so\'m';
  };

  const handleViewCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsDetailDialogOpen(true);
  };

  const getRiskBadgeVariant = (risk: string | null) => {
    switch (risk) {
      case 'low': return 'default';
      case 'medium': return 'secondary';
      case 'high': return 'destructive';
      default: return 'outline';
    }
  };

  const getRiskLabel = (risk: string | null) => {
    switch (risk) {
      case 'low': return 'Past';
      case 'medium': return 'O\'rta';
      case 'high': return 'Yuqori';
      default: return '-';
    }
  };

  const getHousingLabel = (type: string | null) => {
    switch (type) {
      case 'own': return 'Shaxsiy';
      case 'rent': return 'Ijara';
      case 'family': return 'Oilaviy';
      case 'other': return 'Boshqa';
      default: return '-';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Nasiya Mijozlari</h1>
          <p className="text-muted-foreground">Nasiya bo'yicha mijozlarni boshqarish</p>
        </div>
        <Button onClick={() => setIsAddDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Yangi mijoz
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Jami mijozlar</CardDescription>
            <CardTitle className="text-2xl">{customers?.length || 0}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Faol mijozlar</CardDescription>
            <CardTitle className="text-2xl text-green-600">
              {customers?.filter(c => c.status === 'active').length || 0}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Kutilayotgan</CardDescription>
            <CardTitle className="text-2xl text-amber-600">
              {customers?.filter(c => c.status === 'pending').length || 0}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Jami nasiya</CardDescription>
            <CardTitle className="text-2xl">
              {formatPrice(customers?.reduce((sum, c) => sum + Number(c.total_debt), 0) || 0)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Qolgan qarz</CardDescription>
            <CardTitle className="text-2xl text-red-600">
              {formatPrice(customers?.reduce((sum, c) => sum + Number(c.remaining_debt), 0) || 0)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Ism yoki telefon raqami bo'yicha qidirish..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mijoz</TableHead>
                <TableHead>Telefon</TableHead>
                <TableHead>Limit</TableHead>
                <TableHead>Risk</TableHead>
                <TableHead className="text-right">Qolgan qarz</TableHead>
                <TableHead>Holat</TableHead>
                <TableHead className="text-right">Amallar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    Yuklanmoqda...
                  </TableCell>
                </TableRow>
              ) : customers?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    Mijozlar topilmadi
                  </TableCell>
                </TableRow>
              ) : (
                customers?.map((customer) => (
                  <TableRow key={customer.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{customer.full_name}</p>
                        {customer.city && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {customer.city}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Phone className="h-3 w-3 text-muted-foreground" />
                        {customer.phone}
                      </div>
                    </TableCell>
                    <TableCell>
                      {customer.credit_limit ? formatPrice(Number(customer.credit_limit)) : '-'}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getRiskBadgeVariant(customer.risk_level)}>
                        {getRiskLabel(customer.risk_level)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium text-red-600">
                      {formatPrice(Number(customer.remaining_debt))}
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={
                          customer.status === 'active' ? 'default' : 
                          customer.status === 'pending' ? 'outline' :
                          customer.status === 'rejected' ? 'secondary' : 'destructive'
                        }
                        className={
                          customer.status === 'pending' ? 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950 dark:text-amber-300' :
                          customer.status === 'rejected' ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400' : ''
                        }
                      >
                        {customer.status === 'active' ? 'Faol' : 
                         customer.status === 'pending' ? 'Kutilmoqda' :
                         customer.status === 'rejected' ? 'Rad etilgan' : 'Bloklangan'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleViewCustomer(customer)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleStatusMutation.mutate({ id: customer.id, status: customer.status })}
                        >
                          {customer.status === 'active' ? (
                            <UserX className="h-4 w-4 text-red-500" />
                          ) : (
                            <UserCheck className="h-4 w-4 text-green-500" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add Customer Modal */}
      <CustomerFormModal
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSubmit={(data) => createCustomerMutation.mutate(data)}
        isLoading={createCustomerMutation.isPending}
        mode="create"
      />

      {/* Customer Detail Dialog */}
      <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              {selectedCustomer?.full_name}
            </DialogTitle>
            <DialogDescription>
              Mijoz ma'lumotlari va shartnomalar
            </DialogDescription>
          </DialogHeader>
          {selectedCustomer && (
            <div className="space-y-6">
              {/* Warning if not active */}
              {selectedCustomer.status !== 'active' && (
                <div className="flex items-center gap-2 p-3 bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 rounded-lg">
                  <AlertTriangle className="h-5 w-5" />
                  <span>Bu mijoz {selectedCustomer.status === 'pending' ? 'tasdiqlash kutilmoqda' : 'bloklangan'}. Shartnoma yaratib bo'lmaydi.</span>
                </div>
              )}

              {/* Identity Info */}
              <div>
                <h4 className="font-medium mb-3 text-sm text-muted-foreground">SHAXSIY MA'LUMOTLAR</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Telefon</p>
                    <p className="font-medium">{selectedCustomer.phone}</p>
                  </div>
                  {selectedCustomer.secondary_phone && (
                    <div>
                      <p className="text-sm text-muted-foreground">Qo'shimcha telefon</p>
                      <p className="font-medium">{selectedCustomer.secondary_phone}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-muted-foreground">Tug'ilgan sana</p>
                    <p className="font-medium">
                      {selectedCustomer.date_of_birth 
                        ? format(new Date(selectedCustomer.date_of_birth), 'dd.MM.yyyy')
                        : '-'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Pasport</p>
                    <p className="font-medium">
                      {selectedCustomer.passport_series} {selectedCustomer.passport_number || '-'}
                    </p>
                  </div>
                  {selectedCustomer.passport_issue_date && (
                    <div>
                      <p className="text-sm text-muted-foreground">Pasport berilgan</p>
                      <p className="font-medium">
                        {format(new Date(selectedCustomer.passport_issue_date), 'dd.MM.yyyy')}
                      </p>
                    </div>
                  )}
                  {selectedCustomer.passport_issuing_authority && (
                    <div>
                      <p className="text-sm text-muted-foreground">Bergan organ</p>
                      <p className="font-medium">{selectedCustomer.passport_issuing_authority}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-muted-foreground">Manzil</p>
                    <p className="font-medium">{selectedCustomer.city}, {selectedCustomer.address || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Uy-joy turi</p>
                    <p className="font-medium">{getHousingLabel(selectedCustomer.housing_type)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Ro'yxatdan o'tgan</p>
                    <p className="font-medium">
                      {format(new Date(selectedCustomer.created_at), 'dd.MM.yyyy')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Financial Info */}
              <div>
                <h4 className="font-medium mb-3 text-sm text-muted-foreground">MOLIYAVIY MA'LUMOTLAR</h4>
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardDescription>Kredit limiti</CardDescription>
                      <CardTitle className="text-xl">
                        {selectedCustomer.credit_limit ? formatPrice(Number(selectedCustomer.credit_limit)) : '-'}
                      </CardTitle>
                    </CardHeader>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardDescription>Maks. muddat</CardDescription>
                      <CardTitle className="text-xl">
                        {selectedCustomer.max_credit_duration_months || 12} oy
                      </CardTitle>
                    </CardHeader>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardDescription>Boshlang'ich to'lov</CardDescription>
                      <CardTitle className="text-xl">
                        {selectedCustomer.initial_payment_percentage || 20}%
                      </CardTitle>
                    </CardHeader>
                  </Card>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardDescription>Jami qarz</CardDescription>
                      <CardTitle className="text-xl">{formatPrice(Number(selectedCustomer.total_debt))}</CardTitle>
                    </CardHeader>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardDescription>To'langan</CardDescription>
                      <CardTitle className="text-xl text-green-600">
                        {formatPrice(Number(selectedCustomer.total_paid))}
                      </CardTitle>
                    </CardHeader>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardDescription>Qolgan qarz</CardDescription>
                      <CardTitle className="text-xl text-red-600">
                        {formatPrice(Number(selectedCustomer.remaining_debt))}
                      </CardTitle>
                    </CardHeader>
                  </Card>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Risk darajasi</p>
                    <Badge variant={getRiskBadgeVariant(selectedCustomer.risk_level)}>
                      {getRiskLabel(selectedCustomer.risk_level)}
                    </Badge>
                  </div>
                  {selectedCustomer.monthly_income && (
                    <div>
                      <p className="text-sm text-muted-foreground">Oylik daromad</p>
                      <p className="font-medium">{formatPrice(Number(selectedCustomer.monthly_income))}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Work Info */}
              {(selectedCustomer.workplace || selectedCustomer.position) && (
                <div>
                  <h4 className="font-medium mb-3 text-sm text-muted-foreground">ISH JOYI</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {selectedCustomer.workplace && (
                      <div>
                        <p className="text-sm text-muted-foreground">Ish joyi</p>
                        <p className="font-medium">{selectedCustomer.workplace}</p>
                      </div>
                    )}
                    {selectedCustomer.position && (
                      <div>
                        <p className="text-sm text-muted-foreground">Lavozimi</p>
                        <p className="font-medium">{selectedCustomer.position}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Guarantor Info */}
              {selectedCustomer.guarantor_full_name && (
                <div>
                  <h4 className="font-medium mb-3 text-sm text-muted-foreground">KAFIL MA'LUMOTLARI</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Ismi</p>
                      <p className="font-medium">{selectedCustomer.guarantor_full_name}</p>
                    </div>
                    {selectedCustomer.guarantor_phone && (
                      <div>
                        <p className="text-sm text-muted-foreground">Telefon</p>
                        <p className="font-medium">{selectedCustomer.guarantor_phone}</p>
                      </div>
                    )}
                    {selectedCustomer.guarantor_address && (
                      <div>
                        <p className="text-sm text-muted-foreground">Manzil</p>
                        <p className="font-medium">{selectedCustomer.guarantor_address}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Notes */}
              {selectedCustomer.notes && (
                <div>
                  <h4 className="font-medium mb-2 text-sm text-muted-foreground">IZOH</h4>
                  <p className="text-sm">{selectedCustomer.notes}</p>
                </div>
              )}

              {/* Contracts */}
              <div>
                <h4 className="font-medium mb-3 text-sm text-muted-foreground">SHARTNOMALAR</h4>
                {customerContracts && customerContracts.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Shartnoma №</TableHead>
                        <TableHead>Sana</TableHead>
                        <TableHead className="text-right">Summa</TableHead>
                        <TableHead className="text-right">Qoldiq</TableHead>
                        <TableHead>Holat</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {customerContracts.map((contract: any) => (
                        <TableRow key={contract.id}>
                          <TableCell className="font-medium">{contract.contract_number}</TableCell>
                          <TableCell>{format(new Date(contract.created_at), 'dd.MM.yyyy')}</TableCell>
                          <TableCell className="text-right">{formatPrice(Number(contract.total_amount))}</TableCell>
                          <TableCell className="text-right text-red-600">
                            {formatPrice(Number(contract.remaining_amount))}
                          </TableCell>
                          <TableCell>
                            <Badge variant={
                              contract.status === 'closed' ? 'default' :
                              contract.status === 'overdue' ? 'destructive' : 'secondary'
                            }>
                              {contract.status === 'active' ? 'Faol' :
                               contract.status === 'closed' ? 'Yopilgan' : 'Muddati o\'tgan'}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-sm text-muted-foreground">Shartnomalar yo'q</p>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default NasiyaCustomers;

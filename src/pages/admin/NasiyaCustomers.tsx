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
import { Search, Plus, Eye, UserCheck, UserX, Phone, MapPin, Trash2, FileText, Package } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { format } from 'date-fns';
import CustomerFormModal, { CustomerFormValues } from '@/components/admin/CustomerFormModal';
import CustomerProfileModal from '@/components/admin/CustomerProfileModal';
import NasiyaContractModal from '@/components/admin/NasiyaContractModal';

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
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [contractCustomer, setContractCustomer] = useState<Customer | null>(null);
  // Fetch customers with their products from active contracts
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

  // Fetch products for all customers with active contracts
  const { data: customerProducts } = useQuery({
    queryKey: ['customer-products', customers?.map(c => c.id)],
    queryFn: async () => {
      if (!customers || customers.length === 0) return {};

      // Get all active contracts for these customers
      const { data: contracts, error: contractsError } = await supabase
        .from('nasiya_contracts')
        .select('id, customer_id, order_id')
        .in('customer_id', customers.map(c => c.id))
        .eq('status', 'active');

      if (contractsError) throw contractsError;
      if (!contracts || contracts.length === 0) return {};

      // Get order IDs
      const orderIds = contracts.filter(c => c.order_id).map(c => c.order_id);
      if (orderIds.length === 0) return {};

      // Fetch order items with product details
      const { data: orderItems, error: itemsError } = await supabase
        .from('order_items')
        .select('order_id, product_name, product_sku, quantity, price, subtotal')
        .in('order_id', orderIds);

      if (itemsError) throw itemsError;
      if (!orderItems) return {};

      // Map products to customers
      const productsByCustomer: Record<string, Array<{
        product_name: string;
        product_sku: string;
        quantity: number;
        price: number;
        subtotal: number;
      }>> = {};

      contracts.forEach(contract => {
        if (!contract.order_id) return;
        
        const items = orderItems.filter(item => item.order_id === contract.order_id);
        if (items.length === 0) return;

        if (!productsByCustomer[contract.customer_id]) {
          productsByCustomer[contract.customer_id] = [];
        }
        
        items.forEach(item => {
          productsByCustomer[contract.customer_id].push({
            product_name: item.product_name,
            product_sku: item.product_sku,
            quantity: item.quantity,
            price: item.price,
            subtotal: item.subtotal,
          });
        });
      });

      return productsByCustomer;
    },
    enabled: !!customers && customers.length > 0,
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

  const deleteCustomerMutation = useMutation({
    mutationFn: async (customerId: string) => {
      // Check if customer has active contracts
      const { data: activeContracts } = await supabase
        .from('nasiya_contracts')
        .select('id')
        .eq('customer_id', customerId)
        .eq('status', 'active')
        .limit(1);

      if (activeContracts && activeContracts.length > 0) {
        throw new Error('Bu mijozning faol shartnomasi mavjud. Avval shartnomani yoping.');
      }

      // Check if customer has remaining debt
      const { data: customer } = await supabase
        .from('customers')
        .select('remaining_debt')
        .eq('id', customerId)
        .single();

      if (customer && Number(customer.remaining_debt) > 0) {
        throw new Error('Bu mijozning qarzi mavjud. Avval qarzni to\'lash kerak.');
      }

      // Delete related audit logs first
      await supabase
        .from('customer_audit_log')
        .delete()
        .eq('customer_id', customerId);

      // Delete the customer
      const { error } = await supabase
        .from('customers')
        .delete()
        .eq('id', customerId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nasiya-customers'] });
      queryClient.invalidateQueries({ queryKey: ['pending-customers-count'] });
      toast.success('Mijoz muvaffaqiyatli o\'chirildi');
      setCustomerToDelete(null);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Xatolik yuz berdi');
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
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setIsAddDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Yangi mijoz
          </Button>
          <Button onClick={() => { setContractCustomer(null); setIsContractModalOpen(true); }}>
            <FileText className="mr-2 h-4 w-4" />
            Yangi shartnoma
          </Button>
        </div>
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
                <TableHead>Mahsulotlar</TableHead>
                <TableHead className="text-right">Qolgan qarz</TableHead>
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
              ) : customers?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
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
                    <TableCell>
                      {(() => {
                        const products = customerProducts?.[customer.id];
                        if (!products || products.length === 0) {
                          return <span className="text-muted-foreground">-</span>;
                        }
                        
                        if (products.length === 1) {
                          return (
                            <div className="flex items-center gap-1">
                              <Package className="h-3 w-3 text-muted-foreground" />
                              <span className="text-sm truncate max-w-[150px]" title={products[0].product_name}>
                                {products[0].product_name}
                              </span>
                            </div>
                          );
                        }
                        
                        if (products.length <= 2) {
                          return (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="flex items-center gap-1 cursor-pointer">
                                    <Package className="h-3 w-3 text-muted-foreground" />
                                    <span className="text-sm truncate max-w-[150px]">
                                      {products.map(p => p.product_name).join(', ')}
                                    </span>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent className="max-w-xs">
                                  <div className="space-y-1">
                                    {products.map((p, idx) => (
                                      <div key={idx} className="text-xs">
                                        <span className="font-medium">{p.product_name}</span>
                                        <span className="text-muted-foreground ml-1">
                                          ({p.quantity} dona × {formatPrice(p.price)})
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          );
                        }
                        
                        return (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Badge variant="outline" className="cursor-pointer">
                                  <Package className="h-3 w-3 mr-1" />
                                  {products.length} ta mahsulot
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent className="max-w-xs">
                                <div className="space-y-1">
                                  {products.map((p, idx) => (
                                    <div key={idx} className="text-xs">
                                      <span className="font-medium">{p.product_name}</span>
                                      <span className="text-muted-foreground ml-1">
                                        ({p.quantity} dona × {formatPrice(p.price)})
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        );
                      })()}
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
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleViewCustomer(customer)}
                          title="Ko'rish"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {customer.status === 'active' && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => { setContractCustomer(customer); setIsContractModalOpen(true); }}
                            title="Shartnoma yaratish"
                            className="text-primary hover:text-primary"
                          >
                            <FileText className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleStatusMutation.mutate({ id: customer.id, status: customer.status })}
                          title={customer.status === 'active' ? 'Bloklash' : 'Faollashtirish'}
                        >
                          {customer.status === 'active' ? (
                            <UserX className="h-4 w-4 text-destructive" />
                          ) : (
                            <UserCheck className="h-4 w-4 text-green-600" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setCustomerToDelete(customer)}
                          className="text-destructive hover:text-destructive"
                          title="O'chirish"
                        >
                          <Trash2 className="h-4 w-4" />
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

      {/* Customer Profile Modal */}
      <CustomerProfileModal
        customer={selectedCustomer}
        open={isDetailDialogOpen}
        onOpenChange={setIsDetailDialogOpen}
        onCustomerUpdated={() => {
          queryClient.invalidateQueries({ queryKey: ['nasiya-customers'] });
        }}
      />

      {/* Delete Customer Dialog */}
      <AlertDialog open={!!customerToDelete} onOpenChange={() => setCustomerToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mijozni o'chirish</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{customerToDelete?.full_name}</strong> nomli mijozni o'chirmoqchimisiz?
              <br />
              <span className="text-destructive">Bu amalni qaytarib bo'lmaydi.</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => customerToDelete && deleteCustomerMutation.mutate(customerToDelete.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteCustomerMutation.isPending ? "O'chirilmoqda..." : "O'chirish"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Nasiya Contract Modal */}
      <NasiyaContractModal
        open={isContractModalOpen}
        onOpenChange={setIsContractModalOpen}
        preselectedCustomer={contractCustomer}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['nasiya-customers'] });
        }}
      />
    </div>
  );
};

export default NasiyaCustomers;

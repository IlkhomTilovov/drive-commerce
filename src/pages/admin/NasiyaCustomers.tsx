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
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Search, Plus, Eye, UserCheck, UserX, Phone, MapPin, CreditCard } from 'lucide-react';
import { format } from 'date-fns';

interface Customer {
  id: string;
  full_name: string;
  phone: string;
  passport_number: string | null;
  passport_series: string | null;
  address: string | null;
  city: string | null;
  total_debt: number;
  total_paid: number;
  remaining_debt: number;
  status: string;
  notes: string | null;
  created_at: string;
}

const NasiyaCustomers = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  
  const [newCustomer, setNewCustomer] = useState({
    full_name: '',
    phone: '',
    passport_series: '',
    passport_number: '',
    address: '',
    city: '',
    notes: '',
  });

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
    mutationFn: async (customer: typeof newCustomer) => {
      const { data, error } = await supabase
        .from('customers')
        .insert({
          full_name: customer.full_name,
          phone: customer.phone,
          passport_series: customer.passport_series || null,
          passport_number: customer.passport_number || null,
          address: customer.address || null,
          city: customer.city || null,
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
      setNewCustomer({
        full_name: '',
        phone: '',
        passport_series: '',
        passport_number: '',
        address: '',
        city: '',
        notes: '',
      });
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
      <div className="grid gap-4 md:grid-cols-4">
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
                <TableHead>Manzil</TableHead>
                <TableHead className="text-right">Jami qarz</TableHead>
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
                    <TableCell className="font-medium">{customer.full_name}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Phone className="h-3 w-3 text-muted-foreground" />
                        {customer.phone}
                      </div>
                    </TableCell>
                    <TableCell>
                      {customer.city && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <MapPin className="h-3 w-3" />
                          {customer.city}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right">{formatPrice(Number(customer.total_debt))}</TableCell>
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

      {/* Add Customer Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Yangi mijoz qo'shish</DialogTitle>
            <DialogDescription>
              Nasiya uchun yangi mijoz ma'lumotlarini kiriting
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="full_name">To'liq ism *</Label>
              <Input
                id="full_name"
                value={newCustomer.full_name}
                onChange={(e) => setNewCustomer({ ...newCustomer, full_name: e.target.value })}
                placeholder="Ism Familiya"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Telefon raqami *</Label>
              <Input
                id="phone"
                value={newCustomer.phone}
                onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                placeholder="+998901234567"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="passport_series">Pasport seriyasi</Label>
                <Input
                  id="passport_series"
                  value={newCustomer.passport_series}
                  onChange={(e) => setNewCustomer({ ...newCustomer, passport_series: e.target.value })}
                  placeholder="AA"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="passport_number">Pasport raqami</Label>
                <Input
                  id="passport_number"
                  value={newCustomer.passport_number}
                  onChange={(e) => setNewCustomer({ ...newCustomer, passport_number: e.target.value })}
                  placeholder="1234567"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="city">Shahar</Label>
              <Input
                id="city"
                value={newCustomer.city}
                onChange={(e) => setNewCustomer({ ...newCustomer, city: e.target.value })}
                placeholder="Toshkent"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Manzil</Label>
              <Input
                id="address"
                value={newCustomer.address}
                onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })}
                placeholder="Ko'cha, uy raqami"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Izoh</Label>
              <Input
                id="notes"
                value={newCustomer.notes}
                onChange={(e) => setNewCustomer({ ...newCustomer, notes: e.target.value })}
                placeholder="Qo'shimcha ma'lumot"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Bekor qilish
            </Button>
            <Button 
              onClick={() => createCustomerMutation.mutate(newCustomer)}
              disabled={!newCustomer.full_name || !newCustomer.phone || createCustomerMutation.isPending}
            >
              {createCustomerMutation.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Customer Detail Dialog */}
      <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
        <DialogContent className="max-w-2xl">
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
              {/* Customer Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Telefon</p>
                  <p className="font-medium">{selectedCustomer.phone}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Manzil</p>
                  <p className="font-medium">{selectedCustomer.city}, {selectedCustomer.address || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Pasport</p>
                  <p className="font-medium">
                    {selectedCustomer.passport_series} {selectedCustomer.passport_number || '-'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Ro'yxatdan o'tgan</p>
                  <p className="font-medium">
                    {format(new Date(selectedCustomer.created_at), 'dd.MM.yyyy')}
                  </p>
                </div>
              </div>

              {/* Debt Summary */}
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

              {/* Contracts */}
              <div>
                <h4 className="font-medium mb-2">Shartnomalar</h4>
                {customerContracts?.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Shartnomalar mavjud emas</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Shartnoma №</TableHead>
                        <TableHead>Summa</TableHead>
                        <TableHead>Qolgan</TableHead>
                        <TableHead>Holat</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {customerContracts?.map((contract: any) => (
                        <TableRow key={contract.id}>
                          <TableCell className="font-mono">{contract.contract_number}</TableCell>
                          <TableCell>{formatPrice(Number(contract.total_amount))}</TableCell>
                          <TableCell className="text-red-600">
                            {formatPrice(Number(contract.remaining_amount))}
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant={
                                contract.status === 'closed' ? 'secondary' : 
                                contract.status === 'overdue' ? 'destructive' : 'default'
                              }
                            >
                              {contract.status === 'active' ? 'Faol' : 
                               contract.status === 'closed' ? 'Yopilgan' : 'Muddati o\'tgan'}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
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

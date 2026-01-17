import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Helmet } from 'react-helmet-async';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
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
import { Search, UserCheck, UserX, Eye, Clock, Phone, Mail, Calendar, AlertTriangle, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';

interface PendingCustomer {
  id: string;
  user_id: string | null;
  full_name: string;
  phone: string;
  address: string | null;
  city: string | null;
  status: string;
  notes: string | null;
  created_at: string;
}

const PendingCustomers: React.FC = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<PendingCustomer | null>(null);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [customerToDelete, setCustomerToDelete] = useState<PendingCustomer | null>(null);

  // Fetch pending customers
  const { data: pendingCustomers, isLoading } = useQuery({
    queryKey: ['pending-customers', search],
    queryFn: async () => {
      let query = supabase
        .from('customers')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      
      if (search) {
        query = query.or(`full_name.ilike.%${search}%,phone.ilike.%${search}%`);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data as PendingCustomer[];
    },
  });

  // Count stats
  const { data: stats } = useQuery({
    queryKey: ['customer-stats'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('customers')
        .select('status');
      if (error) throw error;
      
      return {
        pending: data.filter(c => c.status === 'pending').length,
        active: data.filter(c => c.status === 'active').length,
        rejected: data.filter(c => c.status === 'rejected').length,
        total: data.length,
      };
    },
  });

  // Approve customer mutation
  const approveMutation = useMutation({
    mutationFn: async (customerId: string) => {
      // Update customer status
      const { error: updateError } = await supabase
        .from('customers')
        .update({ 
          status: 'active',
          notes: `Tasdiqlangan: ${format(new Date(), 'dd.MM.yyyy HH:mm')}`
        })
        .eq('id', customerId);
      
      if (updateError) throw updateError;

      // Log the action in nasiya_audit_log
      await supabase.from('nasiya_audit_log').insert({
        action: 'customer_approved',
        entity_type: 'customer',
        entity_id: customerId,
        performed_by: user?.id,
        new_data: { status: 'active', approved_at: new Date().toISOString() }
      });

      return customerId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-customers'] });
      queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
      queryClient.invalidateQueries({ queryKey: ['nasiya-customers'] });
      toast.success('Mijoz muvaffaqiyatli tasdiqlandi');
      setIsDetailDialogOpen(false);
    },
    onError: (error: Error) => {
      toast.error('Xatolik: ' + error.message);
    },
  });

  // Reject customer mutation
  const rejectMutation = useMutation({
    mutationFn: async ({ customerId, reason }: { customerId: string; reason: string }) => {
      // Update customer status
      const { error: updateError } = await supabase
        .from('customers')
        .update({ 
          status: 'rejected',
          notes: `Rad etilgan: ${reason} (${format(new Date(), 'dd.MM.yyyy HH:mm')})`
        })
        .eq('id', customerId);
      
      if (updateError) throw updateError;

      // Log the action
      await supabase.from('nasiya_audit_log').insert({
        action: 'customer_rejected',
        entity_type: 'customer',
        entity_id: customerId,
        performed_by: user?.id,
        new_data: { status: 'rejected', reason, rejected_at: new Date().toISOString() }
      });

      return customerId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-customers'] });
      queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
      queryClient.invalidateQueries({ queryKey: ['nasiya-customers'] });
      toast.success('Mijoz rad etildi');
      setIsRejectDialogOpen(false);
      setIsDetailDialogOpen(false);
      setRejectReason('');
    },
    onError: (error: Error) => {
      toast.error('Xatolik: ' + error.message);
    },
  });

  // Delete customer mutation
  const deleteCustomerMutation = useMutation({
    mutationFn: async (customerId: string) => {
      const { error } = await supabase
        .from('customers')
        .delete()
        .eq('id', customerId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-customers'] });
      queryClient.invalidateQueries({ queryKey: ['customer-stats'] });
      queryClient.invalidateQueries({ queryKey: ['pending-customers-count'] });
      toast.success('Mijoz o\'chirildi');
      setCustomerToDelete(null);
    },
    onError: (error: any) => {
      toast.error('Xatolik: ' + error.message);
    },
  });

  const handleViewCustomer = (customer: PendingCustomer) => {
    setSelectedCustomer(customer);
    setIsDetailDialogOpen(true);
  };

  const handleApprove = () => {
    if (selectedCustomer) {
      approveMutation.mutate(selectedCustomer.id);
    }
  };

  const handleReject = () => {
    if (selectedCustomer && rejectReason.trim()) {
      rejectMutation.mutate({ customerId: selectedCustomer.id, reason: rejectReason });
    }
  };

  const openRejectDialog = () => {
    setIsDetailDialogOpen(false);
    setIsRejectDialogOpen(true);
  };

  return (
    <>
      <Helmet>
        <title>Kutilayotgan mijozlar | Admin Panel</title>
      </Helmet>

      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Kutilayotgan mijozlar</h1>
          <p className="text-muted-foreground">
            Ro'yxatdan o'tgan mijozlarni tasdiqlash yoki rad etish
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Kutilayotgan</CardDescription>
              <CardTitle className="text-2xl text-amber-600 flex items-center gap-2">
                <Clock className="h-5 w-5" />
                {stats?.pending || 0}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Tasdiqlangan</CardDescription>
              <CardTitle className="text-2xl text-green-600">
                {stats?.active || 0}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Rad etilgan</CardDescription>
              <CardTitle className="text-2xl text-red-600">
                {stats?.rejected || 0}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Jami mijozlar</CardDescription>
              <CardTitle className="text-2xl">
                {stats?.total || 0}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Search and Table */}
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
                  <TableHead>Shahar</TableHead>
                  <TableHead>Ro'yxatdan o'tgan</TableHead>
                  <TableHead>Holat</TableHead>
                  <TableHead className="text-right">Amallar</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      Yuklanmoqda...
                    </TableCell>
                  </TableRow>
                ) : pendingCustomers?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      <div className="flex flex-col items-center gap-2">
                        <Clock className="h-8 w-8 opacity-50" />
                        <p>Kutilayotgan mijozlar yo'q</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  pendingCustomers?.map((customer) => (
                    <TableRow key={customer.id}>
                      <TableCell>
                        <div className="font-medium">{customer.full_name}</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Phone className="h-3 w-3 text-muted-foreground" />
                          {customer.phone}
                        </div>
                      </TableCell>
                      <TableCell>{customer.city || '-'}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          {format(new Date(customer.created_at), 'dd.MM.yyyy HH:mm')}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950 dark:text-amber-300">
                          <Clock className="h-3 w-3 mr-1" />
                          Kutilmoqda
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleViewCustomer(customer)}
                            title="Ko'rish"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-green-600 hover:text-green-700 hover:bg-green-100"
                            onClick={() => {
                              setSelectedCustomer(customer);
                              approveMutation.mutate(customer.id);
                            }}
                            disabled={approveMutation.isPending}
                            title="Tasdiqlash"
                          >
                            <UserCheck className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-red-600 hover:text-red-700 hover:bg-red-100"
                            onClick={() => {
                              setSelectedCustomer(customer);
                              openRejectDialog();
                            }}
                            title="Rad etish"
                          >
                            <UserX className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setCustomerToDelete(customer)}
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

        {/* Delete Customer Dialog */}
        <AlertDialog open={!!customerToDelete} onOpenChange={() => setCustomerToDelete(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Mijozni o'chirish</AlertDialogTitle>
              <AlertDialogDescription>
                <strong>{customerToDelete?.full_name}</strong> nomli mijozni butunlay o'chirmoqchimisiz?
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

        {/* Customer Detail Dialog */}
        <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Mijoz ma'lumotlari</DialogTitle>
              <DialogDescription>
                Ro'yxatdan o'tish so'rovini ko'rib chiqish
              </DialogDescription>
            </DialogHeader>
            {selectedCustomer && (
              <div className="space-y-4">
                <div className="flex items-center justify-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <span className="text-2xl font-bold">
                      {selectedCustomer.full_name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-muted-foreground">To'liq ism</span>
                    <span className="font-medium">{selectedCustomer.full_name}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-muted-foreground">Telefon</span>
                    <span className="font-medium flex items-center gap-1">
                      <Phone className="h-3 w-3" />
                      {selectedCustomer.phone}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-muted-foreground">Shahar</span>
                    <span className="font-medium">{selectedCustomer.city || '-'}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-muted-foreground">Manzil</span>
                    <span className="font-medium">{selectedCustomer.address || '-'}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-muted-foreground">Ro'yxatdan o'tgan</span>
                    <span className="font-medium flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {format(new Date(selectedCustomer.created_at), 'dd.MM.yyyy HH:mm')}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    variant="outline"
                    onClick={openRejectDialog}
                  >
                    <UserX className="h-4 w-4 mr-2" />
                    Rad etish
                  </Button>
                  <Button
                    className="flex-1 bg-green-600 hover:bg-green-700"
                    onClick={handleApprove}
                    disabled={approveMutation.isPending}
                  >
                    <UserCheck className="h-4 w-4 mr-2" />
                    {approveMutation.isPending ? 'Tasdiqlanmoqda...' : 'Tasdiqlash'}
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Reject Dialog */}
        <Dialog open={isRejectDialogOpen} onOpenChange={setIsRejectDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-red-600">
                <AlertTriangle className="h-5 w-5" />
                Mijozni rad etish
              </DialogTitle>
              <DialogDescription>
                Siz "{selectedCustomer?.full_name}" nomli mijozni rad etmoqchisiz
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Rad etish sababi *</label>
                <Textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Rad etish sababini kiriting..."
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsRejectDialogOpen(false)}>
                Bekor qilish
              </Button>
              <Button
                variant="destructive"
                onClick={handleReject}
                disabled={!rejectReason.trim() || rejectMutation.isPending}
              >
                {rejectMutation.isPending ? 'Rad etilmoqda...' : 'Rad etish'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
};

export default PendingCustomers;

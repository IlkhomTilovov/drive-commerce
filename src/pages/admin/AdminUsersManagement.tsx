import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Users, Shield, ShieldCheck, CheckCircle, XCircle, Loader2 } from 'lucide-react';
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  status: string;
  createdAt: string;
}

const AdminUsersManagement: React.FC = () => {
  const { user, isSuperAdmin } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [statusDialog, setStatusDialog] = useState<{ open: boolean; userId: string; newStatus: string }>({
    open: false,
    userId: '',
    newStatus: '',
  });

  // Redirect if not super admin
  React.useEffect(() => {
    if (!isSuperAdmin) {
      navigate('/admin');
      toast({
        variant: 'destructive',
        title: 'Ruxsat yo\'q',
        description: 'Bu sahifaga faqat SuperAdmin kirishi mumkin',
      });
    }
  }, [isSuperAdmin, navigate, toast]);

  const { data: adminUsers = [], isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await supabase.functions.invoke('get-admin-users', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (response.error) throw response.error;
      return response.data.users as AdminUser[];
    },
    enabled: isSuperAdmin,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ userId, status }: { userId: string; status: string }) => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await supabase.functions.invoke('update-admin-status', {
        body: { userId, status },
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (response.error) throw response.error;
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast({ title: 'Status muvaffaqiyatli yangilandi' });
      setStatusDialog({ open: false, userId: '', newStatus: '' });
    },
    onError: (error: Error) => {
      toast({
        variant: 'destructive',
        title: 'Xatolik',
        description: error.message,
      });
    },
  });

  const handleStatusChange = (userId: string, currentStatus: string) => {
    if (userId === user?.id) {
      toast({
        variant: 'destructive',
        title: 'Xatolik',
        description: 'O\'z statusingizni o\'zgartira olmaysiz',
      });
      return;
    }
    const newStatus = currentStatus === 'active' ? 'disabled' : 'active';
    setStatusDialog({ open: true, userId, newStatus });
  };

  const getRoleBadge = (role: string) => {
    if (role === 'super_admin') {
      return (
        <Badge variant="default" className="bg-amber-500 hover:bg-amber-600">
          <ShieldCheck className="mr-1 h-3 w-3" />
          SuperAdmin
        </Badge>
      );
    }
    return (
      <Badge variant="secondary">
        <Shield className="mr-1 h-3 w-3" />
        Admin
      </Badge>
    );
  };

  const getStatusBadge = (status: string) => {
    if (status === 'active') {
      return (
        <Badge variant="outline" className="border-green-500 text-green-500">
          <CheckCircle className="mr-1 h-3 w-3" />
          Faol
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="border-destructive text-destructive">
        <XCircle className="mr-1 h-3 w-3" />
        O'chirilgan
      </Badge>
    );
  };

  if (!isSuperAdmin) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Foydalanuvchilar boshqaruvi</h1>
          <p className="text-muted-foreground">Admin foydalanuvchilarni boshqaring</p>
        </div>
        <Button onClick={() => navigate('/admin/users/create')} className="gap-2">
          <Plus className="h-4 w-4" />
          Yangi admin qo'shish
        </Button>
      </div>

      <div className="rounded-lg border bg-card">
        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ism</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Yaratilgan</TableHead>
                <TableHead className="text-right">Amallar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {adminUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center">
                    <Users className="mx-auto h-8 w-8 text-muted-foreground" />
                    <p className="mt-2 text-muted-foreground">Hech qanday admin topilmadi</p>
                  </TableCell>
                </TableRow>
              ) : (
                adminUsers.map((admin) => (
                  <TableRow key={admin.id}>
                    <TableCell className="font-medium">
                      {admin.fullName || '—'}
                    </TableCell>
                    <TableCell>{admin.email}</TableCell>
                    <TableCell>{getRoleBadge(admin.role)}</TableCell>
                    <TableCell>{getStatusBadge(admin.status)}</TableCell>
                    <TableCell>
                      {format(new Date(admin.createdAt), 'dd.MM.yyyy HH:mm')}
                    </TableCell>
                    <TableCell className="text-right">
                      {admin.id !== user?.id && (
                        <Button
                          variant={admin.status === 'active' ? 'destructive' : 'default'}
                          size="sm"
                          onClick={() => handleStatusChange(admin.id, admin.status)}
                          disabled={updateStatusMutation.isPending}
                        >
                          {admin.status === 'active' ? 'O\'chirish' : 'Yoqish'}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </div>

      <AlertDialog open={statusDialog.open} onOpenChange={(open) => setStatusDialog({ ...statusDialog, open })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Statusni o'zgartirish</AlertDialogTitle>
            <AlertDialogDescription>
              {statusDialog.newStatus === 'active'
                ? 'Bu adminni faollashtirmoqchimisiz? U admin paneliga kira oladi.'
                : 'Bu adminni o\'chirmoqchimisiz? U admin paneliga kira olmaydi.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => updateStatusMutation.mutate({
                userId: statusDialog.userId,
                status: statusDialog.newStatus,
              })}
              className={statusDialog.newStatus === 'disabled' ? 'bg-destructive hover:bg-destructive/90' : ''}
            >
              {updateStatusMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Tasdiqlash'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminUsersManagement;

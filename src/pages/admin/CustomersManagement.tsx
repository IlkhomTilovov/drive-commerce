import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { Search, Eye, Phone, Mail, MapPin, ShoppingCart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatPrice } from '@/lib/utils';

interface Customer {
  id: string;
  phone: string;
  full_name: string;
  email: string | null;
  address: string | null;
  city: string | null;
  total_orders: number;
  total_spent: number;
  created_at: string;
}

const CustomersManagement: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  const { data: customers, isLoading } = useQuery({
    queryKey: ['customers', searchTerm],
    queryFn: async () => {
      // Aggregate from orders since customers table is new
      const { data: orders } = await supabase
        .from('orders')
        .select('customer_name, phone, email, address, city, total_amount, status, created_at')
        .not('status', 'eq', 'cancelled');
      
      const customerMap: Record<string, Customer> = {};
      (orders || []).forEach(o => {
        if (!customerMap[o.phone]) {
          customerMap[o.phone] = {
            id: o.phone,
            phone: o.phone,
            full_name: o.customer_name,
            email: o.email,
            address: o.address,
            city: o.city,
            total_orders: 0,
            total_spent: 0,
            created_at: o.created_at,
          };
        }
        customerMap[o.phone].total_orders += 1;
        customerMap[o.phone].total_spent += Number(o.total_amount);
      });
      
      let result = Object.values(customerMap).sort((a, b) => b.total_spent - a.total_spent);
      
      if (searchTerm) {
        result = result.filter(c => 
          c.phone.includes(searchTerm) || 
          c.full_name.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }
      
      return result;
    },
  });

  // Customer orders
  const { data: customerOrders } = useQuery({
    queryKey: ['customer-orders', selectedCustomer?.id],
    queryFn: async () => {
      if (!selectedCustomer) return [];
      
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('phone', selectedCustomer.phone)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!selectedCustomer,
  });

  const statusLabels: Record<string, string> = {
    new: 'Yangi',
    processing: "Ko'rib chiqilmoqda",
    confirmed: 'Tasdiqlangan',
    in_delivery: 'Yetkazilmoqda',
    completed: 'Yakunlangan',
    cancelled: 'Bekor qilingan',
  };

  return (
    <>
      <Helmet>
        <title>Mijozlar | Admin Panel</title>
      </Helmet>

      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Mijozlar</h1>
          <p className="text-muted-foreground">Barcha mijozlar ro'yxati va tarixlari</p>
        </div>

        {/* Search */}
        <Card>
          <CardContent className="p-4">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Telefon yoki ism bo'yicha qidirish..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Customers Table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mijoz</TableHead>
                  <TableHead>Telefon</TableHead>
                  <TableHead>Shahar</TableHead>
                  <TableHead className="text-right">Buyurtmalar</TableHead>
                  <TableHead className="text-right">Jami sarflagan</TableHead>
                  <TableHead>Ro'yxatdan o'tgan</TableHead>
                  <TableHead className="text-right">Amal</TableHead>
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
                  customers?.map((customer, index) => (
                    <TableRow key={customer.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold">
                            {index + 1}
                          </div>
                          <div>
                            <p className="font-medium">{customer.full_name}</p>
                            {customer.email && (
                              <p className="text-sm text-muted-foreground">{customer.email}</p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <a href={`tel:${customer.phone}`} className="text-primary hover:underline">
                          {customer.phone}
                        </a>
                      </TableCell>
                      <TableCell>{customer.city || '-'}</TableCell>
                      <TableCell className="text-right">
                        <Badge variant="secondary">{customer.total_orders}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold text-primary">
                        {formatPrice(customer.total_spent, 'uz')}
                      </TableCell>
                      <TableCell>
                        {format(new Date(customer.created_at), 'dd.MM.yyyy')}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => setSelectedCustomer(customer)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Customer Detail Dialog */}
        <Dialog open={!!selectedCustomer} onOpenChange={() => setSelectedCustomer(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Mijoz ma'lumotlari</DialogTitle>
            </DialogHeader>

            {selectedCustomer && (
              <div className="space-y-6">
                {/* Customer Info */}
                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-lg">
                          {selectedCustomer.full_name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-semibold">{selectedCustomer.full_name}</p>
                          <p className="text-sm text-muted-foreground">Mijoz</p>
                        </div>
                      </div>
                      
                      <div className="space-y-2 pt-2">
                        <div className="flex items-center gap-2 text-sm">
                          <Phone className="h-4 w-4 text-muted-foreground" />
                          <span>{selectedCustomer.phone}</span>
                        </div>
                        {selectedCustomer.email && (
                          <div className="flex items-center gap-2 text-sm">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <span>{selectedCustomer.email}</span>
                          </div>
                        )}
                        {selectedCustomer.address && (
                          <div className="flex items-center gap-2 text-sm">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <span>{selectedCustomer.city}, {selectedCustomer.address}</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-muted-foreground">Buyurtmalar</p>
                          <p className="text-2xl font-bold">{selectedCustomer.total_orders}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Jami sarflagan</p>
                          <p className="text-2xl font-bold text-primary">
                            {formatPrice(selectedCustomer.total_spent, 'uz')}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Customer Orders */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <ShoppingCart className="h-5 w-5" />
                      Buyurtmalar tarixi
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>ID</TableHead>
                          <TableHead>Sana</TableHead>
                          <TableHead>Summa</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Amal</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {customerOrders?.map((order) => (
                          <TableRow key={order.id}>
                            <TableCell className="font-mono text-xs">
                              #{order.id.slice(0, 8)}
                            </TableCell>
                            <TableCell>
                              {format(new Date(order.created_at), 'dd.MM.yyyy HH:mm')}
                            </TableCell>
                            <TableCell className="font-semibold">
                              {formatPrice(order.total_amount, 'uz')}
                            </TableCell>
                            <TableCell>
                              <Badge variant={order.status === 'completed' ? 'default' : 'secondary'}>
                                {statusLabels[order.status] || order.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <Button variant="ghost" size="sm" asChild>
                                <Link to={`/admin/orders/${order.id}`}>
                                  <Eye className="h-4 w-4" />
                                </Link>
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                        {(!customerOrders || customerOrders.length === 0) && (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center py-4 text-muted-foreground">
                              Buyurtmalar yo'q
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
};

export default CustomersManagement;

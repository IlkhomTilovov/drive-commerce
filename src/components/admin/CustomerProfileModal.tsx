import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format, differenceInDays } from 'date-fns';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { 
  CreditCard, 
  AlertTriangle, 
  FileText, 
  Clock, 
  DollarSign, 
  User, 
  Phone, 
  MapPin,
  Calendar,
  Plus,
  Download,
  Eye,
  UserCheck,
  UserX,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  XCircle,
  History,
  Briefcase,
  Package,
  Shield,
  RotateCcw,
  Ban
} from 'lucide-react';
import ContractCancellationDialog from './ContractCancellationDialog';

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

interface Contract {
  id: string;
  contract_number: string;
  customer_id: string;
  total_amount: number;
  initial_payment: number;
  remaining_amount: number;
  monthly_payment: number;
  duration_months: number;
  start_date: string;
  end_date: string;
  status: string;
  created_at: string;
  notes: string | null;
  order_id?: string | null;
  cancellation_reason?: string | null;
  cancelled_by?: string | null;
  cancelled_at?: string | null;
  refundable_amount?: number;
  order_items?: OrderItem[];
}

interface Payment {
  id: string;
  customer_id: string;
  contract_id: string;
  amount: number;
  payment_method: string;
  status: string;
  notes: string | null;
  created_at: string;
  confirmed_at: string | null;
  confirmed_by: string | null;
}

interface OrderItem {
  id: string;
  product_id: string;
  product_name: string;
  product_sku: string;
  quantity: number;
  price: number;
  subtotal: number;
}

interface PaymentScheduleItem {
  id: string;
  contract_id: string;
  due_date: string;
  amount: number;
  paid_amount: number;
  status: string;
}

interface CustomerProfileModalProps {
  customer: Customer | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCustomerUpdated?: () => void;
}

const CustomerProfileModal: React.FC<CustomerProfileModalProps> = ({
  customer,
  open,
  onOpenChange,
  onCustomerUpdated
}) => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('overview');
  const [isAddPaymentOpen, setIsAddPaymentOpen] = useState(false);
  const [isCreateContractOpen, setIsCreateContractOpen] = useState(false);
  const [isProductReturnOpen, setIsProductReturnOpen] = useState(false);
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
  const [contractToCancel, setContractToCancel] = useState<Contract | null>(null);
  const [isCancellationDialogOpen, setIsCancellationDialogOpen] = useState(false);
  
  // Payment form state
  const [paymentContractId, setPaymentContractId] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentNotes, setPaymentNotes] = useState('');

  // Contract form state
  const [newContractAmount, setNewContractAmount] = useState('');
  const [newContractInitialPayment, setNewContractInitialPayment] = useState('');
  const [newContractDuration, setNewContractDuration] = useState('12');
  const [newContractNotes, setNewContractNotes] = useState('');

  // Product return form state
  const [returnContractId, setReturnContractId] = useState('');
  const [returnOrderItemId, setReturnOrderItemId] = useState('');
  const [returnQuantity, setReturnQuantity] = useState(1);
  const [returnReason, setReturnReason] = useState('defect');
  const [returnReasonDetails, setReturnReasonDetails] = useState('');
  const [selectedOrderItem, setSelectedOrderItem] = useState<OrderItem | null>(null);

  // Fetch contracts with order items
  const { data: contracts, refetch: refetchContracts } = useQuery({
    queryKey: ['customer-contracts-full', customer?.id],
    queryFn: async () => {
      if (!customer) return [];
      const { data, error } = await supabase
        .from('nasiya_contracts')
        .select('*')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false });
      if (error) throw error;

      // Fetch order items for each contract that has an order_id
      const contractsWithItems = await Promise.all(
        (data as Contract[]).map(async (contract) => {
          if (contract.order_id) {
            const { data: items } = await supabase
              .from('order_items')
              .select('id, product_id, product_name, product_sku, quantity, price, subtotal')
              .eq('order_id', contract.order_id);
            return { ...contract, order_items: items || [] };
          }
          return { ...contract, order_items: [] };
        })
      );

      return contractsWithItems as Contract[];
    },
    enabled: !!customer && open,
  });

  // Fetch payments
  const { data: payments, refetch: refetchPayments } = useQuery({
    queryKey: ['customer-payments', customer?.id],
    queryFn: async () => {
      if (!customer) return [];
      const { data, error } = await supabase
        .from('nasiya_payments')
        .select('*')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Payment[];
    },
    enabled: !!customer && open,
  });

  // Fetch payment schedule for overdue calculation
  const { data: paymentSchedule } = useQuery({
    queryKey: ['customer-payment-schedule', customer?.id],
    queryFn: async () => {
      if (!customer || !contracts) return [];
      const contractIds = contracts.map(c => c.id);
      if (contractIds.length === 0) return [];
      
      const { data, error } = await supabase
        .from('payment_schedule')
        .select('*')
        .in('contract_id', contractIds)
        .order('due_date', { ascending: true });
      if (error) throw error;
      return data as PaymentScheduleItem[];
    },
    enabled: !!customer && !!contracts && contracts.length > 0 && open,
  });

  // Fetch order items for product return (from contracts that have order_id)
  const { data: contractOrderItems, refetch: refetchContractOrderItems } = useQuery({
    queryKey: ['customer-contract-order-items', returnContractId],
    queryFn: async () => {
      if (!returnContractId) return [];
      
      // Find the contract and get its order_id
      const contract = contracts?.find(c => c.id === returnContractId);
      if (!contract?.order_id) return [];
      
      const { data, error } = await supabase
        .from('order_items')
        .select('id, product_id, product_name, product_sku, quantity, price, subtotal')
        .eq('order_id', contract.order_id);
      if (error) throw error;
      return data as OrderItem[];
    },
    enabled: !!returnContractId && !!contracts,
  });

  // Fetch audit log
  const { data: auditLog } = useQuery({
    queryKey: ['customer-audit-log', customer?.id],
    queryFn: async () => {
      if (!customer) return [];
      const { data, error } = await supabase
        .from('customer_audit_log')
        .select('*')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return data;
    },
    enabled: !!customer && open,
  });

  // Toggle customer status mutation
  const toggleStatusMutation = useMutation({
    mutationFn: async () => {
      if (!customer) throw new Error('No customer selected');
      const newStatus = customer.status === 'active' ? 'blocked' : 'active';
      const { error } = await supabase
        .from('customers')
        .update({ status: newStatus })
        .eq('id', customer.id);
      if (error) throw error;
      return newStatus;
    },
    onSuccess: (newStatus) => {
      toast.success(`Mijoz ${newStatus === 'active' ? 'faollashtirildi' : 'bloklandi'}`);
      queryClient.invalidateQueries({ queryKey: ['nasiya-customers'] });
      onCustomerUpdated?.();
    },
    onError: (error: any) => {
      toast.error('Xatolik: ' + error.message);
    },
  });

  // Change risk level mutation
  const changeRiskMutation = useMutation({
    mutationFn: async (newRisk: string) => {
      if (!customer) throw new Error('No customer selected');
      const { error } = await supabase
        .from('customers')
        .update({ risk_level: newRisk })
        .eq('id', customer.id);
      if (error) throw error;
      return newRisk;
    },
    onSuccess: (newRisk) => {
      toast.success(`Risk darajasi o'zgartirildi: ${getRiskLabel(newRisk)}`);
      queryClient.invalidateQueries({ queryKey: ['nasiya-customers'] });
      onCustomerUpdated?.();
    },
    onError: (error: any) => {
      toast.error('Xatolik: ' + error.message);
    },
  });

  // Add payment mutation
  const addPaymentMutation = useMutation({
    mutationFn: async () => {
      if (!customer || !paymentContractId || !paymentAmount) {
        throw new Error('Barcha maydonlarni to\'ldiring');
      }
      
      const { data, error } = await supabase
        .from('nasiya_payments')
        .insert({
          customer_id: customer.id,
          contract_id: paymentContractId,
          amount: Number(paymentAmount),
          payment_method: paymentMethod,
          notes: paymentNotes || null,
          status: 'pending'
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success('To\'lov muvaffaqiyatli qo\'shildi');
      setIsAddPaymentOpen(false);
      resetPaymentForm();
      refetchPayments();
      queryClient.invalidateQueries({ queryKey: ['nasiya-payments'] });
    },
    onError: (error: any) => {
      toast.error('Xatolik: ' + error.message);
    },
  });

  // Create contract mutation
  const createContractMutation = useMutation({
    mutationFn: async () => {
      if (!customer || !newContractAmount || !newContractDuration) {
        throw new Error('Barcha maydonlarni to\'ldiring');
      }

      const totalAmount = Number(newContractAmount);
      const initialPayment = Number(newContractInitialPayment) || 0;
      const duration = Number(newContractDuration);
      const remainingAmount = totalAmount - initialPayment;
      const monthlyPayment = remainingAmount / duration;

      const startDate = new Date();
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + duration);

      // Generate contract number
      const { data: contractNumberData } = await supabase.rpc('generate_contract_number');
      const contractNumber = contractNumberData || `N-${Date.now()}`;

      const { data: contractData, error: contractError } = await supabase
        .from('nasiya_contracts')
        .insert({
          customer_id: customer.id,
          contract_number: contractNumber,
          total_amount: totalAmount,
          initial_payment: initialPayment,
          remaining_amount: remainingAmount,
          monthly_payment: Math.round(monthlyPayment),
          duration_months: duration,
          start_date: startDate.toISOString().split('T')[0],
          end_date: endDate.toISOString().split('T')[0],
          status: 'active',
          notes: newContractNotes || null,
        })
        .select()
        .single();

      if (contractError) throw contractError;

      // Create payment schedule
      const scheduleItems = [];
      for (let i = 1; i <= duration; i++) {
        const dueDate = new Date(startDate);
        dueDate.setMonth(dueDate.getMonth() + i);
        scheduleItems.push({
          contract_id: contractData.id,
          due_date: dueDate.toISOString().split('T')[0],
          amount: Math.round(monthlyPayment),
          paid_amount: 0,
          status: 'pending'
        });
      }

      const { error: scheduleError } = await supabase
        .from('payment_schedule')
        .insert(scheduleItems);

      if (scheduleError) throw scheduleError;

      // Update customer debt
      const { error: customerError } = await supabase
        .from('customers')
        .update({
          total_debt: Number(customer.total_debt) + remainingAmount,
          remaining_debt: Number(customer.remaining_debt) + remainingAmount,
          total_paid: Number(customer.total_paid) + initialPayment
        })
        .eq('id', customer.id);

      if (customerError) throw customerError;

      return contractData;
    },
    onSuccess: () => {
      toast.success('Shartnoma muvaffaqiyatli yaratildi');
      setIsCreateContractOpen(false);
      resetContractForm();
      refetchContracts();
      queryClient.invalidateQueries({ queryKey: ['nasiya-customers'] });
      queryClient.invalidateQueries({ queryKey: ['nasiya-contracts'] });
      onCustomerUpdated?.();
    },
    onError: (error: any) => {
      toast.error('Xatolik: ' + error.message);
    },
  });

  // Product return mutation
  const createProductReturnMutation = useMutation({
    mutationFn: async () => {
      if (!customer || !returnContractId || !returnOrderItemId || !selectedOrderItem) {
        throw new Error('Barcha maydonlarni to\'ldiring');
      }

      const contract = contracts?.find(c => c.id === returnContractId);
      if (!contract?.order_id) throw new Error('Shartnomaga bog\'langan buyurtma topilmadi');

      const returnAmount = selectedOrderItem.price * returnQuantity;

      // Create product return record
      const { data: returnData, error: returnError } = await supabase
        .from('product_returns')
        .insert({
          order_id: contract.order_id,
          order_item_id: returnOrderItemId,
          product_id: selectedOrderItem.product_id,
          quantity: returnQuantity,
          return_amount: returnAmount,
          reason: returnReason,
          reason_details: returnReasonDetails || null,
          status: 'approved', // Auto-approve since admin is doing this
          processed_by: (await supabase.auth.getUser()).data.user?.id,
          processed_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (returnError) throw returnError;

      // Restore inventory - first get current quantity, then update
      const { data: productData } = await supabase
        .from('products')
        .select('quantity')
        .eq('id', selectedOrderItem.product_id)
        .single();

      if (productData) {
        await supabase
          .from('products')
          .update({ quantity: productData.quantity + returnQuantity })
          .eq('id', selectedOrderItem.product_id);
      }

      // Add stock movement record
      await supabase
        .from('stock_movements')
        .insert({
          product_id: selectedOrderItem.product_id,
          movement_type: 'in',
          quantity: returnQuantity,
          reason_in: 'returned_product',
          comment: `Mahsulot qaytarildi: ${returnReason}. Shartnoma: ${contract.contract_number}`,
        });

      // Update contract remaining amount
      const newRemainingAmount = Math.max(0, Number(contract.remaining_amount) - returnAmount);
      await supabase
        .from('nasiya_contracts')
        .update({ remaining_amount: newRemainingAmount })
        .eq('id', returnContractId);

      // Update customer debt
      await supabase
        .from('customers')
        .update({
          total_debt: Math.max(0, Number(customer.total_debt) - returnAmount),
          remaining_debt: Math.max(0, Number(customer.remaining_debt) - returnAmount),
        })
        .eq('id', customer.id);

      return returnData;
    },
    onSuccess: () => {
      toast.success('Mahsulot qaytarildi. Inventar va qarz yangilandi.');
      setIsProductReturnOpen(false);
      resetProductReturnForm();
      refetchContracts();
      queryClient.invalidateQueries({ queryKey: ['nasiya-customers'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product-returns'] });
      onCustomerUpdated?.();
    },
    onError: (error: any) => {
      toast.error('Xatolik: ' + error.message);
    },
  });

  const resetPaymentForm = () => {
    setPaymentContractId('');
    setPaymentAmount('');
    setPaymentMethod('cash');
    setPaymentNotes('');
  };

  const resetContractForm = () => {
    setNewContractAmount('');
    setNewContractInitialPayment('');
    setNewContractDuration('12');
    setNewContractNotes('');
  };

  const resetProductReturnForm = () => {
    setReturnContractId('');
    setReturnOrderItemId('');
    setReturnQuantity(1);
    setReturnReason('defect');
    setReturnReasonDetails('');
    setSelectedOrderItem(null);
  };

  const handleReturnContractChange = (contractId: string) => {
    setReturnContractId(contractId);
    setReturnOrderItemId('');
    setSelectedOrderItem(null);
    setReturnQuantity(1);
  };

  const handleReturnItemChange = (itemId: string) => {
    const item = contractOrderItems?.find(i => i.id === itemId);
    if (item) {
      setReturnOrderItemId(itemId);
      setSelectedOrderItem(item);
      setReturnQuantity(1);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('uz-UZ').format(price) + ' so\'m';
  };

  const getRiskBadgeVariant = (risk: string | null): "default" | "secondary" | "destructive" | "outline" => {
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

  const getPaymentMethodLabel = (method: string) => {
    switch (method) {
      case 'cash': return 'Naqd';
      case 'card': return 'Karta';
      case 'transfer': return 'O\'tkazma';
      default: return method;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">Faol</Badge>;
      case 'closed':
        return <Badge variant="default" className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">Yopilgan</Badge>;
      case 'overdue':
        return <Badge variant="destructive">Muddati o'tgan</Badge>;
      case 'cancelled':
        return <Badge variant="destructive" className="bg-red-600 text-white">Bekor qilingan</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPaymentStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <Badge variant="default" className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"><CheckCircle2 className="h-3 w-3 mr-1" />Tasdiqlangan</Badge>;
      case 'pending':
        return <Badge variant="outline" className="bg-amber-50 text-amber-700 dark:bg-amber-900 dark:text-amber-300"><Clock className="h-3 w-3 mr-1" />Kutilmoqda</Badge>;
      case 'rejected':
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Rad etilgan</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Calculate overdue info
  const calculateOverdueInfo = () => {
    if (!paymentSchedule) return { overdueDays: 0, overdueAmount: 0, overdueCount: 0 };
    
    const today = new Date();
    let overdueDays = 0;
    let overdueAmount = 0;
    let overdueCount = 0;

    paymentSchedule.forEach(item => {
      if (item.status === 'pending' || item.status === 'overdue') {
        const dueDate = new Date(item.due_date);
        if (dueDate < today) {
          const days = differenceInDays(today, dueDate);
          if (days > overdueDays) overdueDays = days;
          overdueAmount += Number(item.amount) - Number(item.paid_amount);
          overdueCount++;
        }
      }
    });

    return { overdueDays, overdueAmount, overdueCount };
  };

  const overdueInfo = calculateOverdueInfo();

  if (!customer) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[95vh] p-0">
        <DialogHeader className="p-6 pb-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="h-6 w-6 text-primary" />
              </div>
              <div>
                <DialogTitle className="text-xl">{customer.full_name}</DialogTitle>
                <p className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                  <Phone className="h-3 w-3" />
                  {customer.phone}
                  {customer.city && (
                    <>
                      <span className="text-muted-foreground">•</span>
                      <MapPin className="h-3 w-3" />
                      {customer.city}
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge 
                variant={
                  customer.status === 'active' ? 'default' : 
                  customer.status === 'pending' ? 'outline' : 'destructive'
                }
                className={customer.status === 'pending' ? 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300' : ''}
              >
                {customer.status === 'active' ? 'Faol' : 
                 customer.status === 'pending' ? 'Kutilmoqda' : 'Bloklangan'}
              </Badge>
              <Badge variant={getRiskBadgeVariant(customer.risk_level)}>
                Risk: {getRiskLabel(customer.risk_level)}
              </Badge>
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className="h-[calc(95vh-120px)]">
          <div className="p-6 pt-4">
            {/* Warning if blocked/pending */}
            {customer.status !== 'active' && (
              <div className="flex items-center gap-2 p-3 mb-4 bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 rounded-lg">
                <AlertTriangle className="h-5 w-5" />
                <span>
                  Bu mijoz {customer.status === 'pending' ? 'tasdiqlash kutilmoqda' : 'bloklangan'}.
                  {customer.status === 'blocked' && ' Yangi shartnoma yaratib bo\'lmaydi.'}
                </span>
              </div>
            )}

            {/* Overdue Warning */}
            {overdueInfo.overdueCount > 0 && (
              <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 rounded-lg">
                <AlertCircle className="h-5 w-5" />
                <span>
                  <strong>{overdueInfo.overdueCount}</strong> ta to'lov muddati o'tgan ({overdueInfo.overdueDays} kun kechikish).
                  Jami: <strong>{formatPrice(overdueInfo.overdueAmount)}</strong>
                </span>
              </div>
            )}

            {/* Quick Stats */}
            <div className="grid grid-cols-4 gap-3 mb-6">
              <Card>
                <CardHeader className="pb-2 pt-3 px-4">
                  <CardDescription className="text-xs">Jami qarz</CardDescription>
                  <CardTitle className="text-lg">{formatPrice(Number(customer.total_debt))}</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2 pt-3 px-4">
                  <CardDescription className="text-xs">To'langan</CardDescription>
                  <CardTitle className="text-lg text-green-600">{formatPrice(Number(customer.total_paid))}</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2 pt-3 px-4">
                  <CardDescription className="text-xs">Qolgan qarz</CardDescription>
                  <CardTitle className="text-lg text-red-600">{formatPrice(Number(customer.remaining_debt))}</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2 pt-3 px-4">
                  <CardDescription className="text-xs">Kredit limiti</CardDescription>
                  <CardTitle className="text-lg">{customer.credit_limit ? formatPrice(Number(customer.credit_limit)) : '-'}</CardTitle>
                </CardHeader>
              </Card>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-6">
                <TabsTrigger value="overview">Ma'lumotlar</TabsTrigger>
                <TabsTrigger value="contracts">Shartnomalar</TabsTrigger>
                <TabsTrigger value="payments">To'lovlar</TabsTrigger>
                <TabsTrigger value="overdue">Kechikishlar</TabsTrigger>
                <TabsTrigger value="activity">Faollik</TabsTrigger>
                <TabsTrigger value="actions">Amallar</TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value="overview" className="mt-4 space-y-6">
                {/* Identity Info */}
                <div>
                  <h4 className="font-medium mb-3 text-sm text-muted-foreground flex items-center gap-2">
                    <User className="h-4 w-4" />
                    SHAXSIY MA'LUMOTLAR
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Tug'ilgan sana</p>
                      <p className="font-medium">
                        {customer.date_of_birth 
                          ? format(new Date(customer.date_of_birth), 'dd.MM.yyyy')
                          : '-'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Pasport</p>
                      <p className="font-medium">
                        {customer.passport_series} {customer.passport_number || '-'}
                      </p>
                    </div>
                    {customer.passport_issue_date && (
                      <div>
                        <p className="text-sm text-muted-foreground">Berilgan sana</p>
                        <p className="font-medium">
                          {format(new Date(customer.passport_issue_date), 'dd.MM.yyyy')}
                        </p>
                      </div>
                    )}
                    {customer.passport_issuing_authority && (
                      <div>
                        <p className="text-sm text-muted-foreground">Bergan organ</p>
                        <p className="font-medium">{customer.passport_issuing_authority}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-sm text-muted-foreground">Manzil</p>
                      <p className="font-medium">{customer.city}, {customer.address || '-'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Uy-joy turi</p>
                      <p className="font-medium">{getHousingLabel(customer.housing_type)}</p>
                    </div>
                    {customer.secondary_phone && (
                      <div>
                        <p className="text-sm text-muted-foreground">Qo'shimcha telefon</p>
                        <p className="font-medium">{customer.secondary_phone}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-sm text-muted-foreground">Ro'yxatdan o'tgan</p>
                      <p className="font-medium">
                        {format(new Date(customer.created_at), 'dd.MM.yyyy HH:mm')}
                      </p>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Financial Info */}
                <div>
                  <h4 className="font-medium mb-3 text-sm text-muted-foreground flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    MOLIYAVIY MA'LUMOTLAR
                  </h4>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Maks. muddat</p>
                      <p className="font-medium">{customer.max_credit_duration_months || 12} oy</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Boshlang'ich to'lov</p>
                      <p className="font-medium">{customer.initial_payment_percentage || 20}%</p>
                    </div>
                    {customer.monthly_income && (
                      <div>
                        <p className="text-sm text-muted-foreground">Oylik daromad</p>
                        <p className="font-medium">{formatPrice(Number(customer.monthly_income))}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Work Info */}
                {(customer.workplace || customer.position) && (
                  <>
                    <Separator />
                    <div>
                      <h4 className="font-medium mb-3 text-sm text-muted-foreground flex items-center gap-2">
                        <Briefcase className="h-4 w-4" />
                        ISH JOYI
                      </h4>
                      <div className="grid grid-cols-2 gap-4">
                        {customer.workplace && (
                          <div>
                            <p className="text-sm text-muted-foreground">Ish joyi</p>
                            <p className="font-medium">{customer.workplace}</p>
                          </div>
                        )}
                        {customer.position && (
                          <div>
                            <p className="text-sm text-muted-foreground">Lavozimi</p>
                            <p className="font-medium">{customer.position}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* Guarantor Info */}
                {customer.guarantor_full_name && (
                  <>
                    <Separator />
                    <div>
                      <h4 className="font-medium mb-3 text-sm text-muted-foreground flex items-center gap-2">
                        <Shield className="h-4 w-4" />
                        KAFIL MA'LUMOTLARI
                      </h4>
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <p className="text-sm text-muted-foreground">Ismi</p>
                          <p className="font-medium">{customer.guarantor_full_name}</p>
                        </div>
                        {customer.guarantor_phone && (
                          <div>
                            <p className="text-sm text-muted-foreground">Telefon</p>
                            <p className="font-medium">{customer.guarantor_phone}</p>
                          </div>
                        )}
                        {customer.guarantor_address && (
                          <div>
                            <p className="text-sm text-muted-foreground">Manzil</p>
                            <p className="font-medium">{customer.guarantor_address}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* Notes */}
                {customer.notes && (
                  <>
                    <Separator />
                    <div>
                      <h4 className="font-medium mb-2 text-sm text-muted-foreground">IZOH</h4>
                      <p className="text-sm bg-muted/50 p-3 rounded-lg">{customer.notes}</p>
                    </div>
                  </>
                )}
              </TabsContent>

              {/* Contracts Tab */}
              <TabsContent value="contracts" className="mt-4">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-medium flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Shartnomalar ({contracts?.length || 0})
                  </h4>
                  {customer.status === 'active' && (
                    <Button size="sm" onClick={() => setIsCreateContractOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Yangi shartnoma
                    </Button>
                  )}
                </div>

                {contracts && contracts.length > 0 ? (
                  <div className="space-y-4">
                    {contracts.map((contract) => (
                      <Card 
                        key={contract.id} 
                        className={contract.status === 'cancelled' ? 'opacity-75 border-destructive/30' : ''}
                      >
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <CardTitle className="text-base font-mono">
                                {contract.contract_number}
                              </CardTitle>
                              {getStatusBadge(contract.status)}
                            </div>
                            <div className="flex items-center gap-1">
                              <Button 
                                variant="ghost" 
                                size="icon"
                                onClick={() => setSelectedContract(contract)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              {contract.status !== 'cancelled' && contract.status !== 'closed' && (
                                <Button 
                                  variant="ghost" 
                                  size="icon"
                                  className="text-destructive hover:text-destructive"
                                  onClick={() => {
                                    setContractToCancel(contract);
                                    setIsCancellationDialogOpen(true);
                                  }}
                                  title="Shartnomani bekor qilish"
                                >
                                  <Ban className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                          <CardDescription className="flex items-center gap-4 mt-1">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {format(new Date(contract.start_date), 'dd.MM.yyyy')} - {format(new Date(contract.end_date), 'dd.MM.yyyy')}
                            </span>
                            <span>{contract.duration_months} oy</span>
                          </CardDescription>
                          {contract.status === 'cancelled' && contract.cancelled_at && (
                            <p className="text-xs text-destructive mt-1">
                              Bekor qilingan: {format(new Date(contract.cancelled_at), 'dd.MM.yyyy')}
                            </p>
                          )}
                        </CardHeader>
                        <CardContent className="pt-0 space-y-4">
                          {/* Products Section */}
                          {contract.order_items && contract.order_items.length > 0 && (
                            <div>
                              <h5 className="text-sm font-medium mb-2 flex items-center gap-2">
                                <Package className="h-4 w-4 text-muted-foreground" />
                                Mahsulotlar ({contract.order_items.length})
                              </h5>
                              <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                                {contract.order_items.map((item) => (
                                  <div key={item.id} className="flex items-center justify-between text-sm">
                                    <div className="flex-1 min-w-0">
                                      <span className="font-medium">{item.product_name}</span>
                                      <span className="text-muted-foreground ml-2 text-xs font-mono">{item.product_sku}</span>
                                    </div>
                                    <div className="flex items-center gap-4">
                                      <Badge variant="secondary">{item.quantity} ta</Badge>
                                      <span className="text-right w-28">{formatPrice(Number(item.subtotal))}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Financial Summary */}
                          <div className="grid grid-cols-4 gap-3 text-sm">
                            <div className="text-center p-2 bg-muted/30 rounded">
                              <p className="text-muted-foreground text-xs">Jami</p>
                              <p className="font-semibold">{formatPrice(Number(contract.total_amount))}</p>
                            </div>
                            <div className="text-center p-2 bg-muted/30 rounded">
                              <p className="text-muted-foreground text-xs">Boshlang'ich</p>
                              <p className="font-semibold text-primary">{formatPrice(Number(contract.initial_payment))}</p>
                            </div>
                            <div className="text-center p-2 bg-muted/30 rounded">
                              <p className="text-muted-foreground text-xs">Oylik</p>
                              <p className="font-semibold">
                                {contract.status === 'cancelled' ? '-' : formatPrice(Number(contract.monthly_payment))}
                              </p>
                            </div>
                            <div className="text-center p-2 bg-muted/30 rounded">
                              <p className="text-muted-foreground text-xs">Qoldiq</p>
                              <p className={`font-semibold ${contract.status === 'cancelled' ? 'text-muted-foreground line-through' : 'text-destructive'}`}>
                                {formatPrice(Number(contract.remaining_amount))}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Shartnomalar yo'q</p>
                  </div>
                )}

                {/* Create Contract Dialog */}
                {isCreateContractOpen && (
                  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <Card className="w-full max-w-md">
                      <CardHeader>
                        <CardTitle>Yangi shartnoma yaratish</CardTitle>
                        <CardDescription>Mijoz: {customer.full_name}</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <label className="text-sm font-medium">Jami summa</label>
                          <Input
                            type="number"
                            value={newContractAmount}
                            onChange={(e) => setNewContractAmount(e.target.value)}
                            placeholder="0"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Boshlang'ich to'lov</label>
                          <Input
                            type="number"
                            value={newContractInitialPayment}
                            onChange={(e) => setNewContractInitialPayment(e.target.value)}
                            placeholder="0"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Muddat (oy)</label>
                          <Select value={newContractDuration} onValueChange={setNewContractDuration}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {[3, 6, 9, 12, 18, 24].map(m => (
                                <SelectItem key={m} value={m.toString()}>{m} oy</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        {newContractAmount && (
                          <div className="p-3 bg-muted rounded-lg space-y-1 text-sm">
                            <p>Qolgan summa: <strong>{formatPrice(Number(newContractAmount) - Number(newContractInitialPayment || 0))}</strong></p>
                            <p>Oylik to'lov: <strong>{formatPrice(Math.round((Number(newContractAmount) - Number(newContractInitialPayment || 0)) / Number(newContractDuration)))}</strong></p>
                          </div>
                        )}
                        <div>
                          <label className="text-sm font-medium">Izoh</label>
                          <Textarea
                            value={newContractNotes}
                            onChange={(e) => setNewContractNotes(e.target.value)}
                            placeholder="Ixtiyoriy izoh..."
                            rows={2}
                          />
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button 
                            variant="outline" 
                            className="flex-1"
                            onClick={() => {
                              setIsCreateContractOpen(false);
                              resetContractForm();
                            }}
                          >
                            Bekor qilish
                          </Button>
                          <Button 
                            className="flex-1"
                            onClick={() => createContractMutation.mutate()}
                            disabled={createContractMutation.isPending}
                          >
                            {createContractMutation.isPending ? 'Yaratilmoqda...' : 'Yaratish'}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </TabsContent>

              {/* Payments Tab */}
              <TabsContent value="payments" className="mt-4">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-medium flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    To'lovlar tarixi ({payments?.length || 0})
                  </h4>
                  {contracts && contracts.filter(c => c.status === 'active').length > 0 && (
                    <Button size="sm" onClick={() => setIsAddPaymentOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      To'lov qo'shish
                    </Button>
                  )}
                </div>

                {payments && payments.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Sana</TableHead>
                        <TableHead className="text-right">Summa</TableHead>
                        <TableHead>Usul</TableHead>
                        <TableHead>Holat</TableHead>
                        <TableHead>Izoh</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments.map((payment) => (
                        <TableRow key={payment.id} className={payment.status === 'pending' ? 'bg-amber-50/50 dark:bg-amber-950/20' : ''}>
                          <TableCell>{format(new Date(payment.created_at), 'dd.MM.yyyy HH:mm')}</TableCell>
                          <TableCell className="text-right font-medium">{formatPrice(Number(payment.amount))}</TableCell>
                          <TableCell>{getPaymentMethodLabel(payment.payment_method)}</TableCell>
                          <TableCell>{getPaymentStatusBadge(payment.status)}</TableCell>
                          <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                            {payment.notes || '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <DollarSign className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>To'lovlar yo'q</p>
                  </div>
                )}

                {/* Add Payment Dialog */}
                {isAddPaymentOpen && (
                  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <Card className="w-full max-w-md">
                      <CardHeader>
                        <CardTitle>To'lov qo'shish</CardTitle>
                        <CardDescription>Mijoz: {customer.full_name}</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <label className="text-sm font-medium">Shartnoma</label>
                          <Select value={paymentContractId} onValueChange={setPaymentContractId}>
                            <SelectTrigger>
                              <SelectValue placeholder="Shartnomani tanlang" />
                            </SelectTrigger>
                            <SelectContent>
                              {contracts?.filter(c => c.status === 'active').map(contract => (
                                <SelectItem key={contract.id} value={contract.id}>
                                  {contract.contract_number} - Qoldiq: {formatPrice(Number(contract.remaining_amount))}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <label className="text-sm font-medium">Summa</label>
                          <Input
                            type="number"
                            value={paymentAmount}
                            onChange={(e) => setPaymentAmount(e.target.value)}
                            placeholder="0"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">To'lov usuli</label>
                          <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="cash">Naqd</SelectItem>
                              <SelectItem value="card">Karta</SelectItem>
                              <SelectItem value="transfer">O'tkazma</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <label className="text-sm font-medium">Izoh</label>
                          <Textarea
                            value={paymentNotes}
                            onChange={(e) => setPaymentNotes(e.target.value)}
                            placeholder="Ixtiyoriy izoh..."
                            rows={2}
                          />
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button 
                            variant="outline" 
                            className="flex-1"
                            onClick={() => {
                              setIsAddPaymentOpen(false);
                              resetPaymentForm();
                            }}
                          >
                            Bekor qilish
                          </Button>
                          <Button 
                            className="flex-1"
                            onClick={() => addPaymentMutation.mutate()}
                            disabled={addPaymentMutation.isPending}
                          >
                            {addPaymentMutation.isPending ? 'Qo\'shilmoqda...' : 'Qo\'shish'}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </TabsContent>

              {/* Overdue Tab */}
              <TabsContent value="overdue" className="mt-4">
                <div className="mb-4">
                  <h4 className="font-medium flex items-center gap-2">
                    <AlertCircle className="h-4 w-4" />
                    Kechikishlar va jarimalar
                  </h4>
                </div>

                {overdueInfo.overdueCount > 0 ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-4">
                      <Card className="border-red-200 dark:border-red-900">
                        <CardHeader className="pb-2">
                          <CardDescription>Kechikish kunlari</CardDescription>
                          <CardTitle className="text-2xl text-red-600">{overdueInfo.overdueDays} kun</CardTitle>
                        </CardHeader>
                      </Card>
                      <Card className="border-red-200 dark:border-red-900">
                        <CardHeader className="pb-2">
                          <CardDescription>Muddati o'tgan to'lovlar</CardDescription>
                          <CardTitle className="text-2xl text-red-600">{overdueInfo.overdueCount} ta</CardTitle>
                        </CardHeader>
                      </Card>
                      <Card className="border-red-200 dark:border-red-900">
                        <CardHeader className="pb-2">
                          <CardDescription>Jami qarz</CardDescription>
                          <CardTitle className="text-2xl text-red-600">{formatPrice(overdueInfo.overdueAmount)}</CardTitle>
                        </CardHeader>
                      </Card>
                    </div>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Muddati o'tgan to'lovlar</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>To'lov sanasi</TableHead>
                              <TableHead className="text-right">Summa</TableHead>
                              <TableHead className="text-right">To'langan</TableHead>
                              <TableHead>Kechikish</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {paymentSchedule?.filter(item => {
                              const dueDate = new Date(item.due_date);
                              return (item.status === 'pending' || item.status === 'overdue') && dueDate < new Date();
                            }).map((item) => {
                              const days = differenceInDays(new Date(), new Date(item.due_date));
                              return (
                                <TableRow key={item.id}>
                                  <TableCell>{format(new Date(item.due_date), 'dd.MM.yyyy')}</TableCell>
                                  <TableCell className="text-right">{formatPrice(Number(item.amount))}</TableCell>
                                  <TableCell className="text-right text-green-600">{formatPrice(Number(item.paid_amount))}</TableCell>
                                  <TableCell>
                                    <Badge variant="destructive">{days} kun</Badge>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <CheckCircle2 className="h-12 w-12 mx-auto mb-2 text-green-500" />
                    <p className="text-green-600 font-medium">Kechikishlar yo'q</p>
                    <p className="text-sm">Barcha to'lovlar o'z vaqtida amalga oshirilgan</p>
                  </div>
                )}
              </TabsContent>

              {/* Activity Tab */}
              <TabsContent value="activity" className="mt-4">
                <div className="mb-4">
                  <h4 className="font-medium flex items-center gap-2">
                    <History className="h-4 w-4" />
                    Faollik tarixi
                  </h4>
                </div>

                {auditLog && auditLog.length > 0 ? (
                  <div className="space-y-3">
                    {auditLog.map((log: any) => (
                      <div key={log.id} className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          {log.action === 'INSERT' ? (
                            <Plus className="h-4 w-4 text-primary" />
                          ) : log.action === 'UPDATE' ? (
                            <TrendingUp className="h-4 w-4 text-primary" />
                          ) : (
                            <History className="h-4 w-4 text-primary" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">
                            {log.action === 'INSERT' ? 'Mijoz yaratildi' : 
                             log.action === 'UPDATE' ? 'Ma\'lumotlar yangilandi' : log.action}
                          </p>
                          {log.changed_fields && log.changed_fields.length > 0 && (
                            <p className="text-xs text-muted-foreground">
                              O'zgargan maydonlar: {log.changed_fields.join(', ')}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">
                            {format(new Date(log.created_at), 'dd.MM.yyyy HH:mm')}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <History className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Faollik tarixi yo'q</p>
                  </div>
                )}
              </TabsContent>

              {/* Actions Tab */}
              <TabsContent value="actions" className="mt-4">
                <div className="mb-4">
                  <h4 className="font-medium flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    Admin amallari
                  </h4>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Block/Unblock */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        {customer.status === 'active' ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                        Mijoz holati
                      </CardTitle>
                      <CardDescription>
                        {customer.status === 'active' 
                          ? 'Mijozni bloklash (yangi shartnomalar rad etiladi)'
                          : 'Mijozni faollashtirish'}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button 
                        variant={customer.status === 'active' ? 'destructive' : 'default'}
                        className="w-full"
                        onClick={() => toggleStatusMutation.mutate()}
                        disabled={toggleStatusMutation.isPending}
                      >
                        {customer.status === 'active' ? (
                          <>
                            <UserX className="h-4 w-4 mr-2" />
                            Bloklash
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-4 w-4 mr-2" />
                            Faollashtirish
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Change Risk Level */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4" />
                        Risk darajasi
                      </CardTitle>
                      <CardDescription>
                        Hozirgi daraja: {getRiskLabel(customer.risk_level)}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Select 
                        value={customer.risk_level || 'medium'} 
                        onValueChange={(value) => changeRiskMutation.mutate(value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Past (yashil)</SelectItem>
                          <SelectItem value="medium">O'rta (sariq)</SelectItem>
                          <SelectItem value="high">Yuqori (qizil)</SelectItem>
                        </SelectContent>
                      </Select>
                    </CardContent>
                  </Card>

                  {/* Create Contract */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        Yangi shartnoma
                      </CardTitle>
                      <CardDescription>
                        Yangi nasiya shartnomasi yaratish
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button 
                        className="w-full"
                        onClick={() => setIsCreateContractOpen(true)}
                        disabled={customer.status !== 'active'}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Shartnoma yaratish
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Add Payment */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <DollarSign className="h-4 w-4" />
                        To'lov qo'shish
                      </CardTitle>
                      <CardDescription>
                        Qo'lda to'lov kiritish
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button 
                        className="w-full"
                        variant="outline"
                        onClick={() => setIsAddPaymentOpen(true)}
                        disabled={!contracts || contracts.filter(c => c.status === 'active').length === 0}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        To'lov qo'shish
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Product Return */}
                  <Card className="col-span-2">
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <RotateCcw className="h-4 w-4" />
                        Mahsulot qaytarish
                      </CardTitle>
                      <CardDescription>
                        Mahsulot qaytarilganda qarzni qayta hisoblash. Bu amal inventar, daromad va mijoz qarzini yangilaydi.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button 
                        variant="outline" 
                        className="w-full"
                        onClick={() => setIsProductReturnOpen(true)}
                        disabled={!contracts || contracts.filter(c => c.status === 'active' && c.order_id).length === 0}
                      >
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Qaytarishni ro'yxatga olish
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </ScrollArea>
      </DialogContent>

      {/* Contract Cancellation Dialog */}
      <ContractCancellationDialog
        contract={contractToCancel}
        open={isCancellationDialogOpen}
        onOpenChange={(open) => {
          setIsCancellationDialogOpen(open);
          if (!open) setContractToCancel(null);
        }}
        onSuccess={() => {
          refetchContracts();
          refetchPayments();
          queryClient.invalidateQueries({ queryKey: ['nasiya-customers'] });
          onCustomerUpdated?.();
        }}
      />

      {/* Product Return Dialog */}
      {isProductReturnOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <RotateCcw className="h-5 w-5" />
                Mahsulot qaytarish
              </CardTitle>
              <CardDescription>Mijoz: {customer.full_name}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium">Shartnoma *</label>
                <Select value={returnContractId} onValueChange={handleReturnContractChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Shartnomani tanlang" />
                  </SelectTrigger>
                  <SelectContent>
                    {contracts?.filter(c => c.status === 'active' && c.order_id).map(contract => (
                      <SelectItem key={contract.id} value={contract.id}>
                        {contract.contract_number} - {formatPrice(Number(contract.total_amount))}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {returnContractId && contractOrderItems && contractOrderItems.length > 0 && (
                <div>
                  <label className="text-sm font-medium">Mahsulot *</label>
                  <Select value={returnOrderItemId} onValueChange={handleReturnItemChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Mahsulotni tanlang" />
                    </SelectTrigger>
                    <SelectContent>
                      {contractOrderItems.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          <div className="flex items-center gap-2">
                            <Package className="h-4 w-4" />
                            {item.product_name} ({item.quantity} dona) - {formatPrice(item.price)}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {returnContractId && (!contractOrderItems || contractOrderItems.length === 0) && (
                <div className="text-sm text-muted-foreground text-center py-4">
                  Bu shartnomaga bog'langan mahsulotlar topilmadi
                </div>
              )}

              {selectedOrderItem && (
                <>
                  <div>
                    <label className="text-sm font-medium">
                      Qaytariladigan miqdor (max: {selectedOrderItem.quantity})
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={selectedOrderItem.quantity}
                      value={returnQuantity}
                      onChange={(e) => {
                        const qty = Number(e.target.value);
                        if (qty >= 1 && qty <= selectedOrderItem.quantity) {
                          setReturnQuantity(qty);
                        }
                      }}
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium">Sabab *</label>
                    <Select value={returnReason} onValueChange={setReturnReason}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="defect">Nuqson (Brak)</SelectItem>
                        <SelectItem value="wrong_product">Noto'g'ri mahsulot</SelectItem>
                        <SelectItem value="incomplete">To'liq emas</SelectItem>
                        <SelectItem value="customer_request">Mijoz so'rovi</SelectItem>
                        <SelectItem value="other">Boshqa</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium">Qo'shimcha izoh</label>
                    <Textarea
                      value={returnReasonDetails}
                      onChange={(e) => setReturnReasonDetails(e.target.value)}
                      placeholder="Ixtiyoriy tafsilotlar..."
                      rows={2}
                    />
                  </div>

                  <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200 dark:border-amber-900">
                    <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                      Qaytariladigan summa: {formatPrice(selectedOrderItem.price * returnQuantity)}
                    </p>
                    <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                      Bu summa mijoz qarzidan ayriladi va inventarga qaytariladi.
                    </p>
                  </div>
                </>
              )}

              <div className="flex gap-2 pt-2">
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => {
                    setIsProductReturnOpen(false);
                    resetProductReturnForm();
                  }}
                >
                  Bekor qilish
                </Button>
                <Button 
                  className="flex-1"
                  onClick={() => createProductReturnMutation.mutate()}
                  disabled={createProductReturnMutation.isPending || !selectedOrderItem}
                >
                  {createProductReturnMutation.isPending ? 'Qaytarilmoqda...' : 'Qaytarish'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </Dialog>
  );
};

export default CustomerProfileModal;

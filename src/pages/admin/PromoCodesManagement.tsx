import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { Plus, Trash2, Edit, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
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
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { formatPrice } from '@/lib/utils';

interface PromoCode {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_order_amount: number;
  max_uses: number | null;
  used_count: number;
  is_active: boolean;
  valid_from: string;
  valid_until: string | null;
  created_at: string;
}

const PromoCodesManagement: React.FC = () => {
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<PromoCode | null>(null);
  
  // Form state
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState('');
  const [minOrderAmount, setMinOrderAmount] = useState('0');
  const [maxUses, setMaxUses] = useState('');
  const [validUntil, setValidUntil] = useState('');

  // Promo codes - using any type since table is new
  const { data: promoCodes, isLoading } = useQuery({
    queryKey: ['promo-codes'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('promo_codes')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as PromoCode[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (promoData: Partial<PromoCode>) => {
      const { error } = await (supabase as any).from('promo_codes').insert(promoData);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['promo-codes'] });
      toast.success('Promo kod yaratildi');
      resetForm();
    },
    onError: (error: any) => {
      toast.error(error.message || 'Xatolik yuz berdi');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<PromoCode> }) => {
      const { error } = await (supabase as any).from('promo_codes').update(data).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['promo-codes'] });
      toast.success('Promo kod yangilandi');
      resetForm();
    },
    onError: () => {
      toast.error('Xatolik yuz berdi');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from('promo_codes').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['promo-codes'] });
      toast.success("Promo kod o'chirildi");
    },
    onError: () => {
      toast.error('Xatolik yuz berdi');
    },
  });

  const resetForm = () => {
    setCode('');
    setDiscountType('percentage');
    setDiscountValue('');
    setMinOrderAmount('0');
    setMaxUses('');
    setValidUntil('');
    setEditingPromo(null);
    setIsDialogOpen(false);
  };

  const handleSubmit = () => {
    if (!code || !discountValue) {
      toast.error("Kod va chegirma qiymatini kiriting");
      return;
    }

    const promoData = {
      code: code.toUpperCase(),
      discount_type: discountType,
      discount_value: Number(discountValue),
      min_order_amount: Number(minOrderAmount) || 0,
      max_uses: maxUses ? Number(maxUses) : null,
      valid_until: validUntil || null,
    };

    if (editingPromo) {
      updateMutation.mutate({ id: editingPromo.id, data: promoData });
    } else {
      createMutation.mutate(promoData);
    }
  };

  const handleEdit = (promo: PromoCode) => {
    setEditingPromo(promo);
    setCode(promo.code);
    setDiscountType(promo.discount_type);
    setDiscountValue(String(promo.discount_value));
    setMinOrderAmount(String(promo.min_order_amount));
    setMaxUses(promo.max_uses ? String(promo.max_uses) : '');
    setValidUntil(promo.valid_until ? promo.valid_until.split('T')[0] : '');
    setIsDialogOpen(true);
  };

  const toggleActive = (promo: PromoCode) => {
    updateMutation.mutate({ 
      id: promo.id, 
      data: { is_active: !promo.is_active } 
    });
  };

  return (
    <>
      <Helmet>
        <title>Promo kodlar | Admin Panel</title>
      </Helmet>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Promo kodlar</h1>
            <p className="text-muted-foreground">Chegirma kodlarini boshqaring</p>
          </div>
          <Button onClick={() => setIsDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Yangi kod
          </Button>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kod</TableHead>
                  <TableHead>Chegirma</TableHead>
                  <TableHead>Min. summa</TableHead>
                  <TableHead>Ishlatilgan</TableHead>
                  <TableHead>Amal qilish</TableHead>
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
                ) : promoCodes?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Promo kodlar topilmadi
                    </TableCell>
                  </TableRow>
                ) : (
                  promoCodes?.map((promo) => (
                    <TableRow key={promo.id}>
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-base">
                          <Tag className="mr-1 h-3 w-3" />
                          {promo.code}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-semibold text-primary">
                        {promo.discount_type === 'percentage' 
                          ? `${promo.discount_value}%`
                          : formatPrice(promo.discount_value, 'uz')
                        }
                      </TableCell>
                      <TableCell>
                        {promo.min_order_amount > 0 
                          ? formatPrice(promo.min_order_amount, 'uz')
                          : '-'
                        }
                      </TableCell>
                      <TableCell>
                        {promo.used_count}
                        {promo.max_uses && ` / ${promo.max_uses}`}
                      </TableCell>
                      <TableCell>
                        {promo.valid_until 
                          ? format(new Date(promo.valid_until), 'dd.MM.yyyy')
                          : 'Cheksiz'
                        }
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={promo.is_active}
                          onCheckedChange={() => toggleActive(promo)}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleEdit(promo)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-destructive"
                            onClick={() => deleteMutation.mutate(promo.id)}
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

        {/* Create/Edit Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={(open) => !open && resetForm()}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingPromo ? 'Promo kodni tahrirlash' : 'Yangi promo kod'}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label>Kod</Label>
                <Input
                  placeholder="SALE20"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Chegirma turi</Label>
                  <Select value={discountType} onValueChange={(v) => setDiscountType(v as 'percentage' | 'fixed')}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentage">Foiz (%)</SelectItem>
                      <SelectItem value="fixed">Belgilangan summa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Chegirma qiymati</Label>
                  <Input
                    type="number"
                    placeholder={discountType === 'percentage' ? '20' : '50000'}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label>Minimal buyurtma summasi</Label>
                <Input
                  type="number"
                  placeholder="100000"
                  value={minOrderAmount}
                  onChange={(e) => setMinOrderAmount(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Maksimal ishlatish soni (bo'sh = cheksiz)</Label>
                  <Input
                    type="number"
                    placeholder="100"
                    value={maxUses}
                    onChange={(e) => setMaxUses(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Amal qilish muddati (bo'sh = cheksiz)</Label>
                  <Input
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={resetForm}>
                Bekor qilish
              </Button>
              <Button 
                onClick={handleSubmit}
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {editingPromo ? 'Saqlash' : 'Yaratish'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
};

export default PromoCodesManagement;

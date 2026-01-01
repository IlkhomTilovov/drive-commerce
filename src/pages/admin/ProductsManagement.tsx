import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Plus, Pencil, Trash2, Search, Loader2, Package } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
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
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { slugify, formatPrice } from '@/lib/utils';
import ProductModal, { ProductFormData } from '@/components/admin/ProductModal';
import { OptimizedImage } from '@/components/ui/optimized-image';

const initialFormData: ProductFormData = {
  brand_id: '',
  category_id: '',
  name_uz: '',
  name_ru: '',
  name_en: '',
  sku: '',
  purchase_price: '0',
  selling_price: '0',
  min_stock_level: '5',
  description_uz: '',
  description_ru: '',
  description_en: '',
  images: [],
  slug: '',
  seo_title_uz: '',
  seo_title_ru: '',
  seo_title_en: '',
  seo_description_uz: '',
  seo_description_ru: '',
  seo_description_en: '',
  is_active: true,
  is_indexable: true,
};

const ProductsManagement: React.FC = () => {
  const [search, setSearch] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<ProductFormData>(initialFormData);
  const [currentQuantity, setCurrentQuantity] = useState(0);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all brands for the modal
  const { data: brands } = useQuery({
    queryKey: ['brands-for-products'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('brands')
        .select('id, name_uz, is_active')
        .order('name_uz');
      if (error) throw error;
      return data;
    },
  });

  // Fetch all categories for the modal
  const { data: categories } = useQuery({
    queryKey: ['categories-for-products'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('id, name_uz, brand_id')
        .order('name_uz');
      if (error) throw error;
      return data;
    },
  });

  const { data: products, isLoading } = useQuery({
    queryKey: ['admin-products', search],
    queryFn: async () => {
      let query = supabase
        .from('products')
        .select(`
          *,
          brand:brands(name_uz),
          category:categories(name_uz)
        `)
        .order('created_at', { ascending: false });

      if (search) {
        query = query.or(`name_uz.ilike.%${search}%,sku.ilike.%${search}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: { formData: ProductFormData; id?: string }) => {
      const slug = data.formData.slug || slugify(data.formData.name_en || data.formData.name_uz);
      const payload = {
        brand_id: data.formData.brand_id,
        category_id: data.formData.category_id,
        name_uz: data.formData.name_uz,
        name_ru: data.formData.name_ru,
        name_en: data.formData.name_en,
        sku: data.formData.sku,
        slug,
        purchase_price: parseFloat(data.formData.purchase_price) || 0,
        selling_price: parseFloat(data.formData.selling_price) || 0,
        min_stock_level: parseInt(data.formData.min_stock_level) || 5,
        description_uz: data.formData.description_uz || null,
        description_ru: data.formData.description_ru || null,
        description_en: data.formData.description_en || null,
        images: data.formData.images,
        seo_title_uz: data.formData.seo_title_uz || null,
        seo_title_ru: data.formData.seo_title_ru || null,
        seo_title_en: data.formData.seo_title_en || null,
        seo_description_uz: data.formData.seo_description_uz || null,
        seo_description_ru: data.formData.seo_description_ru || null,
        seo_description_en: data.formData.seo_description_en || null,
        is_active: data.formData.is_active,
      };

      if (data.id) {
        const { error } = await supabase.from('products').update(payload).eq('id', data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('products').insert({ ...payload, quantity: 0 });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      toast({ title: 'Muvaffaqiyatli saqlandi!' });
    },
    onError: (error: Error) => {
      toast({ variant: 'destructive', title: 'Xatolik', description: error.message });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      setIsDeleteOpen(false);
      setDeletingId(null);
      toast({ title: "O'chirildi!" });
    },
    onError: (error: Error) => {
      toast({ variant: 'destructive', title: 'Xatolik', description: error.message });
    },
  });

  const handleEdit = (product: NonNullable<typeof products>[number]) => {
    setEditingId(product.id);
    setCurrentQuantity(product.quantity);
    setFormData({
      brand_id: product.brand_id,
      category_id: product.category_id,
      name_uz: product.name_uz,
      name_ru: product.name_ru,
      name_en: product.name_en,
      sku: product.sku,
      slug: product.slug,
      purchase_price: String(product.purchase_price),
      selling_price: String(product.selling_price),
      min_stock_level: String(product.min_stock_level),
      description_uz: product.description_uz || '',
      description_ru: product.description_ru || '',
      description_en: product.description_en || '',
      images: product.images || [],
      seo_title_uz: product.seo_title_uz || '',
      seo_title_ru: product.seo_title_ru || '',
      seo_title_en: product.seo_title_en || '',
      seo_description_uz: product.seo_description_uz || '',
      seo_description_ru: product.seo_description_ru || '',
      seo_description_en: product.seo_description_en || '',
      is_active: product.is_active,
      is_indexable: true,
    });
    setIsDialogOpen(true);
  };

  const handleSave = (continueEditing = false) => {
    saveMutation.mutate(
      { formData, id: editingId || undefined },
      {
        onSuccess: () => {
          if (!continueEditing) {
            setIsDialogOpen(false);
            setEditingId(null);
            setFormData(initialFormData);
            setCurrentQuantity(0);
          } else {
            // Reset for new product
            setEditingId(null);
            setFormData(initialFormData);
            setCurrentQuantity(0);
          }
        },
      }
    );
  };

  const handleOpenNew = () => {
    setEditingId(null);
    setFormData(initialFormData);
    setCurrentQuantity(0);
    setIsDialogOpen(true);
  };

  return (
    <>
      <Helmet>
        <title>Mahsulotlar | Admin Panel</title>
      </Helmet>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold">Mahsulotlar</h1>
            <p className="text-muted-foreground">Mahsulotlarni boshqarish</p>
          </div>
          <Button onClick={handleOpenNew} className="gap-2 bg-gradient-primary">
            <Plus className="h-4 w-4" />
            Yangi mahsulot
          </Button>
        </div>

        <Card>
          <CardHeader>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Qidirish (nom yoki artikul)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Rasm</TableHead>
                      <TableHead>Mahsulot</TableHead>
                      <TableHead>Artikul</TableHead>
                      <TableHead>Brend</TableHead>
                      <TableHead>Narx</TableHead>
                      <TableHead>Zaxira</TableHead>
                      <TableHead>Holat</TableHead>
                      <TableHead className="text-right">Amallar</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products?.map((product) => (
                      <TableRow key={product.id}>
                        <TableCell>
                          {product.images && product.images.length > 0 ? (
                            <OptimizedImage
                              src={product.images[0]}
                              alt={product.name_uz}
                              containerClassName="h-12 w-12 rounded-lg"
                              showBlur={false}
                              fallback={
                                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted">
                                  <Package className="h-6 w-6 text-muted-foreground" />
                                </div>
                              }
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted">
                              <Package className="h-6 w-6 text-muted-foreground" />
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="font-medium">{product.name_uz}</TableCell>
                        <TableCell className="font-mono text-muted-foreground">{product.sku}</TableCell>
                        <TableCell>{product.brand?.name_uz}</TableCell>
                        <TableCell>{formatPrice(product.selling_price, 'uz')}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              product.quantity === 0
                                ? 'destructive'
                                : product.quantity <= product.min_stock_level
                                ? 'secondary'
                                : 'default'
                            }
                          >
                            {product.quantity} dona
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={product.is_active ? 'default' : 'secondary'}>
                            {product.is_active ? 'Faol' : 'Nofaol'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="icon" onClick={() => handleEdit(product)}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setDeletingId(product.id);
                                setIsDeleteOpen(true);
                              }}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {products?.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                          Mahsulotlar topilmadi
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Product Modal */}
      <ProductModal
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        editingId={editingId}
        formData={formData}
        setFormData={setFormData}
        onSave={handleSave}
        isSaving={saveMutation.isPending}
        brands={brands || []}
        categories={categories || []}
        currentQuantity={currentQuantity}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>O'chirishni tasdiqlang</AlertDialogTitle>
            <AlertDialogDescription>
              Bu mahsulotni o'chirishni xohlaysizmi? Bu amalni qaytarib bo'lmaydi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletingId && deleteMutation.mutate(deletingId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              O'chirish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default ProductsManagement;

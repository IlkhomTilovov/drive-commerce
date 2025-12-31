import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Plus, Pencil, Trash2, Search, Loader2 } from 'lucide-react';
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
import { slugify } from '@/lib/utils';
import CategoryModal from '@/components/admin/CategoryModal';

interface CategoryFormData {
  brand_id: string;
  name_uz: string;
  name_ru: string;
  name_en: string;
  description_uz: string;
  description_ru: string;
  description_en: string;
  image_url: string;
  slug: string;
  seo_title_uz: string;
  seo_title_ru: string;
  seo_title_en: string;
  seo_description_uz: string;
  seo_description_ru: string;
  seo_description_en: string;
  is_active: boolean;
  is_indexable: boolean;
}

const initialFormData: CategoryFormData = {
  brand_id: '',
  name_uz: '',
  name_ru: '',
  name_en: '',
  description_uz: '',
  description_ru: '',
  description_en: '',
  image_url: '',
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

const CategoriesManagement: React.FC = () => {
  const [search, setSearch] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<CategoryFormData>(initialFormData);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: brands } = useQuery({
    queryKey: ['brands-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('brands')
        .select('id, name_uz, is_active')
        .order('name_uz');
      if (error) throw error;
      return data;
    },
  });

  const { data: categories, isLoading } = useQuery({
    queryKey: ['admin-categories', search],
    queryFn: async () => {
      let query = supabase
        .from('categories')
        .select(`*, brand:brands(name_uz)`)
        .order('sort_order', { ascending: true });

      if (search) {
        query = query.or(`name_uz.ilike.%${search}%,name_ru.ilike.%${search}%,name_en.ilike.%${search}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: CategoryFormData & { id?: string }) => {
      const slug = data.slug || slugify(data.name_en || data.name_uz);
      const payload = { ...data, slug };

      if (data.id) {
        const { error } = await supabase.from('categories').update(payload).eq('id', data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('categories').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: (_, __, context) => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      toast({ title: 'Muvaffaqiyatli saqlandi!' });
    },
    onError: (error: Error) => {
      toast({ variant: 'destructive', title: 'Xatolik', description: error.message });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      setIsDeleteOpen(false);
      setDeletingId(null);
      toast({ title: "O'chirildi!" });
    },
    onError: (error: Error) => {
      toast({ variant: 'destructive', title: 'Xatolik', description: error.message });
    },
  });

  const handleEdit = (category: any) => {
    setEditingId(category.id);
    setFormData({
      brand_id: category.brand_id,
      name_uz: category.name_uz,
      name_ru: category.name_ru,
      name_en: category.name_en,
      description_uz: category.description_uz || '',
      description_ru: category.description_ru || '',
      description_en: category.description_en || '',
      image_url: category.image_url || '',
      slug: category.slug || '',
      seo_title_uz: category.seo_title_uz || '',
      seo_title_ru: category.seo_title_ru || '',
      seo_title_en: category.seo_title_en || '',
      seo_description_uz: category.seo_description_uz || '',
      seo_description_ru: category.seo_description_ru || '',
      seo_description_en: category.seo_description_en || '',
      is_active: category.is_active,
      is_indexable: category.is_indexable ?? true,
    });
    setIsDialogOpen(true);
  };

  const handleSave = (continueEditing = false) => {
    saveMutation.mutate({ ...formData, id: editingId || undefined }, {
      onSuccess: () => {
        if (!continueEditing) {
          setIsDialogOpen(false);
          setEditingId(null);
          setFormData(initialFormData);
        }
      },
    });
  };

  return (
    <>
      <Helmet>
        <title>Kategoriyalar | Admin Panel</title>
      </Helmet>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold">Kategoriyalar</h1>
            <p className="text-muted-foreground">Kategoriyalarni boshqarish</p>
          </div>
          <Button
            onClick={() => {
              setEditingId(null);
              setFormData(initialFormData);
              setIsDialogOpen(true);
            }}
            className="gap-2 bg-gradient-primary"
          >
            <Plus className="h-4 w-4" />
            Yangi kategoriya
          </Button>
        </div>

        <Card>
          <CardHeader>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Qidirish..."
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
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nomi (UZ)</TableHead>
                    <TableHead>Brend</TableHead>
                    <TableHead>Holat</TableHead>
                    <TableHead className="text-right">Amallar</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories?.map((category) => (
                    <TableRow key={category.id}>
                      <TableCell className="font-medium">{category.name_uz}</TableCell>
                      <TableCell>{category.brand?.name_uz}</TableCell>
                      <TableCell>
                        <Badge variant={category.is_active ? 'default' : 'secondary'}>
                          {category.is_active ? 'Faol' : 'Nofaol'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(category)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setDeletingId(category.id);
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
                  {categories?.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                        Kategoriyalar topilmadi
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <CategoryModal
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        editingId={editingId}
        formData={formData}
        setFormData={setFormData}
        onSave={handleSave}
        isSaving={saveMutation.isPending}
        brands={brands || []}
      />

      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>O'chirishni tasdiqlang</AlertDialogTitle>
            <AlertDialogDescription>
              Bu kategoriyani o'chirishni xohlaysizmi?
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

export default CategoriesManagement;

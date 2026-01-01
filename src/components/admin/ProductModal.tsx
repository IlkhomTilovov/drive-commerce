import React, { useState, useRef, useCallback } from 'react';
import { Loader2, Upload, X, Image as ImageIcon, Globe, GripVertical, Package, DollarSign } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { slugify, cn, formatPrice } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';

export interface ProductFormData {
  brand_id: string;
  category_id: string;
  name_uz: string;
  name_ru: string;
  name_en: string;
  sku: string;
  purchase_price: string;
  selling_price: string;
  min_stock_level: string;
  description_uz: string;
  description_ru: string;
  description_en: string;
  images: string[];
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

interface Brand {
  id: string;
  name_uz: string;
  is_active: boolean;
}

interface Category {
  id: string;
  name_uz: string;
  brand_id: string;
}

interface ProductModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingId: string | null;
  formData: ProductFormData;
  setFormData: React.Dispatch<React.SetStateAction<ProductFormData>>;
  onSave: (continueEditing?: boolean) => void;
  isSaving: boolean;
  brands: Brand[];
  categories: Category[];
  currentQuantity?: number;
}

const MAX_TITLE_LENGTH = 60;
const MAX_DESCRIPTION_LENGTH = 160;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_FORMATS = ['image/jpeg', 'image/png', 'image/webp'];

const CharacterCounter: React.FC<{ current: number; max: number }> = ({ current, max }) => {
  const percentage = (current / max) * 100;
  const isWarning = percentage >= 80 && percentage < 100;
  const isError = percentage >= 100;

  return (
    <span
      className={cn(
        'text-xs',
        isError ? 'text-destructive' : isWarning ? 'text-yellow-600' : 'text-muted-foreground'
      )}
    >
      {current}/{max}
    </span>
  );
};

const ProductModal: React.FC<ProductModalProps> = ({
  open,
  onOpenChange,
  editingId,
  formData,
  setFormData,
  onSave,
  isSaving,
  brands,
  categories,
  currentQuantity = 0,
}) => {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [seoOpen, setSeoOpen] = useState(false);

  const handleNameEnChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      name_en: value,
      slug: slugify(value),
    }));
  };

  const handleBrandChange = (brandId: string) => {
    setFormData((prev) => ({
      ...prev,
      brand_id: brandId,
      category_id: '', // Reset category when brand changes
    }));
  };

  const filteredCategories = categories.filter((c) => c.brand_id === formData.brand_id);

  const handleFileUpload = async (files: FileList) => {
    const validFiles = Array.from(files).filter((file) => {
      if (!ACCEPTED_FORMATS.includes(file.type)) {
        toast({
          variant: 'destructive',
          title: "Noto'g'ri format",
          description: 'Faqat JPG, PNG, WEBP formatlar qabul qilinadi',
        });
        return false;
      }
      if (file.size > MAX_FILE_SIZE) {
        toast({
          variant: 'destructive',
          title: 'Fayl juda katta',
          description: 'Maksimal fayl hajmi 5MB',
        });
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    setIsUploading(true);
    try {
      const uploadedUrls: string[] = [];

      for (const file of validFiles) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('product-images')
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('product-images')
          .getPublicUrl(fileName);

        uploadedUrls.push(publicUrl);
      }

      setFormData((prev) => ({ ...prev, images: [...prev.images, ...uploadedUrls] }));
      toast({ title: `${uploadedUrls.length} ta rasm yuklandi!` });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Yuklashda xatolik',
        description: error.message,
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveImage = async (index: number) => {
    const imageUrl = formData.images[index];
    try {
      const urlParts = imageUrl.split('/');
      const fileName = urlParts[urlParts.length - 1];
      await supabase.storage.from('product-images').remove([fileName]);
    } catch (error) {
      console.error('Error removing file:', error);
    }
    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const setMainImage = (index: number) => {
    const images = [...formData.images];
    const [mainImage] = images.splice(index, 1);
    images.unshift(mainImage);
    setFormData((prev) => ({ ...prev, images }));
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent, continueEditing = false) => {
    e.preventDefault();

    if (!formData.brand_id || !formData.category_id) {
      toast({ variant: 'destructive', title: 'Xatolik', description: 'Brend va kategoriyani tanlang' });
      return;
    }

    if (!formData.sku.trim()) {
      toast({ variant: 'destructive', title: 'Xatolik', description: 'SKU/Artikulni kiriting' });
      return;
    }

    if (formData.name_uz.length < 2 || formData.name_ru.length < 2 || formData.name_en.length < 2) {
      toast({
        variant: 'destructive',
        title: 'Xatolik',
        description: "Mahsulot nomi kamida 2 ta belgi bo'lishi kerak",
      });
      return;
    }

    onSave(continueEditing);
  };

  const activeBrands = brands.filter((b) => b.is_active);

  const stockStatus = currentQuantity === 0 
    ? 'out' 
    : currentQuantity <= parseInt(formData.min_stock_level || '5') 
    ? 'low' 
    : 'ok';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-full max-w-[950px] flex-col p-0">
        <DialogHeader className="border-b px-6 py-4">
          <DialogTitle className="flex items-center gap-2 text-xl">
            {editingId ? 'Mahsulotni tahrirlash' : "Yangi mahsulot qo'shish"}
            {editingId && (
              <Badge variant="outline" className="ml-2">
                ID: {editingId.slice(0, 8)}...
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={(e) => handleSubmit(e)} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-6 overflow-y-auto px-6 py-4">
            {/* Section 1: Brand & Category Selection */}
            <section>
              <h3 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                  1
                </span>
                Brend va Kategoriya
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>
                    Brend <span className="text-destructive">*</span>
                  </Label>
                  <Select value={formData.brand_id} onValueChange={handleBrandChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Brendni tanlang" />
                    </SelectTrigger>
                    <SelectContent>
                      {activeBrands.map((brand) => (
                        <SelectItem key={brand.id} value={brand.id}>
                          {brand.name_uz}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>
                    Kategoriya <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={formData.category_id}
                    onValueChange={(value) => setFormData({ ...formData, category_id: value })}
                    disabled={!formData.brand_id}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={formData.brand_id ? 'Kategoriyani tanlang' : 'Avval brend tanlang'} />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredCategories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name_uz}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </section>

            <Separator />

            {/* Section 2: Basic Info */}
            <section>
              <h3 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                  2
                </span>
                Asosiy ma'lumotlar
              </h3>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>
                    Nomi (UZ) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    value={formData.name_uz}
                    onChange={(e) => setFormData({ ...formData, name_uz: e.target.value })}
                    placeholder="O'zbek tilida"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>
                    Nomi (RU) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    value={formData.name_ru}
                    onChange={(e) => setFormData({ ...formData, name_ru: e.target.value })}
                    placeholder="На русском"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>
                    Nomi (EN) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    value={formData.name_en}
                    onChange={(e) => handleNameEnChange(e.target.value)}
                    placeholder="In English"
                    required
                  />
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>
                    SKU / Artikul <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                    placeholder="ABC-12345"
                    className="font-mono"
                    required
                  />
                </div>
                {formData.slug && (
                  <div className="flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2 text-sm">
                    <Globe className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">URL:</span>
                    <code className="font-mono text-primary">/product/{formData.slug}</code>
                  </div>
                )}
              </div>
            </section>

            <Separator />

            {/* Section 3: Images */}
            <section>
              <h3 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                  3
                </span>
                Mahsulot rasmlari
                <span className="ml-2 text-xs font-normal text-muted-foreground">(birinchi rasm asosiy)</span>
              </h3>

              <div
                className={cn(
                  'rounded-lg border-2 border-dashed p-4 transition-colors',
                  isDragging ? 'border-primary bg-primary/5' : 'border-border'
                )}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                {formData.images.length > 0 ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                      {formData.images.map((img, index) => (
                        <div
                          key={index}
                          className={cn(
                            'group relative aspect-square overflow-hidden rounded-lg border-2',
                            index === 0 ? 'border-primary' : 'border-border'
                          )}
                        >
                          <img src={img} alt={`Product ${index + 1}`} className="h-full w-full object-cover" />
                          {index === 0 && (
                            <Badge className="absolute left-1 top-1 text-[10px]">Asosiy</Badge>
                          )}
                          <div className="absolute inset-0 flex items-center justify-center gap-1 bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                            {index !== 0 && (
                              <Button
                                type="button"
                                size="icon"
                                variant="secondary"
                                className="h-7 w-7"
                                onClick={() => setMainImage(index)}
                              >
                                <GripVertical className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              type="button"
                              size="icon"
                              variant="destructive"
                              className="h-7 w-7"
                              onClick={() => handleRemoveImage(index)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                    >
                      {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                      + Rasm qo'shish
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-6 text-center">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                      <ImageIcon className="h-6 w-6 text-primary" />
                    </div>
                    <p className="mb-1 text-sm font-medium">
                      {isDragging ? 'Fayllarni shu yerga tashlang' : 'Mahsulot rasmlarini yuklang'}
                    </p>
                    <p className="mb-3 text-xs text-muted-foreground">JPG, PNG, WEBP (max 5MB har biri)</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                    >
                      {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                      + Rasmlar qo'shish
                    </Button>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  multiple
                  className="hidden"
                  onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
                />
              </div>
            </section>

            <Separator />

            {/* Section 4: Pricing */}
            <section>
              <h3 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                  4
                </span>
                Narxlar
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </h3>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Kelish narxi (so'm)</Label>
                  <Input
                    type="number"
                    value={formData.purchase_price}
                    onChange={(e) => setFormData({ ...formData, purchase_price: e.target.value })}
                    placeholder="0"
                    min="0"
                  />
                  <p className="text-xs text-muted-foreground">Ombor uchun (yashirin)</p>
                </div>
                <div className="space-y-2">
                  <Label>
                    Sotish narxi (so'm) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    type="number"
                    value={formData.selling_price}
                    onChange={(e) => setFormData({ ...formData, selling_price: e.target.value })}
                    placeholder="0"
                    min="0"
                    required
                  />
                  <p className="text-xs text-muted-foreground">Saytda ko'rinadigan narx</p>
                </div>
                <div className="rounded-lg border bg-muted/30 p-3">
                  <p className="text-xs text-muted-foreground">Foyda</p>
                  <p className="text-lg font-bold text-green-600">
                    {formatPrice(
                      Math.max(0, parseFloat(formData.selling_price || '0') - parseFloat(formData.purchase_price || '0')),
                      'uz'
                    )}
                  </p>
                </div>
              </div>
            </section>

            <Separator />

            {/* Section 5: Stock */}
            <section>
              <h3 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                  5
                </span>
                Ombor ma'lumotlari
                <Package className="h-4 w-4 text-muted-foreground" />
              </h3>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-lg border bg-muted/30 p-4">
                  <p className="text-xs text-muted-foreground">Joriy zaxira</p>
                  <p className="text-2xl font-bold">{currentQuantity} dona</p>
                  <Badge
                    variant={stockStatus === 'out' ? 'destructive' : stockStatus === 'low' ? 'secondary' : 'default'}
                    className="mt-1"
                  >
                    {stockStatus === 'out' ? 'Tugagan' : stockStatus === 'low' ? 'Kam qoldi' : 'Yetarli'}
                  </Badge>
                </div>
                <div className="space-y-2">
                  <Label>Minimal zaxira darajasi</Label>
                  <Input
                    type="number"
                    value={formData.min_stock_level}
                    onChange={(e) => setFormData({ ...formData, min_stock_level: e.target.value })}
                    placeholder="5"
                    min="0"
                  />
                  <p className="text-xs text-muted-foreground">Bu miqdordan kam bo'lsa ogohlantirish</p>
                </div>
                <div className="flex items-center rounded-lg border bg-yellow-50 p-3 dark:bg-yellow-950/30">
                  <p className="text-xs text-yellow-800 dark:text-yellow-200">
                    ⚠️ Zaxirani o'zgartirish uchun "Kirim" yoki "Chiqim" bo'limlaridan foydalaning
                  </p>
                </div>
              </div>
            </section>

            <Separator />

            {/* Section 6: Description */}
            <section>
              <h3 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                  6
                </span>
                Tavsif
              </h3>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Tavsif (UZ)</Label>
                  <Textarea
                    value={formData.description_uz}
                    onChange={(e) => setFormData({ ...formData, description_uz: e.target.value })}
                    placeholder="O'zbek tilida tavsif..."
                    rows={4}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Tavsif (RU)</Label>
                  <Textarea
                    value={formData.description_ru}
                    onChange={(e) => setFormData({ ...formData, description_ru: e.target.value })}
                    placeholder="Описание на русском..."
                    rows={4}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Tavsif (EN)</Label>
                  <Textarea
                    value={formData.description_en}
                    onChange={(e) => setFormData({ ...formData, description_en: e.target.value })}
                    placeholder="Description in English..."
                    rows={4}
                  />
                </div>
              </div>
            </section>

            <Separator />

            {/* Section 7: SEO (Collapsible) */}
            <Collapsible open={seoOpen} onOpenChange={setSeoOpen}>
              <CollapsibleTrigger asChild>
                <button
                  type="button"
                  className="flex w-full items-center justify-between rounded-lg border bg-muted/30 px-4 py-3 text-left hover:bg-muted/50"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                      7
                    </span>
                    <span className="font-semibold">SEO sozlamalari</span>
                    <Badge variant="secondary">Google uchun muhim</Badge>
                  </div>
                  <ChevronDown className={cn('h-5 w-5 transition-transform', seoOpen && 'rotate-180')} />
                </button>
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-4">
                <div className="space-y-4">
                  {/* Google Preview */}
                  <div className="rounded-lg border bg-card p-4">
                    <p className="mb-2 text-xs font-medium text-muted-foreground">Google'da ko'rinishi:</p>
                    <div className="space-y-1">
                      <p className="text-lg text-blue-600 hover:underline">
                        {formData.seo_title_uz || formData.name_uz || 'Mahsulot nomi'}
                      </p>
                      <p className="text-sm text-green-700">
                        example.uz › product › {formData.slug || 'product-slug'}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {formData.seo_description_uz || formData.description_uz?.substring(0, 160) || "Mahsulot tavsifi bu yerda ko'rinadi..."}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>SEO Slug</Label>
                    <Input
                      value={formData.slug}
                      onChange={(e) => setFormData({ ...formData, slug: slugify(e.target.value) })}
                      className="max-w-md font-mono"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>SEO Title (UZ)</Label>
                        <CharacterCounter current={formData.seo_title_uz.length} max={MAX_TITLE_LENGTH} />
                      </div>
                      <Input
                        value={formData.seo_title_uz}
                        onChange={(e) => setFormData({ ...formData, seo_title_uz: e.target.value })}
                        maxLength={MAX_TITLE_LENGTH}
                        placeholder={formData.name_uz || 'Avtomatik: mahsulot nomi'}
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>SEO Title (RU)</Label>
                        <CharacterCounter current={formData.seo_title_ru.length} max={MAX_TITLE_LENGTH} />
                      </div>
                      <Input
                        value={formData.seo_title_ru}
                        onChange={(e) => setFormData({ ...formData, seo_title_ru: e.target.value })}
                        maxLength={MAX_TITLE_LENGTH}
                        placeholder={formData.name_ru || 'Автоматически: название'}
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>SEO Title (EN)</Label>
                        <CharacterCounter current={formData.seo_title_en.length} max={MAX_TITLE_LENGTH} />
                      </div>
                      <Input
                        value={formData.seo_title_en}
                        onChange={(e) => setFormData({ ...formData, seo_title_en: e.target.value })}
                        maxLength={MAX_TITLE_LENGTH}
                        placeholder={formData.name_en || 'Auto: product name'}
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>SEO Description (UZ)</Label>
                        <CharacterCounter current={formData.seo_description_uz.length} max={MAX_DESCRIPTION_LENGTH} />
                      </div>
                      <Textarea
                        value={formData.seo_description_uz}
                        onChange={(e) => setFormData({ ...formData, seo_description_uz: e.target.value })}
                        rows={2}
                        maxLength={MAX_DESCRIPTION_LENGTH}
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>SEO Description (RU)</Label>
                        <CharacterCounter current={formData.seo_description_ru.length} max={MAX_DESCRIPTION_LENGTH} />
                      </div>
                      <Textarea
                        value={formData.seo_description_ru}
                        onChange={(e) => setFormData({ ...formData, seo_description_ru: e.target.value })}
                        rows={2}
                        maxLength={MAX_DESCRIPTION_LENGTH}
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>SEO Description (EN)</Label>
                        <CharacterCounter current={formData.seo_description_en.length} max={MAX_DESCRIPTION_LENGTH} />
                      </div>
                      <Textarea
                        value={formData.seo_description_en}
                        onChange={(e) => setFormData({ ...formData, seo_description_en: e.target.value })}
                        rows={2}
                        maxLength={MAX_DESCRIPTION_LENGTH}
                      />
                    </div>
                  </div>

                  {/* Google Indexing Toggle */}
                  <div className="flex items-center justify-between rounded-lg border p-4">
                    <div>
                      <p className="font-medium">Google'da indekslash</p>
                      <p className="text-xs text-muted-foreground">
                        {formData.is_indexable ? "Mahsulot Google qidiruv natijalarida ko'rinadi" : "Mahsulot Google'da yashiriladi (noindex)"}
                      </p>
                    </div>
                    <Switch
                      checked={formData.is_indexable}
                      onCheckedChange={(checked) => setFormData({ ...formData, is_indexable: checked })}
                    />
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>

            <Separator />

            {/* Section 8: Status */}
            <section>
              <h3 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                  8
                </span>
                Holat
              </h3>

              <div className="flex items-center gap-3 rounded-lg border p-4">
                <Switch
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <div>
                  <p className="font-medium">{formData.is_active ? 'Faol' : 'Nofaol'}</p>
                  <p className="text-xs text-muted-foreground">
                    {formData.is_active ? "Mahsulot saytda ko'rinadi" : 'Mahsulot saytda yashiriladi'}
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* Footer */}
          <DialogFooter className="border-t px-6 py-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Bekor qilish
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={(e) => handleSubmit(e as any, true)}
              disabled={isSaving}
            >
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Saqlash va davom etish
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Saqlash
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ProductModal;

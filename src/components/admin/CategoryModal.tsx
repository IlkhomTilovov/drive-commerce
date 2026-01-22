import React, { useState, useRef, useCallback } from 'react';
import { Loader2, Upload, X, Image as ImageIcon, Globe } from 'lucide-react';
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
import { slugify, cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';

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

interface Brand {
  id: string;
  name_uz: string;
  is_active: boolean;
}

interface CategoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingId: string | null;
  formData: CategoryFormData;
  setFormData: React.Dispatch<React.SetStateAction<CategoryFormData>>;
  onSave: (continueEditing?: boolean) => void;
  isSaving: boolean;
  brands: Brand[];
}

const MAX_TITLE_LENGTH = 60;
const MAX_DESCRIPTION_LENGTH = 160;
const MAX_FILE_SIZE = 2 * 1024 * 1024;
const ACCEPTED_FORMATS = ['image/jpeg', 'image/png', 'image/svg+xml', 'image/webp'];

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

const WordCounter: React.FC<{ text: string }> = ({ text }) => {
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  return (
    <span className="text-xs text-muted-foreground">
      {wordCount} so'z
    </span>
  );
};

const CategoryModal: React.FC<CategoryModalProps> = ({
  open,
  onOpenChange,
  editingId,
  formData,
  setFormData,
  onSave,
  isSaving,
  brands,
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

  const handleFileUpload = async (file: File) => {
    if (!ACCEPTED_FORMATS.includes(file.type)) {
      toast({
        variant: 'destructive',
        title: "Noto'g'ri format",
        description: 'Faqat JPG, PNG, SVG, WEBP formatlar qabul qilinadi',
      });
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      toast({
        variant: 'destructive',
        title: 'Fayl juda katta',
        description: 'Maksimal fayl hajmi 2MB',
      });
      return;
    }

    setIsUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('category-images')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('category-images')
        .getPublicUrl(fileName);

      setFormData((prev) => ({ ...prev, image_url: publicUrl }));
      toast({ title: 'Rasm yuklandi!' });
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

  const handleRemoveImage = async () => {
    if (formData.image_url) {
      try {
        const urlParts = formData.image_url.split('/');
        const fileName = urlParts[urlParts.length - 1];
        await supabase.storage.from('category-images').remove([fileName]);
      } catch (error) {
        console.error('Error removing file:', error);
      }
    }
    setFormData((prev) => ({ ...prev, image_url: '' }));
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
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  }, []);

  const handleSubmit = (e: React.FormEvent, continueEditing = false) => {
    e.preventDefault();

    if (!formData.brand_id) {
      toast({ variant: 'destructive', title: 'Xatolik', description: 'Brendni tanlang' });
      return;
    }

    if (formData.name_uz.length < 2 || formData.name_ru.length < 2 || formData.name_en.length < 2) {
      toast({
        variant: 'destructive',
        title: 'Xatolik',
        description: "Kategoriya nomi kamida 2 ta belgi bo'lishi kerak",
      });
      return;
    }

    onSave(continueEditing);
  };

  const activeBrands = brands.filter(b => b.is_active);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-full max-w-[900px] flex-col p-0">
        <DialogHeader className="border-b px-6 py-4">
          <DialogTitle className="flex items-center gap-2 text-xl">
            {editingId ? 'Kategoriyani tahrirlash' : "Yangi kategoriya qo'shish"}
            {editingId && (
              <Badge variant="outline" className="ml-2">
                ID: {editingId.slice(0, 8)}...
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={(e) => handleSubmit(e)} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-6 overflow-y-auto px-6 py-4">
            {/* Section 1: Brand Selection */}
            <section>
              <h3 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                  1
                </span>
                Brend tanlash
                <span className="text-destructive">*</span>
              </h3>

              <Select
                value={formData.brand_id}
                onValueChange={(value) => setFormData({ ...formData, brand_id: value })}
              >
                <SelectTrigger className="w-full max-w-md">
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
            </section>

            <Separator />

            {/* Section 2: Basic Information */}
            <section>
              <h3 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                  2
                </span>
                Asosiy ma'lumotlar
              </h3>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="name_uz">
                    Nomi (UZ) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="name_uz"
                    value={formData.name_uz}
                    onChange={(e) => setFormData({ ...formData, name_uz: e.target.value })}
                    placeholder="O'zbek tilida"
                    required
                    minLength={2}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name_ru">
                    Nomi (RU) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="name_ru"
                    value={formData.name_ru}
                    onChange={(e) => setFormData({ ...formData, name_ru: e.target.value })}
                    placeholder="На русском"
                    required
                    minLength={2}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name_en">
                    Nomi (EN) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="name_en"
                    value={formData.name_en}
                    onChange={(e) => handleNameEnChange(e.target.value)}
                    placeholder="In English"
                    required
                    minLength={2}
                  />
                </div>
              </div>

              {formData.slug && (
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2 text-sm">
                  <Globe className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">URL:</span>
                  <code className="font-mono text-primary">/brand/.../category/{formData.slug}</code>
                </div>
              )}
            </section>

            <Separator />

            {/* Section 3: Image Upload */}
            <section>
              <h3 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                  3
                </span>
                Kategoriya rasmi
              </h3>

              <div
                className={cn(
                  'relative rounded-lg border-2 border-dashed p-6 transition-colors',
                  isDragging ? 'border-primary bg-primary/5' : 'border-border',
                  formData.image_url ? 'bg-muted/30' : ''
                )}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                {formData.image_url ? (
                  <div className="flex items-center gap-4">
                    <div className="relative h-24 w-24 overflow-hidden rounded-lg border bg-background">
                      <img
                        src={formData.image_url}
                        alt="Category"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex-1 space-y-2">
                      <p className="text-sm font-medium">Rasm yuklangan</p>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isUploading}
                        >
                          {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                          Almashtirish
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleRemoveImage}
                          className="text-destructive hover:text-destructive"
                        >
                          <X className="mr-2 h-4 w-4" />
                          O'chirish
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-4 text-center">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                      <ImageIcon className="h-6 w-6 text-primary" />
                    </div>
                    <p className="mb-1 text-sm font-medium">
                      {isDragging ? 'Faylni shu yerga tashlang' : 'Rasm yuklash'}
                    </p>
                    <p className="mb-3 text-xs text-muted-foreground">JPG, PNG, SVG, WEBP (max 2MB)</p>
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
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.svg,.webp"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                />
              </div>
            </section>

            <Separator />

            {/* Section 4: Description */}
            <section>
              <h3 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                  4
                </span>
                Kategoriya tavsifi
              </h3>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="description_uz">Tavsif (UZ)</Label>
                    <WordCounter text={formData.description_uz} />
                  </div>
                  <Textarea
                    id="description_uz"
                    value={formData.description_uz}
                    onChange={(e) => setFormData({ ...formData, description_uz: e.target.value })}
                    placeholder="O'zbek tilida tavsif..."
                    rows={4}
                    className="min-h-[100px] resize-y"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="description_ru">Tavsif (RU)</Label>
                    <WordCounter text={formData.description_ru} />
                  </div>
                  <Textarea
                    id="description_ru"
                    value={formData.description_ru}
                    onChange={(e) => setFormData({ ...formData, description_ru: e.target.value })}
                    placeholder="Описание на русском..."
                    rows={4}
                    className="min-h-[100px] resize-y"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="description_en">Tavsif (EN)</Label>
                    <WordCounter text={formData.description_en} />
                  </div>
                  <Textarea
                    id="description_en"
                    value={formData.description_en}
                    onChange={(e) => setFormData({ ...formData, description_en: e.target.value })}
                    placeholder="Description in English..."
                    rows={4}
                    className="min-h-[100px] resize-y"
                  />
                </div>
              </div>
            </section>

            <Separator />

            {/* Section 5: SEO Settings (Collapsible) */}
            <Collapsible open={seoOpen} onOpenChange={setSeoOpen}>
              <CollapsibleTrigger asChild>
                <button
                  type="button"
                  className="flex w-full items-center justify-between rounded-lg border bg-muted/30 px-4 py-3 text-left hover:bg-muted/50"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                      5
                    </span>
                    <span className="font-semibold">SEO sozlamalari</span>
                    <Badge variant="secondary">Google uchun muhim</Badge>
                  </div>
                  <ChevronDown className={cn('h-5 w-5 transition-transform', seoOpen && 'rotate-180')} />
                </button>
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-4">
                <div className="space-y-4">
                  {/* Slug */}
                  <div className="space-y-2">
                    <Label htmlFor="slug">SEO Slug</Label>
                    <Input
                      id="slug"
                      value={formData.slug}
                      onChange={(e) => setFormData({ ...formData, slug: slugify(e.target.value) })}
                      placeholder="kategoriya-nomi"
                      className="max-w-md font-mono"
                    />
                  </div>

                  {/* SEO Titles */}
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
                      />
                    </div>
                  </div>

                  {/* SEO Descriptions */}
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

                  {/* Indexable toggle */}
                  <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-4">
                    <Switch
                      checked={formData.is_indexable}
                      onCheckedChange={(checked) => setFormData({ ...formData, is_indexable: checked })}
                    />
                    <div>
                      <p className="font-medium">Google indeksatsiyasi</p>
                      <p className="text-xs text-muted-foreground">
                        {formData.is_indexable ? 'Sahifa Google tomonidan indekslanadi' : "Sahifa noindex bo'ladi"}
                      </p>
                    </div>
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>

            <Separator />

            {/* Section 6: Status */}
            <section>
              <h3 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                  6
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
                    {formData.is_active
                      ? 'Kategoriya va unga tegishli mahsulotlar saytda ko\'rinadi'
                      : 'Kategoriya va mahsulotlar saytda yashiriladi'}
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

export default CategoryModal;

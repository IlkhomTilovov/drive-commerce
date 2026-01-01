import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPrice } from '@/lib/utils';
import { InlineEdit } from '@/components/InlineEdit';
import { AddToCartButton } from '@/components/cart/AddToCartButton';
import { OptimizedImage } from '@/components/ui/optimized-image';

// Type for public product view (excludes sensitive data)
interface PublicProduct {
  id: string;
  name_uz: string;
  name_ru: string;
  name_en: string;
  slug: string;
  sku: string;
  selling_price: number;
  in_stock: boolean;
  images: string[] | null;
  brand_id: string;
  category_id: string;
  brand?: {
    id: string;
    name_uz: string;
    name_ru: string;
    name_en: string;
    slug: string;
  } | null;
  category?: {
    id: string;
    name_uz: string;
    name_ru: string;
    name_en: string;
    slug: string;
  } | null;
}

export const FeaturedProducts: React.FC = () => {
  const { getLocalizedField, language } = useLanguage();

  const { data: products, isLoading } = useQuery({
    queryKey: ['products-featured'],
    queryFn: async (): Promise<PublicProduct[]> => {
      // Fetch products from secure function (no sensitive data exposed)
      const { data: productsData, error } = await supabase.rpc('get_public_products');

      if (error) throw error;
      if (!productsData || productsData.length === 0) return [];

      // Get latest 8 products (sorted by created_at desc)
      const sortedProducts = [...productsData]
        .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 8);

      const typedProducts = sortedProducts as Array<{
        id: string;
        name_uz: string;
        name_ru: string;
        name_en: string;
        slug: string;
        sku: string;
        selling_price: number;
        in_stock: boolean;
        images: string[] | null;
        brand_id: string;
        category_id: string;
      }>;

      // Fetch related brands and categories
      const brandIds = [...new Set(typedProducts.map(p => p.brand_id))];
      const categoryIds = [...new Set(typedProducts.map(p => p.category_id))];

      const [brandsResult, categoriesResult] = await Promise.all([
        supabase.from('brands').select('id, name_uz, name_ru, name_en, slug').in('id', brandIds),
        supabase.from('categories').select('id, name_uz, name_ru, name_en, slug').in('id', categoryIds)
      ]);

      const brandsMap = new Map(brandsResult.data?.map(b => [b.id, b]) || []);
      const categoriesMap = new Map(categoriesResult.data?.map(c => [c.id, c]) || []);

      return typedProducts.map(product => ({
        ...product,
        brand: brandsMap.get(product.brand_id) || null,
        category: categoriesMap.get(product.category_id) || null
      }));
    },
  });

  const defaults = {
    title: { uz: 'Mahsulotlar', ru: 'Товары', en: 'Products' },
    subtitle: {
      uz: "Eng so'nggi va eng ko'p sotilgan mahsulotlar",
      ru: 'Последние и самые продаваемые товары',
      en: 'Latest and best-selling products',
    },
    viewAll: { uz: 'Barcha mahsulotlar', ru: 'Все товары', en: 'All Products' },
    inStock: { uz: 'Mavjud', ru: 'В наличии', en: 'In Stock' },
    outOfStock: { uz: 'Tugagan', ru: 'Нет в наличии', en: 'Out of Stock' },
    sku: { uz: 'Artikul', ru: 'Артикул', en: 'SKU' },
    noResults: { uz: 'Mahsulotlar topilmadi', ru: 'Товары не найдены', en: 'No products found' },
  };

  return (
    <section className="py-16 lg:py-20 bg-muted/30">
      <div className="container">
        {/* Header */}
        <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="mb-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
              <InlineEdit
                contentKey="products_section_title"
                fallback={defaults.title[language]}
                as="span"
              />
            </h2>
            <p className="text-muted-foreground text-sm sm:text-base">
              <InlineEdit
                contentKey="products_section_subtitle"
                fallback={defaults.subtitle[language]}
                as="span"
              />
            </p>
          </div>
          <Button 
            variant="outline" 
            className="gap-2 rounded-full border-border hover:border-primary hover:text-primary bg-background" 
            asChild
          >
            <Link to="/products">
              <InlineEdit
                contentKey="products_section_view_all"
                fallback={defaults.viewAll[language]}
                as="span"
              />
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {/* Products Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="rounded-xl border border-border bg-card p-4">
                  <Skeleton className="mb-4 aspect-[4/3] rounded-lg" />
                  <Skeleton className="mb-2 h-3 w-1/2" />
                  <Skeleton className="mb-2 h-5 w-3/4" />
                  <Skeleton className="mb-4 h-3 w-2/3" />
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-6 w-20" />
                    <Skeleton className="h-9 w-9 rounded-lg" />
                  </div>
                </div>
              ))
            : products?.map((product) => (
                <div
                  key={product.id}
                  className="group rounded-xl border border-border bg-card overflow-hidden transition-all hover:border-primary/40 hover:shadow-lg"
                >
                  {/* Image */}
                  <Link to={`/product/${product.slug}`} className="block">
                    <div className="relative aspect-[4/3] overflow-hidden bg-muted/50">
                      {product.images && product.images.length > 0 ? (
                        <OptimizedImage
                          src={product.images[0]}
                          alt={getLocalizedField(product as any, 'name')}
                          aspectRatio="4/3"
                          className="transition-transform duration-300 group-hover:scale-105"
                          fallback={
                            <div className="flex h-full items-center justify-center bg-muted">
                              <span className="text-4xl opacity-50">🔧</span>
                            </div>
                          }
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-muted">
                          <span className="text-4xl opacity-50">🔧</span>
                        </div>
                      )}
                      
                      {/* Stock Badge */}
                      <div className="absolute right-3 top-3 z-10">
                        {product.in_stock ? (
                          <Badge className="bg-emerald-500 hover:bg-emerald-500 text-white gap-1 rounded-full px-3 py-1 text-xs font-medium shadow-sm">
                            <Check className="h-3 w-3" />
                            {defaults.inStock[language]}
                          </Badge>
                        ) : (
                          <Badge variant="destructive" className="gap-1 rounded-full px-3 py-1 text-xs font-medium">
                            <X className="h-3 w-3" />
                            {defaults.outOfStock[language]}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </Link>

                  {/* Info */}
                  <div className="p-4">
                    {/* Brand & Category */}
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                      {product.brand && (
                        <span className="font-medium">{getLocalizedField(product.brand as any, 'name')}</span>
                      )}
                      {product.brand && product.category && <span>•</span>}
                      {product.category && (
                        <span>{getLocalizedField(product.category as any, 'name')}</span>
                      )}
                    </div>

                    {/* Product Name */}
                    <Link to={`/product/${product.slug}`}>
                      <h3 className="font-semibold text-foreground leading-tight mb-1 transition-colors group-hover:text-primary line-clamp-2">
                        {getLocalizedField(product as any, 'name')}
                      </h3>
                    </Link>

                    {/* SKU */}
                    <p className="text-xs text-muted-foreground mb-3">
                      {defaults.sku[language]}: {product.sku}
                    </p>

                    {/* Price & Cart */}
                    <div className="flex items-center justify-between pt-2 border-t border-border">
                      <span className="font-display text-lg font-bold text-primary">
                        {formatPrice(product.selling_price, language)}
                      </span>
                      <AddToCartButton
                        product={product}
                        variant="icon"
                        className="h-9 w-9 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              ))}
        </div>

        {/* Empty State */}
        {!isLoading && (!products || products.length === 0) && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
              <span className="text-2xl">📦</span>
            </div>
            <p className="text-muted-foreground">
              <InlineEdit
                contentKey="products_section_no_results"
                fallback={defaults.noResults[language]}
                as="span"
              />
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingCart, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPrice } from '@/lib/utils';

export const FeaturedProducts: React.FC = () => {
  const { t, getLocalizedField, language } = useLanguage();

  const { data: products, isLoading } = useQuery({
    queryKey: ['products-featured'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select(`
          id,
          name_uz,
          name_ru,
          name_en,
          slug,
          sku,
          selling_price,
          quantity,
          images,
          brand_id,
          category_id,
          brand:brands(name_uz, name_ru, name_en, slug),
          category:categories(name_uz, name_ru, name_en, slug)
        `)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(8);

      if (error) throw error;
      return data;
    },
  });

  return (
    <section className="bg-card py-16 lg:py-24">
      <div className="container">
        {/* Header */}
        <div className="mb-12 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div>
            <h2 className="mb-2 font-display text-3xl font-bold">{t('products.title')}</h2>
            <p className="text-muted-foreground">{t('products.subtitle')}</p>
          </div>
          <Button variant="outline" className="gap-2" asChild>
            <Link to="/products">
              {t('products.viewAll')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {/* Products Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="rounded-xl border border-border bg-background p-4">
                  <Skeleton className="mb-4 aspect-square rounded-lg" />
                  <Skeleton className="mb-2 h-4 w-3/4" />
                  <Skeleton className="mb-4 h-3 w-1/2" />
                  <Skeleton className="h-8 w-full" />
                </div>
              ))
            : products?.map((product) => (
                <Link
                  key={product.id}
                  to={`/products/${product.slug}`}
                  className="group rounded-xl border border-border bg-background p-4 transition-all hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5"
                >
                  {/* Image */}
                  <div className="relative mb-4 aspect-square overflow-hidden rounded-lg bg-muted">
                    {product.images && product.images.length > 0 ? (
                      <img
                        src={product.images[0]}
                        alt={getLocalizedField(product, 'name')}
                        className="h-full w-full object-cover transition-transform group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <span className="text-4xl">🔧</span>
                      </div>
                    )}
                    
                    {/* Stock Badge */}
                    <div className="absolute right-2 top-2">
                      {product.quantity > 0 ? (
                        <Badge variant="default" className="bg-success gap-1">
                          <Check className="h-3 w-3" />
                          {t('products.inStock')}
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="gap-1">
                          <X className="h-3 w-3" />
                          {t('products.outOfStock')}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Info */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      {product.brand && (
                        <span>{getLocalizedField(product.brand, 'name')}</span>
                      )}
                      {product.brand && product.category && <span>•</span>}
                      {product.category && (
                        <span>{getLocalizedField(product.category, 'name')}</span>
                      )}
                    </div>

                    <h3 className="font-medium leading-tight transition-colors group-hover:text-primary">
                      {getLocalizedField(product, 'name')}
                    </h3>

                    <p className="text-xs text-muted-foreground">
                      {t('products.sku')}: {product.sku}
                    </p>

                    <div className="flex items-center justify-between pt-2">
                      <span className="font-display text-lg font-bold text-primary">
                        {formatPrice(product.selling_price, language)}
                      </span>
                      <Button size="sm" variant="secondary" className="gap-1">
                        <ShoppingCart className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </Link>
              ))}
        </div>

        {/* Empty State */}
        {!isLoading && (!products || products.length === 0) && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
              <span className="text-2xl">📦</span>
            </div>
            <p className="text-muted-foreground">{t('noResults')}</p>
          </div>
        )}
      </div>
    </section>
  );
};

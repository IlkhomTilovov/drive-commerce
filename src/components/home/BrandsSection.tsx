import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';

export const BrandsSection: React.FC = () => {
  const { t, getLocalizedField } = useLanguage();

  const { data: brands, isLoading } = useQuery({
    queryKey: ['brands-featured'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('brands')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .limit(8);

      if (error) throw error;
      return data;
    },
  });

  return (
    <section className="py-16 lg:py-24">
      <div className="container">
        {/* Header */}
        <div className="mb-12 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div>
            <h2 className="mb-2 font-display text-3xl font-bold">{t('brands.title')}</h2>
            <p className="text-muted-foreground">{t('brands.subtitle')}</p>
          </div>
          <Button variant="outline" className="gap-2" asChild>
            <Link to="/brands">
              {t('brands.viewAll')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {/* Brands Grid */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8">
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="aspect-square rounded-xl" />
              ))
            : brands?.map((brand) => (
                <Link
                  key={brand.id}
                  to={`/brands/${brand.slug}`}
                  className="group flex aspect-square flex-col items-center justify-center rounded-xl border border-border bg-card p-4 transition-all hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5"
                >
                  {brand.logo_url ? (
                    <img
                      src={brand.logo_url}
                      alt={getLocalizedField(brand, 'name')}
                      className="mb-2 h-12 w-12 object-contain transition-transform group-hover:scale-110"
                    />
                  ) : (
                    <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-primary">
                      <span className="font-display text-lg font-bold text-primary-foreground">
                        {getLocalizedField(brand, 'name').charAt(0)}
                      </span>
                    </div>
                  )}
                  <span className="text-center text-sm font-medium text-muted-foreground transition-colors group-hover:text-foreground">
                    {getLocalizedField(brand, 'name')}
                  </span>
                </Link>
              ))}
        </div>

        {/* Empty State */}
        {!isLoading && (!brands || brands.length === 0) && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
              <span className="text-2xl">🚗</span>
            </div>
            <p className="text-muted-foreground">{t('noResults')}</p>
          </div>
        )}
      </div>
    </section>
  );
};

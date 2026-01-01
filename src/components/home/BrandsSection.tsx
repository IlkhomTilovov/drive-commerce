import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { InlineEdit } from '@/components/InlineEdit';
import { OptimizedImage } from '@/components/ui/optimized-image';

export const BrandsSection: React.FC = () => {
  const { language, getLocalizedField } = useLanguage();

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

  const defaults = {
    title: { uz: 'Mashhur brendlar', ru: 'Популярные бренды', en: 'Popular Brands' },
    subtitle: {
      uz: 'Dunyoning eng yirik avtomobil brendlaridan sifatli qismlar',
      ru: 'Качественные запчасти от крупнейших мировых автомобильных брендов',
      en: "Quality parts from the world's largest automotive brands",
    },
    viewAll: { uz: 'Barcha brendlar', ru: 'Все бренды', en: 'All Brands' },
    noResults: { uz: 'Brendlar topilmadi', ru: 'Бренды не найдены', en: 'No brands found' },
  };

  return (
    <section className="py-16 lg:py-20 bg-background">
      <div className="container">
        {/* Header */}
        <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="mb-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
              <InlineEdit
                contentKey="brands_section_title"
                fallback={defaults.title[language]}
                as="span"
              />
            </h2>
            <p className="text-muted-foreground text-sm sm:text-base">
              <InlineEdit
                contentKey="brands_section_subtitle"
                fallback={defaults.subtitle[language]}
                as="span"
              />
            </p>
          </div>
          <Button 
            variant="outline" 
            className="gap-2 rounded-full border-border hover:border-primary hover:text-primary" 
            asChild
          >
            <Link to="/brands">
              <InlineEdit
                contentKey="brands_section_view_all"
                fallback={defaults.viewAll[language]}
                as="span"
              />
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {/* Brands Grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex flex-col items-center justify-center rounded-xl border border-border bg-card p-6">
                  <Skeleton className="h-12 w-12 rounded-lg mb-3" />
                  <Skeleton className="h-4 w-16" />
                </div>
              ))
            : brands?.map((brand) => (
                <Link
                  key={brand.id}
                  to={`/brand/${brand.slug}`}
                  className="group flex flex-col items-center justify-center rounded-xl border border-border bg-card p-5 sm:p-6 transition-all hover:border-primary/40 hover:shadow-md"
                >
                  {brand.logo_url ? (
                    <OptimizedImage
                      src={brand.logo_url}
                      alt={getLocalizedField(brand, 'name')}
                      containerClassName="mb-3 h-10 sm:h-12 w-auto max-w-[80px]"
                      objectFit="contain"
                      className="transition-transform group-hover:scale-110"
                      showBlur={false}
                      fallback={
                        <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-lg bg-muted">
                          <span className="font-display text-lg font-bold text-muted-foreground">
                            {getLocalizedField(brand, 'name').charAt(0)}
                          </span>
                        </div>
                      }
                    />
                  ) : (
                    <div className="mb-3 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-lg bg-muted">
                      <span className="font-display text-lg font-bold text-muted-foreground">
                        {getLocalizedField(brand, 'name').charAt(0)}
                      </span>
                    </div>
                  )}
                  <span className="text-center text-xs font-medium text-foreground sm:text-sm">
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
            <p className="text-muted-foreground">
              <InlineEdit
                contentKey="brands_section_no_results"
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

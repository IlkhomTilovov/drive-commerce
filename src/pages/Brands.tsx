import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ArrowRight } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { InlineEdit } from '@/components/InlineEdit';
import { OptimizedImage } from '@/components/ui/optimized-image';

const Brands: React.FC = () => {
  const { t, getLocalizedField, language } = useLanguage();

  const { data: brands, isLoading } = useQuery({
    queryKey: ['brands'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('brands')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (error) throw error;
      return data;
    },
  });

  const defaults = {
    title: { uz: 'Brendlar', ru: 'Бренды', en: 'Brands' },
    subtitle: {
      uz: 'Dunyoning eng yirik avtomobil brendlaridan sifatli qismlar',
      ru: 'Качественные запчасти от ведущих мировых производителей',
      en: 'Quality parts from world leading manufacturers',
    },
    viewMore: { uz: "Ko'proq", ru: 'Подробнее', en: 'View More' },
    noResults: { uz: 'Brendlar topilmadi', ru: 'Бренды не найдены', en: 'No brands found' },
    noBrandsYet: {
      uz: 'Hozircha brendlar mavjud emas',
      ru: 'Пока нет брендов',
      en: 'No brands available yet',
    },
  };

  const meta = {
    uz: {
      title: 'Brendlar - AutoParts',
      description: 'Dunyoning eng yirik avtomobil brendlaridan sifatli qismlar. Chevrolet, Toyota, Hyundai va boshqa brendlar.',
    },
    ru: {
      title: 'Бренды - AutoParts',
      description: 'Качественные запчасти от ведущих мировых производителей. Chevrolet, Toyota, Hyundai и другие бренды.',
    },
    en: {
      title: 'Brands - AutoParts',
      description: 'Quality parts from world leading manufacturers. Chevrolet, Toyota, Hyundai and other brands.',
    },
  };

  return (
    <>
      <Helmet>
        <title>{meta[language].title}</title>
        <meta name="description" content={meta[language].description} />
      </Helmet>

      <Layout>
        {/* Hero */}
        <section className="border-b border-border bg-gradient-dark py-16">
          <div className="container">
            <h1 className="mb-4 font-display text-4xl font-bold md:text-5xl">
              <InlineEdit
                contentKey="brands_page_title"
                fallback={defaults.title[language]}
                as="span"
              />
            </h1>
            <p className="max-w-2xl text-lg text-muted-foreground">
              <InlineEdit
                contentKey="brands_page_subtitle"
                fallback={defaults.subtitle[language]}
                as="span"
              />
            </p>
          </div>
        </section>

        {/* Brands Grid */}
        <section className="py-12 lg:py-16">
          <div className="container">
            <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {isLoading
                ? Array.from({ length: 8 }).map((_, i) => (
                    <Skeleton key={i} className="aspect-[4/3] rounded-xl" />
                  ))
                : brands?.map((brand) => (
                    <Link
                      key={brand.id}
                      to={`/brand/${brand.slug}`}
                      className="group relative overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5"
                    >
                      {/* Logo/Image */}
                      <div className="aspect-[4/3] overflow-hidden bg-muted/50">
                        {brand.logo_url ? (
                          <OptimizedImage
                            src={brand.logo_url}
                            alt={getLocalizedField(brand, 'name')}
                            aspectRatio="4/3"
                            className="transition-transform duration-300 group-hover:scale-105"
                            fallback={
                              <div className="flex h-full w-full items-center justify-center">
                                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-primary">
                                  <span className="font-display text-2xl font-bold text-primary-foreground">
                                    {getLocalizedField(brand, 'name').charAt(0)}
                                  </span>
                                </div>
                              </div>
                            }
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-primary">
                              <span className="font-display text-2xl font-bold text-primary-foreground">
                                {getLocalizedField(brand, 'name').charAt(0)}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="p-4">
                        <h3 className="mb-2 font-display text-xl font-semibold transition-colors group-hover:text-primary">
                          {getLocalizedField(brand, 'name')}
                        </h3>
                        {getLocalizedField(brand, 'description') && (
                          <p className="mb-3 line-clamp-2 text-sm text-muted-foreground">
                            {getLocalizedField(brand, 'description')}
                          </p>
                        )}

                        {/* Arrow */}
                        <div className="flex items-center gap-1 text-sm font-medium text-primary">
                          <span>{defaults.viewMore[language]}</span>
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </div>
                      </div>
                    </Link>
                  ))}
            </div>

            {/* Empty State */}
            {!isLoading && (!brands || brands.length === 0) && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-muted">
                  <span className="text-4xl">🚗</span>
                </div>
                <h3 className="mb-2 font-display text-xl font-semibold">
                  <InlineEdit
                    contentKey="brands_page_no_results"
                    fallback={defaults.noResults[language]}
                    as="span"
                  />
                </h3>
                <p className="text-muted-foreground">
                  <InlineEdit
                    contentKey="brands_page_no_brands_yet"
                    fallback={defaults.noBrandsYet[language]}
                    as="span"
                  />
                </p>
              </div>
            )}
          </div>
        </section>
      </Layout>
    </>
  );
};

export default Brands;

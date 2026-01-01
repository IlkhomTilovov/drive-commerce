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

const Categories: React.FC = () => {
  const { t, getLocalizedField, language } = useLanguage();

  const { data: categories, isLoading } = useQuery({
    queryKey: ['categories-with-brands'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select(`
          *,
          brand:brands(name_uz, name_ru, name_en, slug)
        `)
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (error) throw error;
      return data;
    },
  });

  const defaults = {
    title: { uz: 'Kategoriyalar', ru: 'Категории', en: 'Categories' },
    subtitle: {
      uz: 'Avtomobil ehtiyot qismlari kategoriyalari',
      ru: 'Категории автозапчастей',
      en: 'Auto spare parts categories',
    },
    viewMore: { uz: "Ko'proq", ru: 'Подробнее', en: 'View More' },
    noResults: { uz: 'Kategoriyalar topilmadi', ru: 'Категории не найдены', en: 'No categories found' },
    noCategoriesYet: {
      uz: 'Hozircha kategoriyalar mavjud emas',
      ru: 'Пока нет категорий',
      en: 'No categories available yet',
    },
  };

  const meta = {
    uz: {
      title: 'Kategoriyalar - AutoParts',
      description: 'Avtomobil ehtiyot qismlari kategoriyalari. Dvigatel qismlari, tormoz tizimlari, yoritish va boshqalar.',
    },
    ru: {
      title: 'Категории - AutoParts',
      description: 'Категории автозапчастей. Детали двигателя, тормозные системы, освещение и другое.',
    },
    en: {
      title: 'Categories - AutoParts',
      description: 'Auto spare parts categories. Engine parts, brake systems, lighting and more.',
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
                contentKey="categories_page_title"
                fallback={defaults.title[language]}
                as="span"
              />
            </h1>
            <p className="max-w-2xl text-lg text-muted-foreground">
              <InlineEdit
                contentKey="categories_page_subtitle"
                fallback={defaults.subtitle[language]}
                as="span"
              />
            </p>
          </div>
        </section>

        {/* Categories Grid */}
        <section className="py-12 lg:py-16">
          <div className="container">
            <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {isLoading
                ? Array.from({ length: 8 }).map((_, i) => (
                    <Skeleton key={i} className="h-40 rounded-xl" />
                  ))
                : categories?.map((category) => (
                    <Link
                      key={category.id}
                      to={`/categories/${category.brand?.slug}/${category.slug}`}
                      className="group relative overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5"
                    >
                      {/* Category Image */}
                      <div className="aspect-[4/3] overflow-hidden bg-muted/50">
                        {category.image_url ? (
                          <img
                            src={category.image_url}
                            alt={getLocalizedField(category, 'name')}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <span className="text-4xl">🔧</span>
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="p-4">
                        <h3 className="mb-1 font-display text-lg font-semibold transition-colors group-hover:text-primary">
                          {getLocalizedField(category, 'name')}
                        </h3>
                        
                        {category.brand && (
                          <p className="mb-3 text-sm text-muted-foreground">
                            {getLocalizedField(category.brand, 'name')}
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
            {!isLoading && (!categories || categories.length === 0) && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-muted">
                  <span className="text-4xl">📂</span>
                </div>
                <h3 className="mb-2 font-display text-xl font-semibold">
                  <InlineEdit
                    contentKey="categories_page_no_results"
                    fallback={defaults.noResults[language]}
                    as="span"
                  />
                </h3>
                <p className="text-muted-foreground">
                  <InlineEdit
                    contentKey="categories_page_no_categories_yet"
                    fallback={defaults.noCategoriesYet[language]}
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

export default Categories;

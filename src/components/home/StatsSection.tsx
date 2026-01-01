import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { InlineEdit } from '@/components/InlineEdit';

export const StatsSection: React.FC = () => {
  const { language } = useLanguage();

  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: async () => {
      const [brandsRes, categoriesRes, productsRes] = await Promise.all([
        supabase.from('brands').select('id', { count: 'exact', head: true }).eq('is_active', true),
        supabase.from('categories').select('id', { count: 'exact', head: true }).eq('is_active', true),
        supabase.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true),
      ]);

      return {
        brands: brandsRes.count || 0,
        categories: categoriesRes.count || 0,
        products: productsRes.count || 0,
      };
    },
  });

  const defaultLabels = {
    brands: { uz: 'Brendlar', ru: 'Брендов', en: 'Brands' },
    categories: { uz: 'Kategoriyalar', ru: 'Категорий', en: 'Categories' },
    products: { uz: 'Mahsulotlar', ru: 'Продуктов', en: 'Products' },
    experience: { uz: 'Yillik tajriba', ru: 'Лет опыта', en: 'Years Experience' },
  };

  return (
    <section className="border-y border-border bg-secondary/30 py-12">
      <div className="container">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {/* Brands stat */}
          <div className="text-center">
            <div className="mb-2 font-display text-4xl font-bold text-primary md:text-5xl">
              {stats?.brands || 0}+
            </div>
            <div className="text-sm text-muted-foreground md:text-base">
              <InlineEdit
                contentKey="stats_brands_label"
                fallback={defaultLabels.brands[language]}
                as="span"
              />
            </div>
          </div>

          {/* Categories stat */}
          <div className="text-center">
            <div className="mb-2 font-display text-4xl font-bold text-primary md:text-5xl">
              {stats?.categories || 0}+
            </div>
            <div className="text-sm text-muted-foreground md:text-base">
              <InlineEdit
                contentKey="stats_categories_label"
                fallback={defaultLabels.categories[language]}
                as="span"
              />
            </div>
          </div>

          {/* Products stat */}
          <div className="text-center">
            <div className="mb-2 font-display text-4xl font-bold text-primary md:text-5xl">
              {stats?.products || 0}+
            </div>
            <div className="text-sm text-muted-foreground md:text-base">
              <InlineEdit
                contentKey="stats_products_label"
                fallback={defaultLabels.products[language]}
                as="span"
              />
            </div>
          </div>

          {/* Experience stat */}
          <div className="text-center">
            <div className="mb-2 font-display text-4xl font-bold text-primary md:text-5xl">
              <InlineEdit
                contentKey="stats_experience_value"
                fallback="10+"
                as="span"
              />
            </div>
            <div className="text-sm text-muted-foreground md:text-base">
              <InlineEdit
                contentKey="stats_experience_label"
                fallback={defaultLabels.experience[language]}
                as="span"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

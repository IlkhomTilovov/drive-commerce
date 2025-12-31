import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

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

  const statsData = [
    {
      value: `${stats?.brands || 0}+`,
      label: language === 'uz' ? 'Brendlar' : language === 'ru' ? 'Брендов' : 'Brands',
    },
    {
      value: `${stats?.categories || 0}+`,
      label: language === 'uz' ? 'Kategoriyalar' : language === 'ru' ? 'Категорий' : 'Categories',
    },
    {
      value: `${stats?.products || 0}+`,
      label: language === 'uz' ? 'Mahsulotlar' : language === 'ru' ? 'Продуктов' : 'Products',
    },
    {
      value: '10+',
      label: language === 'uz' ? 'Yillik tajriba' : language === 'ru' ? 'Лет опыта' : 'Years Experience',
    },
  ];

  return (
    <section className="border-y border-border bg-secondary/30 py-12">
      <div className="container">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {statsData.map((stat, index) => (
            <div key={index} className="text-center">
              <div className="mb-2 font-display text-4xl font-bold text-primary md:text-5xl">
                {stat.value}
              </div>
              <div className="text-sm text-muted-foreground md:text-base">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

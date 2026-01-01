import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Check, X, ShoppingCart, Search } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPrice } from '@/lib/utils';
import { InlineEdit } from '@/components/InlineEdit';

const Products: React.FC = () => {
  const { t, getLocalizedField, language } = useLanguage();
  const [search, setSearch] = useState('');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const { data: brands } = useQuery({
    queryKey: ['brands-filter'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('brands')
        .select('id, name_uz, name_ru, name_en, slug')
        .eq('is_active', true)
        .order('name_en');
      if (error) throw error;
      return data;
    },
  });

  const { data: categories } = useQuery({
    queryKey: ['categories-filter', selectedBrand],
    queryFn: async () => {
      let query = supabase
        .from('categories')
        .select('id, name_uz, name_ru, name_en, slug, brand_id')
        .eq('is_active', true)
        .order('name_en');
      
      if (selectedBrand && selectedBrand !== 'all') {
        query = query.eq('brand_id', selectedBrand);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const { data: products, isLoading } = useQuery({
    queryKey: ['products', search, selectedBrand, selectedCategory],
    queryFn: async () => {
      let query = supabase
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
        .order('created_at', { ascending: false });

      if (selectedBrand && selectedBrand !== 'all') {
        query = query.eq('brand_id', selectedBrand);
      }

      if (selectedCategory && selectedCategory !== 'all') {
        query = query.eq('category_id', selectedCategory);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Filter by search term
      if (search) {
        const searchLower = search.toLowerCase();
        return data.filter((p) =>
          p.name_en.toLowerCase().includes(searchLower) ||
          p.name_ru.toLowerCase().includes(searchLower) ||
          p.name_uz.toLowerCase().includes(searchLower) ||
          p.sku.toLowerCase().includes(searchLower)
        );
      }

      return data;
    },
  });

  const defaults = {
    title: { uz: 'Mahsulotlar', ru: 'Продукты', en: 'Products' },
    subtitle: {
      uz: 'Avtomobil ehtiyot qismlari katalogi',
      ru: 'Каталог автозапчастей',
      en: 'Auto spare parts catalog',
    },
    inStock: { uz: 'Mavjud', ru: 'В наличии', en: 'In Stock' },
    outOfStock: { uz: 'Tugagan', ru: 'Нет в наличии', en: 'Out of Stock' },
    sku: { uz: 'Artikul', ru: 'Артикул', en: 'SKU' },
    all: { uz: 'Hammasi', ru: 'Все', en: 'All' },
    noResults: { uz: 'Natijalar topilmadi', ru: 'Результаты не найдены', en: 'No results found' },
    noProductsFound: {
      uz: 'Mahsulotlar topilmadi',
      ru: 'Продукты не найдены',
      en: 'No products found',
    },
  };

  const meta = {
    uz: {
      title: 'Mahsulotlar - AutoParts',
      description: 'Avtomobil ehtiyot qismlari katalogi. Eng sifatli va original qismlar eng yaxshi narxlarda.',
    },
    ru: {
      title: 'Продукты - AutoParts',
      description: 'Каталог автозапчастей. Самые качественные и оригинальные детали по лучшим ценам.',
    },
    en: {
      title: 'Products - AutoParts',
      description: 'Auto spare parts catalog. The best quality and original parts at the best prices.',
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
                contentKey="products_page_title"
                fallback={defaults.title[language]}
                as="span"
              />
            </h1>
            <p className="max-w-2xl text-lg text-muted-foreground">
              <InlineEdit
                contentKey="products_page_subtitle"
                fallback={defaults.subtitle[language]}
                as="span"
              />
            </p>
          </div>
        </section>

        {/* Filters */}
        <section className="border-b border-border bg-card py-4">
          <div className="container">
            <div className="flex flex-wrap items-center gap-4">
              {/* Search */}
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder={t('nav.search')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Brand Filter */}
              <Select value={selectedBrand} onValueChange={setSelectedBrand}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder={t('nav.brands')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{defaults.all[language]}</SelectItem>
                  {brands?.map((brand) => (
                    <SelectItem key={brand.id} value={brand.id}>
                      {getLocalizedField(brand, 'name')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Category Filter */}
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder={t('nav.categories')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{defaults.all[language]}</SelectItem>
                  {categories?.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {getLocalizedField(category, 'name')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </section>

        {/* Products Grid */}
        <section className="py-12">
          <div className="container">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {isLoading
                ? Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="rounded-xl border border-border bg-card p-4">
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
                      className="group rounded-xl border border-border bg-card p-4 transition-all hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5"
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
                              {defaults.inStock[language]}
                            </Badge>
                          ) : (
                            <Badge variant="destructive" className="gap-1">
                              <X className="h-3 w-3" />
                              {defaults.outOfStock[language]}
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
                          {defaults.sku[language]}: {product.sku}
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
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-muted">
                  <span className="text-4xl">📦</span>
                </div>
                <h3 className="mb-2 font-display text-xl font-semibold">
                  <InlineEdit
                    contentKey="products_page_no_results"
                    fallback={defaults.noResults[language]}
                    as="span"
                  />
                </h3>
                <p className="text-muted-foreground">
                  <InlineEdit
                    contentKey="products_page_no_products_found"
                    fallback={defaults.noProductsFound[language]}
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

export default Products;

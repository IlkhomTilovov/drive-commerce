import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, FolderOpen } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/contexts/LanguageContext';
import { Layout } from '@/components/layout/Layout';
import { Breadcrumb } from '@/components/Breadcrumb';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { OptimizedImage } from '@/components/ui/optimized-image';
import NotFound from './NotFound';

const BrandDetail: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { language, getLocalizedField } = useLanguage();

  // Fetch brand
  const { data: brand, isLoading: brandLoading, error: brandError } = useQuery({
    queryKey: ['brand', slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('brands')
        .select('*')
        .eq('slug', slug)
        .eq('is_active', true)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    enabled: !!slug,
  });

  // Fetch categories for this brand
  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ['brand-categories', brand?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('brand_id', brand!.id)
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (error) throw error;
      return data;
    },
    enabled: !!brand?.id,
  });

  // Fetch product counts for each category
  const { data: productCounts } = useQuery({
    queryKey: ['category-product-counts', brand?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('category_id')
        .eq('brand_id', brand!.id)
        .eq('is_active', true);

      if (error) throw error;

      const counts: Record<string, number> = {};
      data?.forEach((product) => {
        counts[product.category_id] = (counts[product.category_id] || 0) + 1;
      });
      return counts;
    },
    enabled: !!brand?.id,
  });

  const texts = {
    categories: {
      uz: 'Kategoriyalar',
      ru: 'Категории',
      en: 'Categories',
    },
    products: {
      uz: 'mahsulot',
      ru: 'товаров',
      en: 'products',
    },
    viewProducts: {
      uz: "Mahsulotlarni ko'rish",
      ru: 'Смотреть товары',
      en: 'View Products',
    },
    noCategories: {
      uz: 'Bu brend uchun kategoriyalar topilmadi',
      ru: 'Категории для этого бренда не найдены',
      en: 'No categories found for this brand',
    },
    brands: {
      uz: 'Brendlar',
      ru: 'Бренды',
      en: 'Brands',
    },
  };

  if (brandLoading) {
    return (
      <Layout>
        <div className="container py-12">
          <Skeleton className="h-8 w-64 mb-4" />
          <Skeleton className="h-6 w-96 mb-8" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-48 rounded-xl" />
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  if (brandError || !brand) {
    return <NotFound />;
  }

  const brandName = getLocalizedField(brand, 'name');
  const seoTitle = getLocalizedField(brand, 'seo_title') || brandName;
  const seoDescription = getLocalizedField(brand, 'seo_description') || getLocalizedField(brand, 'description');

  return (
    <Layout>
      <Helmet>
        <title>{seoTitle}</title>
        <meta name="description" content={seoDescription || ''} />
      </Helmet>

      {/* Hero Section */}
      <section className="bg-gradient-dark py-12 lg:py-16">
        <div className="container">
          <Breadcrumb
            items={[
              { label: texts.brands[language], href: '/brands' },
              { label: brandName },
            ]}
          />

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            {brand.logo_url ? (
              <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-xl bg-card border border-border p-4 flex items-center justify-center">
                <OptimizedImage
                  src={brand.logo_url}
                  alt={brandName}
                  objectFit="contain"
                  priority
                  showBlur={false}
                />
              </div>
            ) : (
              <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-xl bg-gradient-primary flex items-center justify-center">
                <span className="font-display text-3xl font-bold text-primary-foreground">
                  {brandName.charAt(0)}
                </span>
              </div>
            )}

            <div>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-2">
                {brandName}
              </h1>
              {getLocalizedField(brand, 'description') && (
                <p className="text-muted-foreground max-w-2xl">
                  {getLocalizedField(brand, 'description')}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-12 lg:py-16">
        <div className="container">
          <h2 className="font-display text-2xl font-bold text-foreground mb-8">
            {texts.categories[language]}
          </h2>

          {categoriesLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-48 rounded-xl" />
              ))}
            </div>
          ) : categories && categories.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category) => {
                const categoryName = getLocalizedField(category, 'name');
                const categoryDescription = getLocalizedField(category, 'description');
                const productCount = productCounts?.[category.id] || 0;

                return (
                  <Link
                    key={category.id}
                    to={`/brand/${brand.slug}/category/${category.slug}`}
                    className="group rounded-xl border border-border bg-card p-6 transition-all hover:border-primary/40 hover:shadow-lg"
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <FolderOpen className="h-6 w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-foreground text-lg mb-1 group-hover:text-primary transition-colors">
                          {categoryName}
                        </h3>
                        {categoryDescription && (
                          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                            {categoryDescription}
                          </p>
                        )}
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">
                            {productCount} {texts.products[language]}
                          </span>
                          <ArrowRight className="h-4 w-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <FolderOpen className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground">{texts.noCategories[language]}</p>
              <Button variant="outline" className="mt-4" asChild>
                <Link to="/brands">{texts.brands[language]}</Link>
              </Button>
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default BrandDetail;

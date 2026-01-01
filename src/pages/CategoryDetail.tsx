import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useQuery } from '@tanstack/react-query';
import { Check, X, ShoppingCart, Package } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/contexts/LanguageContext';
import { Layout } from '@/components/layout/Layout';
import { Breadcrumb } from '@/components/Breadcrumb';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/lib/utils';
import { OptimizedImage } from '@/components/ui/optimized-image';
import NotFound from './NotFound';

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
}

const CategoryDetail: React.FC = () => {
  const { brandSlug, categorySlug } = useParams<{ brandSlug: string; categorySlug: string }>();
  const { language, getLocalizedField } = useLanguage();

  // Fetch brand
  const { data: brand, isLoading: brandLoading } = useQuery({
    queryKey: ['brand', brandSlug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('brands')
        .select('*')
        .eq('slug', brandSlug)
        .eq('is_active', true)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    enabled: !!brandSlug,
  });

  // Fetch category
  const { data: category, isLoading: categoryLoading, error: categoryError } = useQuery({
    queryKey: ['category', categorySlug, brand?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('slug', categorySlug)
        .eq('brand_id', brand!.id)
        .eq('is_active', true)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    enabled: !!categorySlug && !!brand?.id,
  });

  // Fetch products for this brand + category (using secure function - no sensitive data)
  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ['category-products', brand?.id, category?.id],
    queryFn: async (): Promise<PublicProduct[]> => {
      const { data, error } = await supabase.rpc('get_public_products');

      if (error) throw error;
      
      // Filter by brand and category
      const filtered = (data || []).filter((p: any) => 
        p.brand_id === brand!.id && p.category_id === category!.id
      );
      
      return filtered as PublicProduct[];
    },
    enabled: !!brand?.id && !!category?.id,
  });

  const texts = {
    products: {
      uz: 'Mahsulotlar',
      ru: 'Товары',
      en: 'Products',
    },
    inStock: {
      uz: 'Mavjud',
      ru: 'В наличии',
      en: 'In Stock',
    },
    outOfStock: {
      uz: 'Tugagan',
      ru: 'Нет в наличии',
      en: 'Out of Stock',
    },
    sku: {
      uz: 'Artikul',
      ru: 'Артикул',
      en: 'SKU',
    },
    noProducts: {
      uz: 'Bu kategoriyada mahsulotlar topilmadi',
      ru: 'В этой категории товары не найдены',
      en: 'No products found in this category',
    },
    brands: {
      uz: 'Brendlar',
      ru: 'Бренды',
      en: 'Brands',
    },
    backToBrand: {
      uz: 'Brendga qaytish',
      ru: 'Вернуться к бренду',
      en: 'Back to Brand',
    },
  };

  const isLoading = brandLoading || categoryLoading;

  if (isLoading) {
    return (
      <Layout>
        <div className="container py-12">
          <Skeleton className="h-8 w-64 mb-4" />
          <Skeleton className="h-6 w-96 mb-8" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-80 rounded-xl" />
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  if (!brand || !category || categoryError) {
    return <NotFound />;
  }

  const brandName = getLocalizedField(brand, 'name');
  const categoryName = getLocalizedField(category, 'name');
  const seoTitle = getLocalizedField(category, 'seo_title') || `${categoryName} - ${brandName}`;
  const seoDescription = getLocalizedField(category, 'seo_description') || getLocalizedField(category, 'description');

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
              { label: brandName, href: `/brand/${brand.slug}` },
              { label: categoryName },
            ]}
          />

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            {brand.logo_url && (
              <div className="h-14 w-14 rounded-lg bg-card border border-border p-2 flex items-center justify-center">
                <OptimizedImage
                  src={brand.logo_url}
                  alt={brandName}
                  objectFit="contain"
                  showBlur={false}
                  priority
                />
              </div>
            )}
            <div>
              <p className="text-sm text-primary font-medium mb-1">{brandName}</p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground">
                {categoryName}
              </h1>
              {getLocalizedField(category, 'description') && (
                <p className="text-muted-foreground mt-2 max-w-2xl">
                  {getLocalizedField(category, 'description')}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Products Section */}
      <section className="py-12 lg:py-16">
        <div className="container">
          <h2 className="font-display text-2xl font-bold text-foreground mb-8">
            {texts.products[language]} ({products?.length || 0})
          </h2>

          {productsLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-80 rounded-xl" />
              ))}
            </div>
          ) : products && products.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => {
                const productName = getLocalizedField(product as any, 'name');

                return (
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
                            alt={productName}
                            aspectRatio="4/3"
                            className="transition-transform duration-300 group-hover:scale-105"
                            fallback={
                              <div className="flex h-full items-center justify-center bg-muted">
                                <Package className="h-12 w-12 text-muted-foreground/50" />
                              </div>
                            }
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center bg-muted">
                            <Package className="h-12 w-12 text-muted-foreground/50" />
                          </div>
                        )}
                        
                        {/* Stock Badge */}
                        <div className="absolute right-3 top-3 z-10">
                          {product.in_stock ? (
                            <Badge className="bg-emerald-500 hover:bg-emerald-500 text-white gap-1 rounded-full px-3 py-1 text-xs font-medium">
                              <Check className="h-3 w-3" />
                              {texts.inStock[language]}
                            </Badge>
                          ) : (
                            <Badge variant="destructive" className="gap-1 rounded-full px-3 py-1 text-xs font-medium">
                              <X className="h-3 w-3" />
                              {texts.outOfStock[language]}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </Link>

                    {/* Info */}
                    <div className="p-4">
                      <Link to={`/product/${product.slug}`}>
                        <h3 className="font-semibold text-foreground leading-tight mb-1 group-hover:text-primary transition-colors line-clamp-2">
                          {productName}
                        </h3>
                      </Link>

                      <p className="text-xs text-muted-foreground mb-3">
                        {texts.sku[language]}: {product.sku}
                      </p>

                      <div className="flex items-center justify-between pt-2 border-t border-border">
                        <span className="font-display text-lg font-bold text-primary">
                          {formatPrice(product.selling_price, language)}
                        </span>
                        <Button 
                          size="icon" 
                          variant="outline" 
                          className="h-9 w-9 rounded-lg border-border hover:border-primary hover:bg-primary hover:text-primary-foreground"
                        >
                          <ShoppingCart className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <Package className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground mb-4">{texts.noProducts[language]}</p>
              <Button variant="outline" asChild>
                <Link to={`/brand/${brand.slug}`}>{texts.backToBrand[language]}</Link>
              </Button>
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default CategoryDetail;

import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useQuery } from '@tanstack/react-query';
import { Check, X, Phone, ChevronLeft, ChevronRight, Package } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/contexts/LanguageContext';
import { Layout } from '@/components/layout/Layout';
import { Breadcrumb } from '@/components/Breadcrumb';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AddToCartButton } from '@/components/cart/AddToCartButton';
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
  description_uz: string | null;
  description_ru: string | null;
  description_en: string | null;
  seo_title_uz: string | null;
  seo_title_ru: string | null;
  seo_title_en: string | null;
  seo_description_uz: string | null;
  seo_description_ru: string | null;
  seo_description_en: string | null;
  brand_id: string;
  category_id: string;
  brand?: {
    id: string;
    name_uz: string;
    name_ru: string;
    name_en: string;
    slug: string;
    logo_url: string | null;
  } | null;
  category?: {
    id: string;
    name_uz: string;
    name_ru: string;
    name_en: string;
    slug: string;
  } | null;
}

const ProductDetail: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { language, getLocalizedField } = useLanguage();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  // Fetch product with brand and category (using public view - no sensitive data)
  const { data: product, isLoading, error } = useQuery({
    queryKey: ['product-detail', slug],
    queryFn: async (): Promise<PublicProduct | null> => {
      // Get products from secure function (no sensitive data exposed)
      const { data: allProducts, error: productError } = await supabase
        .rpc('get_public_products');

      if (productError) throw productError;
      
      // Find product by slug
      const productData = allProducts?.find((p: any) => p.slug === slug);
      if (!productData) return null;

      const typedProduct = productData as {
        id: string;
        name_uz: string;
        name_ru: string;
        name_en: string;
        slug: string;
        sku: string;
        selling_price: number;
        in_stock: boolean;
        images: string[] | null;
        description_uz: string | null;
        description_ru: string | null;
        description_en: string | null;
        seo_title_uz: string | null;
        seo_title_ru: string | null;
        seo_title_en: string | null;
        seo_description_uz: string | null;
        seo_description_ru: string | null;
        seo_description_en: string | null;
        brand_id: string;
        category_id: string;
      };

      // Fetch brand and category separately
      const [brandResult, categoryResult] = await Promise.all([
        supabase.from('brands').select('id, name_uz, name_ru, name_en, slug, logo_url').eq('id', typedProduct.brand_id).maybeSingle(),
        supabase.from('categories').select('id, name_uz, name_ru, name_en, slug').eq('id', typedProduct.category_id).maybeSingle()
      ]);

      return {
        ...typedProduct,
        brand: brandResult.data,
        category: categoryResult.data
      };
    },
    enabled: !!slug,
  });

  const texts = {
    inStock: { uz: 'Mavjud', ru: 'В наличии', en: 'In Stock' },
    outOfStock: { uz: 'Tugagan', ru: 'Нет в наличии', en: 'Out of Stock' },
    sku: { uz: 'Artikul', ru: 'Артикул', en: 'SKU' },
    brand: { uz: 'Brend', ru: 'Бренд', en: 'Brand' },
    category: { uz: 'Kategoriya', ru: 'Категория', en: 'Category' },
    availability: { uz: 'Mavjudlik', ru: 'Наличие', en: 'Availability' },
    available: { uz: 'Mavjud', ru: 'В наличии', en: 'Available' },
    notAvailable: { uz: 'Mavjud emas', ru: 'Нет в наличии', en: 'Not Available' },
    description: { uz: 'Tavsif', ru: 'Описание', en: 'Description' },
    callUs: { uz: "Bog'lanish", ru: 'Позвонить', en: 'Call Us' },
    brands: { uz: 'Brendlar', ru: 'Бренды', en: 'Brands' },
    price: { uz: 'Narxi', ru: 'Цена', en: 'Price' },
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="container py-12">
          <div className="grid gap-8 lg:grid-cols-2">
            <Skeleton className="aspect-square rounded-xl" />
            <div className="space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-12 w-1/3" />
              <Skeleton className="h-24 w-full" />
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !product) {
    return <NotFound />;
  }

  const productName = getLocalizedField(product as any, 'name');
  const brandName = product.brand ? getLocalizedField(product.brand as any, 'name') : '';
  const categoryName = product.category ? getLocalizedField(product.category as any, 'name') : '';
  const description = getLocalizedField(product as any, 'description');
  const seoTitle = getLocalizedField(product as any, 'seo_title') || productName;
  const seoDescription = getLocalizedField(product as any, 'seo_description') || description;

  const images = product.images && product.images.length > 0 ? product.images : [];

  const handlePrevImage = () => {
    setSelectedImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    setSelectedImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  return (
    <Layout>
      <Helmet>
        <title>{seoTitle}</title>
        <meta name="description" content={seoDescription || ''} />
        <meta property="og:title" content={seoTitle} />
        <meta property="og:description" content={seoDescription || ''} />
        {images[0] && <meta property="og:image" content={images[0]} />}
      </Helmet>

      <div className="container py-8 lg:py-12">
        {/* Breadcrumb */}
        <Breadcrumb
          items={[
            { label: texts.brands[language], href: '/brands' },
            ...(product.brand ? [{ label: brandName, href: `/brand/${product.brand.slug}` }] : []),
            ...(product.brand && product.category 
              ? [{ label: categoryName, href: `/brand/${product.brand.slug}/category/${product.category.slug}` }] 
              : []),
            { label: productName },
          ]}
        />

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          {/* Image Gallery */}
          <div className="space-y-4">
            {/* Main Image */}
            <div className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-muted">
              {images.length > 0 ? (
                <>
                  <OptimizedImage
                    src={images[selectedImageIndex]}
                    alt={productName}
                    aspectRatio="1/1"
                    priority={selectedImageIndex === 0}
                    className="h-full w-full"
                    fallback={
                      <div className="flex h-full items-center justify-center">
                        <Package className="h-24 w-24 text-muted-foreground/30" />
                      </div>
                    }
                  />
                  {images.length > 1 && (
                    <>
                      <button
                        onClick={handlePrevImage}
                        className="absolute left-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-background/80 backdrop-blur-sm border border-border flex items-center justify-center hover:bg-background transition-colors z-10"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        onClick={handleNextImage}
                        className="absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-background/80 backdrop-blur-sm border border-border flex items-center justify-center hover:bg-background transition-colors z-10"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </>
                  )}
                </>
              ) : (
                <div className="flex h-full items-center justify-center">
                  <Package className="h-24 w-24 text-muted-foreground/30" />
                </div>
              )}

              {/* Stock Badge */}
              <div className="absolute left-3 top-3">
                {product.in_stock ? (
                  <Badge className="bg-emerald-500 hover:bg-emerald-500 text-white gap-1 rounded-full px-4 py-1.5 text-sm font-medium">
                    <Check className="h-4 w-4" />
                    {texts.inStock[language]}
                  </Badge>
                ) : (
                  <Badge variant="destructive" className="gap-1 rounded-full px-4 py-1.5 text-sm font-medium">
                    <X className="h-4 w-4" />
                    {texts.outOfStock[language]}
                  </Badge>
                )}
              </div>
            </div>

            {/* Thumbnails - Lazy loaded */}
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {images.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImageIndex(index)}
                    className={`shrink-0 h-20 w-20 rounded-lg overflow-hidden border-2 transition-colors ${
                      index === selectedImageIndex
                        ? 'border-primary'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <OptimizedImage
                      src={image}
                      alt={`${productName} ${index + 1}`}
                      aspectRatio="1/1"
                      showBlur={false}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            {/* Brand & Category Tags */}
            <div className="flex flex-wrap gap-2">
              {product.brand && (
                <Link
                  to={`/brand/${product.brand.slug}`}
                  className="inline-flex items-center gap-2 rounded-full bg-muted px-4 py-1.5 text-sm font-medium hover:bg-muted/80 transition-colors"
                >
                  {product.brand.logo_url && (
                    <OptimizedImage 
                      src={product.brand.logo_url} 
                      alt={brandName} 
                      containerClassName="h-4 w-auto"
                      objectFit="contain"
                      showBlur={false}
                    />
                  )}
                  {brandName}
                </Link>
              )}
              {product.category && product.brand && (
                <Link
                  to={`/brand/${product.brand.slug}/category/${product.category.slug}`}
                  className="inline-flex items-center rounded-full bg-muted px-4 py-1.5 text-sm font-medium hover:bg-muted/80 transition-colors"
                >
                  {categoryName}
                </Link>
              )}
            </div>

            {/* Product Name */}
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-foreground">
              {productName}
            </h1>

            {/* SKU */}
            <p className="text-muted-foreground">
              {texts.sku[language]}: <span className="font-mono font-medium text-foreground">{product.sku}</span>
            </p>

            {/* Price */}
            <div className="rounded-xl bg-muted/50 border border-border p-6">
              <p className="text-sm text-muted-foreground mb-1">{texts.price[language]}</p>
              <p className="font-display text-4xl font-bold text-primary">
                {formatPrice(product.selling_price, language)}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <AddToCartButton
                product={product}
                variant="full"
                size="lg"
                className="flex-1"
              />
              <Button size="lg" variant="outline" className="flex-1 gap-2">
                <Phone className="h-5 w-5" />
                {texts.callUs[language]}
              </Button>
            </div>

            {/* Description */}
            {description && (
              <div className="pt-6 border-t border-border">
                <h2 className="font-display text-xl font-semibold text-foreground mb-4">
                  {texts.description[language]}
                </h2>
                <div className="prose prose-sm max-w-none text-muted-foreground">
                  <p className="whitespace-pre-line">{description}</p>
                </div>
              </div>
            )}

            {/* Specifications */}
            <div className="pt-6 border-t border-border">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg bg-muted/30 p-4">
                  <p className="text-xs text-muted-foreground mb-1">{texts.brand[language]}</p>
                  <p className="font-medium text-foreground">{brandName || '-'}</p>
                </div>
                <div className="rounded-lg bg-muted/30 p-4">
                  <p className="text-xs text-muted-foreground mb-1">{texts.category[language]}</p>
                  <p className="font-medium text-foreground">{categoryName || '-'}</p>
                </div>
                <div className="rounded-lg bg-muted/30 p-4">
                  <p className="text-xs text-muted-foreground mb-1">{texts.sku[language]}</p>
                  <p className="font-mono font-medium text-foreground">{product.sku}</p>
                </div>
                <div className="rounded-lg bg-muted/30 p-4">
                  <p className="text-xs text-muted-foreground mb-1">{texts.availability[language]}</p>
                  <p className="font-medium text-foreground">
                    {product.in_stock ? texts.available[language] : texts.notAvailable[language]}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default ProductDetail;

import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Truck, Shield, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { InlineEdit } from '@/components/InlineEdit';
import heroImage from '@/assets/hero-auto-parts.png';

// Preload hero image for instant display
const preloadHeroImage = () => {
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = heroImage;
  link.fetchPriority = 'high';
  document.head.appendChild(link);
};

export const HeroSection: React.FC = () => {
  const { language } = useLanguage();

  const featureDefaults = {
    feature1_title: language === 'uz' ? 'Bepul yetkazish' : language === 'ru' ? 'Бесплатная доставка' : 'Free Delivery',
    feature1_subtitle: language === 'uz' ? "Toshkent bo'ylab" : language === 'ru' ? 'По Ташкенту' : 'Within Tashkent',
    feature2_title: 'Original',
    feature2_subtitle: language === 'uz' ? 'Sifat kafolati' : language === 'ru' ? 'Гарантия качества' : 'Quality Guarantee',
    feature3_title: language === 'uz' ? '1000+ ranglar' : language === 'ru' ? '1000+ позиций' : '1000+ Items',
    feature3_subtitle: language === 'uz' ? 'Keng tanlov' : language === 'ru' ? 'Широкий выбор' : 'Wide Selection',
  };

  const defaults = {
    badge: language === 'uz' ? 'Premium sifat' : language === 'ru' ? 'Премиум качество' : 'Premium Quality',
    title_line1: language === 'uz' ? 'Avto ehtiyot qismlar' : language === 'ru' ? 'Автозапчасти' : 'Auto Parts',
    title_line2: language === 'uz' ? 'Ishonch, sifat va' : language === 'ru' ? 'Доверие, качество и' : 'Trust, quality and',
    title_line3: language === 'uz' ? "to'liq tanlov" : language === 'ru' ? 'полный выбор' : 'full selection',
    subtitle: language === 'uz' 
      ? "Dvigateldan tortib kuzovgacha — minglab original va sifatli analog zapchastlar. Tez yetkazib berish, qulay narxlar."
      : language === 'ru'
      ? "От двигателя до кузова — тысячи оригинальных и качественных аналоговых запчастей. Быстрая доставка, выгодные цены."
      : "From engine to body — thousands of original and quality analog parts. Fast delivery, great prices.",
    cta_primary: language === 'uz' ? 'Xarid qilish' : language === 'ru' ? 'Купить' : 'Shop Now',
    cta_secondary: language === 'uz' ? "Katalogni ko'rish" : language === 'ru' ? 'Смотреть каталог' : 'View Catalog',
  };

  // Preload hero image on mount
  useEffect(() => {
    preloadHeroImage();
  }, []);

  return (
    <section className="relative min-h-[90vh] flex items-center overflow-hidden">
      {/* Background Image - Priority loaded with eager loading */}
      <div className="absolute inset-0">
        <img 
          src={heroImage}
          alt="Auto Parts Hero Background"
          loading="eager"
          decoding="sync"
          fetchPriority="high"
          className="h-full w-full object-cover object-center"
        />
      </div>
      
      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-background via-background/95 to-background/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-background/40" />
      
      {/* Subtle noise texture */}
      <div className="absolute inset-0 opacity-[0.03]" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
      }} />

      <div className="container relative z-10 py-16 lg:py-24">
        <div className="max-w-2xl">
          {/* Badge */}
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary/10 border border-primary/20 px-4 py-2 animate-fade-in backdrop-blur-sm">
            <span className="text-primary">✨</span>
            <InlineEdit 
              contentKey="hero_badge" 
              fallback={defaults.badge}
              className="text-sm font-medium text-primary"
            />
          </div>

          {/* Title */}
          <h1 className="mb-6 font-display text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl animate-slide-up leading-[1.1]">
            <InlineEdit 
              contentKey="hero_title_line1" 
              fallback={defaults.title_line1}
              as="span"
              className="text-foreground block"
            />
            <InlineEdit 
              contentKey="hero_title_line2" 
              fallback={defaults.title_line2}
              as="span"
              className="text-primary block"
            />
            <InlineEdit 
              contentKey="hero_title_line3" 
              fallback={defaults.title_line3}
              as="span"
              className="text-primary block"
            />
          </h1>

          {/* Subtitle */}
          <div className="mb-8 max-w-lg animate-slide-up" style={{ animationDelay: '0.1s' }}>
            <InlineEdit 
              contentKey="hero_subtitle" 
              fallback={defaults.subtitle}
              as="p"
              multiline
              className="text-base sm:text-lg text-muted-foreground"
            />
          </div>

          {/* CTA Buttons */}
          <div className="mb-12 flex flex-wrap items-center gap-4 animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <Button 
              size="lg" 
              className="group gap-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-8 shadow-lg shadow-primary/25 transition-all hover:shadow-xl hover:shadow-primary/30" 
              asChild
            >
              <Link to="/products">
                <InlineEdit 
                  contentKey="hero_cta_primary" 
                  fallback={defaults.cta_primary}
                />
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
            <Button 
              size="lg" 
              variant="ghost" 
              className="text-foreground hover:text-primary hover:bg-transparent px-6" 
              asChild
            >
              <Link to="/categories">
                <InlineEdit 
                  contentKey="hero_cta_secondary" 
                  fallback={defaults.cta_secondary}
                />
              </Link>
            </Button>
          </div>

          {/* Features */}
          <div className="flex flex-wrap items-start gap-6 sm:gap-10 animate-fade-in" style={{ animationDelay: '0.3s' }}>
            {/* Feature 1 */}
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 border border-primary/20">
                <Truck className="h-5 w-5 text-primary" />
              </div>
              <div>
                <InlineEdit 
                  contentKey="hero_feature1_title" 
                  fallback={featureDefaults.feature1_title}
                  as="p"
                  className="text-sm font-semibold text-foreground"
                />
                <InlineEdit 
                  contentKey="hero_feature1_subtitle" 
                  fallback={featureDefaults.feature1_subtitle}
                  as="p"
                  className="text-xs text-muted-foreground"
                />
              </div>
            </div>

            {/* Feature 2 */}
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 border border-primary/20">
                <Shield className="h-5 w-5 text-primary" />
              </div>
              <div>
                <InlineEdit 
                  contentKey="hero_feature2_title" 
                  fallback={featureDefaults.feature2_title}
                  as="p"
                  className="text-sm font-semibold text-foreground"
                />
                <InlineEdit 
                  contentKey="hero_feature2_subtitle" 
                  fallback={featureDefaults.feature2_subtitle}
                  as="p"
                  className="text-xs text-muted-foreground"
                />
              </div>
            </div>

            {/* Feature 3 */}
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 border border-primary/20">
                <Package className="h-5 w-5 text-primary" />
              </div>
              <div>
                <InlineEdit 
                  contentKey="hero_feature3_title" 
                  fallback={featureDefaults.feature3_title}
                  as="p"
                  className="text-sm font-semibold text-foreground"
                />
                <InlineEdit 
                  contentKey="hero_feature3_subtitle" 
                  fallback={featureDefaults.feature3_subtitle}
                  as="p"
                  className="text-xs text-muted-foreground"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background to-transparent" />
    </section>
  );
};

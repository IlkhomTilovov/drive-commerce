import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Truck, Shield, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import heroImage from '@/assets/hero-auto-parts.png';

export const HeroSection: React.FC = () => {
  const { t, language } = useLanguage();

  const features = [
    {
      icon: Truck,
      title: language === 'uz' ? 'Bepul yetkazish' : language === 'ru' ? 'Бесплатная доставка' : 'Free Delivery',
      subtitle: language === 'uz' ? "Toshkent bo'ylab" : language === 'ru' ? 'По Ташкенту' : 'Within Tashkent',
    },
    {
      icon: Shield,
      title: 'Original',
      subtitle: language === 'uz' ? 'Sifat kafolati' : language === 'ru' ? 'Гарантия качества' : 'Quality Guarantee',
    },
    {
      icon: Package,
      title: language === 'uz' ? '1000+ ranglar' : language === 'ru' ? '1000+ позиций' : '1000+ Items',
      subtitle: language === 'uz' ? 'Keng tanlov' : language === 'ru' ? 'Широкий выбор' : 'Wide Selection',
    },
  ];

  return (
    <section className="relative min-h-[90vh] flex items-center overflow-hidden">
      {/* Background Image */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${heroImage})` }}
      />
      
      {/* Gradient Overlay - Light mode friendly */}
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
            <span className="text-sm font-medium text-primary">{t('hero.badge')}</span>
          </div>

          {/* Title */}
          <h1 className="mb-6 font-display text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl animate-slide-up leading-[1.1]">
            <span className="text-foreground">
              {language === 'uz' ? 'Avto ehtiyot qismlar' : language === 'ru' ? 'Автозапчасти' : 'Auto Parts'}
            </span>
            <br />
            <span className="text-primary">
              {language === 'uz' ? 'Ishonch, sifat va' : language === 'ru' ? 'Доверие, качество и' : 'Trust, quality and'}
            </span>
            <br />
            <span className="text-primary">
              {language === 'uz' ? "to'liq tanlov" : language === 'ru' ? 'полный выбор' : 'full selection'}
            </span>
          </h1>

          {/* Subtitle */}
          <p className="mb-8 max-w-lg text-base sm:text-lg text-muted-foreground animate-slide-up" style={{ animationDelay: '0.1s' }}>
            {language === 'uz' 
              ? "Dvigateldan tortib kuzovgacha — minglab original va sifatli analog zapchastlar. Tez yetkazib berish, qulay narxlar."
              : language === 'ru'
              ? "От двигателя до кузова — тысячи оригинальных и качественных аналоговых запчастей. Быстрая доставка, выгодные цены."
              : "From engine to body — thousands of original and quality analog parts. Fast delivery, great prices."}
          </p>

          {/* CTA Buttons */}
          <div className="mb-12 flex flex-wrap items-center gap-4 animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <Button 
              size="lg" 
              className="group gap-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-8 shadow-lg shadow-primary/25 transition-all hover:shadow-xl hover:shadow-primary/30" 
              asChild
            >
              <Link to="/products">
                {language === 'uz' ? 'Xarid qilish' : language === 'ru' ? 'Купить' : 'Shop Now'}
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
                {language === 'uz' ? "Katalogni ko'rish" : language === 'ru' ? 'Смотреть каталог' : 'View Catalog'}
              </Link>
            </Button>
          </div>

          {/* Features */}
          <div className="flex flex-wrap items-start gap-6 sm:gap-10 animate-fade-in" style={{ animationDelay: '0.3s' }}>
            {features.map((feature, index) => (
              <div key={index} className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 border border-primary/20">
                  <feature.icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{feature.title}</p>
                  <p className="text-xs text-muted-foreground">{feature.subtitle}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background to-transparent" />
    </section>
  );
};

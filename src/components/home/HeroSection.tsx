import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Shield, Truck, Award } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import heroImage from '@/assets/hero-auto-parts.png';

export const HeroSection: React.FC = () => {
  const { t, language } = useLanguage();

  const features = [
    {
      icon: Shield,
      label: language === 'uz' ? 'Kafolat' : language === 'ru' ? 'Гарантия' : 'Warranty',
    },
    {
      icon: Truck,
      label: language === 'uz' ? 'Tez yetkazib berish' : language === 'ru' ? 'Быстрая доставка' : 'Fast Delivery',
    },
    {
      icon: Award,
      label: language === 'uz' ? 'Original qismlar' : language === 'ru' ? 'Оригинальные детали' : 'Original Parts',
    },
  ];

  return (
    <section className="relative overflow-hidden bg-gradient-dark min-h-[90vh] flex items-center">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />
      </div>

      {/* Accent Glow Effects */}
      <div className="absolute -left-32 top-1/2 h-[500px] w-[500px] -translate-y-1/2 rounded-full bg-primary/20 blur-[120px]" />
      <div className="absolute -right-32 top-1/4 h-[400px] w-[400px] rounded-full bg-primary/15 blur-[100px]" />
      <div className="absolute bottom-0 left-1/2 h-[300px] w-[600px] -translate-x-1/2 rounded-full bg-primary/10 blur-[80px]" />

      <div className="container relative py-16 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-8 items-center">
          {/* Content */}
          <div className="text-center lg:text-left">
            {/* Badge */}
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 animate-fade-in">
              <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
              <span className="text-sm font-medium text-primary">{t('hero.badge')}</span>
            </div>

            {/* Title */}
            <h1 className="mb-6 font-display text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl xl:text-7xl animate-slide-up">
              {t('hero.title').split(' ').map((word, i) => (
                <span key={i}>
                  {i === 1 ? (
                    <span className="text-gradient">{word} </span>
                  ) : (
                    `${word} `
                  )}
                </span>
              ))}
            </h1>

            {/* Subtitle */}
            <p className="mb-8 max-w-xl text-lg text-muted-foreground animate-slide-up mx-auto lg:mx-0" style={{ animationDelay: '0.1s' }}>
              {t('hero.subtitle')}
            </p>

            {/* CTA Buttons */}
            <div className="mb-10 flex flex-col items-center lg:items-start gap-4 sm:flex-row animate-slide-up" style={{ animationDelay: '0.2s' }}>
              <Button size="lg" className="group gap-2 bg-gradient-primary shadow-glow hover:shadow-glow text-base px-8" asChild>
                <Link to="/products">
                  {t('hero.cta')}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="border-border hover:bg-secondary text-base px-8" asChild>
                <Link to="/brands">{t('hero.brands')}</Link>
              </Button>
            </div>

            {/* Features */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-6 animate-fade-in" style={{ animationDelay: '0.3s' }}>
              {features.map((feature, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 border border-primary/20">
                    <feature.icon className="h-5 w-5 text-primary" />
                  </div>
                  <span className="text-sm font-medium text-muted-foreground">{feature.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Hero Image */}
          <div className="relative animate-fade-in lg:order-last" style={{ animationDelay: '0.2s' }}>
            {/* Glow behind image */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/30 via-primary/10 to-transparent rounded-3xl blur-3xl transform scale-90" />
            
            {/* Main image container */}
            <div className="relative">
              {/* Decorative frame */}
              <div className="absolute -inset-1 bg-gradient-to-br from-primary/40 via-primary/20 to-transparent rounded-2xl opacity-50" />
              
              {/* Image */}
              <div className="relative overflow-hidden rounded-2xl border border-border/30 bg-gradient-card backdrop-blur-sm">
                <img
                  src={heroImage}
                  alt="Professional auto parts - brake rotors, suspension, engine components"
                  className="w-full h-auto object-cover transform hover:scale-105 transition-transform duration-700"
                />
                
                {/* Overlay gradient */}
                <div className="absolute inset-0 bg-gradient-to-t from-background/40 via-transparent to-transparent pointer-events-none" />
              </div>

              {/* Floating badges */}
              <div className="absolute -bottom-4 -left-4 bg-card border border-border rounded-xl px-4 py-3 shadow-card animate-float hidden sm:block">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-success/20 flex items-center justify-center">
                    <Shield className="h-5 w-5 text-success" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {language === 'uz' ? 'Tasdiqlangan' : language === 'ru' ? 'Проверено' : 'Verified'}
                    </p>
                    <p className="text-sm font-semibold">
                      {language === 'uz' ? '100% Original' : language === 'ru' ? '100% Оригинал' : '100% Original'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="absolute -top-4 -right-4 bg-card border border-border rounded-xl px-4 py-3 shadow-card animate-float hidden sm:block" style={{ animationDelay: '1s' }}>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-primary/20 flex items-center justify-center">
                    <Award className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {language === 'uz' ? 'Brendlar' : language === 'ru' ? 'Бренды' : 'Brands'}
                    </p>
                    <p className="text-sm font-semibold">50+</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Wave */}
      <div className="absolute bottom-0 left-0 right-0">
        <svg
          viewBox="0 0 1440 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full"
          preserveAspectRatio="none"
        >
          <path
            d="M0 50L60 45C120 40 240 30 360 28C480 26 600 32 720 40C840 48 960 58 1080 55C1200 52 1320 36 1380 28L1440 20V100H1380C1320 100 1200 100 1080 100C960 100 840 100 720 100C600 100 480 100 360 100C240 100 120 100 60 100H0V50Z"
            fill="hsl(var(--background))"
          />
        </svg>
      </div>
    </section>
  );
};

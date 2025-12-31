import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Layout } from '@/components/layout/Layout';
import { HeroSection } from '@/components/home/HeroSection';
import { BrandsSection } from '@/components/home/BrandsSection';
import { FeaturedProducts } from '@/components/home/FeaturedProducts';
import { StatsSection } from '@/components/home/StatsSection';
import { useLanguage } from '@/contexts/LanguageContext';

const Index: React.FC = () => {
  const { language } = useLanguage();

  const meta = {
    uz: {
      title: 'AutoParts - Premium Avtomobil Ehtiyot Qismlari',
      description: 'Sifatli avtomobil ehtiyot qismlari yetkazib beruvchi. Original va sifatli qismlar bilan avtomobilingizni yangilang.',
    },
    ru: {
      title: 'AutoParts - Премиум Автозапчасти',
      description: 'Поставщик качественных автозапчастей. Обновите свой автомобиль оригинальными и качественными деталями.',
    },
    en: {
      title: 'AutoParts - Premium Auto Spare Parts',
      description: 'Quality auto spare parts supplier. Upgrade your vehicle with original and quality parts.',
    },
  };

  return (
    <>
      <Helmet>
        <title>{meta[language].title}</title>
        <meta name="description" content={meta[language].description} />
        <meta property="og:title" content={meta[language].title} />
        <meta property="og:description" content={meta[language].description} />
        <meta property="og:type" content="website" />
        <link rel="canonical" href={window.location.origin} />
      </Helmet>
      
      <Layout>
        <HeroSection />
        <StatsSection />
        <BrandsSection />
        <FeaturedProducts />
      </Layout>
    </>
  );
};

export default Index;

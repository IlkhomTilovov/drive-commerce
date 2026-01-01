import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { CheckCircle, Home, Package } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';

const ThankYou: React.FC = () => {
  const { language } = useLanguage();
  const location = useLocation();
  const orderId = location.state?.orderId;

  const texts = {
    title: { uz: 'Rahmat!', ru: 'Спасибо!', en: 'Thank You!' },
    subtitle: {
      uz: 'Buyurtmangiz qabul qilindi',
      ru: 'Ваш заказ принят',
      en: 'Your order has been received',
    },
    orderId: { uz: 'Buyurtma raqami', ru: 'Номер заказа', en: 'Order ID' },
    message: {
      uz: "Tez orada siz bilan bog'lanamiz. Buyurtmangiz uchun rahmat!",
      ru: 'Мы свяжемся с вами в ближайшее время. Спасибо за заказ!',
      en: "We'll contact you shortly. Thank you for your order!",
    },
    backHome: { uz: 'Bosh sahifaga', ru: 'На главную', en: 'Back to Home' },
    viewProducts: { uz: 'Mahsulotlar', ru: 'К товарам', en: 'View Products' },
  };

  return (
    <Layout>
      <Helmet>
        <title>{texts.title[language]} | AutoParts</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="container py-16 lg:py-24">
        <div className="mx-auto max-w-lg text-center">
          {/* Success Icon */}
          <div className="mb-8 flex justify-center">
            <div className="relative">
              <div className="absolute inset-0 animate-ping rounded-full bg-emerald-500/20" />
              <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-emerald-500">
                <CheckCircle className="h-12 w-12 text-white" />
              </div>
            </div>
          </div>

          {/* Title */}
          <h1 className="mb-2 font-display text-4xl font-bold">{texts.title[language]}</h1>
          <p className="mb-6 text-xl text-muted-foreground">{texts.subtitle[language]}</p>

          {/* Order ID */}
          {orderId && (
            <div className="mb-6 inline-block rounded-lg bg-muted px-4 py-2">
              <p className="text-sm text-muted-foreground">{texts.orderId[language]}</p>
              <p className="font-mono font-bold text-foreground">{orderId.slice(0, 8).toUpperCase()}</p>
            </div>
          )}

          {/* Message */}
          <p className="mb-8 text-muted-foreground">{texts.message[language]}</p>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" className="gap-2">
              <Link to="/">
                <Home className="h-4 w-4" />
                {texts.backHome[language]}
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="gap-2">
              <Link to="/products">
                <Package className="h-4 w-4" />
                {texts.viewProducts[language]}
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default ThankYou;

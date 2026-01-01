import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { useCart } from '@/contexts/CartContext';
import { useLanguage } from '@/contexts/LanguageContext';

const Checkout: React.FC = () => {
  const { items, totalItems, totalPrice } = useCart();
  const { language } = useLanguage();

  const texts = {
    title: { uz: 'Checkout', ru: 'Оформление', en: 'Checkout' },
    emptyTitle: { uz: "Savat bo'sh", ru: 'Корзина пуста', en: 'Cart is empty' },
    emptyDesc: {
      uz: "Checkout qilish uchun avval savatga mahsulot qo'shing.",
      ru: 'Чтобы оформить заказ, добавьте товары в корзину.',
      en: 'Add items to your cart before checkout.',
    },
    goToProducts: { uz: "Mahsulotlarga o'tish", ru: 'Перейти к товарам', en: 'Go to Products' },
    summary: { uz: 'Buyurtma xulosasi', ru: 'Итого заказа', en: 'Order Summary' },
    items: { uz: 'ta mahsulot', ru: 'товаров', en: 'items' },
    total: { uz: 'Umumiy summa', ru: 'Итого', en: 'Total' },
    note: {
      uz: "Bu sahifa hozircha tayyorlanmoqda (keyingi bosqichda forma + buyurtma yaratish qo'shiladi).",
      ru: 'Страница в разработке (далее добавим форму и создание заказа).',
      en: 'This page is under construction (we will add form + order creation next).',
    },
  };

  const isEmpty = items.length === 0;

  return (
    <Layout>
      <Helmet>
        <title>{texts.title[language]} | AutoParts</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="container py-12">
        {isEmpty ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-8 text-center">
            <h1 className="mb-2 font-display text-2xl font-bold">{texts.emptyTitle[language]}</h1>
            <p className="mb-6 text-muted-foreground">{texts.emptyDesc[language]}</p>
            <Button asChild className="w-full">
              <Link to="/products">{texts.goToProducts[language]}</Link>
            </Button>
          </div>
        ) : (
          <div className="mx-auto grid max-w-4xl gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-6">
              <h1 className="font-display text-2xl font-bold">{texts.title[language]}</h1>
              <p className="mt-2 text-muted-foreground">{texts.note[language]}</p>
            </div>

            <aside className="rounded-2xl border border-border bg-card p-6">
              <h2 className="font-display text-lg font-bold">{texts.summary[language]}</h2>
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  {totalItems} {texts.items[language]}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between text-base font-semibold">
                <span>{texts.total[language]}</span>
                <span className="text-primary">{totalPrice.toLocaleString()}</span>
              </div>
            </aside>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Checkout;

import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ShoppingCart, Trash2, Plus, Minus, ArrowLeft, ArrowRight, Package } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { useCart } from '@/contexts/CartContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatPrice } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';

const Cart: React.FC = () => {
  const { items, removeFromCart, updateQuantity, totalItems, totalPrice, clearCart } = useCart();
  const { language, getLocalizedField } = useLanguage();

  const texts = {
    title: { uz: 'Savat', ru: 'Корзина', en: 'Shopping Cart' },
    empty: { uz: 'Savat bo\'sh', ru: 'Корзина пуста', en: 'Your cart is empty' },
    emptyDesc: {
      uz: 'Mahsulotlar qo\'shing va xaridni davom ettiring',
      ru: 'Добавьте товары и продолжите покупки',
      en: 'Add products to continue shopping',
    },
    goToProducts: { uz: 'Mahsulotlarga o\'tish', ru: 'Перейти к товарам', en: 'Go to Products' },
    continueShopping: { uz: 'Xaridni davom ettirish', ru: 'Продолжить покупки', en: 'Continue Shopping' },
    checkout: { uz: 'Buyurtma berish', ru: 'Оформить заказ', en: 'Proceed to Checkout' },
    clearCart: { uz: 'Savatni tozalash', ru: 'Очистить корзину', en: 'Clear Cart' },
    orderSummary: { uz: 'Buyurtma xulosasi', ru: 'Итого заказа', en: 'Order Summary' },
    subtotal: { uz: 'Jami', ru: 'Подитог', en: 'Subtotal' },
    total: { uz: 'Umumiy summa', ru: 'Итого', en: 'Total' },
    items: { uz: 'ta mahsulot', ru: 'товаров', en: 'items' },
    sku: { uz: 'Artikul', ru: 'Артикул', en: 'SKU' },
    remove: { uz: 'O\'chirish', ru: 'Удалить', en: 'Remove' },
    quantity: { uz: 'Miqdori', ru: 'Количество', en: 'Quantity' },
    price: { uz: 'Narxi', ru: 'Цена', en: 'Price' },
    product: { uz: 'Mahsulot', ru: 'Товар', en: 'Product' },
  };

  if (items.length === 0) {
    return (
      <Layout>
        <Helmet>
          <title>{texts.title[language]} | AutoParts</title>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>

        <div className="container py-16">
          <div className="flex flex-col items-center justify-center text-center">
            <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-muted">
              <ShoppingCart className="h-12 w-12 text-muted-foreground" />
            </div>
            <h1 className="mb-2 font-display text-2xl font-bold">{texts.empty[language]}</h1>
            <p className="mb-8 text-muted-foreground">{texts.emptyDesc[language]}</p>
            <Button asChild className="gap-2">
              <Link to="/products">
                <Package className="h-4 w-4" />
                {texts.goToProducts[language]}
              </Link>
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <Helmet>
        <title>{texts.title[language]} | AutoParts</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      {/* Header */}
      <section className="border-b border-border bg-gradient-dark py-8">
        <div className="container">
          <h1 className="font-display text-3xl font-bold md:text-4xl flex items-center gap-3">
            <ShoppingCart className="h-8 w-8" />
            {texts.title[language]}
            <span className="text-muted-foreground text-xl font-normal">
              ({totalItems} {texts.items[language]})
            </span>
          </h1>
        </div>
      </section>

      <section className="py-8 lg:py-12">
        <div className="container">
          <div className="grid gap-8 lg:grid-cols-3">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4">
              {/* Desktop Header */}
              <div className="hidden md:grid md:grid-cols-12 gap-4 px-4 py-2 bg-muted/50 rounded-lg text-sm font-medium text-muted-foreground">
                <div className="col-span-6">{texts.product[language]}</div>
                <div className="col-span-2 text-center">{texts.price[language]}</div>
                <div className="col-span-2 text-center">{texts.quantity[language]}</div>
                <div className="col-span-2 text-right">{texts.subtotal[language]}</div>
              </div>

              {/* Cart Items List */}
              {items.map((item) => {
                const itemName = language === 'uz' ? item.name_uz : language === 'ru' ? item.name_ru : item.name_en;
                const brandName = language === 'uz' ? item.brandName_uz : language === 'ru' ? item.brandName_ru : item.brandName_en;

                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border bg-card p-4 md:grid md:grid-cols-12 md:gap-4 md:items-center"
                  >
                    {/* Product Info */}
                    <div className="col-span-6 flex gap-4">
                      {/* Image */}
                      <Link to={`/product/${item.slug}`} className="shrink-0">
                        <div className="h-20 w-20 rounded-lg overflow-hidden bg-muted border border-border">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={itemName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center">
                              <Package className="h-8 w-8 text-muted-foreground/50" />
                            </div>
                          )}
                        </div>
                      </Link>

                      {/* Details */}
                      <div className="min-w-0 flex-1">
                        <Link to={`/product/${item.slug}`}>
                          <h3 className="font-medium text-foreground hover:text-primary transition-colors line-clamp-2">
                            {itemName}
                          </h3>
                        </Link>
                        {brandName && (
                          <p className="text-sm text-muted-foreground">{brandName}</p>
                        )}
                        <p className="text-xs text-muted-foreground mt-1">
                          {texts.sku[language]}: {item.sku}
                        </p>
                      </div>
                    </div>

                    {/* Price */}
                    <div className="col-span-2 text-center hidden md:block">
                      <span className="font-medium">{formatPrice(item.price, language)}</span>
                    </div>

                    {/* Quantity */}
                    <div className="col-span-2 flex items-center justify-center mt-4 md:mt-0">
                      <div className="flex items-center gap-2 border border-border rounded-lg">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <span className="w-8 text-center font-medium">{item.quantity}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Subtotal & Remove */}
                    <div className="col-span-2 flex items-center justify-between md:justify-end gap-4 mt-4 md:mt-0">
                      <span className="font-display font-bold text-primary md:mr-4">
                        {formatPrice(item.price * item.quantity, language)}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => removeFromCart(item.productId)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}

              {/* Actions */}
              <div className="flex flex-wrap gap-4 pt-4">
                <Button variant="outline" asChild className="gap-2">
                  <Link to="/products">
                    <ArrowLeft className="h-4 w-4" />
                    {texts.continueShopping[language]}
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  className="gap-2 text-destructive hover:text-destructive"
                  onClick={clearCart}
                >
                  <Trash2 className="h-4 w-4" />
                  {texts.clearCart[language]}
                </Button>
              </div>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="sticky top-24 rounded-xl border border-border bg-card p-6 space-y-4">
                <h2 className="font-display text-xl font-bold">{texts.orderSummary[language]}</h2>

                <Separator />

                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      {texts.subtotal[language]} ({totalItems} {texts.items[language]})
                    </span>
                    <span className="font-medium">{formatPrice(totalPrice, language)}</span>
                  </div>
                </div>

                <Separator />

                <div className="flex justify-between text-lg font-bold">
                  <span>{texts.total[language]}</span>
                  <span className="text-primary">{formatPrice(totalPrice, language)}</span>
                </div>

                <Button asChild size="lg" className="w-full gap-2 bg-gradient-primary">
                  <Link to="/checkout">
                    {texts.checkout[language]}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Cart;

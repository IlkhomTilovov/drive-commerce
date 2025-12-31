import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type Language = 'uz' | 'ru' | 'en';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  getLocalizedField: <T extends Record<string, unknown>>(
    obj: T,
    field: string
  ) => string;
}

const translations: Record<Language, Record<string, string>> = {
  uz: {
    // Navigation
    'nav.home': 'Bosh sahifa',
    'nav.brands': 'Brendlar',
    'nav.categories': 'Kategoriyalar',
    'nav.products': 'Mahsulotlar',
    'nav.contact': 'Aloqa',
    'nav.search': 'Qidirish...',
    
    // Hero
    'hero.badge': 'Premium sifat',
    'hero.title': 'Premium Avtomobil Ehtiyot Qismlari',
    'hero.subtitle': 'Sifatli ehtiyot qismlar bilan avtomobilingizni yangilang. 10 yillik tajriba va minglab mamnun mijozlar.',
    'hero.cta': 'Mahsulotlarni ko\'rish',
    'hero.brands': 'Brendlarni ko\'rish',
    
    // Sections
    'brands.title': 'Mashhur brendlar',
    'brands.subtitle': 'Dunyoning eng yirik avtomobil brendlaridan sifatli qismlar',
    'brands.viewAll': 'Barcha brendlar',
    
    'categories.title': 'Kategoriyalar',
    'categories.subtitle': 'Kerakli ehtiyot qismlarni kategoriya bo\'yicha toping',
    
    'products.title': 'Mahsulotlar',
    'products.subtitle': 'Eng so\'nggi va eng ko\'p sotilgan mahsulotlar',
    'products.viewAll': 'Barcha mahsulotlar',
    'products.addToCart': 'Savatchaga qo\'shish',
    'products.inStock': 'Mavjud',
    'products.outOfStock': 'Mavjud emas',
    'products.sku': 'Artikul',
    'products.price': 'Narx',
    
    // Footer
    'footer.about': 'Biz haqimizda',
    'footer.contact': 'Aloqa',
    'footer.links': 'Foydali havolalar',
    'footer.rights': 'Barcha huquqlar himoyalangan',
    
    // General
    'viewMore': 'Ko\'proq ko\'rish',
    'loading': 'Yuklanmoqda...',
    'noResults': 'Natija topilmadi',
    'filter': 'Filtr',
    'sort': 'Saralash',
    'all': 'Hammasi',
  },
  ru: {
    // Navigation
    'nav.home': 'Главная',
    'nav.brands': 'Бренды',
    'nav.categories': 'Категории',
    'nav.products': 'Продукты',
    'nav.contact': 'Контакты',
    'nav.search': 'Поиск...',
    
    // Hero
    'hero.badge': 'Премиум качество',
    'hero.title': 'Премиум Автозапчасти',
    'hero.subtitle': 'Обновите свой автомобиль качественными запчастями. 10 лет опыта и тысячи довольных клиентов.',
    'hero.cta': 'Смотреть продукты',
    'hero.brands': 'Смотреть бренды',
    
    // Sections
    'brands.title': 'Популярные бренды',
    'brands.subtitle': 'Качественные запчасти от ведущих мировых производителей',
    'brands.viewAll': 'Все бренды',
    
    'categories.title': 'Категории',
    'categories.subtitle': 'Найдите нужные запчасти по категориям',
    
    'products.title': 'Продукты',
    'products.subtitle': 'Новинки и бестселлеры',
    'products.viewAll': 'Все продукты',
    'products.addToCart': 'В корзину',
    'products.inStock': 'В наличии',
    'products.outOfStock': 'Нет в наличии',
    'products.sku': 'Артикул',
    'products.price': 'Цена',
    
    // Footer
    'footer.about': 'О нас',
    'footer.contact': 'Контакты',
    'footer.links': 'Полезные ссылки',
    'footer.rights': 'Все права защищены',
    
    // General
    'viewMore': 'Показать больше',
    'loading': 'Загрузка...',
    'noResults': 'Ничего не найдено',
    'filter': 'Фильтр',
    'sort': 'Сортировка',
    'all': 'Все',
  },
  en: {
    // Navigation
    'nav.home': 'Home',
    'nav.brands': 'Brands',
    'nav.categories': 'Categories',
    'nav.products': 'Products',
    'nav.contact': 'Contact',
    'nav.search': 'Search...',
    
    // Hero
    'hero.badge': 'Premium Quality',
    'hero.title': 'Premium Auto Spare Parts',
    'hero.subtitle': 'Upgrade your vehicle with quality spare parts. 10 years of experience and thousands of satisfied customers.',
    'hero.cta': 'View Products',
    'hero.brands': 'View Brands',
    
    // Sections
    'brands.title': 'Popular Brands',
    'brands.subtitle': 'Quality parts from world leading manufacturers',
    'brands.viewAll': 'All Brands',
    
    'categories.title': 'Categories',
    'categories.subtitle': 'Find the parts you need by category',
    
    'products.title': 'Products',
    'products.subtitle': 'Latest arrivals and bestsellers',
    'products.viewAll': 'All Products',
    'products.addToCart': 'Add to Cart',
    'products.inStock': 'In Stock',
    'products.outOfStock': 'Out of Stock',
    'products.sku': 'SKU',
    'products.price': 'Price',
    
    // Footer
    'footer.about': 'About Us',
    'footer.contact': 'Contact',
    'footer.links': 'Quick Links',
    'footer.rights': 'All rights reserved',
    
    // General
    'viewMore': 'View More',
    'loading': 'Loading...',
    'noResults': 'No results found',
    'filter': 'Filter',
    'sort': 'Sort',
    'all': 'All',
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('uz');

  useEffect(() => {
    const saved = localStorage.getItem('language');
    if (saved && ['uz', 'ru', 'en'].includes(saved)) {
      setLanguageState(saved as Language);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('language', language);
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  const getLocalizedField = <T extends Record<string, unknown>>(
    obj: T,
    field: string
  ): string => {
    const localizedKey = `${field}_${language}`;
    return (obj[localizedKey] as string) || (obj[`${field}_en`] as string) || '';
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, getLocalizedField }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

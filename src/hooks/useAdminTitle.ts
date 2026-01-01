import { useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useSiteSettings } from './useSiteSettings';
import { useLanguage } from '@/contexts/LanguageContext';

// Admin page titles mapping
const adminPageTitles: Record<string, Record<string, string>> = {
  '/admin': {
    uz: 'Dashboard',
    ru: 'Панель управления',
    en: 'Dashboard',
  },
  '/admin/orders': {
    uz: 'Buyurtmalar',
    ru: 'Заказы',
    en: 'Orders',
  },
  '/admin/brands': {
    uz: 'Brendlar',
    ru: 'Бренды',
    en: 'Brands',
  },
  '/admin/categories': {
    uz: 'Kategoriyalar',
    ru: 'Категории',
    en: 'Categories',
  },
  '/admin/products': {
    uz: 'Mahsulotlar',
    ru: 'Товары',
    en: 'Products',
  },
  '/admin/stock-in': {
    uz: 'Kirim (Stock IN)',
    ru: 'Приход (Stock IN)',
    en: 'Stock IN',
  },
  '/admin/stock-out': {
    uz: 'Chiqim (Stock OUT)',
    ru: 'Расход (Stock OUT)',
    en: 'Stock OUT',
  },
  '/admin/inventory': {
    uz: 'Inventar tarixi',
    ru: 'История инвентаризации',
    en: 'Inventory History',
  },
  '/admin/site-settings': {
    uz: 'Sayt sozlamalari',
    ru: 'Настройки сайта',
    en: 'Site Settings',
  },
  '/admin/telegram': {
    uz: 'Telegram sozlamalari',
    ru: 'Настройки Telegram',
    en: 'Telegram Settings',
  },
};

export function useAdminTitle() {
  const location = useLocation();
  const { language } = useLanguage();
  const { getContent, isLoading } = useSiteSettings();

  const getAdminTitle = useCallback(() => {
    // Get admin panel title from settings with fallback
    const adminTitle = getContent('admin_title', 'Admin Panel');
    return adminTitle;
  }, [getContent]);

  const getCurrentPageTitle = useCallback(() => {
    const pathname = location.pathname;
    
    // Check for exact match
    if (adminPageTitles[pathname]) {
      return adminPageTitles[pathname][language] || adminPageTitles[pathname].en;
    }
    
    // Check for order detail page
    if (pathname.startsWith('/admin/orders/')) {
      const titles = {
        uz: 'Buyurtma tafsilotlari',
        ru: 'Детали заказа',
        en: 'Order Details',
      };
      return titles[language] || titles.en;
    }
    
    // Default fallback
    return '';
  }, [location.pathname, language]);

  // Set document title
  useEffect(() => {
    if (isLoading) return;

    const adminTitle = getAdminTitle();
    const pageTitle = getCurrentPageTitle();
    
    if (pageTitle) {
      document.title = `${adminTitle} | ${pageTitle}`;
    } else {
      document.title = adminTitle;
    }

    // Cleanup - restore default title when leaving admin
    return () => {
      // Title will be set by next page
    };
  }, [location.pathname, language, isLoading, getAdminTitle, getCurrentPageTitle]);

  return {
    adminTitle: getAdminTitle(),
    pageTitle: getCurrentPageTitle(),
    fullTitle: `${getAdminTitle()} | ${getCurrentPageTitle()}`,
  };
}

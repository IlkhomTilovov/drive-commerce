import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Facebook, Instagram, Youtube, Send } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useSiteSettings } from '@/hooks/useSiteSettings';
import { InlineEdit } from '@/components/InlineEdit';
import { OptimizedImage } from '@/components/ui/optimized-image';

export const Footer: React.FC = () => {
  const { t, language } = useLanguage();
  const { navbarLogo, footerLogo, getContent } = useSiteSettings();

  // Use footer logo, fallback to navbar logo
  const logoUrl = footerLogo || navbarLogo;
  const siteName = getContent('site_name', 'AutoParts');

  // Get dynamic quick links labels with fallbacks
  const quickLinks = [
    { href: '/brands', label: getContent('nav_brands', t('nav.brands')) },
    { href: '/categories', label: getContent('nav_categories', t('nav.categories')) },
    { href: '/products', label: getContent('nav_products', t('nav.products')) },
    { href: '/contact', label: getContent('nav_contact', t('nav.contact')) },
  ];

  // Get social links
  const socialLinks = {
    facebook: getContent('social_facebook', '#'),
    instagram: getContent('social_instagram', '#'),
    youtube: getContent('social_youtube', '#'),
    telegram: getContent('social_telegram', '#'),
  };

  const defaults = {
    description: language === 'uz'
      ? 'Sifatli avtomobil ehtiyot qismlari yetkazib beruvchi. 10 yillik tajriba va minglab mamnun mijozlar.'
      : language === 'ru'
      ? 'Поставщик качественных автозапчастей. 10 лет опыта и тысячи довольных клиентов.'
      : 'Quality auto spare parts supplier. 10 years of experience and thousands of satisfied customers.',
    phone1: '+998 90 123 45 67',
    phone2: '+998 91 234 56 78',
    email: 'info@autoparts.uz',
    address: language === 'uz'
      ? 'Toshkent, Oʻzbekiston'
      : language === 'ru'
      ? 'Ташкент, Узбекистан'
      : 'Tashkent, Uzbekistan',
    workingHours: {
      title: language === 'uz' ? 'Ish vaqti' : language === 'ru' ? 'Режим работы' : 'Working Hours',
      weekdays: language === 'uz' ? 'Dushanba - Juma' : language === 'ru' ? 'Пн - Пт' : 'Mon - Fri',
      saturday: language === 'uz' ? 'Shanba' : language === 'ru' ? 'Сб' : 'Sat',
      sunday: language === 'uz' ? 'Yakshanba' : language === 'ru' ? 'Вс' : 'Sun',
      closed: language === 'uz' ? 'Dam olish' : language === 'ru' ? 'Выходной' : 'Closed',
    },
    copyright: getContent('footer_copyright', `© 2025 ${siteName}. ${t('footer.rights')}.`),
  };

  // Parse site name for styling
  const renderSiteName = () => {
    if (siteName.toLowerCase().includes('auto')) {
      const parts = siteName.split(/(?=Parts)/i);
      if (parts.length > 1) {
        return (
          <>
            {parts[0]}<span className="text-primary">{parts[1]}</span>
          </>
        );
      }
    }
    return siteName;
  };

  return (
    <footer className="border-t border-border bg-card">
      <div className="container py-12">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2">
              {logoUrl ? (
                <OptimizedImage 
                  src={logoUrl} 
                  alt={siteName} 
                  containerClassName="h-10 w-auto"
                  objectFit="contain"
                  showBlur={false}
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-primary">
                  <span className="font-display text-xl font-bold text-primary-foreground">
                    {siteName.substring(0, 2).toUpperCase()}
                  </span>
                </div>
              )}
              <span className="font-display text-xl font-bold tracking-tight">
                {renderSiteName()}
              </span>
            </Link>
            <InlineEdit 
              contentKey="footer_description" 
              fallback={defaults.description}
              as="p"
              multiline
              className="text-sm text-muted-foreground"
            />
            <div className="flex gap-3">
              <a
                href={socialLinks.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                <Facebook className="h-5 w-5" />
              </a>
              <a
                href={socialLinks.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                <Instagram className="h-5 w-5" />
              </a>
              <a
                href={socialLinks.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                <Youtube className="h-5 w-5" />
              </a>
              <a
                href={socialLinks.telegram}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                <Send className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="mb-4 font-display text-lg font-semibold">{t('footer.links')}</h3>
            <ul className="space-y-2">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-4 font-display text-lg font-semibold">{t('footer.contact')}</h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 text-primary shrink-0" />
                <div className="text-sm">
                  <InlineEdit 
                    contentKey="footer_phone1" 
                    fallback={defaults.phone1}
                    as="p"
                    className="text-muted-foreground"
                  />
                  <InlineEdit 
                    contentKey="footer_phone2" 
                    fallback={defaults.phone2}
                    as="p"
                    className="text-muted-foreground"
                  />
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 text-primary shrink-0" />
                <InlineEdit 
                  contentKey="footer_email" 
                  fallback={defaults.email}
                  as="p"
                  className="text-sm text-muted-foreground"
                />
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 text-primary shrink-0" />
                <InlineEdit 
                  contentKey="footer_address" 
                  fallback={defaults.address}
                  as="p"
                  className="text-sm text-muted-foreground"
                />
              </li>
            </ul>
          </div>

          {/* Working Hours */}
          <div>
            <h3 className="mb-4 font-display text-lg font-semibold">
              {defaults.workingHours.title}
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex justify-between">
                <span>{defaults.workingHours.weekdays}</span>
                <InlineEdit 
                  contentKey="footer_hours_weekday" 
                  fallback="09:00 - 18:00"
                  className="text-foreground"
                />
              </li>
              <li className="flex justify-between">
                <span>{defaults.workingHours.saturday}</span>
                <InlineEdit 
                  contentKey="footer_hours_saturday" 
                  fallback="10:00 - 15:00"
                  className="text-foreground"
                />
              </li>
              <li className="flex justify-between">
                <span>{defaults.workingHours.sunday}</span>
                <span className="text-destructive">{defaults.workingHours.closed}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-border bg-background/50">
        <div className="container flex flex-col items-center justify-between gap-4 py-6 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            {defaults.copyright}
          </p>
          <div className="flex gap-4">
            <Link to="/privacy" className="text-sm text-muted-foreground hover:text-primary">
              {language === 'uz'
                ? 'Maxfiylik siyosati'
                : language === 'ru'
                ? 'Политика конфиденциальности'
                : 'Privacy Policy'}
            </Link>
            <Link to="/terms" className="text-sm text-muted-foreground hover:text-primary">
              {language === 'uz'
                ? 'Foydalanish shartlari'
                : language === 'ru'
                ? 'Условия использования'
                : 'Terms of Use'}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

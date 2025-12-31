import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Facebook, Instagram, Youtube, Send } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export const Footer: React.FC = () => {
  const { t, language } = useLanguage();

  const quickLinks = [
    { href: '/brands', label: t('nav.brands') },
    { href: '/categories', label: t('nav.categories') },
    { href: '/products', label: t('nav.products') },
    { href: '/contact', label: t('nav.contact') },
  ];

  return (
    <footer className="border-t border-border bg-card">
      <div className="container py-12">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-primary">
                <span className="font-display text-xl font-bold text-primary-foreground">AP</span>
              </div>
              <span className="font-display text-xl font-bold tracking-tight">
                Auto<span className="text-primary">Parts</span>
              </span>
            </Link>
            <p className="text-sm text-muted-foreground">
              {language === 'uz'
                ? 'Sifatli avtomobil ehtiyot qismlari yetkazib beruvchi. 10 yillik tajriba va minglab mamnun mijozlar.'
                : language === 'ru'
                ? 'Поставщик качественных автозапчастей. 10 лет опыта и тысячи довольных клиентов.'
                : 'Quality auto spare parts supplier. 10 years of experience and thousands of satisfied customers.'}
            </p>
            <div className="flex gap-3">
              <a
                href="#"
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                <Facebook className="h-5 w-5" />
              </a>
              <a
                href="#"
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                <Instagram className="h-5 w-5" />
              </a>
              <a
                href="#"
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                <Youtube className="h-5 w-5" />
              </a>
              <a
                href="#"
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
                <Phone className="mt-0.5 h-5 w-5 text-primary" />
                <div className="text-sm">
                  <p className="text-muted-foreground">+998 90 123 45 67</p>
                  <p className="text-muted-foreground">+998 91 234 56 78</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 text-primary" />
                <p className="text-sm text-muted-foreground">info@autoparts.uz</p>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 text-primary" />
                <p className="text-sm text-muted-foreground">
                  {language === 'uz'
                    ? 'Toshkent, Oʻzbekiston'
                    : language === 'ru'
                    ? 'Ташкент, Узбекистан'
                    : 'Tashkent, Uzbekistan'}
                </p>
              </li>
            </ul>
          </div>

          {/* Working Hours */}
          <div>
            <h3 className="mb-4 font-display text-lg font-semibold">
              {language === 'uz'
                ? 'Ish vaqti'
                : language === 'ru'
                ? 'Режим работы'
                : 'Working Hours'}
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex justify-between">
                <span>
                  {language === 'uz'
                    ? 'Dushanba - Juma'
                    : language === 'ru'
                    ? 'Пн - Пт'
                    : 'Mon - Fri'}
                </span>
                <span className="text-foreground">09:00 - 18:00</span>
              </li>
              <li className="flex justify-between">
                <span>
                  {language === 'uz'
                    ? 'Shanba'
                    : language === 'ru'
                    ? 'Сб'
                    : 'Sat'}
                </span>
                <span className="text-foreground">10:00 - 15:00</span>
              </li>
              <li className="flex justify-between">
                <span>
                  {language === 'uz'
                    ? 'Yakshanba'
                    : language === 'ru'
                    ? 'Вс'
                    : 'Sun'}
                </span>
                <span className="text-destructive">
                  {language === 'uz'
                    ? 'Dam olish'
                    : language === 'ru'
                    ? 'Выходной'
                    : 'Closed'}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-border bg-background/50">
        <div className="container flex flex-col items-center justify-between gap-4 py-6 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            © 2025 AutoParts. {t('footer.rights')}.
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

import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Search, User, ChevronDown, Briefcase } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLanguage, Language } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useCustomerAuth } from '@/contexts/CustomerAuthContext';
import { ThemeToggle } from '@/components/ThemeToggle';
import { CartIcon } from '@/components/cart/CartIcon';
import { useSiteSettings } from '@/hooks/useSiteSettings';
import { OptimizedImage } from '@/components/ui/optimized-image';
import { cn } from '@/lib/utils';

const languages: { code: Language; label: string; flag: string }[] = [
  { code: 'uz', label: "O'zbekcha", flag: '🇺🇿' },
  { code: 'ru', label: 'Русский', flag: '🇷🇺' },
  { code: 'en', label: 'English', flag: '🇬🇧' },
];

export const Header: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const { language, setLanguage, t } = useLanguage();
  const { user, isAdmin, signOut } = useAuth();
  const { customer, signOut: customerSignOut } = useCustomerAuth();
  const { navbarLogo, getContent } = useSiteSettings();
  const location = useLocation();

  // Get dynamic content with fallbacks
  const siteName = getContent('site_name', 'AutoParts');
  const navLinks = [
    { href: '/', label: getContent('nav_home', t('nav.home')) },
    { href: '/brands', label: getContent('nav_brands', t('nav.brands')) },
    { href: '/categories', label: getContent('nav_categories', t('nav.categories')) },
    { href: '/products', label: getContent('nav_products', t('nav.products')) },
    { href: '/contact', label: getContent('nav_contact', t('nav.contact')) },
  ];

  const currentLanguage = languages.find((l) => l.code === language);

  // Parse site name for styling (split at first capital after lowercase)
  const renderSiteName = () => {
    // Check if the name contains "Auto" to highlight "Parts"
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
    <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="container flex h-16 items-center justify-between gap-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2">
          {navbarLogo ? (
            <OptimizedImage 
              src={navbarLogo} 
              alt={siteName} 
              containerClassName="h-10 w-auto"
              objectFit="contain"
              priority
              showBlur={false}
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-primary">
              <span className="font-display text-xl font-bold text-primary-foreground">
                {siteName.substring(0, 2).toUpperCase()}
              </span>
            </div>
          )}
          <span className="hidden font-display text-xl font-bold tracking-tight sm:inline-block">
            {renderSiteName()}
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              to={link.href}
              className={cn(
                'px-4 py-2 text-sm font-medium transition-colors hover:text-primary',
                location.pathname === link.href
                  ? 'text-primary'
                  : 'text-muted-foreground'
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="hidden items-center md:flex">
            {isSearchOpen ? (
              <div className="flex items-center gap-2">
                <Input
                  type="search"
                  placeholder={t('nav.search')}
                  className="w-48 bg-secondary"
                  autoFocus
                  onBlur={() => setIsSearchOpen(false)}
                />
              </div>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsSearchOpen(true)}
                className="text-muted-foreground hover:text-foreground"
              >
                <Search className="h-5 w-5" />
              </Button>
            )}
          </div>

          {/* Cart Icon */}
          <CartIcon />

          {/* Customer Cabinet Link */}
          {customer ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="text-primary">
                  <Briefcase className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link to="/cabinet">
                    {language === 'uz' ? 'Shaxsiy kabinet' : language === 'ru' ? 'Личный кабинет' : 'My Cabinet'}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={customerSignOut}>
                  {language === 'uz' ? 'Chiqish' : language === 'ru' ? 'Выйти' : 'Sign Out'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button variant="ghost" size="sm" asChild className="hidden sm:flex">
              <Link to="/customer-auth">
                <Briefcase className="h-4 w-4 mr-1" />
                {language === 'uz' ? 'Kabinet' : language === 'ru' ? 'Кабинет' : 'Cabinet'}
              </Link>
            </Button>
          )}

          {/* Theme Toggle */}
          <ThemeToggle variant="dropdown" />

          {/* Language Switcher */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="gap-2">
                <span>{currentLanguage?.flag}</span>
                <span className="hidden sm:inline">{currentLanguage?.code.toUpperCase()}</span>
                <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="z-50 bg-popover border border-border">
              {languages.map((lang) => (
                <DropdownMenuItem
                  key={lang.code}
                  onClick={() => setLanguage(lang.code)}
                  className={cn(
                    'gap-2',
                    language === lang.code && 'bg-primary/10 text-primary'
                  )}
                >
                  <span>{lang.flag}</span>
                  <span>{lang.label}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* User Menu */}
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <User className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin">Admin Panel</Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={signOut}>
                  {language === 'uz' ? 'Chiqish' : language === 'ru' ? 'Выйти' : 'Sign Out'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button variant="ghost" size="sm" asChild>
              <Link to="/auth">
                {language === 'uz' ? 'Kirish' : language === 'ru' ? 'Войти' : 'Sign In'}
              </Link>
            </Button>
          )}

          {/* Mobile Menu Button */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="border-t border-border bg-background md:hidden">
          <div className="container py-4">
            <div className="mb-4">
              <Input
                type="search"
                placeholder={t('nav.search')}
                className="w-full bg-secondary"
              />
            </div>
            <nav className="flex flex-col gap-2">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  onClick={() => setIsMenuOpen(false)}
                  className={cn(
                    'rounded-lg px-4 py-3 text-sm font-medium transition-colors',
                    location.pathname === link.href
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  )}
                >
                  {link.label}
                </Link>
              ))}
              {/* Mobile Customer Cabinet Link */}
              <Link
                to={customer ? '/cabinet' : '/customer-auth'}
                onClick={() => setIsMenuOpen(false)}
                className={cn(
                  'rounded-lg px-4 py-3 text-sm font-medium transition-colors flex items-center gap-2',
                  location.pathname === '/cabinet' || location.pathname === '/customer-auth'
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                )}
              >
                <Briefcase className="h-4 w-4" />
                {language === 'uz' ? 'Shaxsiy kabinet' : language === 'ru' ? 'Личный кабинет' : 'My Cabinet'}
              </Link>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
};

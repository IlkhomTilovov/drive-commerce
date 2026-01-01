import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/contexts/LanguageContext';

interface SiteContent {
  content_uz: string | null;
  content_ru: string | null;
  content_en: string | null;
}

interface SiteSettings {
  navbarLogo: string | null;
  footerLogo: string | null;
  content: Record<string, SiteContent>;
  getContent: (key: string, fallback?: string) => string;
  isLoading: boolean;
}

export function useSiteSettings(): SiteSettings {
  const { language } = useLanguage();
  const [navbarLogo, setNavbarLogo] = useState<string | null>(null);
  const [footerLogo, setFooterLogo] = useState<string | null>(null);
  const [content, setContent] = useState<Record<string, SiteContent>>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        // Fetch content
        const { data: contentData } = await supabase.from('site_content').select('*');
        if (contentData) {
          const contentMap: Record<string, SiteContent> = {};
          contentData.forEach(item => {
            contentMap[item.content_key] = {
              content_uz: item.content_uz,
              content_ru: item.content_ru,
              content_en: item.content_en,
            };
          });
          setContent(contentMap);
        }

        // Fetch navbar logo
        const { data: navbarData } = await supabase.storage.from('site-logos').list('', {
          search: 'navbar-logo',
        });
        if (navbarData && navbarData.length > 0) {
          const { data: { publicUrl } } = supabase.storage.from('site-logos').getPublicUrl(navbarData[0].name);
          setNavbarLogo(publicUrl);
        }

        // Fetch footer logo
        const { data: footerData } = await supabase.storage.from('site-logos').list('', {
          search: 'footer-logo',
        });
        if (footerData && footerData.length > 0) {
          const { data: { publicUrl } } = supabase.storage.from('site-logos').getPublicUrl(footerData[0].name);
          setFooterLogo(publicUrl);
        }
      } catch (error) {
        console.error('Error fetching site settings:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAll();
  }, []);

  const getContent = useCallback((key: string, fallback: string = ''): string => {
    const item = content[key];
    if (!item) return fallback;

    const langKey = `content_${language}` as keyof SiteContent;
    const value = item[langKey];
    
    // Fallback to English if current language is empty
    if (!value && language !== 'en') {
      return item.content_en || fallback;
    }
    
    return value || fallback;
  }, [content, language]);

  return {
    navbarLogo,
    footerLogo,
    content,
    getContent,
    isLoading,
  };
}

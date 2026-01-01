import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './AuthContext';
import { useLanguage } from './LanguageContext';
import { toast } from 'sonner';

interface SiteContent {
  id: string;
  content_key: string;
  content_uz: string | null;
  content_ru: string | null;
  content_en: string | null;
  content_type: string | null;
  updated_at: string;
  updated_by: string | null;
}

interface InlineEditContextType {
  isEditMode: boolean;
  toggleEditMode: () => void;
  getContent: (key: string, fallback?: string) => string;
  updateContent: (key: string, value: string) => Promise<boolean>;
  isLoading: boolean;
  isSaving: boolean;
}

const InlineEditContext = createContext<InlineEditContextType | undefined>(undefined);

export const InlineEditProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isAdmin, user } = useAuth();
  const { language } = useLanguage();
  const [isEditMode, setIsEditMode] = useState(false);
  const [content, setContent] = useState<Record<string, SiteContent>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Fetch all site content
  useEffect(() => {
    const fetchContent = async () => {
      try {
        const { data, error } = await supabase
          .from('site_content')
          .select('*');

        if (error) throw error;

        const contentMap: Record<string, SiteContent> = {};
        data?.forEach(item => {
          contentMap[item.content_key] = item;
        });
        setContent(contentMap);
      } catch (error) {
        console.error('Error fetching site content:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchContent();
  }, []);

  const toggleEditMode = useCallback(() => {
    if (!isAdmin) {
      toast.error('Faqat adminlar tahrirlashi mumkin');
      return;
    }
    setIsEditMode(prev => !prev);
  }, [isAdmin]);

  const getContent = useCallback((key: string, fallback: string = '') => {
    const item = content[key];
    if (!item) return fallback;

    // Get content for current language with fallback
    const langKey = `content_${language}` as keyof SiteContent;
    const value = item[langKey] as string | null;
    
    // Fallback logic: if current language is empty, try English
    if (!value && language !== 'en') {
      return item.content_en || fallback;
    }
    
    return value || fallback;
  }, [content, language]);

  const updateContent = useCallback(async (key: string, value: string): Promise<boolean> => {
    if (!isAdmin || !user) {
      toast.error('Ruxsat berilmagan');
      return false;
    }

    setIsSaving(true);

    try {
      const langKey = `content_${language}` as 'content_uz' | 'content_ru' | 'content_en';
      const existingItem = content[key];

      if (existingItem) {
        // Update existing content
        const { error } = await supabase
          .from('site_content')
          .update({
            [langKey]: value,
            updated_at: new Date().toISOString(),
            updated_by: user.id,
          })
          .eq('content_key', key);

        if (error) throw error;

        // Update local state
        setContent(prev => ({
          ...prev,
          [key]: {
            ...prev[key],
            [langKey]: value,
            updated_at: new Date().toISOString(),
            updated_by: user.id,
          }
        }));
      } else {
        // Insert new content
        const { data, error } = await supabase
          .from('site_content')
          .insert({
            content_key: key,
            [langKey]: value,
            updated_by: user.id,
          })
          .select()
          .single();

        if (error) throw error;

        // Update local state
        setContent(prev => ({
          ...prev,
          [key]: data,
        }));
      }

      toast.success('Saqlandi');
      return true;
    } catch (error) {
      console.error('Error updating content:', error);
      toast.error('Xatolik yuz berdi');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [isAdmin, user, language, content]);

  return (
    <InlineEditContext.Provider value={{
      isEditMode: isAdmin && isEditMode,
      toggleEditMode,
      getContent,
      updateContent,
      isLoading,
      isSaving,
    }}>
      {children}
    </InlineEditContext.Provider>
  );
};

export const useInlineEdit = () => {
  const context = useContext(InlineEditContext);
  if (!context) {
    throw new Error('useInlineEdit must be used within an InlineEditProvider');
  }
  return context;
};

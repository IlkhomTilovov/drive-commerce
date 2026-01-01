import React from 'react';
import { Pencil, PencilOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useInlineEdit } from '@/contexts/InlineEditContext';
import { useAuth } from '@/contexts/AuthContext';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';

export const EditModeToggle: React.FC = () => {
  const { isAdmin } = useAuth();
  const { isEditMode, toggleEditMode, isLoading, isSaving } = useInlineEdit();
  const { language } = useLanguage();

  // Only show for admins
  if (!isAdmin) return null;

  const labels = {
    edit: {
      uz: "Tahrirlash",
      ru: "Редактирование",
      en: "Edit Mode",
    },
    editing: {
      uz: "Tahrirlash ON",
      ru: "Редактирование ВКЛ",
      en: "Editing ON",
    },
    saving: {
      uz: "Saqlanmoqda...",
      ru: "Сохранение...",
      en: "Saving...",
    },
    lang: {
      uz: "O'zbekcha",
      ru: "Русский",
      en: "English",
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2">
      {/* Current language indicator when editing */}
      {isEditMode && (
        <Badge variant="secondary" className="bg-background border shadow-lg animate-fade-in">
          🌐 {labels.lang[language]}
        </Badge>
      )}
      
      {/* Saving indicator */}
      {isSaving && (
        <Badge variant="secondary" className="bg-background border shadow-lg animate-pulse">
          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
          {labels.saving[language]}
        </Badge>
      )}

      {/* Toggle button */}
      <Button
        onClick={toggleEditMode}
        disabled={isLoading}
        size="lg"
        className={cn(
          "gap-2 rounded-full shadow-lg transition-all",
          isEditMode 
            ? "bg-primary hover:bg-primary/90 text-primary-foreground" 
            : "bg-background hover:bg-muted text-foreground border"
        )}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : isEditMode ? (
          <>
            <PencilOff className="h-4 w-4" />
            {labels.editing[language]}
          </>
        ) : (
          <>
            <Pencil className="h-4 w-4" />
            {labels.edit[language]}
          </>
        )}
      </Button>
    </div>
  );
};

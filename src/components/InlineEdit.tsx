import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useInlineEdit } from '@/contexts/InlineEditContext';
import { cn } from '@/lib/utils';
import { Check, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface InlineEditProps {
  contentKey: string;
  fallback: string;
  as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'div';
  multiline?: boolean;
  className?: string;
  children?: React.ReactNode;
}

export const InlineEdit: React.FC<InlineEditProps> = ({
  contentKey,
  fallback,
  as: Tag = 'span',
  multiline = false,
  className,
  children,
}) => {
  const { isEditMode, getContent, updateContent, isSaving } = useInlineEdit();
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState('');
  const [isSavingThis, setIsSavingThis] = useState(false);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  const displayValue = getContent(contentKey, fallback);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  // Auto-resize textarea
  useEffect(() => {
    if (multiline && inputRef.current) {
      const textarea = inputRef.current as HTMLTextAreaElement;
      textarea.style.height = 'auto';
      textarea.style.height = textarea.scrollHeight + 'px';
    }
  }, [editValue, multiline]);

  const handleClick = useCallback(() => {
    if (!isEditMode) return;
    setEditValue(displayValue);
    setIsEditing(true);
  }, [isEditMode, displayValue]);

  const handleSave = useCallback(async () => {
    if (editValue === displayValue) {
      setIsEditing(false);
      return;
    }

    setIsSavingThis(true);
    const success = await updateContent(contentKey, editValue);
    setIsSavingThis(false);
    
    if (success) {
      setIsEditing(false);
    }
  }, [editValue, displayValue, updateContent, contentKey]);

  const handleCancel = useCallback(() => {
    setIsEditing(false);
    setEditValue('');
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      handleCancel();
    } else if (e.key === 'Enter') {
      if (multiline && !e.ctrlKey) {
        return; // Allow newlines in multiline
      }
      e.preventDefault();
      handleSave();
    }
  }, [handleCancel, handleSave, multiline]);

  // If not in edit mode, just render normally
  if (!isEditMode) {
    return <Tag className={className}>{children || displayValue}</Tag>;
  }

  // If editing, show input/textarea
  if (isEditing) {
    return (
      <span className="relative inline-flex items-start gap-1 w-full">
        {multiline ? (
          <textarea
            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={() => {
              // Small delay to allow button clicks
              setTimeout(() => {
                if (document.activeElement !== inputRef.current) {
                  handleCancel();
                }
              }, 200);
            }}
            className={cn(
              "w-full min-h-[2em] p-2 rounded-md border-2 border-primary bg-background text-foreground resize-none focus:outline-none focus:ring-2 focus:ring-primary/50",
              className
            )}
            disabled={isSavingThis}
          />
        ) : (
          <input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            type="text"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={() => {
              setTimeout(() => {
                if (document.activeElement !== inputRef.current) {
                  handleCancel();
                }
              }, 200);
            }}
            className={cn(
              "w-full p-2 rounded-md border-2 border-primary bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50",
              className
            )}
            disabled={isSavingThis}
          />
        )}
        <div className="flex gap-1 shrink-0">
          <Button
            size="icon"
            variant="default"
            className="h-8 w-8 bg-success hover:bg-success/90"
            onClick={handleSave}
            disabled={isSavingThis}
          >
            {isSavingThis ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
          </Button>
          <Button
            size="icon"
            variant="outline"
            className="h-8 w-8"
            onClick={handleCancel}
            disabled={isSavingThis}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </span>
    );
  }

  // Edit mode but not currently editing - show editable indicator
  return (
    <Tag
      onClick={handleClick}
      className={cn(
        className,
        "cursor-pointer transition-all duration-200",
        "hover:outline hover:outline-2 hover:outline-dashed hover:outline-primary/50",
        "hover:bg-primary/5 hover:rounded-md",
        "relative group"
      )}
      title="Tahrirlash uchun bosing"
    >
      {children || displayValue}
      <span className="absolute -top-6 left-0 opacity-0 group-hover:opacity-100 transition-opacity text-xs bg-primary text-primary-foreground px-2 py-1 rounded whitespace-nowrap pointer-events-none z-50">
        ✏️ Tahrirlash
      </span>
    </Tag>
  );
};

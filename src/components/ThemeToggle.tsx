import React from 'react';
import { Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ThemeToggleProps {
  variant?: 'icon' | 'dropdown';
  className?: string;
}

// Light mode only - no toggle needed, just display sun icon
export const ThemeToggle: React.FC<ThemeToggleProps> = ({ 
  className 
}) => {
  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn(
        'relative h-9 w-9 rounded-full cursor-default',
        className
      )}
      aria-label="Light mode"
      disabled
    >
      <Sun className="h-5 w-5 text-muted-foreground" />
    </Button>
  );
};

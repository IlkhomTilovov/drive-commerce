import React, { useState } from 'react';
import { format, subDays, startOfDay, endOfDay, startOfYesterday, endOfYesterday, startOfMonth } from 'date-fns';
import { CalendarIcon, ChevronDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';

export type DateRangePreset = 'this_month' | 'today' | 'yesterday' | 'last7days' | 'last30days' | 'custom';

export interface DateRange {
  from: Date;
  to: Date;
}

interface DateRangeFilterProps {
  dateRange: DateRange;
  onDateRangeChange: (range: DateRange) => void;
  preset: DateRangePreset;
  onPresetChange: (preset: DateRangePreset) => void;
}

const presetLabels: Record<DateRangePreset, string> = {
  this_month: 'Joriy oy',
  today: 'Bugun',
  yesterday: 'Kecha',
  last7days: "So'nggi 7 kun",
  last30days: "So'nggi 30 kun",
  custom: 'Ixtiyoriy sana',
};

export const getDateRangeFromPreset = (preset: DateRangePreset): DateRange => {
  const today = new Date();
  switch (preset) {
    case 'this_month':
      return { from: startOfMonth(today), to: endOfDay(today) };
    case 'today':
      return { from: startOfDay(today), to: endOfDay(today) };
    case 'yesterday':
      return { from: startOfYesterday(), to: endOfYesterday() };
    case 'last7days':
      return { from: startOfDay(subDays(today, 6)), to: endOfDay(today) };
    case 'last30days':
      return { from: startOfDay(subDays(today, 29)), to: endOfDay(today) };
    case 'custom':
    default:
      return { from: startOfDay(subDays(today, 6)), to: endOfDay(today) };
  }
};

export const DateRangeFilter: React.FC<DateRangeFilterProps> = ({
  dateRange,
  onDateRangeChange,
  preset,
  onPresetChange,
}) => {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [tempFrom, setTempFrom] = useState<Date | undefined>(dateRange.from);
  const [tempTo, setTempTo] = useState<Date | undefined>(dateRange.to);

  const handlePresetSelect = (selectedPreset: DateRangePreset) => {
    if (selectedPreset === 'custom') {
      onPresetChange('custom');
      setCalendarOpen(true);
    } else {
      onPresetChange(selectedPreset);
      onDateRangeChange(getDateRangeFromPreset(selectedPreset));
    }
  };

  const handleApplyCustomRange = () => {
    if (tempFrom && tempTo) {
      onDateRangeChange({
        from: startOfDay(tempFrom),
        to: endOfDay(tempTo),
      });
      setCalendarOpen(false);
    }
  };

  const formatDateRange = () => {
    if (preset !== 'custom') {
      return presetLabels[preset];
    }
    return `${format(dateRange.from, 'dd.MM.yyyy')} - ${format(dateRange.to, 'dd.MM.yyyy')}`;
  };

  return (
    <div className="flex items-center gap-2">
      {/* Preset Dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <CalendarIcon className="h-4 w-4" />
            {formatDateRange()}
            <ChevronDown className="h-3 w-3 opacity-50" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {(Object.keys(presetLabels) as DateRangePreset[]).map((key) => (
            <DropdownMenuItem
              key={key}
              onClick={() => handlePresetSelect(key)}
              className="flex items-center justify-between"
            >
              {presetLabels[key]}
              {preset === key && <Check className="h-4 w-4" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Custom Date Range Popover */}
      <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
        <PopoverTrigger asChild>
          <Button 
            variant="outline" 
            size="sm" 
            className={cn("gap-2", preset !== 'custom' && "hidden")}
          >
            <CalendarIcon className="h-4 w-4" />
            Sana tanlash
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0 pointer-events-auto" align="end" sideOffset={8}>
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Boshlanish sanasi</label>
                <Calendar
                  mode="single"
                  selected={tempFrom}
                  onSelect={setTempFrom}
                  disabled={(date) => date > new Date()}
                  className="p-3 pointer-events-auto border rounded-md"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Tugash sanasi</label>
                <Calendar
                  mode="single"
                  selected={tempTo}
                  onSelect={setTempTo}
                  disabled={(date) => date > new Date() || (tempFrom && date < tempFrom)}
                  className="p-3 pointer-events-auto border rounded-md"
                />
              </div>
            </div>
            <div className="flex justify-between items-center border-t pt-4">
              <div className="text-sm text-muted-foreground">
                {tempFrom && tempTo && (
                  <>
                    {format(tempFrom, 'dd.MM.yyyy')} - {format(tempTo, 'dd.MM.yyyy')}
                  </>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCalendarOpen(false)}
                >
                  Bekor qilish
                </Button>
                <Button
                  size="sm"
                  onClick={handleApplyCustomRange}
                  disabled={!tempFrom || !tempTo}
                >
                  Qo'llash
                </Button>
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {/* Show active date range badge */}
      {preset === 'custom' && (
        <Badge variant="secondary" className="gap-1 hidden sm:flex">
          <CalendarIcon className="h-3 w-3" />
          {format(dateRange.from, 'dd.MM')} - {format(dateRange.to, 'dd.MM')}
        </Badge>
      )}
    </div>
  );
};

/**
 * MiniCalendarPicker Component
 *
 * A compact, clickable calendar for date selection with optional event indicators.
 * Based on the DashboardCalendar pattern but focused on date picking.
 */

import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { GoogleCalendarEvent } from '@/services/google-calendar';
import { getEventDotColor } from '@/utils/eventColors';

interface MiniCalendarPickerProps {
  /** Currently selected date in YYYY-MM-DD format */
  selectedDate: string | null;
  /** Callback when a date is selected */
  onDateSelect: (date: string) => void;
  /** Optional events to show as dot indicators */
  events?: GoogleCalendarEvent[];
  /** Optional minimum selectable date */
  minDate?: Date;
  /** Whether the picker is disabled */
  disabled?: boolean;
}

const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];


/**
 * Get calendar grid for a month
 */
function getMonthGrid(year: number, month: number): (number | null)[][] {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const grid: (number | null)[][] = [];
  let week: (number | null)[] = [];

  // Fill in empty days before first day of month
  for (let i = 0; i < firstDay; i++) {
    week.push(null);
  }

  // Fill in days of month
  for (let day = 1; day <= daysInMonth; day++) {
    week.push(day);
    if (week.length === 7) {
      grid.push(week);
      week = [];
    }
  }

  // Fill in remaining days
  if (week.length > 0) {
    while (week.length < 7) {
      week.push(null);
    }
    grid.push(week);
  }

  return grid;
}


/**
 * Get the date from an event
 */
function getEventDate(event: GoogleCalendarEvent): Date | null {
  const dateTimeStr = event.start.dateTime || event.start.date;
  if (!dateTimeStr) return null;
  const date = new Date(dateTimeStr);
  return isNaN(date.getTime()) ? null : date;
}

/**
 * Format date as YYYY-MM-DD
 */
function formatDateISO(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Parse YYYY-MM-DD string to date components
 */
function parseDateISO(dateStr: string): { year: number; month: number; day: number } | null {
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  return {
    year: parseInt(match[1], 10),
    month: parseInt(match[2], 10) - 1, // Convert to 0-indexed
    day: parseInt(match[3], 10),
  };
}

export function MiniCalendarPicker({
  selectedDate,
  onDateSelect,
  events = [],
  minDate,
  disabled = false,
}: MiniCalendarPickerProps) {
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(() => {
    // Start with selected date's month if provided, otherwise today's month
    if (selectedDate) {
      const parsed = parseDateISO(selectedDate);
      if (parsed) {
        return new Date(parsed.year, parsed.month, 1);
      }
    }
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  // Get calendar grid for current month
  const monthGrid = useMemo(
    () => getMonthGrid(currentMonth.getFullYear(), currentMonth.getMonth()),
    [currentMonth]
  );

  // Group events by date for dot indicators
  const eventsByDate = useMemo(() => {
    const grouped: Record<string, GoogleCalendarEvent[]> = {};
    events.forEach((event) => {
      const date = getEventDate(event);
      if (!date) return;
      const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(event);
    });
    return grouped;
  }, [events]);

  // Navigation handlers
  const goToPreviousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  };

  const goToNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  };

  const goToToday = () => {
    setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));
  };

  // Check if a day has events
  const getEventsForDay = (day: number | null): GoogleCalendarEvent[] => {
    if (!day) return [];
    const key = `${currentMonth.getFullYear()}-${currentMonth.getMonth()}-${day}`;
    return eventsByDate[key] || [];
  };

  // Check if day is today
  const isToday = (day: number | null): boolean => {
    if (!day) return false;
    return (
      day === today.getDate() &&
      currentMonth.getMonth() === today.getMonth() &&
      currentMonth.getFullYear() === today.getFullYear()
    );
  };

  // Check if day is selected
  const isSelected = (day: number | null): boolean => {
    if (!day || !selectedDate) return false;
    const parsed = parseDateISO(selectedDate);
    if (!parsed) return false;
    return (
      day === parsed.day &&
      currentMonth.getMonth() === parsed.month &&
      currentMonth.getFullYear() === parsed.year
    );
  };

  // Check if day is before minDate
  const isBeforeMinDate = (day: number | null): boolean => {
    if (!day || !minDate) return false;
    const dayDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
    dayDate.setHours(0, 0, 0, 0);
    const min = new Date(minDate);
    min.setHours(0, 0, 0, 0);
    return dayDate < min;
  };

  // Handle day click
  const handleDayClick = (day: number | null) => {
    if (!day || disabled || isBeforeMinDate(day)) return;
    const dateStr = formatDateISO(currentMonth.getFullYear(), currentMonth.getMonth(), day);
    onDateSelect(dateStr);
  };

  return (
    <div className={`${disabled ? 'opacity-50 pointer-events-none' : ''}`}>
      {/* Month Navigation */}
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={goToPreviousMonth}
          className="p-1.5 dark:text-zinc-400 text-slate-500 dark:hover:text-white hover:text-slate-900 dark:hover:bg-white/10 hover:bg-slate-200 rounded-lg transition-colors"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          type="button"
          onClick={goToToday}
          className="text-sm font-medium dark:text-white text-slate-900 hover:text-brand-orange transition-colors"
        >
          {MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}
        </button>
        <button
          type="button"
          onClick={goToNextMonth}
          className="p-1.5 dark:text-zinc-400 text-slate-500 dark:hover:text-white hover:text-slate-900 dark:hover:bg-white/10 hover:bg-slate-200 rounded-lg transition-colors"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Day Headers */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {DAYS.map((day) => (
          <div key={day} className="text-center text-[10px] font-medium dark:text-zinc-500 text-slate-500 py-1">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="space-y-1">
        {monthGrid.map((week, weekIndex) => (
          <div key={weekIndex} className="grid grid-cols-7 gap-1">
            {week.map((day, dayIndex) => {
              const dayEvents = getEventsForDay(day);
              const dayIsToday = isToday(day);
              const dayIsSelected = isSelected(day);
              const dayIsDisabled = isBeforeMinDate(day);

              return (
                <button
                  type="button"
                  key={dayIndex}
                  onClick={() => handleDayClick(day)}
                  disabled={!day || dayIsDisabled}
                  className={`
                    relative h-8 flex flex-col items-center justify-center rounded-lg text-xs transition-all
                    ${!day ? 'cursor-default' : dayIsDisabled ? 'cursor-not-allowed opacity-30' : 'cursor-pointer'}
                    ${dayIsSelected && !dayIsToday
                      ? 'ring-2 ring-brand-orange bg-brand-orange/20 dark:text-white text-slate-900 font-bold'
                      : ''
                    }
                    ${dayIsToday
                      ? 'bg-brand-orange text-white font-bold'
                      : day && !dayIsSelected
                        ? 'dark:text-zinc-300 text-slate-700 dark:hover:bg-white/10 hover:bg-slate-200'
                        : ''
                    }
                  `}
                >
                  {day && (
                    <>
                      <span>{day}</span>
                      {/* Event dots */}
                      {dayEvents.length > 0 && !dayIsToday && (
                        <div className="absolute bottom-0.5 flex gap-0.5">
                          {dayEvents.slice(0, 3).map((event, i) => (
                            <div
                              key={i}
                              className={`w-1 h-1 rounded-full ${getEventDotColor(event)}`}
                            />
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export default MiniCalendarPicker;

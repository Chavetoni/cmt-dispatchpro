/**
 * useDynamicDateRange Hook
 *
 * Manages a reactive date range for calendar synchronization.
 * Provides methods to navigate between weeks and calculates
 * timeMin/timeMax for API calls.
 */

import { useState, useMemo, useCallback } from 'react';

export interface UseDynamicDateRangeReturn {
  /** Start of date range (ISO string) - Monday 00:00:00 */
  timeMin: string;
  /** End of date range (ISO string) - Sunday 23:59:59 */
  timeMax: string;
  /** Current week start date (Monday) */
  currentWeekStart: Date;
  /** Current date being viewed */
  currentDate: Date;
  /** Set the week based on any date within that week */
  setWeekFromDate: (date: Date) => void;
  /** Navigate to next week */
  goToNextWeek: () => void;
  /** Navigate to previous week */
  goToPreviousWeek: () => void;
  /** Navigate to current week (today) */
  goToToday: () => void;
  /** Check if currently viewing today's week */
  isCurrentWeek: boolean;
}

/**
 * Get the Monday of the week containing the given date
 */
function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const dayOfWeek = d.getDay();
  // Sunday (0) should go back 6 days, Monday (1) stays, etc.
  const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  d.setDate(d.getDate() - daysToSubtract);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Get the Sunday of the week containing the given date
 */
function getWeekEnd(date: Date): Date {
  const monday = getWeekStart(date);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);
  return sunday;
}

/**
 * Check if two dates are in the same week
 */
function isSameWeek(date1: Date, date2: Date): boolean {
  const week1 = getWeekStart(date1);
  const week2 = getWeekStart(date2);
  return week1.getTime() === week2.getTime();
}

/**
 * Hook for managing dynamic date ranges with week navigation
 *
 * @example
 * ```tsx
 * const {
 *   timeMin,
 *   timeMax,
 *   goToNextWeek,
 *   goToPreviousWeek,
 *   setWeekFromDate,
 * } = useDynamicDateRange();
 *
 * // Pass to useCalendarSync
 * const { events } = useCalendarSync({ timeMin, timeMax });
 *
 * // Handle date picker changes
 * const handleDateChange = (date: Date) => setWeekFromDate(date);
 * ```
 */
export function useDynamicDateRange(): UseDynamicDateRangeReturn {
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const currentWeekStart = useMemo(() => getWeekStart(currentDate), [currentDate]);

  const { timeMin, timeMax } = useMemo(() => {
    const weekStart = getWeekStart(currentDate);
    const weekEnd = getWeekEnd(currentDate);

    return {
      timeMin: weekStart.toISOString(),
      timeMax: weekEnd.toISOString(),
    };
  }, [currentDate]);

  const isCurrentWeek = useMemo(() => isSameWeek(currentDate, new Date()), [currentDate]);

  const setWeekFromDate = useCallback((date: Date) => {
    setCurrentDate(new Date(date));
  }, []);

  const goToNextWeek = useCallback(() => {
    setCurrentDate((prev) => {
      const next = new Date(prev);
      next.setDate(next.getDate() + 7);
      return next;
    });
  }, []);

  const goToPreviousWeek = useCallback(() => {
    setCurrentDate((prev) => {
      const next = new Date(prev);
      next.setDate(next.getDate() - 7);
      return next;
    });
  }, []);

  const goToToday = useCallback(() => {
    setCurrentDate(new Date());
  }, []);

  return {
    timeMin,
    timeMax,
    currentWeekStart,
    currentDate,
    setWeekFromDate,
    goToNextWeek,
    goToPreviousWeek,
    goToToday,
    isCurrentWeek,
  };
}

export default useDynamicDateRange;

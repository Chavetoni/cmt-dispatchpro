/**
 * Google Calendar-style Week View Component
 *
 * Displays events in a weekly calendar grid with time slots,
 * similar to Google Calendar's week view.
 */

import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import type { GoogleCalendarEvent } from '@/services/google-calendar';

interface CalendarViewProps {
  /** Events to display */
  events: GoogleCalendarEvent[];
  /** Currently selected date (determines which week to show) */
  currentDate: Date;
  /** Callback when date changes */
  onDateChange: (date: Date) => void;
  /** Whether sync is in progress */
  isSyncing?: boolean;
  /** Callback to trigger manual sync */
  onRefresh?: () => void;
  /** Whether user is authenticated */
  isAuthenticated?: boolean;
}

/** Hours to display (6am to 9pm) */
const HOURS = Array.from({ length: 16 }, (_, i) => i + 6);

/** Days of the week */
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Color mapping for event types */
const EVENT_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  'Concrete Test': { bg: 'bg-blue-500/20', border: 'border-blue-500/50', text: 'text-blue-300' },
  'Soil Density': { bg: 'bg-purple-500/20', border: 'border-purple-500/50', text: 'text-purple-300' },
  'Asphalt Coring': { bg: 'bg-orange-500/20', border: 'border-orange-500/50', text: 'text-orange-300' },
  'Rebar Inspection': { bg: 'bg-green-500/20', border: 'border-green-500/50', text: 'text-green-300' },
  'Fireproofing': { bg: 'bg-red-500/20', border: 'border-red-500/50', text: 'text-red-300' },
  default: { bg: 'bg-brand-orange/20', border: 'border-brand-orange/50', text: 'text-brand-orange' },
};

/**
 * Get the start of the week (Sunday) for a given date
 */
function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Get all days of the week for a given date
 */
function getWeekDays(date: Date): Date[] {
  const weekStart = getWeekStart(date);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });
}

/**
 * Format date as "Mon 18" style
 */
function formatDayHeader(date: Date): { day: string; date: number; isToday: boolean } {
  const today = new Date();
  const isToday =
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear();

  return {
    day: DAYS[date.getDay()],
    date: date.getDate(),
    isToday,
  };
}

/**
 * Format week range as "Nov 18 - 24, 2024"
 */
function formatWeekRange(weekDays: Date[]): string {
  const start = weekDays[0];
  const end = weekDays[6];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  if (start.getMonth() === end.getMonth()) {
    return `${months[start.getMonth()]} ${start.getDate()} - ${end.getDate()}, ${start.getFullYear()}`;
  }
  return `${months[start.getMonth()]} ${start.getDate()} - ${months[end.getMonth()]} ${end.getDate()}, ${start.getFullYear()}`;
}

/**
 * Parse event time and calculate position
 */
function getEventPosition(event: GoogleCalendarEvent, dayIndex: number) {
  const startDate = new Date(event.start.dateTime);
  const endDate = new Date(event.end.dateTime);

  const startHour = startDate.getHours() + startDate.getMinutes() / 60;
  const endHour = endDate.getHours() + endDate.getMinutes() / 60;
  const duration = endHour - startHour;

  // Calculate top position (relative to 6am start)
  const topOffset = (startHour - 6) * 60; // 60px per hour
  const height = duration * 60;

  return {
    top: Math.max(0, topOffset),
    height: Math.max(30, height), // Minimum 30px height
    startTime: startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    endTime: endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

/**
 * Get color scheme for an event based on its type
 */
function getEventColor(event: GoogleCalendarEvent) {
  const jobType = event.extendedProperties?.private?.jobType;
  return EVENT_COLORS[jobType || ''] || EVENT_COLORS.default;
}

/**
 * Google Calendar-style week view
 */
export function CalendarView({
  events,
  currentDate,
  onDateChange,
  isSyncing = false,
  onRefresh,
  isAuthenticated = false,
}: CalendarViewProps) {
  const weekDays = useMemo(() => getWeekDays(currentDate), [currentDate]);

  // Group events by day
  const eventsByDay = useMemo(() => {
    const grouped: Record<number, GoogleCalendarEvent[]> = {};
    weekDays.forEach((_, i) => {
      grouped[i] = [];
    });

    events.forEach((event) => {
      const eventDate = new Date(event.start.dateTime);
      const dayIndex = weekDays.findIndex(
        (d) =>
          d.getDate() === eventDate.getDate() &&
          d.getMonth() === eventDate.getMonth() &&
          d.getFullYear() === eventDate.getFullYear()
      );
      if (dayIndex !== -1) {
        grouped[dayIndex].push(event);
      }
    });

    return grouped;
  }, [events, weekDays]);

  const goToPreviousWeek = () => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() - 7);
    onDateChange(newDate);
  };

  const goToNextWeek = () => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + 7);
    onDateChange(newDate);
  };

  const goToToday = () => {
    onDateChange(new Date());
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-white/5">
        <div className="flex items-center gap-3">
          <button
            onClick={goToToday}
            className="px-4 py-1.5 text-sm font-medium text-white bg-white/10 hover:bg-white/15 rounded-lg border border-white/10 transition-colors"
          >
            Today
          </button>
          <div className="flex items-center">
            <button
              onClick={goToPreviousWeek}
              className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={goToNextWeek}
              className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              <ChevronRight size={20} />
            </button>
          </div>
          <h2 className="text-lg font-semibold text-white">{formatWeekRange(weekDays)}</h2>
        </div>

        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={isSyncing || !isAuthenticated}
            className="p-2 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title={isAuthenticated ? 'Refresh events' : 'Connect calendar to sync'}
          >
            <RefreshCw size={18} className={isSyncing ? 'animate-spin' : ''} />
          </button>
        )}
      </div>

      {/* Calendar Grid */}
      <div className="flex-1 flex overflow-hidden">
        {/* Time column */}
        <div className="w-16 shrink-0 border-r border-white/10 bg-white/[0.02]">
          <div className="h-12 border-b border-white/10" /> {/* Header spacer */}
          <div className="relative">
            {HOURS.map((hour) => (
              <div
                key={hour}
                className="h-[60px] border-b border-white/5 pr-2 flex items-start justify-end"
              >
                <span className="text-[10px] text-zinc-500 -mt-2">
                  {hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Days columns */}
        <div className="flex-1 flex overflow-x-auto">
          {weekDays.map((day, dayIndex) => {
            const { day: dayName, date, isToday } = formatDayHeader(day);
            const dayEvents = eventsByDay[dayIndex] || [];

            return (
              <div
                key={dayIndex}
                className={`flex-1 min-w-[120px] flex flex-col border-r border-white/5 last:border-r-0 ${
                  isToday ? 'bg-brand-orange/5' : ''
                }`}
              >
                {/* Day header */}
                <div
                  className={`h-12 border-b border-white/10 flex flex-col items-center justify-center ${
                    isToday ? 'bg-brand-orange/10' : 'bg-white/[0.02]'
                  }`}
                >
                  <span className={`text-xs ${isToday ? 'text-brand-orange' : 'text-zinc-500'}`}>
                    {dayName}
                  </span>
                  <span
                    className={`text-sm font-bold ${
                      isToday
                        ? 'w-7 h-7 rounded-full bg-brand-orange text-white flex items-center justify-center'
                        : 'text-white'
                    }`}
                  >
                    {date}
                  </span>
                </div>

                {/* Time slots with events */}
                <div className="relative flex-1">
                  {/* Hour grid lines */}
                  {HOURS.map((hour) => (
                    <div key={hour} className="h-[60px] border-b border-white/5" />
                  ))}

                  {/* Events */}
                  {dayEvents.map((event) => {
                    const position = getEventPosition(event, dayIndex);
                    const colors = getEventColor(event);

                    return (
                      <div
                        key={event.id}
                        className={`absolute left-1 right-1 ${colors.bg} ${colors.border} border rounded-lg p-1.5 overflow-hidden cursor-pointer hover:brightness-110 transition-all group`}
                        style={{
                          top: position.top,
                          height: position.height,
                          minHeight: '30px',
                        }}
                        title={`${event.summary}\n${position.startTime} - ${position.endTime}`}
                      >
                        <div className={`text-[10px] font-bold ${colors.text} truncate`}>
                          {event.summary}
                        </div>
                        {position.height >= 40 && (
                          <div className="text-[9px] text-zinc-400 truncate">
                            {position.startTime} - {position.endTime}
                          </div>
                        )}
                        {position.height >= 55 && event.location && (
                          <div className="text-[9px] text-zinc-500 truncate mt-0.5">
                            {event.location}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Current time indicator */}
                  {isToday && <CurrentTimeIndicator />}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Empty state when not authenticated */}
      {!isAuthenticated && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm rounded-2xl">
          <div className="text-center p-6">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
              <svg viewBox="0 0 24 24" width="32" height="32" className="text-zinc-400">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
            </div>
            <h3 className="text-white font-bold text-lg mb-2">Connect Google Calendar</h3>
            <p className="text-zinc-400 text-sm max-w-xs">
              Sign in with Google to view and sync your calendar events here.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Current time indicator line
 */
function CurrentTimeIndicator() {
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();

  // Only show if within visible hours (6am - 10pm)
  if (hours < 6 || hours >= 22) return null;

  const topPosition = (hours - 6) * 60 + minutes;

  return (
    <div
      className="absolute left-0 right-0 z-10 pointer-events-none"
      style={{ top: topPosition }}
    >
      <div className="flex items-center">
        <div className="w-2 h-2 rounded-full bg-red-500 -ml-1" />
        <div className="flex-1 h-0.5 bg-red-500" />
      </div>
    </div>
  );
}

export default CalendarView;

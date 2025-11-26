/**
 * Dashboard Calendar Component
 *
 * A compact calendar variant for the dashboard featuring:
 * - Mini month calendar with event indicators
 * - Today's agenda/schedule list view
 */

import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, MapPin, Calendar, RefreshCw } from 'lucide-react';
import type { GoogleCalendarEvent } from '@/services/google-calendar';

interface DashboardCalendarProps {
  /** Events to display */
  events: GoogleCalendarEvent[];
  /** Whether sync is in progress */
  isSyncing?: boolean;
  /** Callback to trigger manual sync */
  onRefresh?: () => void;
  /** Whether user is authenticated */
  isAuthenticated?: boolean;
}

/** Days of week abbreviations */
const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

/** Month names */
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

/** Event color mapping by job type */
const EVENT_COLORS: Record<string, string> = {
  'Concrete Test': 'bg-blue-500',
  'Soil Density': 'bg-purple-500',
  'Asphalt Coring': 'bg-orange-500',
  'Rebar Inspection': 'bg-green-500',
  'Fireproofing': 'bg-red-500',
  default: 'bg-brand-orange',
};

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
 * Get event color class
 */
function getEventColor(event: GoogleCalendarEvent): string {
  const jobType = event.extendedProperties?.private?.jobType;
  return EVENT_COLORS[jobType || ''] || EVENT_COLORS.default;
}

/**
 * Format time from ISO string
 */
function formatTime(dateTime: string): string {
  return new Date(dateTime).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

/**
 * Check if two dates are the same day
 */
function isSameDay(date1: Date, date2: Date): boolean {
  return (
    date1.getDate() === date2.getDate() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getFullYear() === date2.getFullYear()
  );
}

/**
 * Dashboard Calendar with mini month and agenda view
 */
export function DashboardCalendar({
  events,
  isSyncing = false,
  onRefresh,
  isAuthenticated = false,
}: DashboardCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const today = new Date();

  // Get calendar grid for current month
  const monthGrid = useMemo(
    () => getMonthGrid(currentMonth.getFullYear(), currentMonth.getMonth()),
    [currentMonth]
  );

  // Group events by date for dot indicators
  const eventsByDate = useMemo(() => {
    const grouped: Record<string, GoogleCalendarEvent[]> = {};
    events.forEach((event) => {
      const date = new Date(event.start.dateTime);
      const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(event);
    });
    return grouped;
  }, [events]);

  // Get today's events sorted by time
  const todayEvents = useMemo(() => {
    return events
      .filter((event) => isSameDay(new Date(event.start.dateTime), today))
      .sort((a, b) =>
        new Date(a.start.dateTime).getTime() - new Date(b.start.dateTime).getTime()
      );
  }, [events, today]);

  // Navigation handlers
  const goToPreviousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  };

  const goToNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  };

  const goToToday = () => {
    setCurrentMonth(new Date());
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

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <Calendar size={18} className="text-brand-orange" />
          Calendar
        </h3>
        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={isSyncing || !isAuthenticated}
            className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors disabled:opacity-50"
            title={isAuthenticated ? 'Sync now' : 'Connect calendar to sync'}
          >
            <RefreshCw size={14} className={isSyncing ? 'animate-spin' : ''} />
          </button>
        )}
      </div>

      {/* Mini Month Calendar */}
      <div className="mb-4">
        {/* Month Navigation */}
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={goToPreviousMonth}
            className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={goToToday}
            className="text-sm font-medium text-white hover:text-brand-orange transition-colors"
          >
            {MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}
          </button>
          <button
            onClick={goToNextMonth}
            className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Day Headers */}
        <div className="grid grid-cols-7 gap-1 mb-1">
          {DAYS.map((day) => (
            <div key={day} className="text-center text-[10px] font-medium text-zinc-500 py-1">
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

                return (
                  <div
                    key={dayIndex}
                    className={`
                      relative h-8 flex flex-col items-center justify-center rounded-lg text-xs
                      ${day ? 'hover:bg-white/10 cursor-pointer' : ''}
                      ${dayIsToday ? 'bg-brand-orange text-white font-bold' : day ? 'text-zinc-300' : ''}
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
                                className={`w-1 h-1 rounded-full ${getEventColor(event)}`}
                              />
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Divider */}
      <div className="border-t border-white/10 my-3" />

      {/* Today's Agenda */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
            Today's Schedule
          </h4>
          <span className="text-[10px] text-zinc-500 bg-white/5 px-2 py-0.5 rounded-full">
            {todayEvents.length} events
          </span>
        </div>

        {!isAuthenticated ? (
          /* Not connected state */
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center py-4">
              <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
                <Calendar size={18} className="text-zinc-500" />
              </div>
              <p className="text-xs text-zinc-500">Connect Google Calendar</p>
              <p className="text-[10px] text-zinc-600 mt-1">to see your schedule</p>
            </div>
          </div>
        ) : todayEvents.length === 0 ? (
          /* No events today */
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center py-4">
              <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                <Clock size={18} className="text-green-400" />
              </div>
              <p className="text-xs text-zinc-400">No events today</p>
              <p className="text-[10px] text-zinc-500 mt-1">Enjoy your free time!</p>
            </div>
          </div>
        ) : (
          /* Events list */
          <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
            {todayEvents.map((event) => {
              const colorClass = getEventColor(event);
              return (
                <div
                  key={event.id}
                  className="group flex gap-3 p-2.5 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/10 transition-all cursor-pointer"
                >
                  {/* Time indicator */}
                  <div className={`w-1 rounded-full ${colorClass} shrink-0`} />

                  {/* Event details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h5 className="text-sm font-medium text-white truncate group-hover:text-brand-orange transition-colors">
                        {event.summary}
                      </h5>
                    </div>

                    <div className="flex items-center gap-3 mt-1.5">
                      <span className="flex items-center gap-1 text-[10px] text-zinc-500">
                        <Clock size={10} />
                        {formatTime(event.start.dateTime)} - {formatTime(event.end.dateTime)}
                      </span>
                      {event.location && (
                        <span className="flex items-center gap-1 text-[10px] text-zinc-500 truncate">
                          <MapPin size={10} />
                          <span className="truncate">{event.location}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default DashboardCalendar;

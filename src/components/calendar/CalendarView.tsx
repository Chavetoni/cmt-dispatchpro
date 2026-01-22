/**
 * Google Calendar-style Week View Component
 *
 * Displays events in a weekly calendar grid with time slots,
 * similar to Google Calendar's week view.
 */

import React, { useMemo, useCallback, useState, useRef } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import {
  DndContext,
  DragOverlay,
  pointerWithin,
  useSensor,
  useSensors,
  PointerSensor,
  useDndMonitor,
  useDroppable,
  type DragEndEvent,
  type DragStartEvent,
  type DragMoveEvent,
} from '@dnd-kit/core';
import { snapCenterToCursor } from '@dnd-kit/modifiers';
import type { GoogleCalendarEvent } from '@/services/google-calendar';
import { useEventLayout } from '@/hooks/useEventLayout';
import { DraggableEvent } from './DraggableEvent';
import { getEventColorClasses } from '@/utils/eventColors';

/** Data passed when an event is dropped to a new time/day */
export interface EventDropData {
  event: GoogleCalendarEvent;
  newDate: string; // ISO date string (YYYY-MM-DD)
  newStartTime: string; // HH:MM format
  newEndTime: string; // HH:MM format
}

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
  /** Callback when an event is clicked */
  onEventClick?: (event: GoogleCalendarEvent) => void;
  /** Callback when an event is dropped to a new time/day */
  onEventDrop?: (data: EventDropData) => void;
  /** Toast notification callback for displaying errors */
  showToast?: (type: 'success' | 'error', message: string) => void;
  /** ID of recently dropped event (for animation) - controlled by parent */
  justDroppedEventId?: string | null;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];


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
 * Get the date from an event (handles both timed and all-day events)
 */
function getEventDate(event: GoogleCalendarEvent): Date | null {
  const dateTimeStr = event.start.dateTime || event.start.date;
  if (!dateTimeStr) return null;
  const date = new Date(dateTimeStr);
  return isNaN(date.getTime()) ? null : date;
}

/**
 * Check if event is an all-day event
 */
function isAllDayEvent(event: GoogleCalendarEvent): boolean {
  return !event.start.dateTime && !!event.start.date;
}

/**
 * Parse event time and calculate position
 */
function getEventPosition(event: GoogleCalendarEvent, dayIndex: number) {
  // Handle all-day events
  if (isAllDayEvent(event)) {
    return {
      top: 0,
      height: 30,
      startTime: 'All day',
      endTime: '',
      isAllDay: true,
    };
  }

  const startDateStr = event.start.dateTime || event.start.date;
  const endDateStr = event.end.dateTime || event.end.date;

  if (!startDateStr || !endDateStr) {
    return { top: 0, height: 30, startTime: '', endTime: '', isAllDay: false };
  }

  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);

  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    return { top: 0, height: 30, startTime: '', endTime: '', isAllDay: false };
  }

  const startHour = startDate.getHours() + startDate.getMinutes() / 60;
  const endHour = endDate.getHours() + endDate.getMinutes() / 60;
  const duration = endHour - startHour;

  // Calculate top position (relative to midnight start)
  const topOffset = startHour * 60; // 60px per hour
  const height = duration * 60;

  return {
    top: Math.max(0, topOffset),
    height: Math.max(30, height), // Minimum 30px height
    startTime: startDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true }),
    endTime: endDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true }),
    isAllDay: false,
  };
}


/** Hover slot info for visual feedback */
interface HoverSlotInfo {
  dayIndex: number;
  hour: number;
  quarter: number;
}

/**
 * Calculate slot from pointer position relative to grid
 */
function calculateSlotFromPosition(
  x: number,
  y: number,
  gridRect: DOMRect,
  scrollTop: number
): HoverSlotInfo | null {
  // Adjust for scroll position
  const relativeX = x - gridRect.left;
  const relativeY = y - gridRect.top + scrollTop;

  // Check bounds
  if (relativeX < 0 || relativeY < 0) return null;

  // Calculate day (7 columns)
  const dayWidth = gridRect.width / 7;
  const dayIndex = Math.floor(relativeX / dayWidth);
  if (dayIndex < 0 || dayIndex > 6) return null;

  // Calculate hour and quarter (60px per hour, 15px per quarter)
  const hourHeight = 60;
  const quarterHeight = 15;
  const hour = Math.floor(relativeY / hourHeight); // Starts at midnight
  const quarter = Math.floor((relativeY % hourHeight) / quarterHeight);

  if (hour < 0 || hour > 23) return null; // Within visible hours

  return { dayIndex, hour, quarter: Math.min(quarter, 3) };
}

/**
 * Single droppable zone covering the entire grid
 * Much more performant than 448 individual droppables
 */
function GridDropZone({
  children,
  onHoverChange,
  gridRef,
}: {
  children: React.ReactNode;
  onHoverChange: (slot: HoverSlotInfo | null) => void;
  gridRef: React.RefObject<HTMLDivElement | null>;
}) {
  const { setNodeRef } = useDroppable({
    id: 'calendar-grid',
    data: { type: 'grid' },
  });

  // Track current mouse position during drag for hover feedback
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);

  // Monitor drag movement to update hover position
  useDndMonitor({
    onDragMove(event: DragMoveEvent) {
      if (!gridRef.current || !event.active) return;

      // Get the initial activator position and add delta
      const activatorEvent = event.activatorEvent;
      if (activatorEvent && 'clientX' in activatorEvent && 'clientY' in activatorEvent) {
        // Calculate current position from initial + delta
        const currentX = (activatorEvent as MouseEvent).clientX + (event.delta?.x || 0);
        const currentY = (activatorEvent as MouseEvent).clientY + (event.delta?.y || 0);

        lastPointerRef.current = { x: currentX, y: currentY };

        const gridRect = gridRef.current.getBoundingClientRect();
        const scrollTop = gridRef.current.scrollTop;

        const slot = calculateSlotFromPosition(
          currentX,
          currentY,
          gridRect,
          scrollTop
        );
        onHoverChange(slot);
      }
    },
    onDragEnd() {
      lastPointerRef.current = null;
      onHoverChange(null);
    },
    onDragCancel() {
      lastPointerRef.current = null;
      onHoverChange(null);
    },
  });

  return (
    <div ref={setNodeRef} className="flex-1 flex h-full">
      {children}
    </div>
  );
}

/**
 * Drag overlay event - lightweight clone rendered during drag
 * Memoized to prevent unnecessary re-renders during drag
 */
const DragOverlayEvent = React.memo(function DragOverlayEvent({ event }: { event: GoogleCalendarEvent }) {
  const colors = getEventColorClasses(event);
  const startDateStr = event.start.dateTime || event.start.date;
  const endDateStr = event.end.dateTime || event.end.date;

  let timeDisplay = 'All day';
  if (startDateStr && endDateStr) {
    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);
    if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
      timeDisplay = `${startDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })} - ${endDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })}`;
    }
  }

  return (
    <div
      className={`${colors.bg} ${colors.border} border rounded-lg p-1.5 overflow-hidden shadow-xl ring-2 ring-brand-orange/50 min-w-[100px]`}
      style={{ cursor: 'grabbing' }}
    >
      <div className={`text-[10px] font-bold ${colors.text} truncate`}>
        {event.summary || 'Untitled Event'}
      </div>
      <div className="text-[9px] text-zinc-400 truncate">
        {timeDisplay}
      </div>
      {event.location && (
        <div className="text-[9px] text-zinc-500 truncate mt-0.5">
          {event.location}
        </div>
      )}
    </div>
  );
});

/**
 * Renders events for a single day with overlap handling and drag support
 * Memoized to prevent re-renders when parent updates but events haven't changed
 */
const DayEventsWithLayout = React.memo(function DayEventsWithLayout({
  events,
  onEventClick,
  isDraggingEnabled = true,
  justDroppedEventId,
}: {
  events: GoogleCalendarEvent[];
  onEventClick?: (event: GoogleCalendarEvent) => void;
  isDraggingEnabled?: boolean;
  justDroppedEventId?: string | null;
}) {
  const layout = useEventLayout(events);

  return (
    <>
      {layout.map((slot) => {
        const colors = getEventColorClasses(slot.event);
        const timeDisplay = slot.isAllDay
          ? 'All day'
          : `${slot.startTime} - ${slot.endTime}`;

        // Add small padding between overlapping events
        const padding = slot.totalColumns > 1 ? 2 : 0;

        // Positioning styles
        const positionStyle: React.CSSProperties = {
          position: 'absolute',
          top: slot.top,
          height: slot.height,
          minHeight: '30px',
          left: `calc(${slot.left}% + 4px + ${padding}px)`,
          width: `calc(${slot.width}% - 8px - ${padding * 2}px)`,
        };

        const isJustDropped = justDroppedEventId === slot.event.id;
        const eventClassName = `${colors.bg} ${colors.border} border rounded-lg p-1.5 overflow-hidden hover:brightness-110 hover:ring-2 hover:ring-white/30 transition-all group ${isJustDropped ? 'drop-success' : ''}`;

        const eventInner = (
          <>
            <div className={`text-[10px] font-bold ${colors.text} truncate`}>
              {slot.event.summary || 'Untitled Event'}
            </div>
            {slot.height >= 40 && (
              <div className="text-[9px] text-zinc-400 truncate">
                {timeDisplay}
              </div>
            )}
            {slot.height >= 55 && slot.event.location && (
              <div className="text-[9px] text-zinc-500 truncate mt-0.5">
                {slot.event.location}
              </div>
            )}
          </>
        );

        // Use DraggableEvent directly with positioning for draggable events
        if (isDraggingEnabled && !slot.isAllDay) {
          return (
            <DraggableEvent
              key={slot.event.id}
              event={slot.event}
              style={positionStyle}
              className={eventClassName}
              title={`${slot.event.summary || 'Untitled Event'}\n${timeDisplay}`}
              onClick={(e) => {
                e.stopPropagation();
                onEventClick?.(slot.event);
              }}
            >
              {eventInner}
            </DraggableEvent>
          );
        }

        // Non-draggable events (all-day events)
        return (
          <div
            key={slot.event.id}
            className={`absolute ${eventClassName} cursor-pointer`}
            style={positionStyle}
            title={`${slot.event.summary || 'Untitled Event'}\n${timeDisplay}`}
            onClick={(e) => {
              e.stopPropagation();
              onEventClick?.(slot.event);
            }}
          >
            {eventInner}
          </div>
        );
      })}
    </>
  );
});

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
  onEventClick,
  onEventDrop,
  showToast,
  justDroppedEventId,
}: CalendarViewProps) {
  const weekDays = useMemo(() => getWeekDays(currentDate), [currentDate]);

  // Ref for the scrollable grid container (needed for drop position calculation)
  const gridRef = useRef<HTMLDivElement>(null);

  // Track active drag event for DragOverlay
  const [activeEvent, setActiveEvent] = useState<GoogleCalendarEvent | null>(null);

  // Track hover slot during drag for visual feedback
  const [hoverSlot, setHoverSlot] = useState<HoverSlotInfo | null>(null);

  // Configure drag sensors with activation constraints
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // Require 8px movement before starting drag
      },
    })
  );

  // Handle drag start - track active event for overlay
  const handleDragStart = useCallback((event: DragStartEvent) => {
    const draggedEvent = event.active.data.current?.event as GoogleCalendarEvent;
    setActiveEvent(draggedEvent || null);
  }, []);

  // Handle drag end - calculate slot from final pointer position
  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActiveEvent(null);
      setHoverSlot(null);

      const { active, over } = event;
      if (!over || !onEventDrop || !gridRef.current) return;

      const draggedEvent = active.data.current?.event as GoogleCalendarEvent;
      if (!draggedEvent) return;

      // Calculate drop slot from final pointer position (activator + delta)
      const activatorEvent = event.activatorEvent;
      if (!activatorEvent || !('clientX' in activatorEvent) || !('clientY' in activatorEvent)) return;

      const currentX = (activatorEvent as MouseEvent).clientX + (event.delta?.x || 0);
      const currentY = (activatorEvent as MouseEvent).clientY + (event.delta?.y || 0);

      const gridRect = gridRef.current.getBoundingClientRect();
      const scrollTop = gridRef.current.scrollTop;
      const slotInfo = calculateSlotFromPosition(
        currentX,
        currentY,
        gridRect,
        scrollTop
      );

      if (!slotInfo) return;

      // Calculate new date from week days
      const targetDate = weekDays[slotInfo.dayIndex];
      if (!targetDate) return;

      // Calculate new time
      const newStartHour = slotInfo.hour + slotInfo.quarter * 0.25;

      // Get original event duration
      const originalStart = new Date(draggedEvent.start.dateTime || draggedEvent.start.date || '');
      const originalEnd = new Date(draggedEvent.end.dateTime || draggedEvent.end.date || '');
      const durationMs = originalEnd.getTime() - originalStart.getTime();
      const durationHours = durationMs / (1000 * 60 * 60);

      // Calculate new end time
      const newEndHour = newStartHour + durationHours;

      // Validate: end time cannot exceed midnight (24:00)
      if (newEndHour > 24) {
        showToast?.('error', 'Cannot move event here — end time would exceed midnight');
        return;
      }

      // Format times as HH:MM
      const formatTime = (hour: number) => {
        const h = Math.floor(hour);
        const m = Math.round((hour - h) * 60);
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      };

      const newDate = targetDate.toISOString().split('T')[0];
      const newStartTime = formatTime(newStartHour);
      const newEndTime = formatTime(newEndHour);

      // Animation is now triggered by parent (Scheduler) after API success
      onEventDrop({
        event: draggedEvent,
        newDate,
        newStartTime,
        newEndTime,
      });
    },
    [weekDays, onEventDrop, showToast]
  );

  // Group events by day
  const eventsByDay = useMemo(() => {
    const grouped: Record<number, GoogleCalendarEvent[]> = {};
    weekDays.forEach((_, i) => {
      grouped[i] = [];
    });

    events.forEach((event) => {
      const eventDate = getEventDate(event);
      if (!eventDate) return;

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
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b dark:border-white/10 border-slate-300 dark:bg-white/5 bg-slate-50">
        <div className="flex items-center gap-3">
          <button
            onClick={goToToday}
            className="px-4 py-1.5 text-sm font-medium dark:text-white text-slate-700 dark:bg-white/10 bg-slate-200 dark:hover:bg-white/15 hover:bg-slate-300 rounded-lg border dark:border-white/10 border-slate-300 transition-colors"
          >
            Today
          </button>
          <div className="flex items-center">
            <button
              onClick={goToPreviousWeek}
              className="p-1.5 dark:text-zinc-400 text-slate-500 dark:hover:text-white hover:text-slate-900 dark:hover:bg-white/10 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={goToNextWeek}
              className="p-1.5 dark:text-zinc-400 text-slate-500 dark:hover:text-white hover:text-slate-900 dark:hover:bg-white/10 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <ChevronRight size={20} />
            </button>
          </div>
          <h2 className="text-lg font-semibold dark:text-white text-slate-900">{formatWeekRange(weekDays)}</h2>
        </div>

        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={isSyncing || !isAuthenticated}
            className="p-2 dark:text-zinc-400 text-slate-500 dark:hover:text-white hover:text-slate-900 dark:hover:bg-white/10 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title={isAuthenticated ? 'Refresh events' : 'Connect calendar to sync'}
          >
            <RefreshCw size={18} className={isSyncing ? 'animate-spin' : ''} />
          </button>
        )}
      </div>

      {/* Calendar Grid */}
      <div className="flex-1 flex flex-col overflow-hidden min-h-0">
        {/* Fixed Header Row */}
        <div className="flex shrink-0 border-b dark:border-white/10 border-slate-300">
          {/* Time column header */}
          <div className="w-16 shrink-0 h-14 border-r dark:border-white/10 border-slate-300 dark:bg-white/[0.02] bg-slate-50" />
          {/* Day headers */}
          <div className="flex-1 flex">
            {weekDays.map((day, dayIndex) => {
              const { day: dayName, date, isToday } = formatDayHeader(day);
              return (
                <div
                  key={dayIndex}
                  className={`flex-1 min-w-[120px] h-14 flex flex-col items-center justify-center border-r dark:border-white/5 border-slate-200 last:border-r-0 ${
                    isToday ? 'bg-brand-orange/10' : 'dark:bg-white/[0.02] bg-slate-50'
                  }`}
                >
                  <span className={`text-xs ${isToday ? 'text-brand-orange' : 'dark:text-zinc-500 text-slate-500'}`}>
                    {dayName}
                  </span>
                  <div className="w-7 h-7 flex items-center justify-center">
                    <span
                      className={`text-sm font-bold w-7 h-7 flex items-center justify-center ${
                        isToday
                          ? 'rounded-full bg-brand-orange text-white'
                          : 'dark:text-white text-slate-900'
                      }`}
                    >
                      {date}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content Area - Time column and day columns scroll together */}
        {/* h-0 + flex-1 forces flex child to scroll instead of expanding to content size */}
        <div ref={gridRef} className="h-0 flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar">
          {/* Fixed height content wrapper - 24 hours × 60px = 1440px */}
          <div className="flex h-[1440px]">
            {/* Time column */}
            <div className="w-16 shrink-0 border-r dark:border-white/10 border-slate-300 dark:bg-white/[0.02] bg-slate-50 h-full">
              {HOURS.map((hour) => (
                <div
                  key={hour}
                  className="h-[60px] border-b dark:border-white/5 border-slate-200 pr-2 flex items-start justify-end"
                >
                  <span className="text-[10px] dark:text-zinc-500 text-slate-500 -mt-2">
                    {hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`}
                  </span>
                </div>
              ))}
            </div>

            {/* Days columns - single GridDropZone instead of 448 individual droppables */}
            <GridDropZone onHoverChange={setHoverSlot} gridRef={gridRef}>
              {weekDays.map((day, dayIndex) => {
                const { isToday } = formatDayHeader(day);
                const dayEvents = eventsByDay[dayIndex] || [];

                return (
                  <div
                    key={dayIndex}
                    className={`flex-1 min-w-[120px] h-full border-r dark:border-white/5 border-slate-200 last:border-r-0 relative ${
                      isToday ? 'bg-brand-orange/5' : ''
                    }`}
                  >
                  {/* Hour grid lines (visual only) */}
                  {HOURS.map((hour) => (
                    <div key={hour} className="h-[60px] border-b dark:border-white/5 border-slate-200 relative">
                      {/* Hover indicator for drop target */}
                      {hoverSlot && hoverSlot.dayIndex === dayIndex && hoverSlot.hour === hour && (
                        <div
                          className="absolute left-0 right-0 bg-brand-orange/20 border border-brand-orange/40 rounded pointer-events-none z-10"
                          style={{
                            top: hoverSlot.quarter * 15,
                            height: 15,
                          }}
                        />
                      )}
                    </div>
                  ))}

                  {/* Events with overlap handling */}
                  <DayEventsWithLayout
                    events={dayEvents}
                    onEventClick={onEventClick}
                    justDroppedEventId={justDroppedEventId}
                  />

                  {/* Current time indicator */}
                  {isToday && <CurrentTimeIndicator />}
                </div>
              );
            })}
            </GridDropZone>
          </div>
        </div>
      </div>

      {/* Empty state when not authenticated */}
      {!isAuthenticated && (
        <div className="absolute inset-0 flex items-center justify-center dark:bg-black/50 bg-slate-500/50 backdrop-blur-sm rounded-2xl">
          <div className="text-center p-6">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full dark:bg-white/5 bg-white border dark:border-white/10 border-slate-200 flex items-center justify-center">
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
            <h3 className="dark:text-white text-slate-900 font-bold text-lg mb-2">Connect Google Calendar</h3>
            <p className="dark:text-zinc-400 text-slate-600 text-sm max-w-xs">
              Sign in with Google to view and sync your calendar events here.
            </p>
          </div>
        </div>
      )}
    </div>

    {/* DragOverlay renders a clone of the dragged event above everything */}
    <DragOverlay dropAnimation={null} modifiers={[snapCenterToCursor]}>
      {activeEvent && (
        <DragOverlayEvent event={activeEvent} />
      )}
    </DragOverlay>
    </DndContext>
  );
}

/**
 * Current time indicator line
 */
function CurrentTimeIndicator() {
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();

  // Calculate position from midnight
  const topPosition = hours * 60 + minutes;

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

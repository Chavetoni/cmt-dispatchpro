/**
 * useEventLayout Hook
 *
 * Calculates layout positions for calendar events, handling overlapping events
 * by placing them side-by-side with calculated widths (Google Calendar style).
 */

import { useMemo } from 'react';
import type { GoogleCalendarEvent } from '@/services/google-calendar';
import { formatDateTo12Hour } from '@/utils/timeUtils';

/** Layout information for a single event */
export interface EventLayoutSlot {
  event: GoogleCalendarEvent;
  /** Column index within the overlap group (0, 1, 2...) */
  column: number;
  /** Total number of columns in this overlap group */
  totalColumns: number;
  /** Left position as percentage (0, 33.33, 66.66...) */
  left: number;
  /** Width as percentage (100, 50, 33.33...) */
  width: number;
  /** Top position in pixels (from midnight baseline) */
  top: number;
  /** Height in pixels */
  height: number;
  /** Formatted start time */
  startTime: string;
  /** Formatted end time */
  endTime: string;
  /** Whether this is an all-day event */
  isAllDay: boolean;
}

/** Internal time range representation */
interface TimeRange {
  startMinutes: number; // Minutes from midnight
  endMinutes: number;
}

/**
 * Convert event to time range in minutes from midnight
 */
function getEventTimeRange(event: GoogleCalendarEvent): TimeRange | null {
  const startDateStr = event.start.dateTime || event.start.date;
  const endDateStr = event.end.dateTime || event.end.date;

  if (!startDateStr || !endDateStr) return null;

  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);

  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) return null;

  // For all-day events, treat as full day
  if (!event.start.dateTime) {
    return { startMinutes: 0, endMinutes: 24 * 60 };
  }

  const startMinutes = startDate.getHours() * 60 + startDate.getMinutes();
  const endMinutes = endDate.getHours() * 60 + endDate.getMinutes();

  return { startMinutes, endMinutes };
}

/**
 * Check if two time ranges overlap
 */
function rangesOverlap(a: TimeRange, b: TimeRange): boolean {
  return a.startMinutes < b.endMinutes && b.startMinutes < a.endMinutes;
}

/**
 * Build groups of overlapping events using a sweep-line algorithm
 */
function buildOverlapGroups(
  events: GoogleCalendarEvent[]
): GoogleCalendarEvent[][] {
  if (events.length === 0) return [];

  // Get time ranges and filter out invalid events
  const eventsWithRanges = events
    .map((event) => ({ event, range: getEventTimeRange(event) }))
    .filter((e): e is { event: GoogleCalendarEvent; range: TimeRange } =>
      e.range !== null
    );

  if (eventsWithRanges.length === 0) return [];

  // Sort by start time, then by duration (longest first for ties)
  eventsWithRanges.sort((a, b) => {
    if (a.range.startMinutes !== b.range.startMinutes) {
      return a.range.startMinutes - b.range.startMinutes;
    }
    const aDuration = a.range.endMinutes - a.range.startMinutes;
    const bDuration = b.range.endMinutes - b.range.startMinutes;
    return bDuration - aDuration;
  });

  const groups: GoogleCalendarEvent[][] = [];
  let currentGroup: { event: GoogleCalendarEvent; range: TimeRange }[] = [];
  let groupEndTime = 0;

  for (const item of eventsWithRanges) {
    if (currentGroup.length === 0) {
      currentGroup.push(item);
      groupEndTime = item.range.endMinutes;
    } else if (item.range.startMinutes < groupEndTime) {
      currentGroup.push(item);
      groupEndTime = Math.max(groupEndTime, item.range.endMinutes);
    } else {
      // No overlap, finalize current group and start new one
      groups.push(currentGroup.map((g) => g.event));
      currentGroup = [item];
      groupEndTime = item.range.endMinutes;
    }
  }

  // Don't forget the last group
  if (currentGroup.length > 0) {
    groups.push(currentGroup.map((g) => g.event));
  }

  return groups;
}

/**
 * Assign columns within an overlap group
 * Returns a map of eventId -> column index
 */
function assignColumns(
  events: GoogleCalendarEvent[]
): Map<string, { column: number; totalColumns: number }> {
  const result = new Map<string, { column: number; totalColumns: number }>();

  if (events.length === 0) return result;

  // Each column tracks which events are in it
  const columns: { event: GoogleCalendarEvent; range: TimeRange }[][] = [];

  for (const event of events) {
    const range = getEventTimeRange(event);
    if (!range) continue;

    // Find first column where this event fits (doesn't overlap)
    let placed = false;
    for (let col = 0; col < columns.length; col++) {
      const canPlace = columns[col].every(
        (existing) => !rangesOverlap(range, existing.range)
      );

      if (canPlace) {
        columns[col].push({ event, range });
        result.set(event.id, { column: col, totalColumns: 0 }); // totalColumns set later
        placed = true;
        break;
      }
    }

    if (!placed) {
      columns.push([{ event, range }]);
      result.set(event.id, { column: columns.length - 1, totalColumns: 0 });
    }
  }

  // Update total columns for all events in this group
  const totalColumns = columns.length;
  for (const event of events) {
    const entry = result.get(event.id);
    if (entry) {
      entry.totalColumns = totalColumns;
    }
  }

  return result;
}

/**
 * Calculate pixel position for an event
 */
function calculatePosition(event: GoogleCalendarEvent): {
  top: number;
  height: number;
  startTime: string;
  endTime: string;
  isAllDay: boolean;
} {
  const isAllDay = !event.start.dateTime && !!event.start.date;

  if (isAllDay) {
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

  // Calculate top position (relative to midnight, 60px per hour)
  const topOffset = startHour * 60;
  const height = duration * 60;

  return {
    top: Math.max(0, topOffset),
    height: Math.max(30, height), // Minimum 30px height
    startTime: formatDateTo12Hour(startDate),
    endTime: formatDateTo12Hour(endDate),
    isAllDay: false,
  };
}

/**
 * Hook to calculate layout for calendar events with overlap handling
 *
 * @param events - Array of events for a single day
 * @returns Array of EventLayoutSlot with position and size information
 *
 * @example
 * ```tsx
 * const layout = useEventLayout(dayEvents);
 *
 * return layout.map(slot => (
 *   <EventCard
 *     key={slot.event.id}
 *     style={{
 *       position: 'absolute',
 *       top: slot.top,
 *       height: slot.height,
 *       left: `${slot.left}%`,
 *       width: `${slot.width}%`,
 *     }}
 *   />
 * ));
 * ```
 */
export function useEventLayout(events: GoogleCalendarEvent[]): EventLayoutSlot[] {
  return useMemo(() => {
    if (events.length === 0) return [];

    const groups = buildOverlapGroups(events);
    const layouts: EventLayoutSlot[] = [];

    for (const group of groups) {
      const columnAssignments = assignColumns(group);

      for (const event of group) {
        const assignment = columnAssignments.get(event.id);
        const position = calculatePosition(event);

        if (assignment) {
          const { column, totalColumns } = assignment;
          const width = 100 / totalColumns;
          const left = column * width;

          layouts.push({
            event,
            column,
            totalColumns,
            left,
            width,
            ...position,
          });
        }
      }
    }

    return layouts;
  }, [events]);
}

/**
 * Hook variant for Gantt view (horizontal layout)
 * Events stack vertically when overlapping
 */
export function useGanttEventLayout(
  events: GoogleCalendarEvent[]
): (EventLayoutSlot & { row: number; totalRows: number })[] {
  return useMemo(() => {
    if (events.length === 0) return [];

    // Build overlap groups
    const groups = buildOverlapGroups(events);

    const layouts: (EventLayoutSlot & { row: number; totalRows: number })[] = [];

    for (const group of groups) {
      const columnAssignments = assignColumns(group);

      for (const event of group) {
        const assignment = columnAssignments.get(event.id);
        const position = calculatePosition(event);

        if (assignment) {
          // For Gantt, columns become rows (vertical stacking)
          const { column: row, totalColumns: totalRows } = assignment;

          layouts.push({
            event,
            column: 0,
            totalColumns: 1,
            left: 0,
            width: 100,
            row,
            totalRows,
            ...position,
          });
        }
      }
    }

    return layouts;
  }, [events]);
}

export default useEventLayout;

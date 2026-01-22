/**
 * Hook to derive technician assignment status from both projects and calendar events.
 *
 * Status Logic (simplified to 2 states):
 * - "Assigned": Has an active project OR a calendar event happening now
 * - "Available": No active projects and no current event
 */

import { useMemo } from 'react';
import {
  TECHNICIANS,
  getTechnicianAvatar,
  type TechnicianRef,
} from '@/data/technicians';
import type { KanbanColumn } from '@/contexts/ProjectsContext';
import type { GoogleCalendarEvent } from '@/services/google-calendar/types';
import type { EventStatus } from '@/services/google-calendar';
import { formatDateTo12Hour } from '@/utils/timeUtils';

export type TechnicianStatus = 'Available' | 'Assigned';

export interface TodayEvent {
  title: string;
  startTime: string;
  endTime: string;
  isNow: boolean;
}

export interface TechnicianAssignment {
  name: string;
  avatar: string;
  status: TechnicianStatus;
  activeProjectCount: number;
  currentAssignment: string | null;
  assignedProjects: string[];
  /** All events scheduled for today */
  todaysEvents: TodayEvent[];
  /** Next upcoming event (or current if one is happening now) */
  nextEvent: { title: string; startTime: string } | null;
}

interface UseTechnicianAssignmentsParams {
  columns: KanbanColumn[];
  events?: GoogleCalendarEvent[];
}

/**
 * Check if an event should be considered "active" for technician status calculation.
 * Events that are past or marked as 'completed' should NOT block the technician.
 *
 * @param event - The Google Calendar event
 * @param now - Current time for comparison
 * @returns true if the event should count toward "Assigned" status
 */
function isEventActiveForStatus(event: GoogleCalendarEvent, now: Date): boolean {
  const endStr = event.end?.dateTime || event.end?.date;
  if (!endStr) return true; // Treat missing end as active (edge case)

  const endDate = new Date(endStr);

  // Past events are not active (technician should be freed up)
  if (endDate < now) {
    return false;
  }

  // Events marked as 'completed' are not active
  const status = event.extendedProperties?.private?.status as EventStatus | undefined;
  if (status === 'completed') {
    return false;
  }

  return true;
}

/**
 * Derives technician status from project assignments AND calendar events.
 *
 * @param params.columns - Kanban columns from ProjectsContext
 * @param params.events - Google Calendar events (optional)
 * @returns Array of technicians with computed assignment status
 */
export function useTechnicianAssignments({
  columns,
  events = [],
}: UseTechnicianAssignmentsParams): TechnicianAssignment[] {
  return useMemo(() => {
    const now = new Date();

    return TECHNICIANS.map((name) => {
      // 1. Find active projects (backlog + inprogress only, not "done")
      const activeProjects: string[] = [];
      for (const column of columns) {
        if (column.id === 'backlog' || column.id === 'inprogress') {
          for (const card of column.cards) {
            const isAssigned = card.technicians.some(
              (tech) => tech.name === name
            );
            if (isAssigned) {
              activeProjects.push(card.title);
            }
          }
        }
      }

      // 2. Find ALL events for today for this technician
      const techEvents = events.filter((event) => {
        const techNameStr = event.extendedProperties?.private?.techName || '';
        // Support comma-separated tech names (multi-select)
        const techNames = techNameStr.split(',').map((n: string) => n.trim());
        return techNames.includes(name);
      });

      // Sort by start time and build todaysEvents array
      const todaysEvents: TodayEvent[] = techEvents
        .map((event) => {
          const startStr = event.start?.dateTime || event.start?.date;
          const endStr = event.end?.dateTime || event.end?.date;
          if (!startStr || !endStr) return null;

          const start = new Date(startStr);
          const end = new Date(endStr);
          const isNow = now >= start && now <= end;

          return {
            title: event.summary || 'Untitled',
            startTime: formatDateTo12Hour(start),
            endTime: formatDateTo12Hour(end),
            isNow,
            _startDate: start, // For sorting
          };
        })
        .filter((e): e is TodayEvent & { _startDate: Date } => e !== null)
        .sort((a, b) => a._startDate.getTime() - b._startDate.getTime())
        .map(({ _startDate, ...rest }) => rest); // Remove internal _startDate

      // 3. Find current event (happening now) or next upcoming
      let currentEvent: GoogleCalendarEvent | undefined;
      let nextEvent: { title: string; startTime: string } | null = null;

      for (const event of techEvents) {
        const startStr = event.start?.dateTime || event.start?.date;
        const endStr = event.end?.dateTime || event.end?.date;
        if (!startStr || !endStr) continue;

        const start = new Date(startStr);
        const end = new Date(endStr);

        // Check if happening now
        if (now >= start && now <= end) {
          currentEvent = event;
          nextEvent = {
            title: event.summary || 'Untitled',
            startTime: formatDateTo12Hour(start),
          };
          break;
        }

        // Check if upcoming (starts after now)
        if (start > now && !nextEvent) {
          nextEvent = {
            title: event.summary || 'Untitled',
            startTime: formatDateTo12Hour(start),
          };
        }
      }

      // 4. Determine status (simplified to 2 states)
      // Only count ACTIVE events (not past or completed) for status
      const activeEvents = techEvents.filter((event) => isEventActiveForStatus(event, now));

      let status: TechnicianStatus;
      if (activeProjects.length > 0 || activeEvents.length > 0) {
        status = 'Assigned';
      } else {
        status = 'Available';
      }

      return {
        name,
        avatar: getTechnicianAvatar(name),
        status,
        activeProjectCount: activeProjects.length,
        currentAssignment: currentEvent?.summary || null,
        assignedProjects: activeProjects,
        todaysEvents,
        nextEvent,
      };
    });
  }, [columns, events]);
}

/**
 * Helper to get a single technician's assignment info
 */
export function getTechnicianAssignment(
  assignments: TechnicianAssignment[],
  name: string
): TechnicianAssignment | undefined {
  return assignments.find((a) => a.name === name);
}

/**
 * Helper to get available technicians (not busy)
 */
export function getAvailableTechnicians(
  assignments: TechnicianAssignment[]
): TechnicianAssignment[] {
  return assignments.filter((a) => a.status === 'Available');
}

/**
 * Convert TechnicianAssignment to TechnicianRef (for compatibility)
 */
export function toTechnicianRef(assignment: TechnicianAssignment): TechnicianRef {
  return {
    name: assignment.name,
    avatar: assignment.avatar,
  };
}

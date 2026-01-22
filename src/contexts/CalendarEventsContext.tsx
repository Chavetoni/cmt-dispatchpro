/**
 * CalendarEventsContext
 *
 * Provides calendar event state management with optimistic updates.
 * Handles drag-and-drop operations and syncs changes to Google Calendar.
 */

import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import type { GoogleCalendarEvent, GoogleCalendarEventInput } from '@/services/google-calendar';

interface EventUpdate {
  scheduledDate: string;
  startTime: string;
  endTime: string;
  techId?: string;
}

interface PendingSync {
  eventId: string;
  originalEvent: GoogleCalendarEvent;
  updates: EventUpdate;
}

interface CalendarEventsContextValue {
  /** Map of event ID to locally modified event */
  localEvents: Map<string, GoogleCalendarEvent>;
  /** Set of event IDs currently syncing */
  pendingSyncs: Set<string>;
  /** Apply optimistic update to an event */
  applyOptimisticUpdate: (eventId: string, event: GoogleCalendarEvent, updates: EventUpdate) => void;
  /** Commit a successful sync */
  commitUpdate: (eventId: string) => void;
  /** Rollback a failed sync */
  rollbackUpdate: (eventId: string) => void;
  /** Get the local version of an event (or original if not modified) */
  getLocalEvent: (event: GoogleCalendarEvent) => GoogleCalendarEvent;
  /** Check if an event has pending changes */
  hasPendingChanges: (eventId: string) => boolean;
}

const CalendarEventsContext = createContext<CalendarEventsContextValue | null>(null);

interface CalendarEventsProviderProps {
  children: React.ReactNode;
}

/**
 * Build a modified Google Calendar event with updated times
 */
function applyUpdatesToEvent(
  event: GoogleCalendarEvent,
  updates: EventUpdate
): GoogleCalendarEvent {
  const { scheduledDate, startTime, endTime, techId } = updates;
  const startDateTime = `${scheduledDate}T${startTime}:00`;
  const endDateTime = `${scheduledDate}T${endTime}:00`;

  return {
    ...event,
    start: {
      ...event.start,
      dateTime: startDateTime,
    },
    end: {
      ...event.end,
      dateTime: endDateTime,
    },
    extendedProperties: techId
      ? {
          ...event.extendedProperties,
          private: {
            ...event.extendedProperties?.private,
            techId,
          },
        }
      : event.extendedProperties,
  };
}

export function CalendarEventsProvider({ children }: CalendarEventsProviderProps) {
  const [localEvents, setLocalEvents] = useState<Map<string, GoogleCalendarEvent>>(new Map());
  const [pendingSyncs, setPendingSyncs] = useState<Set<string>>(new Set());
  const [originalEvents, setOriginalEvents] = useState<Map<string, GoogleCalendarEvent>>(new Map());

  const applyOptimisticUpdate = useCallback(
    (eventId: string, event: GoogleCalendarEvent, updates: EventUpdate) => {
      setOriginalEvents((prev) => {
        const next = new Map(prev);
        if (!next.has(eventId)) {
          next.set(eventId, event);
        }
        return next;
      });

      const updatedEvent = applyUpdatesToEvent(event, updates);
      setLocalEvents((prev) => {
        const next = new Map(prev);
        next.set(eventId, updatedEvent);
        return next;
      });

      setPendingSyncs((prev) => {
        const next = new Set(prev);
        next.add(eventId);
        return next;
      });
    },
    []
  );

  const commitUpdate = useCallback((eventId: string) => {
    setPendingSyncs((prev) => {
      const next = new Set(prev);
      next.delete(eventId);
      return next;
    });
    setOriginalEvents((prev) => {
      const next = new Map(prev);
      next.delete(eventId);
      return next;
    });
  }, []);

  const rollbackUpdate = useCallback((eventId: string) => {
    setLocalEvents((prev) => {
      const next = new Map(prev);
      const original = originalEvents.get(eventId);
      if (original) {
        next.set(eventId, original);
      } else {
        next.delete(eventId);
      }
      return next;
    });

    setPendingSyncs((prev) => {
      const next = new Set(prev);
      next.delete(eventId);
      return next;
    });
    setOriginalEvents((prev) => {
      const next = new Map(prev);
      next.delete(eventId);
      return next;
    });
  }, [originalEvents]);

  const getLocalEvent = useCallback(
    (event: GoogleCalendarEvent): GoogleCalendarEvent => {
      return localEvents.get(event.id) || event;
    },
    [localEvents]
  );

  const hasPendingChanges = useCallback(
    (eventId: string): boolean => {
      return pendingSyncs.has(eventId);
    },
    [pendingSyncs]
  );

  const value = useMemo(
    (): CalendarEventsContextValue => ({
      localEvents,
      pendingSyncs,
      applyOptimisticUpdate,
      commitUpdate,
      rollbackUpdate,
      getLocalEvent,
      hasPendingChanges,
    }),
    [localEvents, pendingSyncs, applyOptimisticUpdate, commitUpdate, rollbackUpdate, getLocalEvent, hasPendingChanges]
  );

  return (
    <CalendarEventsContext.Provider value={value}>
      {children}
    </CalendarEventsContext.Provider>
  );
}

export function useCalendarEvents() {
  const context = useContext(CalendarEventsContext);
  if (!context) {
    throw new Error('useCalendarEvents must be used within a CalendarEventsProvider');
  }
  return context;
}

export default CalendarEventsContext;

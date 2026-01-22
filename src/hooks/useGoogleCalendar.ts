/**
 * useGoogleCalendar Hook
 *
 * Provides Google Calendar CRUD operations with automatic authentication handling.
 * Uses the GoogleCalendarAPI service and GoogleAuthContext for token management.
 */

import { useState, useCallback, useMemo } from 'react';
import { useGoogleAuth } from '@/contexts/GoogleAuthContext';
import {
  GoogleCalendarAPI,
  GoogleCalendarAPIError,
  type GoogleCalendarEvent,
  type GoogleCalendarEventInput,
  type ListEventsParams,
} from '@/services/google-calendar';
import { jobToGoogleEvent, googleEventToJob } from '@/services/google-calendar/mapper';
import type { Job } from '@/types';

/** Calendar ID from environment or default to 'primary' */
const CALENDAR_ID = import.meta.env.VITE_GOOGLE_CALENDAR_ID || 'primary';

interface UseGoogleCalendarReturn {
  /** Whether the calendar API is ready to use */
  isReady: boolean;
  /** Whether a calendar operation is in progress */
  isLoading: boolean;
  /** Last error that occurred */
  error: string | null;
  /** Clear the current error */
  clearError: () => void;

  // Event operations
  /** Fetch events from the calendar */
  fetchEvents: (params?: ListEventsParams) => Promise<GoogleCalendarEvent[]>;
  /** Create a new event on the calendar */
  createEvent: (event: GoogleCalendarEventInput) => Promise<GoogleCalendarEvent>;
  /** Update an existing event (PUT - requires full event data) */
  updateEvent: (eventId: string, event: GoogleCalendarEventInput) => Promise<GoogleCalendarEvent>;
  /** Partially update an event (PATCH - allows partial data) */
  patchEvent: (eventId: string, updates: Partial<GoogleCalendarEventInput>) => Promise<GoogleCalendarEvent>;
  /** Delete an event from the calendar */
  deleteEvent: (eventId: string) => Promise<void>;
  /** Get a single event by ID */
  getEvent: (eventId: string) => Promise<GoogleCalendarEvent | null>;

  // Job-specific operations
  /** Create a calendar event from a Job */
  createJobEvent: (job: Job, techId: string) => Promise<GoogleCalendarEvent>;
  /** Update a calendar event from a Job */
  updateJobEvent: (eventId: string, job: Job, techId: string) => Promise<GoogleCalendarEvent>;
  /** Fetch events and convert to Jobs */
  fetchJobEvents: (params?: ListEventsParams) => Promise<Job[]>;
}

/**
 * Hook for interacting with Google Calendar API
 *
 * Provides CRUD operations for calendar events with automatic
 * authentication handling and error management.
 *
 * @example
 * ```tsx
 * const { fetchEvents, createEvent, isLoading, error } = useGoogleCalendar();
 *
 * // Fetch events for the current week
 * const events = await fetchEvents({
 *   timeMin: startOfWeek.toISOString(),
 *   timeMax: endOfWeek.toISOString(),
 * });
 *
 * // Create a new event
 * const newEvent = await createEvent({
 *   summary: 'Site Inspection',
 *   start: { dateTime: '2024-01-15T09:00:00Z' },
 *   end: { dateTime: '2024-01-15T11:00:00Z' },
 * });
 * ```
 */
export function useGoogleCalendar(): UseGoogleCalendarReturn {
  const { accessToken, isAuthenticated, logout } = useGoogleAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create API instance when we have a token
  const api = useMemo(() => {
    if (!accessToken) return null;
    return new GoogleCalendarAPI(accessToken, CALENDAR_ID);
  }, [accessToken]);

  const isReady = isAuthenticated && api !== null;

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Wrapper for API calls with loading state and error handling
   */
  const withErrorHandling = useCallback(
    async <T>(operation: () => Promise<T>): Promise<T> => {
      if (!api) {
        throw new Error('Calendar not connected. Please sign in with Google.');
      }

      setIsLoading(true);
      setError(null);

      try {
        const result = await operation();
        return result;
      } catch (err) {
        let errorMessage = 'An unexpected error occurred';

        if (err instanceof GoogleCalendarAPIError) {
          // Handle auth errors by logging out
          if (err.isAuthError) {
            errorMessage = 'Session expired. Please sign in again.';
            logout();
          } else if (err.isRateLimited) {
            errorMessage = 'Too many requests. Please wait a moment and try again.';
          } else if (err.isNotFound) {
            errorMessage = 'Event not found. It may have been deleted.';
          } else {
            errorMessage = err.message;
          }
        } else if (err instanceof Error) {
          errorMessage = err.message;
        }

        setError(errorMessage);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [api, logout]
  );

  const fetchEvents = useCallback(
    async (params?: ListEventsParams): Promise<GoogleCalendarEvent[]> => {
      return withErrorHandling(async () => {
        const result = await api!.listEvents(params);
        return result.items || [];
      });
    },
    [api, withErrorHandling]
  );

  const createEvent = useCallback(
    async (event: GoogleCalendarEventInput): Promise<GoogleCalendarEvent> => {
      return withErrorHandling(() => api!.createEvent(event));
    },
    [api, withErrorHandling]
  );

  const updateEvent = useCallback(
    async (eventId: string, event: GoogleCalendarEventInput): Promise<GoogleCalendarEvent> => {
      return withErrorHandling(() => api!.updateEvent(eventId, event));
    },
    [api, withErrorHandling]
  );

  const patchEvent = useCallback(
    async (eventId: string, updates: Partial<GoogleCalendarEventInput>): Promise<GoogleCalendarEvent> => {
      return withErrorHandling(() => api!.patchEvent(eventId, updates));
    },
    [api, withErrorHandling]
  );

  const deleteEvent = useCallback(
    async (eventId: string): Promise<void> => {
      return withErrorHandling(() => api!.deleteEvent(eventId));
    },
    [api, withErrorHandling]
  );

  const getEvent = useCallback(
    async (eventId: string): Promise<GoogleCalendarEvent | null> => {
      return withErrorHandling(async () => {
        try {
          return await api!.getEvent(eventId);
        } catch (err) {
          if (err instanceof GoogleCalendarAPIError && err.isNotFound) {
            return null;
          }
          throw err;
        }
      });
    },
    [api, withErrorHandling]
  );

  const createJobEvent = useCallback(
    async (job: Job, techId: string): Promise<GoogleCalendarEvent> => {
      const eventInput = jobToGoogleEvent(job, techId);
      return withErrorHandling(() => api!.createEvent(eventInput));
    },
    [api, withErrorHandling]
  );

  const updateJobEvent = useCallback(
    async (eventId: string, job: Job, techId: string): Promise<GoogleCalendarEvent> => {
      const eventInput = jobToGoogleEvent(job, techId);
      return withErrorHandling(() => api!.updateEvent(eventId, eventInput));
    },
    [api, withErrorHandling]
  );

  const fetchJobEvents = useCallback(
    async (params?: ListEventsParams): Promise<Job[]> => {
      return withErrorHandling(async () => {
        const result = await api!.listEvents(params);
        const events = result.items || [];

        // Convert events to jobs, filtering out events without job metadata
        return events
          .map((event) => googleEventToJob(event))
          .filter((job): job is Job => job !== null);
      });
    },
    [api, withErrorHandling]
  );

  return {
    isReady,
    isLoading,
    error,
    clearError,
    fetchEvents,
    createEvent,
    updateEvent,
    patchEvent,
    deleteEvent,
    getEvent,
    createJobEvent,
    updateJobEvent,
    fetchJobEvents,
  };
}

export default useGoogleCalendar;

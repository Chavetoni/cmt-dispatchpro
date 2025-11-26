/**
 * useCalendarSync Hook
 *
 * Provides automatic synchronization with Google Calendar using polling.
 * Polls at configurable intervals (default 30 seconds) and manages sync state.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useGoogleAuth } from '@/contexts/GoogleAuthContext';
import { useGoogleCalendar } from './useGoogleCalendar';
import type { GoogleCalendarEvent } from '@/services/google-calendar';

/** Default polling interval in milliseconds (30 seconds) */
const DEFAULT_POLL_INTERVAL = 30 * 1000;

/** Minimum polling interval (10 seconds) */
const MIN_POLL_INTERVAL = 10 * 1000;

interface UseCalendarSyncOptions {
  /** Polling interval in milliseconds (default: 30000) */
  pollInterval?: number;
  /** Start of time range to sync (ISO string) */
  timeMin?: string;
  /** End of time range to sync (ISO string) */
  timeMax?: string;
  /** Whether to automatically start syncing when authenticated */
  autoStart?: boolean;
  /** Maximum number of events to fetch per sync */
  maxResults?: number;
  /** Callback when events are synced */
  onSync?: (events: GoogleCalendarEvent[]) => void;
  /** Callback when sync fails */
  onError?: (error: Error) => void;
}

interface UseCalendarSyncReturn {
  /** Current synced events */
  events: GoogleCalendarEvent[];
  /** Whether sync is currently in progress */
  isSyncing: boolean;
  /** Last sync error */
  error: string | null;
  /** Time of last successful sync */
  lastSyncTime: Date | null;
  /** Whether automatic sync is active */
  isAutoSyncEnabled: boolean;
  /** Number of events currently synced */
  eventCount: number;

  // Control methods
  /** Force an immediate sync */
  forceSync: () => Promise<void>;
  /** Start automatic syncing */
  startAutoSync: () => void;
  /** Stop automatic syncing */
  stopAutoSync: () => void;
  /** Clear all synced events */
  clearEvents: () => void;
}

/**
 * Hook for automatic Google Calendar synchronization
 *
 * Provides polling-based sync with configurable intervals,
 * automatic start/stop based on authentication, and
 * manual sync controls.
 *
 * @example
 * ```tsx
 * const {
 *   events,
 *   isSyncing,
 *   lastSyncTime,
 *   forceSync,
 *   eventCount
 * } = useCalendarSync({
 *   pollInterval: 30000,
 *   timeMin: startOfWeek.toISOString(),
 *   timeMax: endOfWeek.toISOString(),
 *   onSync: (events) => console.log('Synced', events.length, 'events'),
 * });
 * ```
 */
export function useCalendarSync(options: UseCalendarSyncOptions = {}): UseCalendarSyncReturn {
  const {
    pollInterval = DEFAULT_POLL_INTERVAL,
    timeMin,
    timeMax,
    autoStart = true,
    maxResults = 250,
    onSync,
    onError,
  } = options;

  const { isAuthenticated } = useGoogleAuth();
  const { fetchEvents, isReady } = useGoogleCalendar();

  const [events, setEvents] = useState<GoogleCalendarEvent[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const [isAutoSyncEnabled, setIsAutoSyncEnabled] = useState(autoStart);

  // Ref to track the polling interval
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Ref to prevent duplicate syncs
  const isSyncingRef = useRef(false);

  // Ensure poll interval is at least the minimum
  const effectivePollInterval = Math.max(pollInterval, MIN_POLL_INTERVAL);

  /**
   * Perform a sync operation
   */
  const performSync = useCallback(async (): Promise<void> => {
    // Prevent duplicate syncs
    if (isSyncingRef.current || !isReady) {
      return;
    }

    isSyncingRef.current = true;
    setIsSyncing(true);
    setError(null);

    try {
      const fetchedEvents = await fetchEvents({
        timeMin,
        timeMax,
        maxResults,
        singleEvents: true,
        orderBy: 'startTime',
      });

      setEvents(fetchedEvents);
      setLastSyncTime(new Date());

      // Notify callback
      onSync?.(fetchedEvents);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Sync failed';
      setError(errorMessage);
      onError?.(err instanceof Error ? err : new Error(errorMessage));
    } finally {
      setIsSyncing(false);
      isSyncingRef.current = false;
    }
  }, [isReady, fetchEvents, timeMin, timeMax, maxResults, onSync, onError]);

  /**
   * Force an immediate sync regardless of interval
   */
  const forceSync = useCallback(async (): Promise<void> => {
    await performSync();
  }, [performSync]);

  /**
   * Start automatic polling
   */
  const startAutoSync = useCallback(() => {
    setIsAutoSyncEnabled(true);
  }, []);

  /**
   * Stop automatic polling
   */
  const stopAutoSync = useCallback(() => {
    setIsAutoSyncEnabled(false);
  }, []);

  /**
   * Clear all synced events
   */
  const clearEvents = useCallback(() => {
    setEvents([]);
    setLastSyncTime(null);
    setError(null);
  }, []);

  // Set up polling interval
  useEffect(() => {
    // Clear any existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    // Only poll if authenticated, ready, and auto-sync is enabled
    if (!isAuthenticated || !isReady || !isAutoSyncEnabled) {
      return;
    }

    // Perform initial sync
    performSync();

    // Set up polling interval
    intervalRef.current = setInterval(() => {
      performSync();
    }, effectivePollInterval);

    // Cleanup on unmount or when dependencies change
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isAuthenticated, isReady, isAutoSyncEnabled, effectivePollInterval, performSync]);

  // Clear events when user logs out
  useEffect(() => {
    if (!isAuthenticated) {
      clearEvents();
    }
  }, [isAuthenticated, clearEvents]);

  return {
    events,
    isSyncing,
    error,
    lastSyncTime,
    isAutoSyncEnabled,
    eventCount: events.length,
    forceSync,
    startAutoSync,
    stopAutoSync,
    clearEvents,
  };
}

export default useCalendarSync;

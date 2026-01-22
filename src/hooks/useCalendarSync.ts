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

/** Track the last fetched date range to detect changes */
interface DateRange {
  timeMin: string | undefined;
  timeMax: string | undefined;
}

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

  // Ref to track request ID for ignoring stale responses
  const requestIdRef = useRef(0);

  // Ref to track last fetched date range
  const lastDateRangeRef = useRef<DateRange>({ timeMin: undefined, timeMax: undefined });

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

    // Increment request ID to track this specific request
    const currentRequestId = ++requestIdRef.current;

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

      // Ignore stale responses (if user navigated to different week while fetching)
      if (currentRequestId !== requestIdRef.current) {
        console.log('[useCalendarSync] Ignoring stale response from request', currentRequestId);
        return;
      }

      // Update last fetched date range
      lastDateRangeRef.current = { timeMin, timeMax };

      setEvents(fetchedEvents);
      setLastSyncTime(new Date());
      onSync?.(fetchedEvents);
    } catch (err) {
      // Ignore errors from stale requests
      if (currentRequestId !== requestIdRef.current) {
        return;
      }

      const errorMessage = err instanceof Error ? err.message : 'Sync failed';
      setError(errorMessage);
      onError?.(err instanceof Error ? err : new Error(errorMessage));
    } finally {
      // Only clear syncing state if this is still the current request
      if (currentRequestId === requestIdRef.current) {
        setIsSyncing(false);
        isSyncingRef.current = false;
      }
    }
  }, [isReady, fetchEvents, timeMin, timeMax, maxResults, onSync, onError]);

  /**
   * Force an immediate sync regardless of interval
   */
  const forceSync = useCallback(async (): Promise<void> => {
    await performSync();
  }, [performSync]);

  const startAutoSync = useCallback(() => {
    setIsAutoSyncEnabled(true);
  }, []);

  const stopAutoSync = useCallback(() => {
    setIsAutoSyncEnabled(false);
  }, []);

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
      lastDateRangeRef.current = { timeMin: undefined, timeMax: undefined };
    }
  }, [isAuthenticated, clearEvents]);

  // Trigger sync when date range changes (for week navigation)
  useEffect(() => {
    // Skip if not authenticated or not ready
    if (!isAuthenticated || !isReady || !isAutoSyncEnabled) {
      return;
    }

    // Check if date range has changed
    const hasDateRangeChanged =
      lastDateRangeRef.current.timeMin !== timeMin ||
      lastDateRangeRef.current.timeMax !== timeMax;

    // If date range changed and we have both values, trigger sync
    if (hasDateRangeChanged && timeMin && timeMax) {
      console.log('[useCalendarSync] Date range changed, triggering sync');
      performSync();
    }
  }, [timeMin, timeMax, isAuthenticated, isReady, isAutoSyncEnabled, performSync]);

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

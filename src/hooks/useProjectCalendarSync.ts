/**
 * useProjectCalendarSync Hook
 *
 * Watches for projects moving to the "Done" column and updates
 * the corresponding Google Calendar event with status: 'completed'.
 * This ensures technicians are freed up when work is completed.
 */

import { useEffect, useRef, useCallback } from 'react';
import { useProjects } from '@/contexts/ProjectsContext';
import { useGoogleCalendar } from './useGoogleCalendar';
import { useGoogleAuth } from '@/contexts/GoogleAuthContext';
import type { EventStatus } from '@/services/google-calendar';

interface UseProjectCalendarSyncOptions {
  /** Callback when a project is successfully synced to calendar */
  onSyncSuccess?: (projectId: string) => void;
  /** Callback when a project fails to sync */
  onSyncError?: (projectId: string, error: Error) => void;
  /** Maximum retry attempts for failed syncs */
  maxRetries?: number;
  /** Retry delay in milliseconds (doubles on each retry) */
  retryDelay?: number;
}

interface FailedSync {
  projectId: string;
  googleEventId: string;
  attempts: number;
  lastAttempt: Date;
}

/**
 * Hook that monitors project completion and syncs status to Google Calendar.
 *
 * When a project moves to the "Done" column in the Kanban board and has
 * an associated Google Calendar event, this hook automatically patches
 * the event to mark it as 'completed'. This frees up the assigned
 * technician in the status calculation.
 *
 * @example
 * ```tsx
 * // In App.tsx or a layout component
 * useProjectCalendarSync({
 *   onSyncSuccess: (id) => console.log('Synced:', id),
 *   onSyncError: (id, err) => console.error('Sync failed:', id, err),
 * });
 * ```
 */
export function useProjectCalendarSync(options: UseProjectCalendarSyncOptions = {}) {
  const {
    onSyncSuccess,
    onSyncError,
    maxRetries = 3,
    retryDelay = 1000,
  } = options;

  const { columns } = useProjects();
  const { patchEvent, isReady } = useGoogleCalendar();
  const { isAuthenticated } = useGoogleAuth();

  // Track which projects we've already synced to avoid duplicates
  const syncedProjectsRef = useRef<Set<string>>(new Set());

  // Track failed syncs for retry
  const failedSyncsRef = useRef<Map<string, FailedSync>>(new Map());

  // Track pending syncs to avoid concurrent calls for same project
  const pendingSyncsRef = useRef<Set<string>>(new Set());

  /**
   * Sync a single project's completion status to Google Calendar
   */
  const syncProjectCompletion = useCallback(
    async (projectId: string, googleEventId: string, attemptNumber: number = 1) => {
      // Skip if already synced or currently syncing
      if (syncedProjectsRef.current.has(projectId)) {
        return;
      }
      if (pendingSyncsRef.current.has(projectId)) {
        return;
      }

      pendingSyncsRef.current.add(projectId);

      try {
        await patchEvent(googleEventId, {
          extendedProperties: {
            private: {
              status: 'completed' as EventStatus,
            },
          },
        });

        // Mark as synced
        syncedProjectsRef.current.add(projectId);
        pendingSyncsRef.current.delete(projectId);
        failedSyncsRef.current.delete(projectId);

        console.log(`[ProjectCalendarSync] Marked project ${projectId} as completed`);
        onSyncSuccess?.(projectId);
      } catch (error) {
        pendingSyncsRef.current.delete(projectId);
        const err = error instanceof Error ? error : new Error(String(error));

        // Handle retries
        if (attemptNumber < maxRetries) {
          const delay = retryDelay * Math.pow(2, attemptNumber - 1); // Exponential backoff

          failedSyncsRef.current.set(projectId, {
            projectId,
            googleEventId,
            attempts: attemptNumber,
            lastAttempt: new Date(),
          });

          console.warn(
            `[ProjectCalendarSync] Sync failed for ${projectId}, retrying in ${delay}ms (attempt ${attemptNumber}/${maxRetries})`
          );

          setTimeout(() => {
            syncProjectCompletion(projectId, googleEventId, attemptNumber + 1);
          }, delay);
        } else {
          // Max retries reached
          console.error(
            `[ProjectCalendarSync] Failed to sync project ${projectId} after ${maxRetries} attempts:`,
            err
          );
          failedSyncsRef.current.delete(projectId);
          onSyncError?.(projectId, err);
        }
      }
    },
    [patchEvent, maxRetries, retryDelay, onSyncSuccess, onSyncError]
  );

  /**
   * Watch for cards in the Done column that need syncing
   */
  useEffect(() => {
    // Don't sync if not authenticated or API not ready
    if (!isAuthenticated || !isReady) {
      return;
    }

    // Find the Done column
    const doneColumn = columns.find((col) => col.id === 'done');
    if (!doneColumn) {
      return;
    }

    // Check each card in Done column
    for (const card of doneColumn.cards) {
      // Only sync cards with googleEventId that haven't been synced yet
      if (card.googleEventId && !syncedProjectsRef.current.has(card.id)) {
        syncProjectCompletion(card.id, card.googleEventId);
      }
    }
  }, [columns, isAuthenticated, isReady, syncProjectCompletion]);

  /**
   * Clear synced projects when user logs out
   */
  useEffect(() => {
    if (!isAuthenticated) {
      syncedProjectsRef.current.clear();
      failedSyncsRef.current.clear();
      pendingSyncsRef.current.clear();
    }
  }, [isAuthenticated]);

  /**
   * Retry all failed syncs manually
   */
  const retryFailedSyncs = useCallback(() => {
    const failures = Array.from(failedSyncsRef.current.values());
    for (const failure of failures) {
      syncProjectCompletion(failure.projectId, failure.googleEventId, failure.attempts + 1);
    }
  }, [syncProjectCompletion]);

  return {
    /** Number of projects that have been synced this session */
    syncedCount: syncedProjectsRef.current.size,
    /** Number of failed syncs pending retry */
    failedCount: failedSyncsRef.current.size,
    /** Manually retry all failed syncs */
    retryFailedSyncs,
  };
}

export default useProjectCalendarSync;

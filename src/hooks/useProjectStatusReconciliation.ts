/**
 * useProjectStatusReconciliation Hook
 *
 * Automatically transitions projects from the Backlog/Pending column to
 * "In Progress" when their scheduled start time arrives.
 *
 * Features:
 * - Checks every 60 seconds (configurable)
 * - Only moves projects from backlog (respects manual placements)
 * - Tracks transitioned projects to avoid re-processing
 * - Shows toast notifications on transition
 * - Provides animation state for visual feedback
 * - Runs immediately on mount (handles app loaded after scheduled time)
 */

import { useEffect, useRef, useCallback } from 'react';
import { useProjects, type KanbanCard } from '@/contexts/ProjectsContext';
import { useToast } from '@/contexts/ToastContext';

interface UseProjectStatusReconciliationOptions {
  /** Interval in milliseconds between checks (default: 60000 = 1 minute) */
  checkInterval?: number;
  /** Callback when a project is auto-transitioned */
  onTransition?: (cardId: string, cardTitle: string) => void;
  /** Callback on error */
  onError?: (error: Error) => void;
  /** Whether the reconciliation is enabled (default: true) */
  enabled?: boolean;
}

interface UseProjectStatusReconciliationReturn {
  /** Number of projects that have been auto-transitioned this session */
  transitionedCount: number;
  /** Check if a card was recently transitioned (for animation) */
  isRecentlyTransitioned: (cardId: string) => boolean;
  /** Manually trigger a check */
  checkNow: () => void;
}

/**
 * Determines if a card should transition to "In Progress" based on
 * its scheduled date/time compared to the current time.
 */
function shouldTransition(card: KanbanCard, now: Date): boolean {
  // Skip cards without scheduling info
  if (!card.scheduledDate || !card.startTime) {
    return false;
  }

  // Parse scheduled datetime
  // scheduledDate format: "2024-12-15" (ISO date string)
  // startTime format: "09:00" (24-hour)
  const [year, month, day] = card.scheduledDate.split('-').map(Number);
  const [hours, minutes] = card.startTime.split(':').map(Number);

  // Create date in local timezone
  const scheduledDateTime = new Date(year, month - 1, day, hours, minutes, 0);

  // Transition if current time >= scheduled start time
  return now.getTime() >= scheduledDateTime.getTime();
}

/**
 * Hook that automatically transitions projects to "In Progress" when their
 * scheduled start time arrives.
 *
 * @example
 * ```tsx
 * // In App.tsx
 * useProjectStatusReconciliation({
 *   checkInterval: 60000, // 60 seconds
 *   onTransition: (cardId, cardTitle) => {
 *     console.log(`Auto-transitioned: ${cardTitle}`);
 *   },
 * });
 * ```
 */
export function useProjectStatusReconciliation(
  options: UseProjectStatusReconciliationOptions = {}
): UseProjectStatusReconciliationReturn {
  const {
    checkInterval = 60000, // 1 minute default
    onTransition,
    onError,
    enabled = true,
  } = options;

  const {
    columns,
    moveCard,
    autoTransitioningIds,
    markAutoTransitioning,
    clearAutoTransitioning,
  } = useProjects();
  const { showToast } = useToast();

  // Track which projects we've already transitioned (persists across renders)
  const transitionedProjectsRef = useRef<Set<string>>(new Set());

  // Counter for tracking (uses ref to avoid re-renders during interval)
  const transitionedCountRef = useRef(0);

  /**
   * Check all backlog cards and transition eligible ones
   */
  const checkAndTransition = useCallback(() => {
    if (!enabled) return;

    const now = new Date();
    const backlogColumn = columns.find((col) => col.id === 'backlog');

    if (!backlogColumn) {
      return;
    }

    // Find all cards that should transition
    const cardsToTransition = backlogColumn.cards.filter((card) => {
      // Skip if already transitioned this session
      if (transitionedProjectsRef.current.has(card.id)) {
        return false;
      }

      // Skip cards without scheduling info
      if (!card.scheduledDate || !card.startTime) {
        return false;
      }

      return shouldTransition(card, now);
    });

    if (cardsToTransition.length === 0) {
      return;
    }

    console.log(
      `[ProjectStatusReconciliation] Found ${cardsToTransition.length} project(s) to transition`
    );

    // Process each card
    for (const card of cardsToTransition) {
      try {
        // Mark as transitioned first (prevents race conditions)
        transitionedProjectsRef.current.add(card.id);

        markAutoTransitioning(card.id);
        moveCard(card.id, 'inprogress');
        transitionedCountRef.current += 1;

        setTimeout(() => {
          clearAutoTransitioning(card.id);
        }, 500);

        onTransition?.(card.id, card.title);

        console.log(
          `[ProjectStatusReconciliation] Auto-transitioned: "${card.title}" (${card.id})`
        );
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error));
        console.error(
          `[ProjectStatusReconciliation] Failed to transition ${card.id}:`,
          err
        );
        onError?.(err);

        // Remove from transitioned set so it can be retried
        transitionedProjectsRef.current.delete(card.id);

        // Clear animation state on error
        clearAutoTransitioning(card.id);
      }
    }

    // Show toast notification(s)
    if (cardsToTransition.length > 3) {
      // Batch notification for many projects
      showToast('success', `${cardsToTransition.length} projects have started and moved to In Progress`);
    } else {
      // Individual notifications
      for (const card of cardsToTransition) {
        showToast('success', `"${card.title}" has started and moved to In Progress`);
      }
    }
  }, [columns, moveCard, markAutoTransitioning, clearAutoTransitioning, showToast, onTransition, onError, enabled]);

  /**
   * Run check immediately on mount and then at interval
   */
  useEffect(() => {
    if (!enabled) return;

    // Immediate check on mount (handles app loaded after scheduled time)
    checkAndTransition();

    // Set up interval for periodic checks
    const intervalId = setInterval(checkAndTransition, checkInterval);

    return () => clearInterval(intervalId);
  }, [checkAndTransition, checkInterval, enabled]);

  /**
   * Clear transitioned tracking when component unmounts
   * (Note: We don't clear on logout because this hook may be used
   * without authentication)
   */
  useEffect(() => {
    return () => {
      // Clear refs on unmount
      transitionedProjectsRef.current.clear();
    };
  }, []);

  /**
   * Check if a card was recently transitioned (for animation)
   * Note: This reads from the context's autoTransitioningIds
   */
  const isRecentlyTransitioned = useCallback(
    (cardId: string): boolean => {
      return autoTransitioningIds.has(cardId);
    },
    [autoTransitioningIds]
  );

  return {
    transitionedCount: transitionedCountRef.current,
    isRecentlyTransitioned,
    checkNow: checkAndTransition,
  };
}

export default useProjectStatusReconciliation;

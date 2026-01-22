/**
 * useProjectHydration Hook
 *
 * Fetches Google Calendar events on authentication and hydrates
 * the ProjectsContext with project cards reconstructed from events.
 *
 * Only runs once per session (tracked via isHydrated flag in context).
 * Resets when user logs out.
 */

import { useEffect, useRef, useCallback } from 'react';
import { useGoogleAuth } from '@/contexts/GoogleAuthContext';
import { useProjects } from '@/contexts/ProjectsContext';
import { useGoogleCalendar } from './useGoogleCalendar';
import { googleEventToProject, isProjectEvent } from '@/services/google-calendar/mapper';
import type { KanbanCard } from '@/contexts/ProjectsContext';

interface UseProjectHydrationOptions {
  /** Days in the past to fetch events from (default: 30) */
  pastDays?: number;
  /** Days in the future to fetch events until (default: 30) */
  futureDays?: number;
}

interface UseProjectHydrationReturn {
  /** Whether hydration has completed */
  isHydrated: boolean;
  /** Whether hydration is currently in progress */
  isHydrating: boolean;
}

/**
 * Hook that hydrates ProjectsContext from Google Calendar events on auth.
 *
 * @param options - Configuration options for hydration
 * @returns Hydration status
 *
 * @example
 * ```tsx
 * function App() {
 *   const { isHydrated, isHydrating } = useProjectHydration();
 *
 *   if (isHydrating) return <LoadingSpinner />;
 *
 *   return <Dashboard />;
 * }
 * ```
 */
export function useProjectHydration(
  options: UseProjectHydrationOptions = {}
): UseProjectHydrationReturn {
  const { pastDays = 30, futureDays = 30 } = options;

  const { isAuthenticated } = useGoogleAuth();
  const { hydrateFromCalendar, isHydrated, setHydrated } = useProjects();
  const { fetchEvents, isReady } = useGoogleCalendar();

  // Ref to prevent duplicate hydration attempts
  const isHydratingRef = useRef(false);

  const performHydration = useCallback(async () => {
    // Guard: Don't hydrate if already hydrating, hydrated, or not ready
    if (isHydratingRef.current || isHydrated || !isReady) {
      return;
    }

    isHydratingRef.current = true;
    console.log('[useProjectHydration] Starting hydration...');

    try {
      const now = new Date();

      const timeMin = new Date(now);
      timeMin.setDate(timeMin.getDate() - pastDays);
      timeMin.setHours(0, 0, 0, 0);

      const timeMax = new Date(now);
      timeMax.setDate(timeMax.getDate() + futureDays);
      timeMax.setHours(23, 59, 59, 999);

      const events = await fetchEvents({
        timeMin: timeMin.toISOString(),
        timeMax: timeMax.toISOString(),
        maxResults: 500,
        singleEvents: true,
        orderBy: 'startTime',
      });

      console.log(`[useProjectHydration] Fetched ${events.length} events`);

      // Filter to only project events (have projectId in extended properties)
      const projectEvents = events.filter(isProjectEvent);
      console.log(`[useProjectHydration] Found ${projectEvents.length} project events`);

      const projects: KanbanCard[] = [];
      for (const event of projectEvents) {
        const project = googleEventToProject(event);
        if (project) {
          projects.push(project);
        }
      }

      console.log(`[useProjectHydration] Converted ${projects.length} projects`);

      // Deduplicate by projectId (keep the most recent if duplicates exist)
      const projectMap = new Map<string, KanbanCard>();
      for (const project of projects) {
        const existing = projectMap.get(project.id);
        if (
          !existing ||
          (project.scheduledDate &&
            existing.scheduledDate &&
            project.scheduledDate > existing.scheduledDate)
        ) {
          projectMap.set(project.id, project);
        }
      }

      const dedupedProjects = Array.from(projectMap.values());
      console.log(`[useProjectHydration] Hydrating ${dedupedProjects.length} unique projects`);
      hydrateFromCalendar(dedupedProjects);
    } catch (error) {
      console.error('[useProjectHydration] Failed to hydrate:', error);
      // Mark as hydrated anyway to prevent retry loops
      setHydrated(true);
    } finally {
      isHydratingRef.current = false;
    }
  }, [isHydrated, isReady, fetchEvents, hydrateFromCalendar, setHydrated, pastDays, futureDays]);

  // Trigger hydration when authenticated and ready
  useEffect(() => {
    if (isAuthenticated && isReady && !isHydrated) {
      performHydration();
    }
  }, [isAuthenticated, isReady, isHydrated, performHydration]);

  // Clear hydration state on logout so it re-hydrates on next login
  useEffect(() => {
    if (!isAuthenticated && isHydrated) {
      setHydrated(false);
    }
  }, [isAuthenticated, isHydrated, setHydrated]);

  return {
    isHydrated,
    isHydrating: isHydratingRef.current,
  };
}

export default useProjectHydration;

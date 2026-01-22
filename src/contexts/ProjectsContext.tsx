/**
 * Projects Context
 *
 * Provides shared Kanban board state across the application.
 * Both Dashboard and Projects pages consume from this context
 * to ensure data stays in sync.
 *
 * Usage:
 * 1. Wrap your app with <ProjectsProvider>
 * 2. Use the useProjects() hook to access projects state and methods
 */

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';
import { INITIAL_COLUMNS } from '@/data/mockProjects';
import { getTechnicianRefs, type TechnicianRef } from '@/data/technicians';

// Create AVAILABLE_TECHS from the new simplified technicians data
export const AVAILABLE_TECHS = getTechnicianRefs();
export type { TechnicianRef };

export interface KanbanCard {
  id: string;
  title: string;
  date: string;
  assigneeAvatar: string;
  colorTheme: 'orange' | 'dark' | 'yellow';
  client: string;
  description: string;
  technicians: TechnicianRef[];
  location?: string;
  progress?: number; // 0-100, for dashboard display
  // Scheduling fields for calendar integration
  scheduledDate?: string;     // ISO date: "2024-12-15"
  startTime?: string;         // "09:00"
  endTime?: string;           // "17:00"
  googleEventId?: string;     // Google Calendar event ID for two-way sync
  syncStatus?: 'synced' | 'pending' | 'failed';
}

export interface KanbanColumn {
  id: string;
  title: string;
  cards: KanbanCard[];
}

export type ColumnId = 'backlog' | 'inprogress' | 'done';

interface ProjectsContextValue {
  columns: KanbanColumn[];
  getColumnCards: (columnId: ColumnId) => KanbanCard[];
  /** For Dashboard - only in-progress projects */
  inProgressProjects: KanbanCard[];
  moveCard: (cardId: string, targetColumnId: ColumnId) => void;
  addProject: (project: Omit<KanbanCard, 'id'>) => void;
  /** Returns ID for async calendar sync */
  addProjectWithSync: (project: Omit<KanbanCard, 'id'>) => string;
  /** Called after calendar API call completes */
  updateProjectSyncStatus: (
    id: string,
    status: 'synced' | 'pending' | 'failed',
    googleEventId?: string
  ) => void;
  updateProjectProgress: (cardId: string, progress: number) => void;
  /** For calendar sync - updates scheduling fields */
  updateProject: (
    cardId: string,
    updates: Partial<Pick<KanbanCard, 'scheduledDate' | 'startTime' | 'endTime'>>
  ) => void;
  /** Returns deleted card for calendar sync cleanup */
  deleteProject: (cardId: string) => KanbanCard | null;
  updateProjectTechnicians: (cardId: string, technicians: TechnicianRef[]) => void;
  columnCounts: { backlog: number; inprogress: number; done: number };
  /** Called once on auth to populate board from calendar */
  hydrateFromCalendar: (projects: KanbanCard[]) => void;
  /** Whether hydration has occurred this session */
  isHydrated: boolean;
  setHydrated: (value: boolean) => void;
  /** For animation during auto-transition */
  autoTransitioningIds: Set<string>;
  /** Triggers animation */
  markAutoTransitioning: (cardId: string) => void;
  clearAutoTransitioning: (cardId: string) => void;
}

const ProjectsContext = createContext<ProjectsContextValue | null>(null);

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const [columns, setColumns] = useState<KanbanColumn[]>(INITIAL_COLUMNS);
  const [isHydrated, setIsHydrated] = useState(false);
  const [autoTransitioningIds, setAutoTransitioningIds] = useState<Set<string>>(
    () => new Set()
  );

  const getColumnCards = useCallback(
    (columnId: ColumnId): KanbanCard[] => {
      const column = columns.find((col) => col.id === columnId);
      return column?.cards || [];
    },
    [columns]
  );

  const inProgressProjects = useMemo(() => {
    const inProgressCol = columns.find((col) => col.id === 'inprogress');
    return inProgressCol?.cards || [];
  }, [columns]);

  const columnCounts = useMemo(
    () => ({
      backlog: columns.find((c) => c.id === 'backlog')?.cards.length || 0,
      inprogress: columns.find((c) => c.id === 'inprogress')?.cards.length || 0,
      done: columns.find((c) => c.id === 'done')?.cards.length || 0,
    }),
    [columns]
  );

  const moveCard = useCallback(
    (cardId: string, targetColumnId: ColumnId) => {
      setColumns((prev) => {
        const sourceColumn = prev.find((col) =>
          col.cards.some((c) => c.id === cardId)
        );
        if (!sourceColumn || sourceColumn.id === targetColumnId) return prev;

        const cardToMove = sourceColumn.cards.find((c) => c.id === cardId);
        if (!cardToMove) return prev;

        // Update progress based on target column
        let updatedCard = { ...cardToMove };
        if (targetColumnId === 'done') {
          updatedCard.progress = 100;
        } else if (targetColumnId === 'backlog') {
          updatedCard.progress = 0;
        }

        return prev.map((col) => {
          if (col.id === sourceColumn.id) {
            return { ...col, cards: col.cards.filter((c) => c.id !== cardId) };
          }
          if (col.id === targetColumnId) {
            return { ...col, cards: [...col.cards, updatedCard] };
          }
          return col;
        });
      });
    },
    []
  );

  const addProject = useCallback((project: Omit<KanbanCard, 'id'>) => {
    const newCard: KanbanCard = {
      ...project,
      id: Date.now().toString(),
      progress: project.progress ?? 0,
    };

    setColumns((prev) =>
      prev.map((col) => {
        if (col.id === 'backlog') {
          return { ...col, cards: [newCard, ...col.cards] };
        }
        return col;
      })
    );
  }, []);

  const addProjectWithSync = useCallback(
    (project: Omit<KanbanCard, 'id'>): string => {
      const newId = Date.now().toString();
      const newCard: KanbanCard = {
        ...project,
        id: newId,
        progress: project.progress ?? 0,
        syncStatus: 'pending',
      };

      setColumns((prev) =>
        prev.map((col) => {
          if (col.id === 'backlog') {
            return { ...col, cards: [newCard, ...col.cards] };
          }
          return col;
        })
      );

      return newId;
    },
    []
  );

  const updateProjectSyncStatus = useCallback(
    (
      id: string,
      status: 'synced' | 'pending' | 'failed',
      googleEventId?: string
    ) => {
      setColumns((prev) =>
        prev.map((col) => ({
          ...col,
          cards: col.cards.map((card) =>
            card.id === id
              ? {
                  ...card,
                  syncStatus: status,
                  googleEventId: googleEventId ?? card.googleEventId,
                }
              : card
          ),
        }))
      );
    },
    []
  );

  const updateProjectProgress = useCallback(
    (cardId: string, progress: number) => {
      setColumns((prev) =>
        prev.map((col) => ({
          ...col,
          cards: col.cards.map((card) =>
            card.id === cardId ? { ...card, progress } : card
          ),
        }))
      );
    },
    []
  );

  const updateProject = useCallback(
    (
      cardId: string,
      updates: Partial<Pick<KanbanCard, 'scheduledDate' | 'startTime' | 'endTime'>>
    ) => {
      setColumns((prev) =>
        prev.map((col) => ({
          ...col,
          cards: col.cards.map((card) =>
            card.id === cardId ? { ...card, ...updates } : card
          ),
        }))
      );
    },
    []
  );

  const deleteProject = useCallback((cardId: string): KanbanCard | null => {
    let deletedCard: KanbanCard | null = null;

    setColumns((prev) =>
      prev.map((col) => {
        const cardToDelete = col.cards.find((c) => c.id === cardId);
        if (cardToDelete) {
          deletedCard = cardToDelete;
          return { ...col, cards: col.cards.filter((c) => c.id !== cardId) };
        }
        return col;
      })
    );

    return deletedCard;
  }, []);

  const updateProjectTechnicians = useCallback(
    (cardId: string, technicians: TechnicianRef[]) => {
      setColumns((prev) =>
        prev.map((col) => ({
          ...col,
          cards: col.cards.map((card) =>
            card.id === cardId
              ? {
                  ...card,
                  technicians,
                  // Update assigneeAvatar to first technician's avatar if available
                  assigneeAvatar: technicians[0]?.avatar || card.assigneeAvatar,
                }
              : card
          ),
        }))
      );
    },
    []
  );

  const hydrateFromCalendar = useCallback((projects: KanbanCard[]) => {
    if (projects.length === 0) {
      setIsHydrated(true);
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    setColumns((prev) => {
      // Create mutable copies of columns
      const newColumns = prev.map((col) => ({ ...col, cards: [...col.cards] }));

      for (const project of projects) {
        // Skip if project already exists (by ID or googleEventId)
        const exists = newColumns.some((col) =>
          col.cards.some(
            (c) => c.id === project.id || c.googleEventId === project.googleEventId
          )
        );
        if (exists) continue;

        // Determine column based on completion status and scheduled date
        let targetColumnId: ColumnId = 'backlog';

        // First check: If project is marked as completed (progress === 100), always go to Done
        if (project.progress === 100) {
          targetColumnId = 'done';
        } else if (project.scheduledDate) {
          // Otherwise, use date-based logic
          const projectDate = new Date(project.scheduledDate);
          projectDate.setHours(0, 0, 0, 0);

          if (projectDate < today) {
            targetColumnId = 'done'; // Past events -> Done
          } else if (projectDate.getTime() === today.getTime()) {
            targetColumnId = 'inprogress'; // Today -> In Progress
          } else {
            targetColumnId = 'backlog'; // Future -> Backlog/Pending
          }
        }

        const targetColumn = newColumns.find((c) => c.id === targetColumnId);
        if (targetColumn) {
          targetColumn.cards.push(project);
        }
      }

      return newColumns;
    });

    setIsHydrated(true);
    console.log(`[ProjectsContext] Hydrated ${projects.length} projects from calendar`);
  }, []);

  const setHydrated = useCallback((value: boolean) => {
    setIsHydrated(value);
  }, []);

  const markAutoTransitioning = useCallback((cardId: string) => {
    setAutoTransitioningIds((prev) => {
      const next = new Set(prev);
      next.add(cardId);
      return next;
    });
  }, []);

  const clearAutoTransitioning = useCallback((cardId: string) => {
    setAutoTransitioningIds((prev) => {
      const next = new Set(prev);
      next.delete(cardId);
      return next;
    });
  }, []);

  const value: ProjectsContextValue = {
    columns,
    getColumnCards,
    inProgressProjects,
    moveCard,
    addProject,
    addProjectWithSync,
    updateProjectSyncStatus,
    updateProjectProgress,
    updateProject,
    deleteProject,
    updateProjectTechnicians,
    columnCounts,
    hydrateFromCalendar,
    isHydrated,
    setHydrated,
    autoTransitioningIds,
    markAutoTransitioning,
    clearAutoTransitioning,
  };

  return (
    <ProjectsContext.Provider value={value}>
      {children}
    </ProjectsContext.Provider>
  );
}

/**
 * Hook to access projects state and methods
 *
 * Must be used within a ProjectsProvider.
 *
 * @example
 * ```tsx
 * function Dashboard() {
 *   const { inProgressProjects, columnCounts } = useProjects();
 *   return <div>In Progress: {columnCounts.inprogress}</div>;
 * }
 * ```
 */
export function useProjects(): ProjectsContextValue {
  const context = useContext(ProjectsContext);
  if (!context) {
    throw new Error('useProjects must be used within a ProjectsProvider');
  }
  return context;
}

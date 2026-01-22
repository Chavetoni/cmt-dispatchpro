/**
 * Initial Kanban Board Columns
 *
 * Projects are created through the UI and synced with Google Calendar.
 * This file provides the empty column structure for the board.
 */

// Note: Type is inferred to avoid circular dependency with ProjectsContext
export const INITIAL_COLUMNS = [
  {
    id: 'backlog',
    title: 'Pending',
    cards: [],
  },
  {
    id: 'inprogress',
    title: 'In Progress',
    cards: [],
  },
  {
    id: 'done',
    title: 'Done',
    cards: [],
  },
];

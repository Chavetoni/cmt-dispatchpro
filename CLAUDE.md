# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

CMT DispatchPro is a React-based dispatcher dashboard for managing field technicians, projects, and scheduling. Designed for a construction materials testing company to coordinate technician job assignments with Google Calendar integration.

## Development Commands

```bash
npm install          # Install dependencies
npm run dev          # Start Vite dev server on port 3000
npm run build        # Production build
npm run preview      # Preview production build
```

## Environment Setup

Create `.env.local` with:
```
GEMINI_API_KEY=your_key_here
VITE_GOOGLE_CLIENT_ID=your_oauth_client_id.apps.googleusercontent.com
```

- `GEMINI_API_KEY`: Injected as `process.env.GEMINI_API_KEY` via Vite's `define` config
- `VITE_GOOGLE_CLIENT_ID`: Required for Google Calendar OAuth. Get from [Google Cloud Console](https://console.cloud.google.com/apis/credentials)

## Architecture

### Tech Stack
- **React 19** with TypeScript
- **Vite** for build tooling
- **Tailwind CSS** via CDN (configured in index.html, not as a dependency)
- **@dnd-kit** for drag-and-drop (Kanban board, calendar events)
- **@react-oauth/google** for Google OAuth
- **lucide-react** for icons

### Context Provider Hierarchy

The app uses nested React contexts (`src/main.tsx`):
```
ToastProvider → GoogleAuthProvider → ProjectsProvider → CommandPaletteProvider → App
```

- **GoogleAuthProvider**: OAuth state, access tokens, login/logout
- **ProjectsProvider**: Kanban board state, CRUD operations, calendar sync status
- **ToastProvider**: Global toast notifications
- **CommandPaletteProvider**: Cmd+K command palette state

### Google Calendar Integration

Two-way sync between projects and Google Calendar:

1. **Hydration** (`useProjectHydration`): On auth, fetches calendar events and populates Kanban board
2. **Project Sync** (`useProjectCalendarSync`): When projects move to "Done", updates calendar event status
3. **API Layer** (`src/services/google-calendar/`):
   - `api.ts`: REST client with retry logic
   - `mapper.ts`: Converts between app types and Google Calendar event format
   - `types.ts`: Google Calendar API type definitions

Events are tagged with `extendedProperties.private.source: 'dispatchpro'` to identify app-created events.

### Technician Data Model

Technicians are defined as static names in `src/data/technicians.ts`. Status (Available/On Job/Off Duty) is derived at runtime from calendar events via `useTechnicianAssignments` hook.

### Routing Pattern

Custom page state pattern (`useState('dashboard')`) in `App.tsx` rather than URL-based routing. Pages render via `renderPage()` switch statement. Navigation passed as `onNavigate` prop.

### Styling Conventions
- **Brand colors** (defined in `index.html` Tailwind config):
  - `brand-orange`: #FF6129 (primary)
  - `brand-red`: #FC3B00 (accent)
  - `brand-dark`: #000000 (background)
  - `brand-card`: #121212 (card background)
- **Glass morphism**: Use `glass-card` class for semi-transparent cards
- **Primary buttons**: Use `btn-primary` class for gradient orange buttons
- Dark theme only

### Path Alias
`@/*` maps to `src/` (configured in `tsconfig.json` and `vite.config.ts`).

### Key Hooks
- `useGoogleCalendar`: Fetch/create/update/delete calendar events
- `useCalendarSync`: Sync scheduler events with Google Calendar
- `useProjectHydration`: One-time calendar → projects import on auth
- `useProjectCalendarSync`: Projects → calendar status updates
- `useTechnicianAssignments`: Derive technician availability from events
- `useDynamicDateRange`: Calculate visible date range for calendar views

### Type Definitions (`src/types.ts`)
- `Project`: Work item with client, status, technicians
- `Job`: Schedulable work unit with optional `googleEventId`
- `SchedulerEvent`: Calendar event for Gantt display with `googleEventId` for sync
- `KanbanCard` (in ProjectsContext): Extended project with scheduling fields, sync status

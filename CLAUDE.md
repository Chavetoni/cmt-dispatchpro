# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

CMT DispatchPro is a React-based dispatcher dashboard application for managing field technicians, projects, and reports. It's designed for a construction materials testing company to coordinate technician scheduling and job assignments.

## Development Commands

```bash
npm install          # Install dependencies
npm run dev          # Start Vite dev server on port 3000
npm run build        # Production build
npm run preview      # Preview production build
```

## Environment Setup

Copy `.env.local.example` or create `.env.local` with:
```
GEMINI_API_KEY=your_key_here
```

The API key is injected as `process.env.GEMINI_API_KEY` via Vite's `define` config.

## Architecture

### Tech Stack
- **React 19** with TypeScript
- **Vite** for build tooling
- **Tailwind CSS** via CDN (configured in index.html, not as a dependency)
- **lucide-react** for icons
- **react-router-dom** for routing (HashRouter)

### Project Structure
```
/
├── src/
│   ├── main.tsx                    # React entry point
│   ├── App.tsx                     # Main app with Layout wrapper and page routing
│   ├── types.ts                    # Shared TypeScript interfaces
│   └── components/
│       ├── layout/
│       │   ├── Sidebar.tsx         # Navigation sidebar
│       │   └── TopBar.tsx          # Header with search
│       └── pages/
│           ├── Dashboard.tsx       # Overview with stats and mini-scheduler
│           ├── Scheduler.tsx       # Gantt-style technician scheduling
│           ├── Projects.tsx        # Kanban board for project management
│           ├── Reports.tsx         # Report listing with filters
│           └── Technicians.tsx     # Technician management table
├── index.html                      # HTML template with Tailwind config & custom CSS
├── vite.config.ts                  # Vite configuration with path alias
├── tsconfig.json                   # TypeScript configuration
└── package.json                    # Dependencies and scripts
```

### Routing Pattern
The app uses a custom page state pattern (`useState('dashboard')`) in `App.tsx` rather than URL-based routing. Pages render conditionally via `renderPage()` switch statement.

### Styling Conventions
- **Brand colors**: Defined in Tailwind config within `index.html`:
  - `brand-orange`: #FF6129 (primary)
  - `brand-red`: #FC3B00 (accent)
  - `brand-dark`: #000000 (background)
  - `brand-card`: #121212 (card background)
- **Glass morphism**: Use `glass-card` class for semi-transparent cards with backdrop blur
- **Primary buttons**: Use `btn-primary` class for gradient orange buttons
- Dark theme only - no light mode toggle functionality

### Path Alias
`@/*` maps to `src/` (configured in both `tsconfig.json` and `vite.config.ts`).

### Type Definitions
Core interfaces in `src/types.ts`:
- `Technician`: Field worker with status, certifications, assignments
- `Project`: Work item with client, status, assigned technicians
- `Report`: Filed report with approval status
- `Job`: Schedulable work unit
- `SchedulerEvent`: Calendar event for Gantt display

### Data Pattern
All data is currently mock/static within components. No backend integration exists yet.

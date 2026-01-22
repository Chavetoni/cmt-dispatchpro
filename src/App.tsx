import React, { useState } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import TopBar from '@/components/layout/TopBar';
import Dashboard from '@/components/pages/Dashboard';
import Technicians from '@/components/pages/Technicians';
import Projects from '@/components/pages/Projects';
// REPORTS_DISABLED: import Reports from '@/components/pages/Reports';
import Scheduler from '@/components/pages/Scheduler';
import { CommandPaletteProvider } from '@/contexts/CommandPaletteContext';
import { CommandPalette } from '@/components/CommandPalette';
import { useProjectHydration, useProjectCalendarSync, useProjectStatusReconciliation } from '@/hooks';
import { usePasswordAuth } from '@/contexts/PasswordAuthContext';
import { LoginPage } from '@/components/auth/LoginPage';

const Layout = ({ children, currentPage, onNavigate }: { children?: React.ReactNode, currentPage: string, onNavigate: (p: string) => void }) => {
  return (
    <div className="flex h-screen dark:bg-brand-dark bg-light-bg dark:text-white text-slate-900 overflow-hidden font-sans relative selection:bg-brand-orange/30">
      {/* Ambient Background Glows */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        {/* Top Right Orange Glow */}
        <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] bg-brand-orange/20 rounded-full blur-[120px] dark:mix-blend-screen mix-blend-multiply dark:opacity-60 opacity-30"></div>
        {/* Bottom Left Red/Orange Glow - Positioned to hug the sidebar */}
        <div className="absolute bottom-[-20%] left-[-10%] w-[900px] h-[900px] bg-brand-red/25 rounded-full blur-[150px] dark:mix-blend-screen mix-blend-multiply dark:opacity-60 opacity-30"></div>
      </div>

      <div className="relative z-10 flex w-full h-full bg-transparent">
        <Sidebar currentPage={currentPage} onNavigate={onNavigate} />
        <div className="flex-1 flex flex-col min-w-0 bg-transparent">
          <TopBar />
          <main className="flex-1 overflow-y-auto p-8 custom-scrollbar relative">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
};

function App() {
  // === ALL HOOKS MUST BE CALLED UNCONDITIONALLY AT THE TOP ===
  // React requires hooks to be called in the same order on every render

  const { isAuthenticated } = usePasswordAuth();
  const [currentPage, setCurrentPage] = useState('dashboard');

  // Hydrate projects from Google Calendar on authentication
  useProjectHydration();

  // Sync project completion status to Google Calendar
  // When a project moves to "Done", this updates the calendar event with status: 'completed'
  useProjectCalendarSync({
    onSyncSuccess: (projectId) => {
      console.log(`[App] Project ${projectId} marked as completed in calendar`);
    },
    onSyncError: (projectId, error) => {
      console.error(`[App] Failed to sync project ${projectId} to calendar:`, error);
    },
  });

  // Auto-transition projects from Pending to In Progress when their scheduled time arrives
  // Checks every 60 seconds and shows toast notification on transition
  useProjectStatusReconciliation({
    checkInterval: 60000, // 60 seconds
    onTransition: (cardId, cardTitle) => {
      console.log(`[App] Auto-transitioned project to In Progress: "${cardTitle}" (${cardId})`);
    },
    onError: (error) => {
      console.error('[App] Auto-transition error:', error);
    },
  });

  // === CONDITIONAL RENDERING AFTER ALL HOOKS ===

  // If not authenticated, show the login page
  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const renderPage = () => {
    switch(currentPage) {
      case 'dashboard': return <Dashboard onNavigate={setCurrentPage} />;
      case 'technicians': return <Technicians />;
      case 'projects': return <Projects />;
      // REPORTS_DISABLED: case 'reports': return <Reports />;
      case 'scheduler': return <Scheduler />;
      default: return <Dashboard />;
    }
  };

  return (
    <CommandPaletteProvider onNavigate={setCurrentPage}>
      <Layout currentPage={currentPage} onNavigate={setCurrentPage}>
        {renderPage()}
      </Layout>
      <CommandPalette />
    </CommandPaletteProvider>
  );
}

export default App;

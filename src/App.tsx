import React, { useState } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from '@/components/layout/Sidebar';
import TopBar from '@/components/layout/TopBar';
import Dashboard from '@/components/pages/Dashboard';
import Technicians from '@/components/pages/Technicians';
import Projects from '@/components/pages/Projects';
import Reports from '@/components/pages/Reports';
import Scheduler from '@/components/pages/Scheduler';

const Layout = ({ children, currentPage, onNavigate }: { children?: React.ReactNode, currentPage: string, onNavigate: (p: string) => void }) => {
  return (
    <div className="flex h-screen bg-brand-dark text-white overflow-hidden font-sans relative selection:bg-brand-orange/30">
      {/* Ambient Background Glows */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        {/* Top Right Orange Glow */}
        <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] bg-brand-orange/20 rounded-full blur-[120px] mix-blend-screen opacity-60"></div>
        {/* Bottom Left Red/Orange Glow - Positioned to hug the sidebar */}
        <div className="absolute bottom-[-20%] left-[-10%] w-[900px] h-[900px] bg-brand-red/25 rounded-full blur-[150px] mix-blend-screen opacity-60"></div>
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
  const [currentPage, setCurrentPage] = useState('dashboard');

  const renderPage = () => {
    switch(currentPage) {
      case 'dashboard': return <Dashboard />;
      case 'technicians': return <Technicians />;
      case 'projects': return <Projects />;
      case 'reports': return <Reports />;
      case 'scheduler': return <Scheduler />;
      default: return <Dashboard />;
    }
  };

  return (
    <Layout currentPage={currentPage} onNavigate={setCurrentPage}>
       {renderPage()}
    </Layout>
  );
}

export default App;

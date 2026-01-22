import React, { useCallback } from 'react';
import { LayoutDashboard, Users, Briefcase, /* REPORTS_DISABLED: FileText, */ Calendar, LogOut } from 'lucide-react';
import { usePasswordAuth } from '@/contexts/PasswordAuthContext';
import { useGoogleAuth } from '@/contexts/GoogleAuthContext';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentPage, onNavigate }) => {
  const { logout: passwordLogout } = usePasswordAuth();
  const { logout: googleLogout, isAuthenticated: isGoogleConnected } = useGoogleAuth();

  /**
   * Unified logout handler
   * Disconnects Google Calendar first (if connected), then clears password session.
   * This ensures a complete logout from both auth layers.
   */
  const handleLogout = useCallback(() => {
    // First disconnect Google Calendar if connected
    if (isGoogleConnected) {
      googleLogout();
    }
    // Then clear password session (this will show the login page)
    passwordLogout();
  }, [googleLogout, isGoogleConnected, passwordLogout]);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'scheduler', label: 'Scheduler', icon: Calendar },
    { id: 'projects', label: 'Projects', icon: Briefcase },
    // REPORTS_DISABLED: { id: 'reports', label: 'Reports', icon: FileText },
    { id: 'technicians', label: 'Technicians', icon: Users },
  ];

  return (
    <div className="w-72 dark:bg-black/10 bg-white/60 backdrop-blur-2xl border-r dark:border-white/5 border-slate-200 h-screen flex flex-col justify-between shrink-0 z-20 transition-all duration-500">
      <div>
        {/* Application Branding */}
        <div className="p-6">
          <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r dark:from-white dark:to-zinc-400 from-slate-900 to-slate-600">
            DispatchPro
          </span>
        </div>

        {/* Divider */}
        <div className="h-px dark:bg-white/10 bg-slate-200 mx-4 mb-4" />

        <nav className="px-4 space-y-3">
          {menuItems.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-4 rounded-full transition-all duration-300 group ${
                  isActive
                    ? 'bg-gradient-to-r from-brand-orange to-brand-red text-white shadow-lg shadow-orange-900/40'
                    : 'dark:text-zinc-400 text-slate-600 dark:hover:text-white hover:text-slate-900 dark:hover:bg-white/5 hover:bg-slate-100'
                }`}
              >
                <item.icon size={20} className={isActive ? 'text-white' : 'dark:text-zinc-500 text-slate-500 dark:group-hover:text-white group-hover:text-slate-900 transition-colors'} />
                <span className="font-medium text-sm">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Section */}
      <div className="p-4 mb-4">
        {/* Divider */}
        <div className="h-px dark:bg-white/10 bg-slate-200 mx-0 mb-4" />

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 dark:text-zinc-400 text-slate-600 hover:text-red-500 rounded-full dark:hover:bg-white/5 hover:bg-slate-100 transition-colors"
        >
          <LogOut size={20} />
          <span className="font-medium text-sm">Log Out</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;

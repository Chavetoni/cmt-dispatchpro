import React from 'react';
import { LayoutDashboard, Users, Briefcase, FileText, Calendar, Settings, HelpCircle, LogOut } from 'lucide-react';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentPage, onNavigate }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'scheduler', label: 'Scheduler', icon: Calendar },
    { id: 'projects', label: 'Projects', icon: Briefcase },
    { id: 'reports', label: 'Reports', icon: FileText },
    { id: 'technicians', label: 'Technicians', icon: Users },
  ];

  return (
    <div className="w-72 bg-black/10 backdrop-blur-2xl border-r border-white/5 h-screen flex flex-col justify-between shrink-0 z-20 transition-all duration-500">
      <div>
        {/* Header / User Profile Snippet */}
        <div className="p-6 mb-2">
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/5 border border-white/5 hover:border-white/10 transition-colors cursor-pointer group">
            <img
              src="https://picsum.photos/seed/alex/200"
              alt="User"
              className="w-10 h-10 rounded-full border border-brand-orange group-hover:shadow-[0_0_15px_rgba(255,97,41,0.3)] transition-all"
            />
            <div>
              <h3 className="text-white font-medium text-sm">Alex Johnson</h3>
              <p className="text-zinc-400 text-xs">Dispatcher</p>
            </div>
          </div>
        </div>

        <nav className="px-4 space-y-2">
          {menuItems.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-full transition-all duration-300 group ${
                  isActive
                    ? 'bg-gradient-to-r from-brand-orange to-brand-red text-white shadow-lg shadow-orange-900/40'
                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <item.icon size={20} className={isActive ? 'text-white' : 'text-zinc-500 group-hover:text-white transition-colors'} />
                <span className="font-medium text-sm">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 mb-4">
        <button className="w-full flex items-center gap-3 px-4 py-3 text-zinc-400 hover:text-white rounded-full hover:bg-white/5 transition-colors">
          <Settings size={20} />
          <span className="font-medium text-sm">Settings</span>
        </button>
        <button className="w-full flex items-center gap-3 px-4 py-3 text-zinc-400 hover:text-white rounded-full hover:bg-white/5 transition-colors">
          <HelpCircle size={20} />
          <span className="font-medium text-sm">Help</span>
        </button>
         <button className="w-full flex items-center gap-3 px-4 py-3 text-zinc-400 hover:text-red-400 rounded-full hover:bg-white/5 transition-colors mt-1">
          <LogOut size={20} />
          <span className="font-medium text-sm">Log Out</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;

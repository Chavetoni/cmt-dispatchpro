import React from 'react';
import { Search, Bell, Sun } from 'lucide-react';
import { GoogleLoginButton } from '@/components/google-auth';

const TopBar = () => {
  return (
    <div className="h-20 border-b border-white/10 bg-black/20 backdrop-blur-md flex items-center justify-between px-8 sticky top-0 z-10">
      <div className="flex items-center gap-3 text-white font-bold text-xl tracking-tight">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-orange to-brand-red flex items-center justify-center shadow-lg shadow-brand-orange/20">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="M18.7 8l-5.1 5.2-2.8-2.7L7 14.3"/></svg>
        </div>
        <span className="bg-clip-text text-transparent bg-gradient-to-r from-white to-zinc-400">DispatchPro</span>
      </div>

      <div className="flex-1 max-w-xl mx-12">
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-brand-orange transition-colors" size={18} />
          <input
            type="text"
            placeholder="Search projects, reports, technicians..."
            className="w-full bg-white/5 border border-white/10 text-zinc-200 rounded-full pl-12 pr-4 py-3 text-sm focus:outline-none focus:border-brand-orange/50 focus:bg-white/10 transition-all placeholder:text-zinc-600"
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Google Calendar Connection */}
        <GoogleLoginButton compact />

        {/* Divider */}
        <div className="h-6 w-px bg-white/10" />

        <button className="p-2.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-full transition-colors relative border border-transparent hover:border-white/10">
          <Bell size={20} />
          <span className="absolute top-2 right-2.5 w-2 h-2 bg-brand-orange rounded-full shadow-[0_0_8px_rgba(255,97,41,0.8)]"></span>
        </button>
        <button className="p-2.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-full transition-colors border border-transparent hover:border-white/10">
          <Sun size={20} />
        </button>
      </div>
    </div>
  );
};

export default TopBar;

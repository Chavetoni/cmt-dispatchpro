import React, { useEffect, useState } from 'react';
import { Search, Sun, Moon } from 'lucide-react';
import { GoogleLoginButton } from '@/components/google-auth';
import { useCommandPalette } from '@/contexts/CommandPaletteContext';
import { useTheme } from '@/contexts/ThemeContext';

const TopBar = () => {
  const { openPalette } = useCommandPalette();
  const { theme, toggleTheme } = useTheme();
  const [isMac, setIsMac] = useState(false);

  // Detect Mac vs Windows for keyboard hint
  useEffect(() => {
    setIsMac(navigator.platform.toUpperCase().indexOf('MAC') >= 0);
  }, []);

  return (
    <div className="h-20 border-b dark:border-white/10 border-slate-200 dark:bg-black/20 bg-white/60 backdrop-blur-md flex items-center justify-between px-8 sticky top-0 z-10">
      {/* Search Bar */}
      <div className="flex-1 max-w-xl">
        <button
          onClick={openPalette}
          className="relative group w-full text-left"
        >
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 dark:text-zinc-500 text-slate-400 group-hover:text-brand-orange transition-colors" size={18} />
          <div className="w-full dark:bg-white/5 bg-slate-100 border dark:border-white/10 border-slate-200 dark:text-zinc-600 text-slate-500 rounded-full pl-12 pr-20 py-3 text-sm hover:border-brand-orange/30 dark:hover:bg-white/10 hover:bg-slate-50 transition-all cursor-pointer">
            Search projects, technicians...
          </div>
          <kbd className="absolute right-4 top-1/2 -translate-y-1/2 px-2 py-1 rounded-md dark:bg-white/10 bg-slate-200 dark:text-zinc-500 text-slate-500 text-[10px] font-mono border dark:border-white/10 border-slate-300 group-hover:border-brand-orange/30 dark:group-hover:text-zinc-400 group-hover:text-slate-600 transition-colors">
            {isMac ? '⌘K' : 'Ctrl+K'}
          </kbd>
        </button>
      </div>

      {/* Right side controls */}
      <div className="flex items-center gap-3">
        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2.5 rounded-full dark:bg-white/5 bg-slate-100 dark:hover:bg-white/10 hover:bg-slate-200 border dark:border-white/10 border-slate-200 dark:text-zinc-400 text-slate-600 hover:text-brand-orange transition-all"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Google Calendar Connection */}
        <GoogleLoginButton compact />
      </div>
    </div>
  );
};

export default TopBar;

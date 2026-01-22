/**
 * Command Palette Context
 *
 * Provides global command palette state and navigation functionality.
 * Handles keyboard shortcut (Cmd+K / Ctrl+K) for opening the palette.
 *
 * Usage:
 * 1. Wrap your app with <CommandPaletteProvider onNavigate={...}>
 * 2. Use the useCommandPalette() hook to access state and methods
 */

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from 'react';

interface CommandPaletteContextValue {
  /** Whether the palette is currently open */
  isOpen: boolean;
  /** Open the command palette */
  openPalette: () => void;
  /** Close the command palette */
  closePalette: () => void;
  /** Navigate to a page and close the palette */
  navigate: (page: string) => void;
}

interface CommandPaletteProviderProps {
  children: ReactNode;
  /** Navigation function from App.tsx (setCurrentPage) */
  onNavigate: (page: string) => void;
}

const CommandPaletteContext = createContext<CommandPaletteContextValue | null>(null);

export function CommandPaletteProvider({ children, onNavigate }: CommandPaletteProviderProps) {
  const [isOpen, setIsOpen] = useState(false);

  const openPalette = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closePalette = useCallback(() => {
    setIsOpen(false);
  }, []);

  const navigate = useCallback((page: string) => {
    onNavigate(page);
    setIsOpen(false);
  }, [onNavigate]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd+K (Mac) / Ctrl+K (Windows) toggles palette
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const value: CommandPaletteContextValue = {
    isOpen,
    openPalette,
    closePalette,
    navigate,
  };

  return (
    <CommandPaletteContext.Provider value={value}>
      {children}
    </CommandPaletteContext.Provider>
  );
}

/**
 * Hook to access command palette state and methods
 *
 * Must be used within a CommandPaletteProvider.
 *
 * @example
 * ```tsx
 * function TopBar() {
 *   const { openPalette } = useCommandPalette();
 *   return <input onClick={openPalette} placeholder="Search..." />;
 * }
 * ```
 */
export function useCommandPalette(): CommandPaletteContextValue {
  const context = useContext(CommandPaletteContext);
  if (!context) {
    throw new Error('useCommandPalette must be used within a CommandPaletteProvider');
  }
  return context;
}

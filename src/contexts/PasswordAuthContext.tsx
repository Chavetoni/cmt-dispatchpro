/**
 * Password Authentication Context
 *
 * Provides simple password-based authentication gate for the application.
 * Uses a single shared password stored in environment variables.
 * Session persists in sessionStorage (clears when browser closes).
 *
 * Usage:
 * 1. Wrap your app with <PasswordAuthProvider>
 * 2. Use the usePasswordAuth() hook to access auth state and methods
 *
 * Example:
 * ```typescript
 * const { isAuthenticated, login, logout } = usePasswordAuth();
 * ```
 */

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from 'react';

const SESSION_KEY = 'dispatchpro_session';
const CORRECT_PASSWORD = import.meta.env.VITE_APP_PASSWORD;

/**
 * Context value exposed to consumers
 */
interface PasswordAuthContextValue {
  /** Whether the user is authenticated */
  isAuthenticated: boolean;
  /** Attempt to login with password. Returns true if successful */
  login: (password: string) => boolean;
  /** Log out and clear session (also disconnects Google Calendar) */
  logout: () => void;
}

const PasswordAuthContext = createContext<PasswordAuthContextValue | null>(null);

/**
 * Check if there's an existing valid session
 */
function hasValidSession(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) === 'authenticated';
  } catch {
    return false;
  }
}

/**
 * Password Auth Provider Component
 *
 * Wrap your app with this provider to enable password protection.
 * Must be placed OUTSIDE of GoogleAuthProvider so logout can cascade.
 *
 * @example
 * ```tsx
 * <PasswordAuthProvider>
 *   <GoogleAuthProvider>
 *     <App />
 *   </GoogleAuthProvider>
 * </PasswordAuthProvider>
 * ```
 */
export function PasswordAuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(hasValidSession);

  // Show a helpful message if password is not configured
  if (!CORRECT_PASSWORD) {
    console.warn(
      '[PasswordAuthProvider] VITE_APP_PASSWORD is not configured. ' +
        'Set this environment variable in .env.local to enable the login gate.'
    );
  }

  const login = useCallback((password: string): boolean => {
    // If no password is configured, allow access (dev convenience)
    if (!CORRECT_PASSWORD) {
      console.warn('[PasswordAuthProvider] No password configured, allowing access');
      sessionStorage.setItem(SESSION_KEY, 'authenticated');
      setIsAuthenticated(true);
      return true;
    }

    if (password === CORRECT_PASSWORD) {
      sessionStorage.setItem(SESSION_KEY, 'authenticated');
      setIsAuthenticated(true);
      return true;
    }
    return false;
  }, []);

  const logout = useCallback(() => {
    // Clear password session
    sessionStorage.removeItem(SESSION_KEY);
    setIsAuthenticated(false);
  }, []);

  const value: PasswordAuthContextValue = {
    isAuthenticated,
    login,
    logout,
  };

  return (
    <PasswordAuthContext.Provider value={value}>
      {children}
    </PasswordAuthContext.Provider>
  );
}

/**
 * Hook to access password authentication state and methods
 *
 * Must be used within a PasswordAuthProvider.
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { isAuthenticated, login, logout } = usePasswordAuth();
 *
 *   if (!isAuthenticated) {
 *     return <LoginPage />;
 *   }
 *
 *   return <Dashboard />;
 * }
 * ```
 */
export function usePasswordAuth(): PasswordAuthContextValue {
  const context = useContext(PasswordAuthContext);
  if (!context) {
    throw new Error('usePasswordAuth must be used within a PasswordAuthProvider');
  }
  return context;
}

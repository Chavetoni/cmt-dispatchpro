/**
 * Google Authentication Context
 *
 * Provides OAuth authentication state and methods for connecting to Google Calendar.
 * Uses the @react-oauth/google library for OAuth flow.
 *
 * Usage:
 * 1. Wrap your app with <GoogleAuthProvider>
 * 2. Use the useGoogleAuth() hook to access auth state and methods
 *
 * Example:
 * ```typescript
 * const { isAuthenticated, login, logout, accessToken } = useGoogleAuth();
 * ```
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import { GoogleOAuthProvider, useGoogleLogin, googleLogout } from '@react-oauth/google';

/**
 * Auth state stored in localStorage
 */
interface GoogleAuthState {
  accessToken: string | null;
  isAuthenticated: boolean;
  userEmail: string | null;
  expiresAt: number | null;
}

/**
 * Context value exposed to consumers
 */
interface GoogleAuthContextValue extends GoogleAuthState {
  /** Trigger Google OAuth login flow */
  login: () => void;
  /** Log out and clear stored credentials */
  logout: () => void;
  /** True while OAuth flow is in progress */
  isLoading: boolean;
  /** Error message if login failed */
  error: string | null;
  /** Clear the current error */
  clearError: () => void;
}

const GoogleAuthContext = createContext<GoogleAuthContextValue | null>(null);

const STORAGE_KEY = 'dispatchpro_google_auth';
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

/**
 * Load auth state from localStorage
 */
function loadStoredAuth(): GoogleAuthState {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as GoogleAuthState;
      // Check if token is still valid (with 5 minute buffer)
      if (parsed.expiresAt && parsed.expiresAt > Date.now() + 5 * 60 * 1000) {
        return parsed;
      }
    }
  } catch { /* Parse errors indicate invalid stored data */ }

  return {
    accessToken: null,
    isAuthenticated: false,
    userEmail: null,
    expiresAt: null,
  };
}

/**
 * Save auth state to localStorage
 */
function saveStoredAuth(state: GoogleAuthState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch { /* Storage quota exceeded or unavailable */ }
}

/**
 * Clear auth state from localStorage
 */
function clearStoredAuth(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch { /* Storage unavailable */ }
}

/**
 * Inner provider component that uses the Google login hook
 */
function GoogleAuthProviderInner({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GoogleAuthState>(loadStoredAuth);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkExpiry = () => {
      if (state.expiresAt && state.expiresAt < Date.now()) {
        handleLogout();
      }
    };

    checkExpiry();
    const interval = setInterval(checkExpiry, 60 * 1000);
    return () => clearInterval(interval);
  }, [state.expiresAt]);

  // Handle successful login
  const handleLoginSuccess = useCallback(
    async (tokenResponse: { access_token: string; expires_in: number }) => {
      // Fetch user info to get email
      let userEmail: string | null = null;
      try {
        const userInfoResponse = await fetch(
          'https://www.googleapis.com/oauth2/v2/userinfo',
          {
            headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
          }
        );
        if (userInfoResponse.ok) {
          const userInfo = await userInfoResponse.json();
          userEmail = userInfo.email || null;
        }
      } catch {
        // Silently fail - email is nice to have but not critical
        console.warn('Failed to fetch user email from Google');
      }

      const newState: GoogleAuthState = {
        accessToken: tokenResponse.access_token,
        isAuthenticated: true,
        userEmail,
        expiresAt: Date.now() + tokenResponse.expires_in * 1000,
      };

      setState(newState);
      saveStoredAuth(newState);
      setIsLoading(false);
      setError(null);
    },
    []
  );

  // Handle logout
  const handleLogout = useCallback(() => {
    googleLogout();
    const emptyState: GoogleAuthState = {
      accessToken: null,
      isAuthenticated: false,
      userEmail: null,
      expiresAt: null,
    };
    setState(emptyState);
    clearStoredAuth();
  }, []);

  // Configure Google login
  const googleLogin = useGoogleLogin({
    onSuccess: handleLoginSuccess,
    onError: (errorResponse) => {
      const message =
        errorResponse.error_description ||
        errorResponse.error ||
        'Login failed. Please try again.';
      setError(message);
      setIsLoading(false);
    },
    scope:
      'https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/calendar.events',
  });

  const login = useCallback(() => {
    setIsLoading(true);
    setError(null);
    googleLogin();
  }, [googleLogin]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const value: GoogleAuthContextValue = {
    ...state,
    login,
    logout: handleLogout,
    isLoading,
    error,
    clearError,
  };

  return (
    <GoogleAuthContext.Provider value={value}>
      {children}
    </GoogleAuthContext.Provider>
  );
}

/**
 * Google Auth Provider Component
 *
 * Wrap your app with this provider to enable Google Calendar authentication.
 *
 * @example
 * ```tsx
 * <GoogleAuthProvider>
 *   <App />
 * </GoogleAuthProvider>
 * ```
 */
export function GoogleAuthProvider({ children }: { children: ReactNode }) {
  // Show a helpful message if client ID is not configured
  if (!CLIENT_ID || CLIENT_ID === 'your-client-id.apps.googleusercontent.com') {
    console.warn(
      '[GoogleAuthProvider] VITE_GOOGLE_CLIENT_ID is not configured. ' +
        'Google Calendar integration will not work until you set up OAuth credentials. ' +
        'See: https://console.cloud.google.com/apis/credentials'
    );
  }

  return (
    <GoogleOAuthProvider clientId={CLIENT_ID || 'not-configured'}>
      <GoogleAuthProviderInner>{children}</GoogleAuthProviderInner>
    </GoogleOAuthProvider>
  );
}

/**
 * Hook to access Google authentication state and methods
 *
 * Must be used within a GoogleAuthProvider.
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { isAuthenticated, login, logout, accessToken } = useGoogleAuth();
 *
 *   if (!isAuthenticated) {
 *     return <button onClick={login}>Connect Google Calendar</button>;
 *   }
 *
 *   return <button onClick={logout}>Disconnect</button>;
 * }
 * ```
 */
export function useGoogleAuth(): GoogleAuthContextValue {
  const context = useContext(GoogleAuthContext);
  if (!context) {
    throw new Error('useGoogleAuth must be used within a GoogleAuthProvider');
  }
  return context;
}

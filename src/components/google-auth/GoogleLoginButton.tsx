/**
 * Google Calendar Login Button Component
 *
 * Displays a button to connect/disconnect Google Calendar.
 * Shows connection status when authenticated.
 */

import React from 'react';
import { LogOut, Loader2 } from 'lucide-react';
import { useGoogleAuth } from '@/contexts/GoogleAuthContext';

/**
 * Truncates an email address for compact display
 * e.g., "verylongemail@company.com" → "verylong...@company.com"
 */
function truncateEmail(email: string, maxLength: number = 20): string {
  if (email.length <= maxLength) return email;

  const [localPart, domain] = email.split('@');
  if (!domain) return email.slice(0, maxLength - 3) + '...';

  const availableForLocal = maxLength - domain.length - 4; // 4 = '@' + '...'
  if (availableForLocal < 3) {
    // Domain is too long, just truncate the whole thing
    return email.slice(0, maxLength - 3) + '...';
  }

  return `${localPart.slice(0, availableForLocal)}...@${domain}`;
}

const GoogleLogo = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" className="shrink-0">
    <path
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      fill="#4285F4"
    />
    <path
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      fill="#34A853"
    />
    <path
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      fill="#FBBC05"
    />
    <path
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      fill="#EA4335"
    />
  </svg>
);

interface GoogleLoginButtonProps {
  /** Optional additional className */
  className?: string;
  /** Show compact version (icon only when connected) */
  compact?: boolean;
}

/**
 * Button component for Google Calendar authentication
 *
 * Shows different states:
 * - Disconnected: "Connect Calendar" button with Google logo
 * - Loading: "Connecting..." with spinner
 * - Connected: Green badge with disconnect button
 * - Error: Shows error message below button
 */
export function GoogleLoginButton({
  className = '',
  compact = false,
}: GoogleLoginButtonProps) {
  const { isAuthenticated, login, logout, isLoading, error, clearError, userEmail } =
    useGoogleAuth();

  if (isLoading) {
    return (
      <button
        disabled
        className={`flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-zinc-400 cursor-not-allowed ${className}`}
      >
        <Loader2 size={16} className="animate-spin" />
        <span className="text-sm">Connecting...</span>
      </button>
    );
  }

  if (isAuthenticated) {
    const displayEmail = userEmail || 'Connected';

    if (compact) {
      return (
        <div className={`flex items-center gap-2 ${className}`}>
          <span
            className="text-sm text-zinc-300 max-w-[180px] truncate"
            title={userEmail || undefined}
          >
            {truncateEmail(displayEmail, 24)}
          </span>
          <button
            onClick={logout}
            className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
            title="Disconnect Google Calendar"
          >
            <LogOut size={14} />
          </button>
        </div>
      );
    }

    return (
      <div className={`flex items-center gap-3 ${className}`}>
        <span
          className="text-sm text-zinc-300"
          title={userEmail || undefined}
        >
          {displayEmail}
        </span>
        <button
          onClick={logout}
          className="flex items-center gap-2 px-3 py-2 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
          title="Disconnect Google Calendar"
        >
          <LogOut size={16} />
        </button>
      </div>
    );
  }

  // Disconnected state
  return (
    <div className={`flex flex-col items-end gap-1 ${className}`}>
      <button
        onClick={() => {
          clearError();
          login();
        }}
        className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white hover:bg-white/10 hover:border-white/20 transition-colors"
      >
        <GoogleLogo />
        <span className="text-sm font-medium">Connect Calendar</span>
      </button>
      {error && (
        <span className="text-xs text-red-400 max-w-[200px] text-right">
          {error}
        </span>
      )}
    </div>
  );
}

export default GoogleLoginButton;

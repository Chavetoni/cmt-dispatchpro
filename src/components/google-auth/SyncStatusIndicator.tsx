/**
 * Sync Status Indicator Component
 *
 * Displays the current sync status with Google Calendar,
 * including last sync time, event count, and manual sync button.
 */

import React from 'react';
import { RefreshCw, AlertCircle, Cloud, CloudOff } from 'lucide-react';

interface SyncStatusIndicatorProps {
  /** When the last successful sync occurred */
  lastSyncTime: Date | null;
  /** Whether a sync is currently in progress */
  isSyncing: boolean;
  /** Error message if sync failed */
  error: string | null;
  /** Number of events synced */
  eventCount: number;
  /** Callback to trigger manual sync */
  onForceSync: () => void;
  /** Whether the user is authenticated with Google */
  isAuthenticated: boolean;
}

/**
 * Format the last sync time into a human-readable string
 */
function formatLastSync(date: Date | null): string {
  if (!date) return 'Never synced';

  const now = new Date();
  const diffSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffSeconds < 10) return 'Just now';
  if (diffSeconds < 60) return `${diffSeconds}s ago`;
  if (diffSeconds < 120) return '1 min ago';
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)} mins ago`;
  if (diffSeconds < 7200) return '1 hour ago';
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)} hours ago`;

  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Sync status indicator showing connection status, last sync time,
 * and providing a manual sync button.
 */
export function SyncStatusIndicator({
  lastSyncTime,
  isSyncing,
  error,
  eventCount,
  onForceSync,
  isAuthenticated,
}: SyncStatusIndicatorProps) {
  // Not authenticated - show disconnected state
  if (!isAuthenticated) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium dark:bg-zinc-800/50 bg-slate-100 dark:text-zinc-500 text-slate-500 border dark:border-white/5 border-slate-200">
        <CloudOff size={12} />
        <span>Calendar not connected</span>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20">
          <AlertCircle size={12} />
          <span>Sync failed</span>
        </div>
        <button
          onClick={onForceSync}
          disabled={isSyncing}
          className="p-2 dark:text-zinc-400 text-slate-500 dark:hover:text-white hover:text-slate-900 dark:hover:bg-white/5 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
          title="Retry sync"
        >
          <RefreshCw size={16} className={isSyncing ? 'animate-spin' : ''} />
        </button>
      </div>
    );
  }

  // Syncing state
  if (isSyncing) {
    return (
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
          <RefreshCw size={12} className="animate-spin" />
          <span>Syncing...</span>
        </div>
      </div>
    );
  }

  // Normal state - show status and sync button
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium dark:bg-white/5 bg-slate-100 dark:text-zinc-400 text-slate-600 border dark:border-white/10 border-slate-200">
        <Cloud size={12} className="text-green-500" />
        <span>{eventCount} events</span>
        <span className="dark:text-zinc-600 text-slate-400">|</span>
        <span className="dark:text-zinc-500 text-slate-500">{formatLastSync(lastSyncTime)}</span>
      </div>

      <button
        onClick={onForceSync}
        disabled={isSyncing}
        className="p-2 dark:text-zinc-400 text-slate-500 dark:hover:text-white hover:text-slate-900 dark:hover:bg-white/5 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
        title="Sync now"
      >
        <RefreshCw size={16} />
      </button>
    </div>
  );
}

export default SyncStatusIndicator;

import React from 'react';

export type StatusVariant =
  // Technician statuses
  | 'Assigned'
  | 'Available'
  // Report statuses
  | 'Approved'
  | 'Pending'
  | 'Rejected'
  // Priority statuses
  | 'High'
  | 'Medium'
  | 'Low';

interface StatusBadgeProps {
  status: StatusVariant;
  size?: 'sm' | 'md';
  showDot?: boolean;
}

const statusStyles: Record<StatusVariant, { bg: string; text: string; border: string; dot: string }> = {
  // Technician statuses
  Assigned: {
    bg: 'bg-brand-orange/20',
    text: 'text-brand-orange',
    border: 'border-brand-orange/30',
    dot: 'bg-brand-orange',
  },
  Available: {
    bg: 'bg-green-500/20',
    text: 'text-green-400',
    border: 'border-green-500/30',
    dot: 'bg-green-500',
  },
  // Report statuses
  Approved: {
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-400',
    border: 'border-emerald-500/20',
    dot: 'bg-emerald-400',
  },
  Pending: {
    bg: 'bg-amber-500/10',
    text: 'text-amber-400',
    border: 'border-amber-500/20',
    dot: 'bg-amber-400',
  },
  Rejected: {
    bg: 'bg-rose-500/10',
    text: 'text-rose-400',
    border: 'border-rose-500/20',
    dot: 'bg-rose-400',
  },
  // Priority statuses
  High: {
    bg: 'bg-brand-orange',
    text: 'text-white',
    border: 'border-transparent',
    dot: 'bg-white',
  },
  Medium: {
    bg: 'bg-yellow-500/20',
    text: 'text-yellow-400',
    border: 'border-yellow-500/20',
    dot: 'bg-yellow-400',
  },
  Low: {
    bg: 'dark:bg-white/10 bg-slate-200',
    text: 'dark:text-zinc-400 text-slate-600',
    border: 'border-transparent',
    dot: 'bg-zinc-400',
  },
};

const sizeClasses = {
  sm: 'px-2 py-0.5 text-[10px]',
  md: 'px-2.5 py-1 text-xs',
};

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md', showDot = false }) => {
  const style = statusStyles[status] || statusStyles.Available;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-bold border ${sizeClasses[size]} ${style.bg} ${style.text} ${style.border}`}
    >
      {showDot && (
        <span className={`w-1.5 h-1.5 rounded-full ${style.dot} shadow-[0_0_6px_currentColor]`} />
      )}
      {status}
    </span>
  );
};

export default StatusBadge;

import React from 'react';
import { Trash2, AlertTriangle } from 'lucide-react';
import LoadingSpinner from './LoadingSpinner';

interface ConfirmationDialogProps {
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading?: boolean;
  loadingLabel?: string;
  variant?: 'danger' | 'warning';
  /** If true, renders as an overlay (for use inside modals). Otherwise renders inline. */
  asOverlay?: boolean;
}

const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  isLoading = false,
  loadingLabel = 'Deleting...',
  variant = 'danger',
  asOverlay = false,
}) => {
  const Icon = variant === 'danger' ? Trash2 : AlertTriangle;
  const iconBg = variant === 'danger' ? 'bg-red-500/20 border-red-500/30' : 'bg-amber-500/20 border-amber-500/30';
  const iconColor = variant === 'danger' ? 'text-red-400' : 'text-amber-400';
  const buttonBg = variant === 'danger' ? 'bg-red-600 hover:bg-red-700' : 'bg-amber-600 hover:bg-amber-700';

  const content = (
    <div className={asOverlay ? 'text-center max-w-sm' : 'py-4'}>
      <div className={asOverlay ? '' : 'text-center mb-6'}>
        <div className={`w-16 h-16 mx-auto mb-4 rounded-full border ${iconBg} flex items-center justify-center`}>
          <Icon size={32} className={iconColor} />
        </div>
        <h3 className={`${asOverlay ? 'text-xl' : 'text-lg'} font-bold dark:text-white text-slate-900 mb-2`}>{title}</h3>
        <p className={`dark:text-zinc-400 text-slate-500 text-sm ${asOverlay ? 'mb-6' : ''}`}>{message}</p>
      </div>
      <div className={`flex gap-3 ${asOverlay ? 'justify-center' : ''}`}>
        <button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          className={`${asOverlay ? 'px-5 py-2.5' : 'flex-1 py-3'} rounded-xl font-${asOverlay ? 'medium' : 'bold'} dark:text-zinc-400 text-slate-500 dark:hover:text-white hover:text-slate-900 dark:hover:bg-white/5 hover:bg-slate-100 transition-colors disabled:opacity-50`}
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={isLoading}
          className={`${asOverlay ? 'px-5 py-2.5' : 'flex-1 py-3'} rounded-xl font-bold text-white ${buttonBg} transition-colors disabled:opacity-50 flex items-center justify-center gap-2`}
        >
          {isLoading ? (
            <>
              <LoadingSpinner />
              {loadingLabel}
            </>
          ) : (
            <>
              <Icon size={16} />
              {confirmLabel}
            </>
          )}
        </button>
      </div>
    </div>
  );

  if (asOverlay) {
    return (
      <div className="absolute inset-0 dark:bg-black/90 bg-white/90 backdrop-blur-sm z-10 flex items-center justify-center p-8">
        {content}
      </div>
    );
  }

  return content;
};

export default ConfirmationDialog;

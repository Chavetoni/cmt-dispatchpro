import React from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  closeOnBackdrop?: boolean;
}

const sizeClasses = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
};

const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  closeOnBackdrop = true,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 dark:bg-black/80 bg-black/50 backdrop-blur-sm animate-in fade-in duration-300"
        onClick={closeOnBackdrop ? onClose : undefined}
      />
      <div
        className={`relative w-full ${sizeClasses[size]} dark:bg-[#121212] bg-white border dark:border-white/10 border-slate-200 rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200`}
      >
        <div className="flex justify-between items-center p-6 border-b dark:border-white/10 border-slate-200">
          <h2 className="text-xl font-bold dark:text-white text-slate-900">{title}</h2>
          <button
            onClick={onClose}
            className="p-2 dark:hover:bg-white/10 hover:bg-slate-100 rounded-full transition-colors dark:text-zinc-400 text-slate-500 dark:hover:text-white hover:text-slate-900"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

export default Modal;

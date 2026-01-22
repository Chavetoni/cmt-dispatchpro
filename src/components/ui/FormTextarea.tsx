import React from 'react';

interface FormTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
}

const FormTextarea: React.FC<FormTextareaProps> = ({
  label,
  error,
  className = '',
  rows = 3,
  ...props
}) => {
  const textareaClasses = `w-full dark:bg-white/5 bg-slate-50 border dark:text-white text-slate-900 rounded-xl px-4 py-3 focus:outline-none transition-colors resize-none dark:placeholder:text-zinc-600 placeholder:text-slate-400 ${
    error
      ? 'border-red-500/50 focus:border-red-500'
      : 'dark:border-white/10 border-slate-200 focus:border-brand-orange/50'
  } ${className}`;

  return (
    <div>
      <label className="block text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider mb-2">
        {label}
      </label>
      <textarea className={textareaClasses} rows={rows} {...props} />
      {error && <p className="text-red-500 dark:text-red-400 text-xs mt-1">{error}</p>}
    </div>
  );
};

export default FormTextarea;

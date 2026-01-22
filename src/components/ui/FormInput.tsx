import React from 'react';

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

const FormInput: React.FC<FormInputProps> = ({
  label,
  error,
  className = '',
  ...props
}) => {
  const inputClasses = `w-full dark:bg-white/5 bg-slate-50 border dark:text-white text-slate-900 rounded-xl px-4 py-3 focus:outline-none transition-colors dark:placeholder:text-zinc-600 placeholder:text-slate-400 ${
    error
      ? 'border-red-500/50 focus:border-red-500'
      : 'dark:border-white/10 border-slate-200 focus:border-brand-orange/50'
  } ${className}`;

  return (
    <div>
      <label className="block text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider mb-2">
        {label}
      </label>
      <input className={inputClasses} {...props} />
      {error && <p className="text-red-500 dark:text-red-400 text-xs mt-1">{error}</p>}
    </div>
  );
};

export default FormInput;

import { useState } from 'react';
import type { InputHTMLAttributes } from 'react';

interface PasswordInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  className?: string;
  inputClassName?: string;
}

export function PasswordInput({
  label,
  className = '',
  inputClassName = '',
  ...props
}: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label className="block text-xs font-semibold text-[var(--color-on-surface-variant)] mb-1.5">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <input
          {...props}
          type={showPassword ? 'text' : 'password'}
          className={`w-full pr-10 ${inputClassName}`}
        />
        <button
          type="button"
          onClick={() => setShowPassword(prev => !prev)}
          className="absolute right-3 text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)] transition-colors p-1 flex items-center justify-center focus:outline-none"
          title={showPassword ? 'Hide password' : 'Show password'}
        >
          <span className="material-symbols-outlined text-lg select-none">
            {showPassword ? 'visibility_off' : 'visibility'}
          </span>
        </button>
      </div>
    </div>
  );
}

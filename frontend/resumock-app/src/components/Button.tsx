import type { ButtonHTMLAttributes, AnchorHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';

type BtnVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type BtnSize = 'xs' | 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant;
  size?: BtnSize;
  children: ReactNode;
  icon?: string;
  iconPosition?: 'left' | 'right';
  to?: string;      // renders as <Link> when provided
  href?: string;    // renders as <a> when provided
}

const variantClasses: Record<BtnVariant, string> = {
  primary:   'bg-[var(--color-primary)] text-[var(--color-on-primary)] shadow-[0_4px_20px_rgba(190,244,67,0.2)] hover:bg-[var(--color-primary-hover)] hover:-translate-y-px hover:shadow-[0_6px_24px_rgba(190,244,67,0.3)]',
  secondary: 'bg-[var(--color-secondary)] text-[var(--color-on-secondary)] hover:opacity-90 hover:-translate-y-px',
  outline:   'bg-transparent border-2 border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10',
  ghost:     'bg-[var(--color-surface-high)] text-[var(--color-on-surface)] border border-[var(--color-outline-variant)] hover:bg-[var(--color-surface-highest)] hover:text-white',
  danger:    'bg-[var(--color-error-container)] text-[var(--color-error)] border border-[var(--color-error)]/30 hover:bg-[#b31b25] hover:text-white',
};

const sizeClasses: Record<BtnSize, string> = {
  xs: 'px-3 py-1.5 text-[11px]',
  sm: 'px-4 py-2 text-xs',
  md: 'px-6 py-3 text-xs',
  lg: 'px-8 py-4 text-sm',
};

const baseClasses = 'inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer border-0 transition-all duration-200 select-none';

export function Button({
  variant = 'primary',
  size = 'sm',
  children,
  icon,
  iconPosition = 'right',
  to,
  href,
  className = '',
  ...rest
}: ButtonProps) {
  const classes = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;
  const content = (
    <>
      {icon && iconPosition === 'left' && <span className="material-symbols-outlined text-sm">{icon}</span>}
      {children}
      {icon && iconPosition === 'right' && <span className="material-symbols-outlined text-sm">{icon}</span>}
    </>
  );

  if (to) return <Link to={to} className={classes}>{content}</Link>;
  if (href) return <a href={href} className={classes}>{content}</a>;
  return <button className={classes} {...rest}>{content}</button>;
}

// Shorthand link-button (anchor with button look)
interface LinkButtonProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: BtnVariant;
  size?: BtnSize;
  to?: string;
}
export function LinkButton({ variant = 'primary', size = 'sm', to, children, className = '', ...rest }: LinkButtonProps) {
  const classes = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;
  if (to) return <Link to={to} className={classes}>{children}</Link>;
  return <a className={classes} {...rest}>{children}</a>;
}

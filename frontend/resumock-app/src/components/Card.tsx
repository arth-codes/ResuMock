import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
}

export function Card({ children, className = '', hover = false, onClick }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={`
        bg-[var(--color-surface-container-high)]
        border border-[var(--color-outline-variant)]
        rounded-2xl p-5 transition-all duration-200
        ${hover ? 'cursor-pointer hover:border-[var(--color-primary)]/40 hover:-translate-y-0.5' : ''}
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
    >
      {children}
    </div>
  );
}

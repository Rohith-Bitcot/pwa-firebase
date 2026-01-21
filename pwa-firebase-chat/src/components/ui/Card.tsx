import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  selected?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  onClick,
  selected = false,
}) => {
  return (
    <div
      onClick={onClick}
      className={`
        relative overflow-hidden
        backdrop-blur-md bg-white/80 dark:bg-black/40
        rounded-2xl p-6 
        border transition-all duration-300
        ${onClick ? 'cursor-pointer hover:shadow-lg hover:-translate-y-1' : 'shadow-sm'}
        ${selected
          ? 'border-[var(--primary-color)] ring-2 ring-[var(--primary-color)]/20 shadow-[0_0_20px_rgba(32,48,220,0.15)]'
          : 'border-[var(--border-color)] hover:border-[var(--primary-color)]/50'
        }
        ${className}
      `}
    >
      {children}
    </div>
  );
};

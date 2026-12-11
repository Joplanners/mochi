import React from 'react';

interface KawaiiCardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'sm' | 'md' | 'lg';
}

const PADDING_MAP = {
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export const KawaiiCard: React.FC<KawaiiCardProps> = ({
  children,
  className = '',
  padding = 'md',
}) => {
  return (
    <div
      className={`bg-[#FFFDF9] dark:bg-[#1E1B2E] border-4 border-[#5C3A21] dark:border-amber-400 text-[#4A2E1B] dark:text-amber-50 rounded-3xl shadow-[6px_6px_0px_#5C3A21] dark:shadow-[6px_6px_0px_#7C3AED] transition-colors ${PADDING_MAP[padding]} ${className}`}
    >
      {children}
    </div>
  );
};

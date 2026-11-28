import React from 'react';

interface BadgeProps {
  variant?: 'High' | 'Medium' | 'Low' | 'Strong' | 'completed' | 'in_progress' | 'pending' | 'locked' | 'Easy' | 'Hard';
  children: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({ variant = 'Medium', children }) => {
  const getStyles = () => {
    switch (variant) {
      case 'High':
      case 'Hard':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      case 'Medium':
      case 'in_progress':
        return 'bg-amber-500/10 text-amber-300 border-amber-500/20';
      case 'Strong':
      case 'completed':
      case 'Easy':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'Low':
      case 'pending':
        return 'bg-sky-500/10 text-sky-400 border-sky-500/20';
      case 'locked':
        return 'bg-slate-800 text-slate-500 border-slate-700/50';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-md border ${getStyles()} inline-flex items-center gap-1`}>
      {children}
    </span>
  );
};

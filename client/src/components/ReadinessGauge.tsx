import React from 'react';
import { Trophy, TrendingUp } from 'lucide-react';

interface ReadinessGaugeProps {
  score: number;
}

export const ReadinessGauge: React.FC<ReadinessGaugeProps> = ({ score }) => {
  // Determine color theme based on readiness score
  const getColor = (s: number) => {
    if (s >= 75) return { stroke: '#38bdf8', text: 'text-sky-400', badge: 'bg-sky-500/10 text-sky-300 border-sky-500/20', label: 'Career Ready' };
    if (s >= 50) return { stroke: '#0c8de9', text: 'text-brand-400', badge: 'bg-brand-500/10 text-brand-300 border-brand-500/20', label: 'On Track' };
    return { stroke: '#f59e0b', text: 'text-amber-400', badge: 'bg-amber-500/10 text-amber-300 border-amber-500/20', label: 'Needs Focus' };
  };

  const theme = getColor(score);
  const strokeDashoffset = 283 - (283 * score) / 100;

  return (
    <div className="flex flex-col items-center justify-center relative p-4">
      <div className="relative w-44 h-44 flex items-center justify-center">
        {/* SVG Circular Progress */}
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="45"
            className="stroke-slate-800"
            strokeWidth="8"
            fill="transparent"
          />
          <circle
            cx="50"
            cy="50"
            r="45"
            stroke={theme.stroke}
            strokeWidth="8"
            strokeDasharray="283"
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            className="transition-all duration-1000 ease-out"
          />
        </svg>

        {/* Center Score */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className={`text-4xl font-extrabold tracking-tight ${theme.text}`}>
            {score}
          </span>
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mt-0.5">
            / 100
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${theme.badge} flex items-center gap-1.5`}>
          <Trophy className="w-3.5 h-3.5" />
          {theme.label}
        </span>
      </div>
    </div>
  );
};

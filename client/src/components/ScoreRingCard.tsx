import React from 'react';
import { Link } from 'react-router-dom';
import { Info, ArrowRight } from 'lucide-react';

interface ScoreRingCardProps {
  title: string;
  score: number;
  maxScore?: number;
  isPercentage?: boolean;
  statusText: string;
  subtext: string;
  linkText: string;
  linkTo: string;
  colorTheme: 'emerald' | 'sky' | 'purple' | 'amber';
}

export const ScoreRingCard: React.FC<ScoreRingCardProps> = ({
  title,
  score,
  maxScore = 100,
  isPercentage = false,
  statusText,
  subtext,
  linkText,
  linkTo,
  colorTheme,
}) => {
  const percentage = Math.min(100, Math.max(0, (score / maxScore) * 100));
  const radius = 38;
  const strokeWidth = 7;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  const themeMap = {
    emerald: {
      stroke: '#10b981',
      strokeBg: '#064e3b',
      statusColor: 'text-emerald-400',
      linkColor: 'text-emerald-400 hover:text-emerald-300',
    },
    sky: {
      stroke: '#0284c7',
      strokeBg: '#0c4a6e',
      statusColor: 'text-sky-400',
      linkColor: 'text-sky-400 hover:text-sky-300',
    },
    purple: {
      stroke: '#a855f7',
      strokeBg: '#581c87',
      statusColor: 'text-purple-400',
      linkColor: 'text-purple-400 hover:text-purple-300',
    },
    amber: {
      stroke: '#f59e0b',
      strokeBg: '#78350f',
      statusColor: 'text-amber-400',
      linkColor: 'text-amber-400 hover:text-amber-300',
    },
  };

  const theme = themeMap[colorTheme];

  return (
    <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800/80 shadow-lg flex flex-col justify-between hover:border-slate-700/80 transition-all">
      {/* Title with Info Icon */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
          {title} <Info className="w-3.5 h-3.5 text-slate-500 hover:text-slate-400 cursor-pointer" />
        </h3>
      </div>

      {/* Circle Ring & Text Details Side by Side */}
      <div className="flex items-center gap-4 my-1">
        {/* SVG Ring */}
        <div className="relative w-22 h-22 flex-shrink-0 flex items-center justify-center">
          <svg className="w-22 h-22 -rotate-90 transform" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r={radius}
              stroke={theme.strokeBg}
              strokeWidth={strokeWidth}
              fill="transparent"
            />
            <circle
              cx="50"
              cy="50"
              r={radius}
              stroke={theme.stroke}
              strokeWidth={strokeWidth}
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xl font-extrabold text-white leading-none">{score}</span>
            {isPercentage ? (
              <span className="text-[10px] font-semibold text-slate-400">%</span>
            ) : (
              <span className="text-[9px] font-semibold text-slate-400">/100</span>
            )}
          </div>
        </div>

        {/* Text Right Column */}
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-bold ${theme.statusColor} truncate`}>{statusText}</p>
          <p className="text-[11px] text-slate-400 mt-1 leading-snug line-clamp-2">{subtext}</p>
          <Link
            to={linkTo}
            className={`mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold ${theme.linkColor} transition-colors`}
          >
            {linkText} <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </div>
  );
};

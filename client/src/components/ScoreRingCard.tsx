import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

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
  const strokeWidth = 6.5;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  const themeMap = {
    emerald: {
      stroke: '#10b981',
      strokeBg: 'rgba(16, 185, 129, 0.14)',
      statusColor: 'text-emerald-400',
      linkColor: 'text-emerald-400 hover:text-emerald-300',
    },
    sky: {
      stroke: '#2dd4bf',
      strokeBg: 'rgba(45, 212, 191, 0.14)',
      statusColor: 'text-teal-300',
      linkColor: 'text-teal-300 hover:text-teal-200',
    },
    purple: {
      stroke: '#34d399',
      strokeBg: 'rgba(52, 211, 153, 0.14)',
      statusColor: 'text-emerald-300',
      linkColor: 'text-emerald-300 hover:text-emerald-200',
    },
    amber: {
      stroke: '#f59e0b',
      strokeBg: 'rgba(245, 158, 11, 0.14)',
      statusColor: 'text-amber-400',
      linkColor: 'text-amber-400 hover:text-amber-300',
    },
  };

  const theme = themeMap[colorTheme];

  return (
    <div className="emerald-rim-card p-5 rounded-2xl bg-[#111113]/90 backdrop-blur-md border border-white/10 hover:border-emerald-500/40 hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between overflow-hidden">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold tracking-tight text-zinc-300">
          {title}
        </h3>
      </div>

      <div className="flex items-center gap-4 my-1">
        <div className="relative w-20 h-20 flex-shrink-0 flex items-center justify-center">
          <svg className="w-20 h-20 -rotate-90 transform" viewBox="0 0 100 100">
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
            <span className="text-lg font-bold text-zinc-50 leading-none">
              {score}
            </span>
            <span className="text-[9px] font-medium text-zinc-400 mt-0.5">
              {isPercentage ? '%' : '/100'}
            </span>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <p className={`text-sm font-bold ${theme.statusColor} truncate`}>
            {statusText}
          </p>
          <p className="text-[11px] text-zinc-400 mt-1 leading-snug line-clamp-2">
            {subtext}
          </p>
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

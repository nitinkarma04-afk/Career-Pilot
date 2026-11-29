import React from 'react';
import { Link } from 'react-router-dom';

interface BrandLogoProps {
  to?: string;
  subtitle?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ to = '/', subtitle }) => {
  const content = (
    <div className="inline-flex items-center gap-2.5 group">
      <div className="relative w-9 h-9 rounded-xl bg-[#111113] border border-emerald-500/35 flex items-center justify-center shadow-[0_0_22px_-4px_rgba(16,185,129,0.5)] group-hover:border-emerald-400/70 transition-all duration-300">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="w-5 h-5"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12 2.5L20 19.5L12 15.5L4 19.5L12 2.5Z"
            stroke="#10B981"
            strokeWidth="1.65"
            strokeLinejoin="round"
            fill="rgba(16, 185, 129, 0.14)"
          />
          <path d="M12 7L15.2 14.5L12 12.8L8.8 14.5L12 7Z" fill="#34D399" />
        </svg>
      </div>
      <div>
        <span className="font-bold text-lg tracking-tight text-[#FAFAFA] block leading-none">
          CareerPilot{' '}
          <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
            AI
          </span>
        </span>
        {subtitle && (
          <span className="text-[11px] text-zinc-400 mt-1 block">{subtitle}</span>
        )}
      </div>
    </div>
  );

  return to ? <Link to={to}>{content}</Link> : content;
};

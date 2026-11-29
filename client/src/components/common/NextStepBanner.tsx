import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';

interface StagePillProps {
  step: number;
  total?: number;
  label: string;
}

export const StagePill: React.FC<StagePillProps> = ({
  step,
  total = 4,
  label,
}) => (
  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300">
    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
    <span>
      Step {step} of {total} • {label}
    </span>
  </div>
);

interface NextStepBannerProps {
  eyebrow?: string;
  description: string;
  primaryLabel: string;
  primaryTo: string;
  secondaryLabel?: string;
  secondaryTo?: string;
}

export const NextStepBanner: React.FC<NextStepBannerProps> = ({
  eyebrow = 'Recommended Next Step',
  description,
  primaryLabel,
  primaryTo,
  secondaryLabel,
  secondaryTo,
}) => {
  return (
    <div className="relative bg-gradient-to-r from-emerald-500/[0.08] via-[#111113]/90 to-[#111113]/90 border border-emerald-500/25 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-6 overflow-hidden shadow-[0_12px_32px_-12px_rgba(0,0,0,0.75)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-10 right-10 h-[1px] bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent"
      />

      <div className="space-y-1">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
          <Sparkles className="w-3.5 h-3.5" /> {eyebrow}
        </span>
        <p className="text-sm font-medium text-zinc-100">{description}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
        {secondaryLabel && secondaryTo && (
          <Link
            to={secondaryTo}
            className="px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/15 hover:border-emerald-500/40 hover:bg-white/[0.08] text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 transition-all"
          >
            {secondaryLabel} <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
        <Link
          to={primaryTo}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 font-semibold text-xs inline-flex items-center gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_22px_-6px_rgba(16,185,129,0.55)] hover:brightness-110 transition-all"
        >
          {primaryLabel} <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};

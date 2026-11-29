import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';

interface AuthStageProps {
  activeTab: 'login' | 'register';
  children: React.ReactNode;
}

const VALUE_HIGHLIGHTS = [
  'Instant ATS Analysis',
  'Dynamic Skill Gap Matrix',
  'Adaptive AI Roadmaps',
];

/**
 * Single Unified Glass Box layout shared by Login and Register pages.
 */
export const AuthStage: React.FC<AuthStageProps> = ({ activeTab, children }) => {
  const headline =
    activeTab === 'register'
      ? 'Start Your Placement Journey'
      : 'Continue Your Placement Prep';

  return (
    <div
      className="landing-page min-h-screen w-full bg-[#09090B] text-zinc-100 relative flex flex-col justify-between overflow-x-hidden px-4 sm:px-6 py-5 selection:bg-emerald-500 selection:text-zinc-950"
      style={{
        backgroundImage:
          'radial-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      {/* Background Glow & 3D Perspective Emerald Grid Floor (z-0, zero pointer interference) */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-0 overflow-hidden"
      >
        {/* A. Visible Emerald Backlight Halo */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[420px] bg-emerald-500/[0.18] blur-[130px] rounded-full" />
        <div className="absolute top-[38%] left-[32%] -translate-x-1/2 -translate-y-1/2 w-[360px] h-[260px] bg-teal-400/[0.14] blur-[100px] rounded-full" />

        {/* B. 3D Perspective Emerald Grid Floor (Lower Half) */}
        <div className="absolute inset-x-0 bottom-0 h-[48vh] overflow-hidden">
          {/* Horizon Glow Line */}
          <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-emerald-400/25 to-transparent z-10" />

          {/* Perspective & Horizon Fade Mask */}
          <div
            className="w-full h-full"
            style={{
              perspective: '600px',
              WebkitMaskImage:
                'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.9) 45%, black 100%)',
              maskImage:
                'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.9) 45%, black 100%)',
            }}
          >
            <div
              className="w-full h-[140%]"
              style={{
                transform: 'rotateX(68deg) scale(1.6)',
                transformOrigin: 'center top',
                backgroundImage:
                  'linear-gradient(to right, rgba(16, 185, 129, 0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(16, 185, 129, 0.22) 1px, transparent 1px)',
                backgroundSize: '56px 56px',
              }}
            />
          </div>

          {/* Left/Right Radial Vignette */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at 50% 80%, transparent 35%, #09090B 92%)',
            }}
          />
        </div>
      </div>

      {/* Top Bar */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between relative z-10">
        <div className="lg:hidden">
          <BrandLogo to="/" />
        </div>
        <Link
          to="/"
          className="ml-auto inline-flex items-center gap-1.5 border border-white/10 bg-white/[0.03] hover:border-emerald-500/40 hover:text-zinc-100 rounded-full px-3.5 py-1.5 text-xs text-zinc-300 transition-all"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Home
        </Link>
      </header>

      {/* Centerpiece: Single Unified Glass Container */}
      <main className="max-w-4xl w-full mx-auto my-auto py-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl bg-[#111113]/90 backdrop-blur-xl border border-white/10 p-2 sm:p-3 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.9),0_0_40px_-15px_rgba(16,185,129,0.22)] relative overflow-hidden">
          {/* Top 1px Emerald Specular Light Line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-8 right-8 h-[1px] bg-gradient-to-r from-transparent via-emerald-400/75 to-transparent"
          />

          {/* Left Panel: Brand & Value Panel */}
          <div className="hidden lg:flex lg:col-span-5 flex-col justify-between rounded-2xl p-8 bg-gradient-to-br from-emerald-500/[0.10] via-zinc-900/50 to-zinc-950/80 border border-white/[0.07] relative overflow-hidden">
            {/* Top: Brand Logo */}
            <div>
              <BrandLogo to="/" />
            </div>

            {/* Middle: Headline + 3 Highlights */}
            <div className="my-8">
              <h2 className="font-display text-3xl font-bold tracking-tight text-zinc-50 leading-tight">
                {headline}
              </h2>

              <ul className="text-sm text-zinc-200 space-y-3.5 mt-6">
                {VALUE_HIGHLIGHTS.map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Bottom: Muted Footer */}
            <p className="text-xs text-zinc-400">
              Free for Students • Powered by CareerPilot AI
            </p>
          </div>

          {/* Right Panel: Form Panel */}
          <div className="lg:col-span-7 p-5 sm:p-8 flex flex-col justify-center">
            {/* Segmented Auth Switcher */}
            <div className="bg-zinc-950/80 p-1 rounded-xl border border-white/10 grid grid-cols-2 gap-1 mb-6">
              <Link
                to="/login"
                className={`py-2 rounded-lg text-xs font-semibold text-center transition-all ${
                  activeTab === 'login'
                    ? 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 shadow-[0_0_16px_-6px_rgba(16,185,129,0.4)]'
                    : 'border border-transparent text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className={`py-2 rounded-lg text-xs font-semibold text-center transition-all ${
                  activeTab === 'register'
                    ? 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 shadow-[0_0_16px_-6px_rgba(16,185,129,0.4)]'
                    : 'border border-transparent text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Create Account
              </Link>
            </div>

            {children}
          </div>
        </div>
      </main>

      {/* Spacer for balanced vertical centering */}
      <div className="h-4" aria-hidden="true" />
    </div>
  );
};

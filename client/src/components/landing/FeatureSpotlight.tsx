import React, { useState } from 'react';
import {
  FileText,
  Target,
  Map,
  Code2,
  Mic,
  Bot,
  UploadCloud,
  CheckCircle2,
  Circle,
  Clock,
  Sparkles,
  Send,
  Unlock,
} from 'lucide-react';

const SPOTLIGHT_FEATURES = [
  {
    id: 'resume',
    icon: FileText,
    title: 'Resume Intelligence',
    desc: 'Get an instant ATS score, keyword coverage breakdown, and bullet-point rewrites.',
  },
  {
    id: 'skills',
    icon: Target,
    title: 'Skill Gap Analysis',
    desc: 'Spot missing technical skills for your target role with prioritized proficiency bars.',
  },
  {
    id: 'roadmap',
    icon: Map,
    title: 'Personalized Roadmap',
    desc: 'Follow an adaptive 3-week study plan with tasks that auto-unlock as you progress.',
  },
  {
    id: 'dsa',
    icon: Code2,
    title: 'DSA Practice',
    desc: 'Solve curated coding problems and take topic-wise diagnostics to fix weak areas.',
  },
  {
    id: 'interview',
    icon: Mic,
    title: 'Mock Interview',
    desc: 'Practice role-specific technical & HR interviews with instant AI evaluation.',
  },
  {
    id: 'mentor',
    icon: Bot,
    title: 'AI Career Mentor',
    desc: 'Chat anytime for coding doubts, resume tips, and placement strategy guidance.',
  },
] as const;

export const FeatureSpotlight: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const activeFeature = SPOTLIGHT_FEATURES[activeIndex];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
      {/* A. Left Column: All 6 Tabs Compactly Visible in One Viewport */}
      <div className="lg:col-span-4 space-y-2 flex flex-col justify-between">
        {SPOTLIGHT_FEATURES.map((feat, idx) => {
          const Icon = feat.icon;
          const isActive = idx === activeIndex;

          return (
            <button
              key={feat.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`w-full text-left transition-all duration-200 cursor-pointer rounded-xl ${
                isActive
                  ? 'bg-emerald-500/[0.08] border border-emerald-500/50 p-3.5 shadow-[0_0_24px_-8px_rgba(16,185,129,0.35)]'
                  : 'bg-[#111113]/75 border border-white/[0.08] hover:border-white/20 hover:bg-white/[0.04] px-3.5 py-2.5'
              }`}
            >
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-all ${
                      isActive
                        ? 'bg-gradient-to-b from-emerald-400/25 via-emerald-500/15 to-zinc-950 border border-emerald-400/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_4px_12px_-3px_rgba(16,185,129,0.35)] text-emerald-300'
                        : 'bg-gradient-to-b from-zinc-800/80 to-zinc-950 border border-white/10 text-zinc-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3
                    className={`text-sm font-semibold tracking-tight truncate ${
                      isActive ? 'text-[#FAFAFA]' : 'text-zinc-300'
                    }`}
                  >
                    {feat.title}
                  </h3>
                </div>

                {isActive && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-semibold text-emerald-300 flex-shrink-0">
                    Active
                  </span>
                )}
              </div>

              {isActive && (
                <p className="text-xs leading-relaxed text-[#A1A1AA] mt-1.5 pl-[42px]">
                  {feat.desc}
                </p>
              )}
            </button>
          );
        })}
      </div>

      {/* B. Right Column: Elevated 3D Dashboard Showcase Stage */}
      <div className="lg:col-span-8 relative rounded-2xl bg-[#0D0F10] border border-white/[0.08] p-4 sm:p-5 flex flex-col justify-between overflow-hidden">
        {/* Soft Emerald Spotlight Glow behind inner frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[75%] h-[75%] rounded-full bg-emerald-500/[0.11] blur-[100px]"
        />

        {/* Inner Dashboard Frame */}
        <div
          key={activeFeature.id}
          className="relative z-10 h-full flex flex-col justify-between gap-3.5 rounded-xl bg-[#111113]/95 border border-emerald-500/30 p-4 sm:p-5 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.9),0_0_30px_-12px_rgba(16,185,129,0.2)] animate-fadeIn"
        >
          {/* 1. Resume Intelligence */}
          {activeFeature.id === 'resume' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                <span className="text-xs font-semibold text-zinc-100">
                  AI Resume Diagnostic Suite
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-semibold text-emerald-300">
                  Active profile
                </span>
              </div>

              {/* Compact Profile Bar */}
              <div className="p-3 rounded-xl bg-[#09090B]/90 border border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-zinc-100">
                    Nitin Sharma
                  </div>
                  <div className="text-[10px] text-zinc-400">
                    Active student profile
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-semibold text-emerald-300">
                  CareerPilot ATS Score: 81/100 (Good)
                </span>
              </div>

              {/* 2-Column Inner Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#09090B]/90 border border-white/10 space-y-2.5">
                  <p className="text-[11px] font-semibold text-zinc-300">
                    Keyword Coverage &amp; Match Gaps
                  </p>
                  {[
                    { name: 'React.js', val: 70 },
                    { name: 'Node.js', val: 56 },
                    { name: 'Express.js', val: 45 },
                    { name: 'TypeScript', val: 70 },
                  ].map((kw) => (
                    <div key={kw.name} className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-zinc-300">{kw.name}</span>
                        <span className="text-emerald-400 font-semibold">
                          {kw.val}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                        <div
                          style={{ width: `${kw.val}%` }}
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-3.5 rounded-xl bg-[#09090B]/90 border border-white/10 space-y-2.5 flex flex-col justify-between">
                  <p className="text-[11px] font-semibold text-zinc-300">
                    AI Bullet-Point Rewrite Suggestions
                  </p>
                  <div className="p-2.5 rounded-lg bg-zinc-900/80 border border-white/5 text-[11px] text-zinc-400">
                    <span className="text-[9px] uppercase tracking-wider text-zinc-500 block mb-0.5">
                      Original
                    </span>
                    Worked on backend APIs and database queries.
                  </div>
                  <div className="p-2.5 rounded-lg bg-emerald-500/[0.07] border border-emerald-500/35 text-[11px] text-zinc-200">
                    <span className="text-[9px] uppercase tracking-wider text-emerald-400 font-semibold block mb-0.5">
                      AI Rewrite
                    </span>
                    Architected RESTful Node.js APIs with indexed SQL queries, cutting latency by 35%.
                  </div>
                </div>
              </div>

              <div className="py-2.5 px-3 rounded-xl border border-dashed border-emerald-500/35 bg-emerald-500/[0.04] flex items-center justify-center gap-2 text-xs font-medium text-emerald-300">
                <UploadCloud className="w-4 h-4" />
                Upload &amp; Analyze PDF Resume • Drag &amp; Drop
              </div>
            </>
          )}

          {/* 2. Skill Gap Analysis */}
          {activeFeature.id === 'skills' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                <span className="text-xs font-semibold text-zinc-100">
                  Skill Gap Matrix
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-semibold text-emerald-300">
                  Target: Backend Developer
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[11px] font-medium text-rose-300">
                  High: SQL, Docker
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] font-medium text-amber-300">
                  Medium: Node.js
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-medium text-emerald-300">
                  Strong: MongoDB, Express
                </span>
              </div>

              <div className="space-y-2.5">
                {[
                  { name: 'MongoDB & Express', val: 84, bar: 'from-emerald-500 to-teal-400' },
                  { name: 'Node.js & REST APIs', val: 58, bar: 'from-amber-500 to-yellow-400' },
                  { name: 'SQL & Docker', val: 25, bar: 'from-rose-500 to-red-400' },
                ].map((sk) => (
                  <div
                    key={sk.name}
                    className="p-3 rounded-xl bg-[#09090B]/90 border border-white/10 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-zinc-100">{sk.name}</span>
                      <span className="text-[11px] text-zinc-400">
                        <strong className="text-zinc-200">{sk.val}%</strong> / 80% Target
                      </span>
                    </div>
                    <div className="relative">
                      <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
                        <div
                          style={{ width: `${sk.val}%` }}
                          className={`h-full rounded-full bg-gradient-to-r ${sk.bar}`}
                        />
                      </div>
                      <div
                        style={{ left: '80%' }}
                        className="absolute -top-0.5 w-0.5 h-3 bg-zinc-300/80"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* 3. Personalized Roadmap */}
          {activeFeature.id === 'roadmap' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                <span className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                  <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                  Week 2 of 3 • Auto-Unlocked
                </span>
                <span className="text-xs font-bold text-emerald-400">
                  33% Completed
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
                <div className="h-full w-[33%] rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 shadow-[0_0_14px_rgba(16,185,129,0.6)]" />
              </div>

              <div className="space-y-2.5">
                {[
                  { title: 'SQL Joins, Indexing & Query Plans', time: '5 hrs', done: true },
                  { title: 'Dockerfiles & Multi-Container Compose', time: '4 hrs', done: false },
                  { title: 'System Design: Caching & Rate Limiting', time: '3 hrs', done: false },
                ].map((task) => (
                  <div
                    key={task.title}
                    className="p-3 rounded-xl bg-[#09090B]/90 border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {task.done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-zinc-500 flex-shrink-0" />
                      )}
                      <span
                        className={`text-xs font-medium truncate ${
                          task.done ? 'text-zinc-400 line-through' : 'text-zinc-100'
                        }`}
                      >
                        {task.title}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-white/10 text-[10px] text-zinc-400 inline-flex items-center gap-1 flex-shrink-0">
                      <Clock className="w-3 h-3 text-emerald-400" /> {task.time}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* 4. DSA Practice */}
          {activeFeature.id === 'dsa' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                <span className="text-xs font-semibold text-zinc-100">
                  Topic Mastery &amp; Curated Problems
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-semibold text-emerald-300">
                  Diagnostic Ready
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {[
                  { topic: 'Arrays', pct: '85%' },
                  { topic: 'Strings', pct: '76%' },
                  { topic: 'Trees', pct: '64%' },
                  { topic: 'Graphs', pct: '48%' },
                  { topic: 'DP', pct: '32%' },
                ].map((t) => (
                  <div
                    key={t.topic}
                    className="p-2 rounded-xl bg-[#09090B]/90 border border-white/10 text-center"
                  >
                    <div className="text-xs font-bold text-emerald-400">{t.pct}</div>
                    <div className="text-[10px] text-zinc-400 mt-0.5 truncate">{t.topic}</div>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                {[
                  { name: 'Two Sum & Sliding Window', diff: 'Easy', diffClass: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25' },
                  { name: 'Binary Tree Level Order Traversal', diff: 'Medium', diffClass: 'text-amber-300 bg-amber-500/10 border-amber-500/25' },
                  { name: 'Coin Change (1D DP)', diff: 'Hard', diffClass: 'text-rose-300 bg-rose-500/10 border-rose-500/25' },
                ].map((prob) => (
                  <div
                    key={prob.name}
                    className="p-2.5 rounded-xl bg-[#09090B]/90 border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-medium text-zinc-100 truncate">
                        {prob.name}
                      </span>
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${prob.diffClass}`}>
                        {prob.diff}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-400 flex-shrink-0">
                      Solve →
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* 5. Mock Interview */}
          {activeFeature.id === 'interview' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                <span className="text-xs font-semibold text-zinc-100 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  AI Technical Interviewer
                </span>
                <span className="text-[11px] font-medium text-emerald-300">
                  Role: Backend Engineer
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#09090B]/90 border border-white/10 space-y-3">
                <p className="text-xs leading-relaxed text-zinc-200">
                  &ldquo;How would you design rate limiting and Redis caching for an API handling 10,000 requests per second?&rdquo;
                </p>

                <div className="flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-emerald-500/[0.06] border border-emerald-500/25">
                  {[35, 65, 90, 50, 80, 100, 60, 85, 45, 75, 55, 40].map((h, i) => (
                    <span
                      key={i}
                      style={{ height: `${h}%` }}
                      className="w-1.5 rounded-full bg-gradient-to-t from-emerald-500 to-teal-300 opacity-85"
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'Clarity', score: '88%' },
                  { label: 'Technical', score: '82%' },
                  { label: 'Confidence', score: '85%' },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="p-3 rounded-xl bg-[#09090B]/90 border border-white/10 text-center"
                  >
                    <div className="text-base font-bold text-emerald-400">{m.score}</div>
                    <div className="text-[10px] text-zinc-400 mt-0.5">{m.label}</div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* 6. AI Career Mentor */}
          {activeFeature.id === 'mentor' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                <span className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  24/7 AI Placement Mentor
                </span>
                <span className="text-[10px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-full">
                  Context Synced
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="flex justify-end">
                  <div className="max-w-[82%] px-3.5 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-medium">
                    How should I prepare for SDE &amp; Backend placements?
                  </div>
                </div>

                <div className="flex justify-start">
                  <div className="max-w-[88%] p-3 rounded-xl bg-[#09090B]/90 border border-emerald-500/30 text-xs text-zinc-200 space-y-1">
                    <p className="font-semibold text-emerald-300">
                      Recommended 3-Step Focus:
                    </p>
                    <p className="text-zinc-300 leading-relaxed">
                      1. Close your SQL &amp; Docker gaps first.<br />
                      2. Solve 2 Medium Tree/Graph problems daily.<br />
                      3. Run one Backend Mock Interview this weekend.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-2 rounded-xl bg-[#09090B]/90 border border-white/10 flex items-center justify-between gap-2 text-xs text-zinc-500">
                <span className="pl-1.5">Ask about your resume, DSA, or roadmap...</span>
                <span className="w-7 h-7 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 flex items-center justify-center flex-shrink-0">
                  <Send className="w-3.5 h-3.5" />
                </span>
              </div>
            </>
          )}
        </div>

        {/* Bottom 3D Pedestal / Glowing Emerald Horizon Bar */}
        <div
          aria-hidden="true"
          className="relative z-10 mt-3 h-[2px] w-3/4 mx-auto bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent shadow-[0_0_20px_rgba(16,185,129,0.7)]"
        />
      </div>
    </div>
  );
};

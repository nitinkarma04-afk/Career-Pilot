import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { NextStepBanner, StagePill } from '../components/common/NextStepBanner';
import { RoadmapQuizModal } from '../components/roadmap/RoadmapQuizModal';
import {
  Map,
  CheckCircle2,
  Clock,
  RefreshCw,
  Lock,
  Check,
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Sparkles,
  BookOpen,
  Award,
} from 'lucide-react';
import { Badge } from '../components/Badge';
import api from '../services/api';
import { Roadmap, RoadmapTask } from '../types';

const GLASS_PANEL =
  "relative rounded-2xl bg-[#111113]/90 backdrop-blur-xl border border-white/[0.09] p-6 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.85)] overflow-hidden transition-all duration-200 hover:border-emerald-500/30 before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-emerald-400/50 before:to-transparent";

const CATEGORY_FILTERS = [
  'All',
  'Core Tech',
  'DSA',
  'Projects',
  'System Design',
  'Interview',
  'Resume',
] as const;

type CategoryFilter = (typeof CATEGORY_FILTERS)[number];
type ViewMode = 'focused' | 'all';

const ACRONYM_MAP: Record<string, string> = {
  ai: 'AI',
  ml: 'ML',
  mern: 'MERN',
  devops: 'DevOps',
  ui: 'UI',
  ux: 'UX',
  qa: 'QA',
  sde: 'SDE',
};

const formatRoleLabel = (role = '') =>
  role
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const lower = word.toLowerCase();
      if (ACRONYM_MAP[lower]) return ACRONYM_MAP[lower];
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');

const getDayWindow = (idx: number): string => {
  if (idx === 0) return 'Days 1–2';
  if (idx === 1) return 'Days 3–4';
  return 'Days 5–7';
};

const QUIZ_STORAGE_KEY = 'cp_roadmap_quiz_scores';

const loadSavedQuizScores = (): Record<string, number> => {
  try {
    const raw = localStorage.getItem(QUIZ_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

export const RoadmapPage: React.FC = () => {
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('All');
  const [viewMode, setViewMode] = useState<ViewMode>('focused');
  const [selectedWeekNum, setSelectedWeekNum] = useState<number>(1);
  const [previewLockedWeeks, setPreviewLockedWeeks] = useState<Record<number, boolean>>({});
  const [quizTask, setQuizTask] = useState<RoadmapTask | null>(null);
  const [quizScores, setQuizScores] = useState<Record<string, number>>(loadSavedQuizScores);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchRoadmap();
  }, []);

  const syncSelectedWeek = (rm: Roadmap | null) => {
    if (!rm?.weeks?.length) return;
    const active = rm.weeks.find((w) => w.status === 'in_progress') || rm.weeks[0];
    setSelectedWeekNum(active.weekNumber);
  };

  const fetchRoadmap = async () => {
    setErrorMsg(null);
    try {
      const res = await api.get('/roadmap');
      if (res.data.success) {
        setRoadmap(res.data.roadmap);
        syncSelectedWeek(res.data.roadmap);
      }
    } catch (err: any) {
      console.error('Failed to fetch roadmap:', err);
      setErrorMsg(
        err.response?.data?.message || 'Could not load your roadmap. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const persistTaskStatus = async (task: RoadmapTask, newStatus: RoadmapTask['status']) => {
    if (!roadmap) return;
    setUpdatingTask(task.taskId);
    setErrorMsg(null);

    const previousRoadmap = roadmap;

    const optimisticWeeks = roadmap.weeks.map((w) => ({
      ...w,
      tasks: w.tasks.map((t) =>
        t.taskId === task.taskId
          ? {
              ...t,
              status: newStatus,
              completionPercentage: newStatus === 'completed' ? 100 : 0,
            }
          : t
      ),
    }));

    let optTotal = 0;
    let optDone = 0;
    optimisticWeeks.forEach((w) =>
      w.tasks.forEach((t) => {
        optTotal += 1;
        if (t.status === 'completed') optDone += 1;
      })
    );

    setRoadmap({
      ...roadmap,
      overallProgress: Math.round((optDone / Math.max(1, optTotal)) * 100),
      weeks: optimisticWeeks,
    });

    try {
      const res = await api.put('/roadmap/task', {
        taskId: task.taskId,
        status: newStatus,
      });
      if (res.data.success && res.data.roadmap) {
        setRoadmap(res.data.roadmap);
      }
    } catch (err: any) {
      console.error('Task update failed:', err);
      setRoadmap(previousRoadmap);
      setErrorMsg(err.response?.data?.message || 'Failed to save task update.');
    } finally {
      setUpdatingTask(null);
    }
  };

  const handleTaskCheckboxClick = (task: RoadmapTask) => {
    if (task.status === 'completed') {
      persistTaskStatus(task, 'pending');
      return;
    }
    setQuizTask(task);
  };

  const handleQuizPassed = async (task: RoadmapTask, score: number) => {
    const nextScores = { ...quizScores, [task.taskId]: score };
    setQuizScores(nextScores);
    try {
      localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(nextScores));
    } catch {
      // Ignore storage quota errors
    }
    await persistTaskStatus(task, 'completed');
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    setErrorMsg(null);
    try {
      const res = await api.post('/roadmap/generate');
      if (res.data.success && res.data.roadmap) {
        setRoadmap(res.data.roadmap);
        setActiveCategory('All');
        setViewMode('focused');
        setPreviewLockedWeeks({});
        syncSelectedWeek(res.data.roadmap);
      }
    } catch (err: any) {
      console.error('Regeneration failed:', err);
      setErrorMsg(err.response?.data?.message || 'Roadmap regeneration failed.');
    } finally {
      setRegenerating(false);
    }
  };

  const togglePreviewLocked = (weekNumber: number) => {
    setPreviewLockedWeeks((prev) => ({ ...prev, [weekNumber]: !prev[weekNumber] }));
  };

  // Compute overall task counts & current focus task
  let totalCount = 0;
  let completedCount = 0;
  roadmap?.weeks?.forEach((w) => {
    w.tasks.forEach((t) => {
      totalCount += 1;
      if (t.status === 'completed') completedCount += 1;
    });
  });

  const activeWeekObj =
    roadmap?.weeks?.find((w) => w.status === 'in_progress') ||
    roadmap?.weeks?.find((w) => w.tasks.some((t) => t.status !== 'completed')) ||
    roadmap?.weeks?.[0];

  const focusTaskIndex = activeWeekObj
    ? activeWeekObj.tasks.findIndex((t) => t.status !== 'completed')
    : -1;
  const focusTask =
    activeWeekObj && focusTaskIndex >= 0 ? activeWeekObj.tasks[focusTaskIndex] : null;

  const formattedRole = formatRoleLabel(
    roadmap?.targetRole || 'Software Development Engineer'
  );

  // Animated Circular SVG Ring
  const gaugeRadius = 46;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const clampedProgress = Math.min(100, Math.max(0, roadmap?.overallProgress || 0));
  const gaugeDashOffset =
    gaugeCircumference - (clampedProgress / 100) * gaugeCircumference;

  const getWeekStatusPill = (status: string, weekNumber: number) => {
    if (status === 'completed') {
      return {
        label: 'Completed',
        cls: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
      };
    }
    if (status === 'in_progress') {
      return {
        label: 'In Progress',
        cls: 'bg-teal-500/15 border-teal-500/35 text-teal-300',
      };
    }
    return {
      label: `Unlocks after Week ${Math.max(1, weekNumber - 1)}`,
      cls: 'bg-zinc-900 border-white/10 text-zinc-400',
    };
  };

  const weeksToDisplay =
    roadmap?.weeks?.filter((w) =>
      viewMode === 'focused' ? w.weekNumber === selectedWeekNum : true
    ) || [];

  return (
    <div
      className="min-h-screen bg-[#09090B] flex text-zinc-100 font-sans selection:bg-emerald-500 selection:text-zinc-950 overflow-x-clip relative"
      style={{
        backgroundImage:
          'radial-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-[680px] h-72 bg-emerald-500/[0.09] blur-[140px] rounded-full z-0"
      />

      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <Navbar
          title="Personalized Roadmap"
          subtitle="Day-by-day 3-week learning plan with 10-question mastery checks"
        />

        <main className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto w-full space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <StagePill step={3} label="Day-by-Day Learning Plan" />
              <h1 className="font-['Plus_Jakarta_Sans',sans-serif] text-2xl sm:text-3xl font-extrabold text-zinc-50 tracking-tight">
                Your 3-Week Career Roadmap
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400">
                Follow each day block, study in the Courses Hub, and pass the 10-question quiz (7/10+) to verify completion.
              </p>
            </div>

            {roadmap && (
              <button
                type="button"
                onClick={handleRegenerate}
                disabled={regenerating}
                className="px-4 py-2.5 rounded-xl bg-zinc-900/90 border border-white/15 hover:border-emerald-500/40 hover:bg-zinc-800 text-xs font-semibold text-zinc-100 inline-flex items-center justify-center gap-2 transition-all self-start sm:self-auto cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-emerald-400 ${
                    regenerating ? 'animate-spin' : ''
                  }`}
                />
                <span>
                  {regenerating ? 'Regenerating...' : 'Regenerate from Latest Gaps'}
                </span>
              </button>
            )}
          </div>

          {errorMsg && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {loading ? (
            <div className="space-y-6 animate-pulse">
              <div className={`${GLASS_PANEL} h-52 bg-[#111113]/70`} />
              <div className={`${GLASS_PANEL} h-64 bg-[#111113]/70`} />
            </div>
          ) : roadmap ? (
            <>
              {/* Visual Hero Progress Card: Left Ring + Right "Your Current Focus" Spotlight */}
              <div className="relative rounded-2xl bg-gradient-to-b from-emerald-500/[0.07] via-[#111113]/95 to-[#0B0C0E] border border-emerald-500/25 p-6 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.9),0_0_35px_-15px_rgba(16,185,129,0.2)] overflow-hidden before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-emerald-400/70 before:to-transparent space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  {/* Left (5 Cols): Circular Ring & Summary */}
                  <div className="lg:col-span-5 flex items-center gap-5">
                    <div className="relative w-28 h-28 flex-shrink-0 flex items-center justify-center">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-2 rounded-full bg-emerald-500/10 blur-2xl"
                      />
                      <svg className="relative w-28 h-28 -rotate-90" viewBox="0 0 112 112">
                        <circle
                          cx="56"
                          cy="56"
                          r={gaugeRadius}
                          fill="none"
                          stroke="rgba(255,255,255,0.08)"
                          strokeWidth="8"
                        />
                        <circle
                          cx="56"
                          cy="56"
                          r={gaugeRadius}
                          fill="none"
                          stroke="#10B981"
                          strokeWidth="8"
                          strokeLinecap="round"
                          strokeDasharray={gaugeCircumference}
                          strokeDashoffset={gaugeDashOffset}
                          className="transition-all duration-700 ease-out drop-shadow-[0_0_10px_rgba(16,185,129,0.55)]"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-['Plus_Jakarta_Sans',sans-serif] text-2xl font-extrabold tabular-nums text-emerald-300">
                          {clampedProgress}%
                        </span>
                        <span className="text-[10px] text-zinc-400 font-medium">Done</span>
                      </div>
                    </div>

                    <div className="space-y-1.5 min-w-0">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold max-w-full">
                        <Map className="w-3.5 h-3.5 flex-shrink-0" />
                        <span className="truncate">Target: {formattedRole}</span>
                      </div>
                      <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-lg font-bold text-zinc-50 tracking-tight">
                        Roadmap Progress
                      </h2>
                      <p className="text-xs text-zinc-400 tabular-nums">
                        <strong className="text-zinc-200">{completedCount}</strong> of{' '}
                        <strong className="text-zinc-200">{totalCount}</strong> tasks verified
                      </p>
                    </div>
                  </div>

                  {/* Right (7 Cols): "Your Current Focus" Spotlight Box */}
                  <div className="lg:col-span-7 rounded-2xl bg-zinc-950/85 border border-emerald-500/30 p-4 sm:p-5 space-y-3">
                    {focusTask && activeWeekObj ? (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                            <Sparkles className="w-3.5 h-3.5" />
                            Your Current Focus
                          </span>
                          <span className="tabular-nums text-[11px] font-semibold text-zinc-400">
                            Week {activeWeekObj.weekNumber} • {getDayWindow(focusTaskIndex)}
                          </span>
                        </div>

                        <div>
                          <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-sm sm:text-base font-bold text-zinc-50 tracking-tight">
                            {focusTask.title}
                          </h3>
                          <p className="text-xs text-zinc-400 mt-1 line-clamp-2">
                            {focusTask.description}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                            <span className="px-2 py-0.5 rounded bg-zinc-900 border border-white/10 text-zinc-300 font-medium">
                              {focusTask.category}
                            </span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="w-3 h-3 text-emerald-400" />
                              {focusTask.estimatedTime}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/courses?topic=${encodeURIComponent(focusTask.title)}`}
                              className="px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/15 hover:border-emerald-500/40 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1 transition-all"
                            >
                              <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Learn in Courses →</span>
                            </Link>

                            <button
                              type="button"
                              onClick={() => setQuizTask(focusTask)}
                              disabled={updatingTask === focusTask.taskId}
                              className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_0_18px_-5px_rgba(16,185,129,0.6)] hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
                            >
                              <Award className="w-3.5 h-3.5" />
                              <span>Take 10-Q Quiz to Complete</span>
                            </button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            All Milestones Verified
                          </span>
                          <p className="text-sm font-bold text-zinc-50 mt-1">
                            You passed and completed every task in your 3-week {formattedRole} roadmap!
                          </p>
                        </div>
                        <Link
                          to="/interview"
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 text-xs font-bold inline-flex items-center gap-1.5 flex-shrink-0"
                        >
                          Start Mock Interview <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    )}
                  </div>
                </div>

                {/* Interactive 3-Week Visual Stepper */}
                <div className="pt-4 border-t border-white/[0.08]">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {roadmap.weeks.map((week) => {
                      const isDone = week.status === 'completed';
                      const isActive = week.status === 'in_progress';
                      const isSelected =
                        viewMode === 'focused' && selectedWeekNum === week.weekNumber;

                      return (
                        <button
                          key={week.weekNumber}
                          type="button"
                          onClick={() => {
                            setSelectedWeekNum(week.weekNumber);
                            setViewMode('focused');
                          }}
                          className={`p-3 rounded-xl border flex items-center gap-3 text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-500/[0.12] border-emerald-400/60 shadow-[0_0_22px_-8px_rgba(16,185,129,0.5)]'
                              : isDone
                                ? 'bg-emerald-500/[0.06] border-emerald-500/30 hover:border-emerald-400/50'
                                : isActive
                                  ? 'bg-teal-500/[0.06] border-emerald-500/35 hover:border-emerald-400/50'
                                  : 'bg-zinc-950/70 border-white/[0.08] opacity-80 hover:opacity-100 hover:border-white/20'
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 border ${
                              isDone
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                : isActive
                                  ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300'
                                  : 'bg-zinc-900 border-white/10 text-zinc-500'
                            }`}
                          >
                            {isDone ? (
                              <Check className="w-4 h-4" />
                            ) : isActive ? (
                              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 motion-safe:animate-pulse" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-zinc-100">
                              Week {week.weekNumber}
                            </p>
                            <p className="text-[11px] text-zinc-400 truncate">
                              {isDone
                                ? 'Completed'
                                : isActive
                                  ? 'Active Now'
                                  : `Unlocks after Week ${Math.max(1, week.weekNumber - 1)}`}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Controls Bar: Focused Week / All 3 Weeks Toggle + Category Filters */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {CATEGORY_FILTERS.map((cat) => {
                    const isActive = activeCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setActiveCategory(cat)}
                        className={`px-3 py-1.5 rounded-full border text-xs font-semibold transition-all cursor-pointer ${
                          isActive
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 shadow-[0_0_14px_-6px_rgba(16,185,129,0.4)]'
                            : 'bg-[#111113]/80 border-white/10 text-zinc-400 hover:text-zinc-100 hover:border-white/20'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                {/* View Mode Pill Toggle */}
                <div className="inline-flex items-center p-1 rounded-xl bg-zinc-950/90 border border-white/10 self-start sm:self-auto flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setViewMode('focused')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      viewMode === 'focused'
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                        : 'text-zinc-400 hover:text-zinc-100 border border-transparent'
                    }`}
                  >
                    Focused Week
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      viewMode === 'all'
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                        : 'text-zinc-400 hover:text-zinc-100 border border-transparent'
                    }`}
                  >
                    All 3 Weeks
                  </button>
                </div>
              </div>

              {/* Weeks List (Day-by-Day Action Cards) */}
              <div className="space-y-5">
                {weeksToDisplay.map((week) => {
                  const weekTotal = week.tasks.length;
                  const weekDone = week.tasks.filter(
                    (t) => t.status === 'completed'
                  ).length;
                  const weekPct =
                    weekTotal > 0 ? Math.round((weekDone / weekTotal) * 100) : 0;
                  const statusPill = getWeekStatusPill(week.status, week.weekNumber);
                  const isLocked = week.status === 'locked';
                  const isLockedPreviewOpen = !!previewLockedWeeks[week.weekNumber];

                  const visibleTasks =
                    activeCategory === 'All'
                      ? week.tasks
                      : week.tasks.filter((t) => t.category === activeCategory);

                  return (
                    <div key={week.weekNumber} className={`${GLASS_PANEL} space-y-4`}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold tracking-wider uppercase ${
                                isLocked
                                  ? 'bg-zinc-900 border-white/15 text-zinc-400'
                                  : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              }`}
                            >
                              WEEK {week.weekNumber}
                            </span>
                            <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-zinc-50 tracking-tight">
                              {week.title}
                            </h3>
                          </div>
                          <p className="text-xs text-zinc-400">{week.description}</p>
                        </div>

                        <div className="flex flex-col sm:items-end gap-1.5 flex-shrink-0">
                          <span
                            className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold inline-flex items-center gap-1.5 ${statusPill.cls}`}
                          >
                            {isLocked && <Lock className="w-3 h-3" />}
                            {statusPill.label}
                          </span>
                          <div className="flex items-center gap-2">
                            <div className="w-24 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                                style={{ width: `${weekPct}%` }}
                              />
                            </div>
                            <span className="tabular-nums text-[11px] font-semibold text-zinc-400">
                              {weekDone}/{weekTotal} done
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Locked week: collapsed by default with subtle preview toggle */}
                      {isLocked && (
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs text-zinc-500">
                            Complete Week {Math.max(1, week.weekNumber - 1)} to unlock these{' '}
                            {weekTotal} day-by-day tasks.
                          </span>
                          <button
                            type="button"
                            onClick={() => togglePreviewLocked(week.weekNumber)}
                            className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <span>
                              {isLockedPreviewOpen
                                ? 'Hide upcoming tasks'
                                : 'Preview upcoming tasks'}
                            </span>
                            {isLockedPreviewOpen ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      )}

                      {(!isLocked || isLockedPreviewOpen) && (
                        visibleTasks.length === 0 ? (
                          <p className="text-xs text-zinc-500 py-3 text-center">
                            No {activeCategory} tasks in Week {week.weekNumber}.
                          </p>
                        ) : (
                          <div className="space-y-3.5">
                            {visibleTasks.map((task, idx) => {
                              const isCompleted = task.status === 'completed';
                              const isBusy = updatingTask === task.taskId;
                              const dayLabel = getDayWindow(idx);
                              const savedScore = quizScores[task.taskId];

                              return (
                                <div
                                  key={task.taskId}
                                  className={`p-4 sm:p-5 rounded-xl border transition-all space-y-3 ${
                                    isCompleted
                                      ? 'bg-emerald-500/[0.05] border-emerald-500/25 opacity-90'
                                      : 'bg-zinc-950/85 border-white/[0.1] hover:border-emerald-500/40'
                                  }`}
                                >
                                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                    <div className="flex items-start gap-3">
                                      <button
                                        type="button"
                                        onClick={() => handleTaskCheckboxClick(task)}
                                        disabled={isBusy}
                                        aria-label={
                                          isCompleted
                                            ? `Reset ${task.title} to pending`
                                            : `Take 10-question quiz to complete ${task.title}`
                                        }
                                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition-all flex-shrink-0 cursor-pointer ${
                                          isCompleted
                                            ? 'bg-emerald-500 border-emerald-400 text-zinc-950 shadow-[0_0_10px_rgba(16,185,129,0.45)]'
                                            : 'border-zinc-600 hover:border-emerald-400 bg-[#09090B]'
                                        }`}
                                      >
                                        {isCompleted && <CheckCircle2 className="w-3.5 h-3.5" />}
                                      </button>

                                      <div className="space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300 tabular-nums">
                                            {dayLabel}
                                          </span>
                                          <span className="px-2 py-0.5 rounded bg-zinc-900 border border-white/10 text-[10px] text-zinc-300 font-medium">
                                            {task.category}
                                          </span>
                                          <Badge variant={task.priority}>{task.priority}</Badge>
                                          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 tabular-nums">
                                            <Clock className="w-3 h-3 text-emerald-400" />
                                            {task.estimatedTime}
                                          </span>
                                        </div>

                                        <h4
                                          className={`font-['Plus_Jakarta_Sans',sans-serif] text-sm font-bold ${
                                            isCompleted
                                              ? 'line-through text-zinc-400'
                                              : 'text-zinc-100'
                                          }`}
                                        >
                                          {task.title}
                                        </h4>

                                        <p className="text-xs text-zinc-400 leading-relaxed">
                                          <strong className="text-zinc-300">What to do &amp; why:</strong>{' '}
                                          {task.description}
                                        </p>

                                        {isCompleted && (
                                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300 tabular-nums">
                                            ✓ Verified
                                            {typeof savedScore === 'number'
                                              ? ` (Score: ${savedScore}/10)`
                                              : ''}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  {!isCompleted && (
                                    <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-white/[0.06]">
                                      <Link
                                        to={`/courses?topic=${encodeURIComponent(task.title)}`}
                                        className="px-3.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/15 hover:border-emerald-500/40 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 transition-all"
                                      >
                                        <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                                        <span>Learn in Courses →</span>
                                      </Link>

                                      <button
                                        type="button"
                                        onClick={() => setQuizTask(task)}
                                        disabled={isBusy}
                                        className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_0_16px_-5px_rgba(16,185,129,0.55)] transition-all cursor-pointer disabled:opacity-50"
                                      >
                                        <Award className="w-3.5 h-3.5" />
                                        <span>Take 10-Q Quiz to Complete</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : null}

          <NextStepBanner
            description="Ready to learn your target skills or practice coding problems?"
            secondaryLabel="YouTube Courses & Study Hub"
            secondaryTo="/courses"
            primaryLabel="Practice DSA"
            primaryTo="/dsa"
          />
        </main>
      </div>

      {/* 10-Question Verification Quiz Modal */}
      <RoadmapQuizModal
        isOpen={Boolean(quizTask)}
        task={quizTask}
        onClose={() => setQuizTask(null)}
        onPassed={(score) => {
          if (quizTask) {
            handleQuizPassed(quizTask, score);
          }
        }}
      />
    </div>
  );
};

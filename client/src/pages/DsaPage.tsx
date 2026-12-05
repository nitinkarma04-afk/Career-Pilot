import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { NextStepBanner, StagePill } from '../components/common/NextStepBanner';
import { CodeWorkbenchModal, DsaProblemItem } from '../components/dsa/CodeWorkbenchModal';
import { ImportantPlacementSheetModal } from '../components/dsa/ImportantPlacementSheetModal';
import api from '../services/api';
import {
  Search,
  CheckCircle2,
  Circle,
  Clock,
  Bookmark,
  Play,
  Shuffle,
  Award,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ExternalLink,
  Loader2,
  Code2,
  Building2,
  RotateCcw,
  ArrowRight,
  Sparkles,
  Layers,
  Flame
} from 'lucide-react';

interface TopicStat {
  topic: string;
  total: number;
  solved: number;
  attempted: number;
  completionPercentage: number;
}

interface OverallStats {
  totalProblems: number;
  solvedTotal: number;
  attemptedTotal: number;
  bookmarkedTotal: number;
  completionPercentage: number;
  byDifficulty: {
    Easy: { total: number; solved: number };
    Medium: { total: number; solved: number };
    Hard: { total: number; solved: number };
  };
}

type SheetKey = 'all' | 'tcs' | 'service' | 'product';

const PAGE_SIZE = 15;
const COMPANY_OPTIONS = [
  'All',
  'TCS NQT',
  'Infosys',
  'Wipro',
  'Accenture',
  'Cognizant',
  'Amazon',
  'Microsoft',
  'Google'
];

function matchesSheet(prob: DsaProblemItem, sheet: SheetKey): boolean {
  const tags = prob.companyTags || [];
  if (sheet === 'tcs') return tags.includes('TCS NQT');
  if (sheet === 'service') {
    return tags.includes('Infosys') || tags.includes('Wipro') || tags.includes('Accenture');
  }
  if (sheet === 'product') {
    return tags.includes('Amazon') || tags.includes('Microsoft') || tags.includes('Google');
  }
  return true;
}

export const DsaPage: React.FC = () => {
  const [problems, setProblems] = useState<DsaProblemItem[]>([]);
  const [topicStats, setTopicStats] = useState<TopicStat[]>([]);
  const [overallStats, setOverallStats] = useState<OverallStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Curated Placement Sheet state
  const [activeSheet, setActiveSheet] = useState<SheetKey>('all');

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('All');
  const [selectedCompany, setSelectedCompany] = useState('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [sortBy, setSortBy] = useState<'default' | 'difficulty' | 'acceptance'>('default');
  const [currentPage, setCurrentPage] = useState(1);

  // Dropdown state
  const [openDropdown, setOpenDropdown] = useState<
    'topic' | 'company' | 'difficulty' | 'status' | 'sort' | null
  >(null);

  // Active modals
  const [activeProblemId, setActiveProblemId] = useState<string | null>(null);
  const [isSheetModalOpen, setIsSheetModalOpen] = useState(false);

  const solvedTodayCount = useMemo(() => {
    const today = new Date().toDateString();
    return problems.filter(
      (p) => p.status === 'Solved' && p.solvedAt && new Date(p.solvedAt).toDateString() === today
    ).length;
  }, [problems]);

  const fetchProblems = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/dsa/problems');
      const nextProblems = data.problems || [];
      const nextTopicStats = data.topicStats || [];
      const nextOverallStats = data.overallStats || null;

      setProblems(nextProblems);
      setTopicStats(nextTopicStats);
      setOverallStats(nextOverallStats);

      try {
        sessionStorage.setItem(
          'cp_dsa_problems_v1',
          JSON.stringify({
            problems: nextProblems,
            topicStats: nextTopicStats,
            overallStats: nextOverallStats
          })
        );
      } catch {
        // ignore storage quota errors
      }
    } catch (err: any) {
      if (!silent) {
        setError(err?.response?.data?.message || 'Unable to load DSA problems.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let hydrated = false;
    try {
      const cached = sessionStorage.getItem('cp_dsa_problems_v1');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed?.problems) && parsed.problems.length > 0) {
          setProblems(parsed.problems);
          setTopicStats(parsed.topicStats || []);
          setOverallStats(parsed.overallStats || null);
          setLoading(false);
          hydrated = true;
        }
      }
    } catch {
      // ignore invalid cache
    }
    fetchProblems(hydrated);
  }, [fetchProblems]);

  const handleToggleBookmark = async (problemId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const { data } = await api.post(`/dsa/bookmark/${problemId}`);
      setProblems((prev) =>
        prev.map((p) => (p.problemId === problemId ? { ...p, bookmarked: data.bookmarked } : p))
      );
    } catch {
      // ignore
    }
  };

  const handleToggleSolved = async (problemId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const { data } = await api.post(`/dsa/toggle-solved/${problemId}`);
      setProblems((prev) =>
        prev.map((p) => (p.problemId === problemId ? { ...p, status: data.status } : p))
      );
    } catch {
      // ignore
    }
  };

  // Compute live counters for all 4 Placement Sheets
  const placementSheets = useMemo(() => {
    const defs: Array<{ key: SheetKey; title: string; subtitle: string }> = [
      { key: 'all', title: 'Top 250 Placement Sheet', subtitle: 'All 12 Topics' },
      { key: 'tcs', title: 'TCS NQT / Digital Prep', subtitle: 'TCS NQT Tagged' },
      { key: 'service', title: 'Infosys / Wipro / Accenture', subtitle: 'Service Core' },
      { key: 'product', title: 'Product SDE-1 Must-Do', subtitle: 'Amazon • MSFT • Google' }
    ];
    return defs.map((d) => {
      const list = problems.filter((p) => matchesSheet(p, d.key));
      const solved = list.filter((p) => p.status === 'Solved').length;
      const total = list.length;
      const pct = total > 0 ? Math.round((solved / total) * 100) : 0;
      return { ...d, solved, total, pct };
    });
  }, [problems]);

  // Problems belonging to the currently selected Placement Sheet
  const sheetProblems = useMemo(
    () => problems.filter((p) => matchesSheet(p, activeSheet)),
    [problems, activeSheet]
  );

  // Sheet-level stats for the 3-Column Command Deck
  const sheetSummary = useMemo(() => {
    const total = sheetProblems.length;
    const solved = sheetProblems.filter((p) => p.status === 'Solved').length;
    const attempted = sheetProblems.filter((p) => p.status === 'Attempted').length;
    const bookmarked = sheetProblems.filter((p) => p.bookmarked).length;
    const pct = total > 0 ? Math.round((solved / total) * 100) : 0;
    const byDiff = {
      Easy: {
        total: sheetProblems.filter((p) => p.difficulty === 'Easy').length,
        solved: sheetProblems.filter((p) => p.difficulty === 'Easy' && p.status === 'Solved').length
      },
      Medium: {
        total: sheetProblems.filter((p) => p.difficulty === 'Medium').length,
        solved: sheetProblems.filter((p) => p.difficulty === 'Medium' && p.status === 'Solved').length
      },
      Hard: {
        total: sheetProblems.filter((p) => p.difficulty === 'Hard').length,
        solved: sheetProblems.filter((p) => p.difficulty === 'Hard' && p.status === 'Solved').length
      }
    };
    return { total, solved, attempted, bookmarked, pct, byDiff };
  }, [sheetProblems]);

  const handleRandomPractice = () => {
    const unsolved = sheetProblems.filter((p) => p.status !== 'Solved');
    const pool = unsolved.length > 0 ? unsolved : sheetProblems;
    if (pool.length === 0) return;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setActiveProblemId(picked.problemId);
  };

  const hasActiveFilters =
    selectedTopic !== 'All' ||
    selectedCompany !== 'All' ||
    selectedDifficulty !== 'All' ||
    selectedStatus !== 'All' ||
    searchQuery.trim() !== '' ||
    sortBy !== 'default';

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedTopic('All');
    setSelectedCompany('All');
    setSelectedDifficulty('All');
    setSelectedStatus('All');
    setSortBy('default');
  };

  const filteredProblems = useMemo(() => {
    let list = [...sheetProblems];

    if (selectedTopic !== 'All') {
      list = list.filter((p) => p.topic === selectedTopic);
    }
    if (selectedCompany !== 'All') {
      list = list.filter((p) => (p.companyTags || []).includes(selectedCompany));
    }
    if (selectedDifficulty !== 'All') {
      list = list.filter((p) => p.difficulty === selectedDifficulty);
    }
    if (selectedStatus === 'Bookmarked') {
      list = list.filter((p) => p.bookmarked);
    } else if (selectedStatus === 'Not Attempted') {
      list = list.filter((p) => (p.status || 'Todo') === 'Todo');
    } else if (selectedStatus !== 'All') {
      list = list.filter((p) => (p.status || 'Todo') === selectedStatus);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.topic.toLowerCase().includes(q) ||
          (p.companyTags || []).some((t) => t.toLowerCase().includes(q))
      );
    }

    if (sortBy === 'difficulty') {
      const rank = { Easy: 1, Medium: 2, Hard: 3 };
      list.sort((a, b) => rank[a.difficulty] - rank[b.difficulty]);
    } else if (sortBy === 'acceptance') {
      list.sort(
        (a, b) =>
          parseFloat(String(b.acceptanceRate ?? 0)) - parseFloat(String(a.acceptanceRate ?? 0))
      );
    }

    return list;
  }, [
    sheetProblems,
    selectedTopic,
    selectedCompany,
    selectedDifficulty,
    selectedStatus,
    searchQuery,
    sortBy
  ]);

  const activeProblem = useMemo(
    () => problems.find((p) => p.problemId === activeProblemId) || null,
    [problems, activeProblemId]
  );

  const activeFilteredIndex = useMemo(
    () => filteredProblems.findIndex((p) => p.problemId === activeProblemId),
    [filteredProblems, activeProblemId]
  );

  const nextUnsolvedCandidate = useMemo(() => {
    if (!activeProblemId) return null;
    const afterCurrent = filteredProblems
      .slice(Math.max(0, activeFilteredIndex + 1))
      .find((p) => p.status !== 'Solved');
    if (afterCurrent) return afterCurrent;
    return (
      filteredProblems.find((p) => p.status !== 'Solved' && p.problemId !== activeProblemId) ||
      problems.find((p) => p.status !== 'Solved' && p.problemId !== activeProblemId) ||
      null
    );
  }, [activeProblemId, activeFilteredIndex, filteredProblems, problems]);

  const hasNextProblem = Boolean(nextUnsolvedCandidate);

  const handleNextProblem = () => {
    if (!nextUnsolvedCandidate) return;
    setActiveProblemId(nextUnsolvedCandidate.problemId);
  };

  const handleProblemSolved = useCallback(
    (
      problemId: string,
      meta: {
        status: 'Solved' | 'Attempted';
        language: 'javascript' | 'python' | 'java' | 'cpp';
        code: string;
        runtimeMs?: number;
      }
    ) => {
      setProblems((prev) => {
        const updated = prev.map((p) =>
          p.problemId === problemId
            ? {
                ...p,
                status: meta.status,
                lastLanguage: meta.language,
                lastRuntimeMs: meta.runtimeMs ?? p.lastRuntimeMs,
                solvedAt:
                  meta.status === 'Solved' ? p.solvedAt || new Date().toISOString() : p.solvedAt,
                savedCodeByLang: { ...(p.savedCodeByLang || {}), [meta.language]: meta.code }
              }
            : p
        );

        const nextTopicStats = topicStats.map((ts) => {
          const inTopic = updated.filter((p) => p.topic === ts.topic);
          const solved = inTopic.filter((p) => p.status === 'Solved').length;
          const attempted = inTopic.filter((p) => p.status === 'Attempted').length;
          return {
            ...ts,
            solved,
            attempted,
            completionPercentage: inTopic.length > 0 ? Math.round((solved / inTopic.length) * 100) : 0
          };
        });

        const solvedTotal = updated.filter((p) => p.status === 'Solved').length;
        const attemptedTotal = updated.filter((p) => p.status === 'Attempted').length;
        const nextOverallStats: OverallStats | null = overallStats
          ? {
              ...overallStats,
              solvedTotal,
              attemptedTotal,
              completionPercentage:
                updated.length > 0 ? Math.round((solvedTotal / updated.length) * 100) : 0,
              byDifficulty: {
                Easy: {
                  total: updated.filter((p) => p.difficulty === 'Easy').length,
                  solved: updated.filter((p) => p.difficulty === 'Easy' && p.status === 'Solved')
                    .length
                },
                Medium: {
                  total: updated.filter((p) => p.difficulty === 'Medium').length,
                  solved: updated.filter((p) => p.difficulty === 'Medium' && p.status === 'Solved')
                    .length
                },
                Hard: {
                  total: updated.filter((p) => p.difficulty === 'Hard').length,
                  solved: updated.filter((p) => p.difficulty === 'Hard' && p.status === 'Solved')
                    .length
                }
              }
            }
          : null;

        setTopicStats(nextTopicStats);
        if (nextOverallStats) setOverallStats(nextOverallStats);

        try {
          sessionStorage.setItem(
            'cp_dsa_problems_v1',
            JSON.stringify({
              problems: updated,
              topicStats: nextTopicStats,
              overallStats: nextOverallStats
            })
          );
        } catch {
          // ignore
        }

        return updated;
      });
    },
    [topicStats, overallStats]
  );

  const totalPages = Math.max(1, Math.ceil(filteredProblems.length / PAGE_SIZE));
  const paginatedProblems = useMemo(() => {
    const safePage = Math.min(currentPage, totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProblems.slice(start, start + PAGE_SIZE);
  }, [filteredProblems, currentPage, totalPages]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    activeSheet,
    selectedTopic,
    selectedCompany,
    selectedDifficulty,
    selectedStatus,
    searchQuery,
    sortBy
  ]);

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const maxButtons = 5;
    let start = Math.max(1, currentPage - 2);
    const end = Math.min(totalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    for (let i = start; i <= end; i += 1) {
      pages.push(i);
    }
    return pages;
  }, [currentPage, totalPages]);

  const ringPct = sheetSummary.pct;
  const ringCircumference = 2 * Math.PI * 36;
  const ringDashOffset = ringCircumference - (ringPct / 100) * ringCircumference;
  const activeSheetMeta = placementSheets.find((s) => s.key === activeSheet);

  return (
    <div
      className="h-screen w-full overflow-hidden bg-[#09090B] flex text-zinc-100 font-sans selection:bg-emerald-500 selection:text-white"
      onClick={() => openDropdown && setOpenDropdown(null)}
    >
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <Navbar />

        <main className="flex-1 overflow-y-auto overflow-x-hidden w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
          <StagePill step={4} label="Practice & Interview Readiness" />

          {/* Curated Placement Sheets Switcher */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {placementSheets.map((sheet) => {
              const isSelected = activeSheet === sheet.key;
              return (
                <button
                  key={sheet.key}
                  onClick={() => {
                    setActiveSheet(sheet.key);
                    setSelectedCompany('All');
                  }}
                  className={`text-left p-4 rounded-2xl border transition-all ${
                    isSelected
                      ? 'bg-emerald-500/15 border-emerald-500/45 shadow-[0_0_24px_rgba(16,185,129,0.14)]'
                      : 'bg-[#111113]/90 border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white truncate">
                      <Layers
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? 'text-emerald-400' : 'text-zinc-400'
                        }`}
                      />
                      {sheet.title}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isSelected
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-white/5 text-zinc-400'
                      }`}
                    >
                      {overallStats ? `${sheet.pct}%` : '--'}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-400">
                    <span>{sheet.subtitle}</span>
                    <span className="font-mono text-zinc-300">
                      {overallStats ? `${sheet.solved}/${sheet.total}` : '--/--'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 3-Column Executive Command Deck */}
          <div className="p-6 rounded-2xl bg-[#111113]/90 backdrop-blur-xl border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.45)] grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Column 1: Mastery Ring & Plain-English Progress Clarity */}
            <div className="lg:col-span-4 flex items-center gap-5 lg:pr-5 lg:border-r lg:border-white/10">
              <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 88 88">
                  <circle
                    cx="44"
                    cy="44"
                    r="36"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="8"
                    fill="none"
                  />
                  <circle
                    cx="44"
                    cy="44"
                    r="36"
                    stroke="#10B981"
                    strokeWidth="8"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringDashOffset}
                    className="transition-all duration-700"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-bold text-white">{ringPct}%</span>
                  <span className="text-[10px] text-zinc-400">Complete</span>
                </div>
              </div>

              <div className="space-y-1.5 min-w-0">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[11px] font-semibold">
                  <Code2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {activeSheetMeta?.title || 'Complete Placement Sheet'}
                  </span>
                </div>
                {overallStats ? (
                  <>
                    <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white leading-snug">
                      You have solved {sheetSummary.solved} of {sheetSummary.total} problems
                    </h1>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {sheetSummary.pct}% complete • Solve 3 Easy/Medium problems daily to unlock full placement readiness.
                    </p>
                    <div className="pt-1">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${
                          solvedTodayCount >= 3
                            ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                            : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                        }`}
                      >
                        <Flame className="w-3.5 h-3.5" />
                        Today&apos;s Goal: {Math.min(solvedTodayCount, 3)}/3 Solved
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="space-y-2 pt-1">
                    <div className="h-6 w-48 rounded-lg bg-white/5 animate-pulse" />
                    <div className="h-4 w-56 rounded-lg bg-white/5 animate-pulse" />
                  </div>
                )}
              </div>
            </div>

            {/* Column 2: Difficulty Breakdown Bars & Company Focus Chips */}
            <div className="lg:col-span-4 flex flex-col justify-between gap-4 lg:pr-5 lg:border-r lg:border-white/10">
              <div className="space-y-2.5">
                {[
                  {
                    label: 'Easy',
                    solved: sheetSummary.byDiff.Easy.solved,
                    total: sheetSummary.byDiff.Easy.total,
                    bar: 'bg-emerald-500',
                    text: 'text-emerald-300'
                  },
                  {
                    label: 'Medium',
                    solved: sheetSummary.byDiff.Medium.solved,
                    total: sheetSummary.byDiff.Medium.total,
                    bar: 'bg-amber-500',
                    text: 'text-amber-300'
                  },
                  {
                    label: 'Hard',
                    solved: sheetSummary.byDiff.Hard.solved,
                    total: sheetSummary.byDiff.Hard.total,
                    bar: 'bg-rose-500',
                    text: 'text-rose-300'
                  }
                ].map((d) => {
                  const pct = d.total > 0 ? Math.round((d.solved / d.total) * 100) : 0;
                  return (
                    <div key={d.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className={`font-semibold ${d.text}`}>{d.label}</span>
                        <span className="text-zinc-400 font-mono">
                          {d.solved}/{d.total}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${d.bar} transition-all duration-500`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Company Focus
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['All', 'TCS NQT', 'Infosys', 'Wipro', 'Amazon', 'Microsoft'].map((comp) => (
                    <button
                      key={comp}
                      onClick={() => setSelectedCompany(comp)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all ${
                        selectedCompany === comp
                          ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                          : 'bg-[#09090B] border-white/10 text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      {comp}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Column 3: Recommended Next + Primary CTAs & External Practice Menu */}
            <div className="lg:col-span-4 flex flex-col justify-between gap-3">
              {(() => {
                const nextUnsolved =
                  sheetProblems.find((p) => p.status !== 'Solved') || sheetProblems[0];
                return nextUnsolved ? (
                  <div className="p-3.5 rounded-xl bg-[#09090B]/90 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                        <Sparkles className="w-3.5 h-3.5" /> Recommended Next
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] text-zinc-300">
                        {nextUnsolved.difficulty}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">
                          {nextUnsolved.title}
                        </div>
                        <div className="text-[11px] text-zinc-400 truncate">
                          {nextUnsolved.topic}
                          {nextUnsolved.companyTags?.[0]
                            ? ` • ${nextUnsolved.companyTags[0]}`
                            : ''}
                        </div>
                      </div>
                      <button
                        onClick={() => setActiveProblemId(nextUnsolved.problemId)}
                        className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30 transition-all"
                      >
                        Solve Next <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : null;
              })()}

              {/* Dedicated Important Placement Sheet (250+) Trigger Card */}
              <button
                onClick={() => setIsSheetModalOpen(true)}
                className="w-full text-left p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/15 hover:border-emerald-500/50 transition-all group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                    <Layers className="w-3.5 h-3.5" />
                    Important Placement Sheet (250+)
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-emerald-300 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <p className="mt-0.5 text-[11px] text-zinc-300">
                  Curated TCS, Infosys &amp; Product Sheet • Solve Here, LeetCode or GFG →
                </p>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleRandomPractice}
                  disabled={sheetProblems.length === 0}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/5 border border-white/15 text-xs font-semibold text-zinc-200 hover:bg-white/10 hover:border-white/25 transition-all disabled:opacity-50"
                >
                  <Shuffle className="w-3.5 h-3.5 text-emerald-400" />
                  Random Unsolved
                </button>

                <Link
                  to="/dsa/assessment"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 text-xs font-bold hover:brightness-110 transition-all shadow-[0_0_20px_rgba(16,185,129,0.25)] whitespace-nowrap"
                >
                  <Award className="w-3.5 h-3.5" />
                  Timed Assessment
                </Link>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20 rounded-2xl bg-[#111113]/80 border border-white/10">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-400 mr-3" />
              <span className="text-sm text-zinc-400">Loading curated placement DSA sheet...</span>
            </div>
          ) : error ? (
            <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between">
              <span className="text-sm text-rose-300">{error}</span>
              <button
                onClick={() => fetchProblems()}
                className="px-4 py-2 rounded-xl bg-rose-500/20 text-rose-200 text-xs font-semibold hover:bg-rose-500/30"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              {/* 12 Topic Mastery Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {topicStats.map((t) => {
                  const isActive = selectedTopic === t.topic;
                  const barColor =
                    t.completionPercentage >= 75
                      ? 'bg-emerald-500'
                      : t.completionPercentage >= 35
                      ? 'bg-amber-500'
                      : 'bg-zinc-600';
                  return (
                    <button
                      key={t.topic}
                      onClick={() => setSelectedTopic(isActive ? 'All' : t.topic)}
                      className={`text-left p-3.5 rounded-2xl border transition-all ${
                        isActive
                          ? 'bg-emerald-500/15 border-emerald-500/45 shadow-[0_0_20px_rgba(16,185,129,0.15)]'
                          : 'bg-[#111113]/90 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-semibold text-zinc-200 truncate">{t.topic}</div>
                      <div className="mt-1.5 flex items-baseline justify-between">
                        <span className="text-base font-bold text-white">
                          {t.completionPercentage}%
                        </span>
                        <span className="text-[11px] text-zinc-400">
                          {t.solved}/{t.total}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barColor} transition-all duration-500`}
                          style={{ width: `${t.completionPercentage}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Search & Multi-Filter Toolbar */}
              <div
                className="flex flex-wrap items-center gap-2.5 p-4 rounded-2xl bg-[#111113]/90 border border-white/10"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search problem title, topic, or company (e.g. TCS NQT, Amazon)..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#09090B] border border-white/10 focus:border-emerald-500/50 focus:outline-none text-sm text-zinc-100 placeholder:text-zinc-500"
                  />
                </div>

                {/* Topic Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setOpenDropdown(openDropdown === 'topic' ? null : 'topic')}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#09090B] border border-white/10 text-xs font-semibold text-zinc-200 hover:border-white/25"
                  >
                    <span>{selectedTopic === 'All' ? 'All Topics' : selectedTopic}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                  </button>
                  {openDropdown === 'topic' && (
                    <div className="absolute right-0 mt-1.5 w-52 max-h-72 overflow-y-auto rounded-xl bg-[#111113] border border-white/15 shadow-2xl py-1 z-30">
                      {['All', ...topicStats.map((t) => t.topic)].map((t) => (
                        <button
                          key={t}
                          onClick={() => {
                            setSelectedTopic(t);
                            setOpenDropdown(null);
                          }}
                          className={`w-full text-left px-3.5 py-2 text-xs hover:bg-white/5 ${
                            selectedTopic === t ? 'text-emerald-400 font-semibold' : 'text-zinc-300'
                          }`}
                        >
                          {t === 'All' ? 'All Topics' : t}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Company Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setOpenDropdown(openDropdown === 'company' ? null : 'company')}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all ${
                      selectedCompany !== 'All'
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-[#09090B] border-white/10 text-zinc-200 hover:border-white/25'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>{selectedCompany === 'All' ? 'All Companies' : selectedCompany}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                  </button>
                  {openDropdown === 'company' && (
                    <div className="absolute right-0 mt-1.5 w-44 rounded-xl bg-[#111113] border border-white/15 shadow-2xl py-1 z-30">
                      {COMPANY_OPTIONS.map((c) => (
                        <button
                          key={c}
                          onClick={() => {
                            setSelectedCompany(c);
                            setOpenDropdown(null);
                          }}
                          className={`w-full text-left px-3.5 py-2 text-xs hover:bg-white/5 ${
                            selectedCompany === c
                              ? 'text-emerald-400 font-semibold'
                              : 'text-zinc-300'
                          }`}
                        >
                          {c === 'All' ? 'All Companies' : c}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Difficulty Dropdown */}
                <div className="relative">
                  <button
                    onClick={() =>
                      setOpenDropdown(openDropdown === 'difficulty' ? null : 'difficulty')
                    }
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#09090B] border border-white/10 text-xs font-semibold text-zinc-200 hover:border-white/25"
                  >
                    <span>
                      {selectedDifficulty === 'All' ? 'All Difficulties' : selectedDifficulty}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                  </button>
                  {openDropdown === 'difficulty' && (
                    <div className="absolute right-0 mt-1.5 w-40 rounded-xl bg-[#111113] border border-white/15 shadow-2xl py-1 z-30">
                      {['All', 'Easy', 'Medium', 'Hard'].map((d) => (
                        <button
                          key={d}
                          onClick={() => {
                            setSelectedDifficulty(d);
                            setOpenDropdown(null);
                          }}
                          className={`w-full text-left px-3.5 py-2 text-xs hover:bg-white/5 ${
                            selectedDifficulty === d
                              ? 'text-emerald-400 font-semibold'
                              : 'text-zinc-300'
                          }`}
                        >
                          {d === 'All' ? 'All Difficulties' : d}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Status Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setOpenDropdown(openDropdown === 'status' ? null : 'status')}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#09090B] border border-white/10 text-xs font-semibold text-zinc-200 hover:border-white/25"
                  >
                    <span>{selectedStatus === 'All' ? 'All Status' : selectedStatus}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                  </button>
                  {openDropdown === 'status' && (
                    <div className="absolute right-0 mt-1.5 w-40 rounded-xl bg-[#111113] border border-white/15 shadow-2xl py-1 z-30">
                      {['All', 'Solved', 'Attempted', 'Not Attempted', 'Bookmarked'].map((s) => (
                        <button
                          key={s}
                          onClick={() => {
                            setSelectedStatus(s);
                            setOpenDropdown(null);
                          }}
                          className={`w-full text-left px-3.5 py-2 text-xs hover:bg-white/5 ${
                            selectedStatus === s
                              ? 'text-emerald-400 font-semibold'
                              : 'text-zinc-300'
                          }`}
                        >
                          {s === 'All' ? 'All Status' : s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Sort Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setOpenDropdown(openDropdown === 'sort' ? null : 'sort')}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#09090B] border border-white/10 text-xs font-semibold text-zinc-200 hover:border-white/25"
                  >
                    <span>
                      Sort:{' '}
                      {sortBy === 'default'
                        ? 'Sheet Order'
                        : sortBy === 'difficulty'
                        ? 'Difficulty'
                        : 'Acceptance'}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                  </button>
                  {openDropdown === 'sort' && (
                    <div className="absolute right-0 mt-1.5 w-40 rounded-xl bg-[#111113] border border-white/15 shadow-2xl py-1 z-30">
                      {[
                        { id: 'default', label: 'Sheet Order' },
                        { id: 'difficulty', label: 'Difficulty' },
                        { id: 'acceptance', label: 'Acceptance %' }
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          onClick={() => {
                            setSortBy(opt.id as any);
                            setOpenDropdown(null);
                          }}
                          className={`w-full text-left px-3.5 py-2 text-xs hover:bg-white/5 ${
                            sortBy === opt.id ? 'text-emerald-400 font-semibold' : 'text-zinc-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {hasActiveFilters && (
                  <button
                    onClick={handleClearFilters}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition-all"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Clear Filters
                  </button>
                )}
              </div>

              {/* Clean Problems Table */}
              <div className="rounded-2xl bg-[#111113]/90 border border-white/10 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-zinc-400 bg-white/[0.02]">
                        <th className="py-3.5 px-4 w-12">Status</th>
                        <th className="py-3.5 px-4 w-14">#</th>
                        <th className="py-3.5 px-4">Problem</th>
                        <th className="py-3.5 px-4">Companies</th>
                        <th className="py-3.5 px-4">Topic</th>
                        <th className="py-3.5 px-4">Difficulty</th>
                        <th className="py-3.5 px-4">Acceptance</th>
                        <th className="py-3.5 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-sm">
                      {paginatedProblems.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-12 text-center text-zinc-400 text-sm">
                            No problems match your current filters.
                          </td>
                        </tr>
                      ) : (
                        paginatedProblems.map((prob) => {
                          const num = prob.problemId.replace(/^dsa-/i, '');
                          const tags = prob.companyTags || [];
                          const visibleTags = tags.slice(0, 2);
                          const extraCount = Math.max(0, tags.length - 2);

                          const diffColor =
                            prob.difficulty === 'Easy'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              : prob.difficulty === 'Medium'
                              ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                              : 'bg-rose-500/15 text-rose-300 border-rose-500/30';

                          const statusIcon =
                            prob.status === 'Solved' ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                            ) : prob.status === 'Attempted' ? (
                              <Clock className="w-5 h-5 text-amber-400" />
                            ) : (
                              <Circle className="w-5 h-5 text-zinc-600" />
                            );

                          return (
                            <tr
                              key={prob.problemId}
                              onClick={() => setActiveProblemId(prob.problemId)}
                              className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                            >
                              <td className="py-3.5 px-4">
                                <button
                                  onClick={(e) => handleToggleSolved(prob.problemId, e)}
                                  className="p-1 rounded-full hover:bg-white/10 transition-colors"
                                  title={
                                    prob.status === 'Solved'
                                      ? 'Marked Solved (click to toggle)'
                                      : 'Mark as Solved (External/Manual sync)'
                                  }
                                  aria-label="Toggle solved status"
                                >
                                  {statusIcon}
                                </button>
                              </td>
                              <td className="py-3.5 px-4 text-xs font-mono text-zinc-400">
                                {num}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-semibold text-white">{prob.title}</span>
                                  <button
                                    onClick={(e) => handleToggleBookmark(prob.problemId, e)}
                                    className={`p-1 rounded-lg transition-colors ${
                                      prob.bookmarked
                                        ? 'text-amber-400'
                                        : 'text-zinc-600 hover:text-zinc-300'
                                    }`}
                                    aria-label="Toggle bookmark"
                                  >
                                    <Bookmark
                                      className={`w-3.5 h-3.5 ${
                                        prob.bookmarked ? 'fill-current' : ''
                                      }`}
                                    />
                                  </button>
                                  <a
                                    href={
                                      prob.leetcodeUrl ||
                                      `https://leetcode.com/problemset/?search=${encodeURIComponent(
                                        prob.title
                                      )}`
                                    }
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-[10px] font-semibold text-amber-300 hover:bg-amber-500/20"
                                    title="Open on LeetCode"
                                  >
                                    LC <ExternalLink className="w-2.5 h-2.5" />
                                  </a>
                                  <a
                                    href={
                                      prob.gfgUrl ||
                                      `https://www.geeksforgeeks.org/explore?page=1&search=${encodeURIComponent(
                                        prob.title
                                      )}`
                                    }
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/20"
                                    title="Open on GeeksforGeeks"
                                  >
                                    GFG <ExternalLink className="w-2.5 h-2.5" />
                                  </a>
                                </div>
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex flex-wrap items-center gap-1">
                                  {visibleTags.map((tag) => (
                                    <span
                                      key={tag}
                                      className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[11px] text-zinc-300 whitespace-nowrap"
                                    >
                                      {tag}
                                    </span>
                                  ))}
                                  {extraCount > 0 && (
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25 text-[10px] font-semibold text-emerald-300">
                                      +{extraCount}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-4">
                                <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs text-zinc-300 whitespace-nowrap">
                                  {prob.topic}
                                </span>
                              </td>
                              <td className="py-3.5 px-4">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full border text-xs font-semibold ${diffColor}`}
                                >
                                  {prob.difficulty}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-xs text-zinc-300 font-mono">
                                {String(prob.acceptanceRate ?? '65%').replace(/%$/, '')}%
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveProblemId(prob.problemId);
                                  }}
                                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                                    prob.status === 'Solved'
                                      ? 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25'
                                      : prob.status === 'Attempted'
                                      ? 'bg-amber-500/15 border border-amber-500/35 text-amber-300 hover:bg-amber-500/25'
                                      : 'bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 font-bold hover:brightness-110'
                                  }`}
                                >
                                  <Play className="w-3 h-3 fill-current" />
                                  {prob.status === 'Solved'
                                    ? '✓ Review'
                                    : prob.status === 'Attempted'
                                    ? 'Continue'
                                    : 'Solve Here'}
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination (15 per page) */}
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 border-t border-white/10 text-xs text-zinc-400">
                  <span>
                    Showing {paginatedProblems.length} of {filteredProblems.length} problems
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage <= 1}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 disabled:opacity-40 hover:bg-white/10 text-zinc-200"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" /> Previous
                    </button>

                    {pageNumbers.map((num) => (
                      <button
                        key={num}
                        onClick={() => setCurrentPage(num)}
                        className={`w-8 h-8 rounded-lg border text-xs font-semibold transition-all ${
                          currentPage === num
                            ? 'bg-emerald-500 text-zinc-950 border-emerald-400 font-bold'
                            : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                        }`}
                      >
                        {num}
                      </button>
                    ))}

                    <button
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage >= totalPages}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 disabled:opacity-40 hover:bg-white/10 text-zinc-200"
                    >
                      Next <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          <NextStepBanner
            eyebrow="Test Your Speed & Topic Mastery"
            description="Ready for a Timed DSA Assessment? Benchmark your topic accuracy—weak topics under 50% are automatically added to your 3-Week Roadmap."
            primaryLabel="Start Timed Assessment"
            primaryTo="/dsa/assessment"
          />
        </main>
      </div>

      {/* 4-Language Split-Pane Workbench Modal */}
      <CodeWorkbenchModal
        problem={activeProblem}
        hasNextProblem={hasNextProblem}
        onNextProblem={handleNextProblem}
        onClose={() => setActiveProblemId(null)}
        onProblemUpdated={() => fetchProblems(true)}
        onProblemSolved={handleProblemSolved}
      />

      {/* Important 250+ Placement Sheet Explorer Modal */}
      <ImportantPlacementSheetModal
        isOpen={isSheetModalOpen}
        problems={problems}
        onClose={() => setIsSheetModalOpen(false)}
        onSolveHere={(problemId) => setActiveProblemId(problemId)}
        onProblemStatusChanged={(problemId, nextStatus) => {
          setProblems((prev) =>
            prev.map((p) =>
              p.problemId === problemId
                ? {
                    ...p,
                    status: nextStatus,
                    solvedAt: nextStatus === 'Solved' ? new Date().toISOString() : p.solvedAt
                  }
                : p
            )
          );
        }}
      />
    </div>
  );
};

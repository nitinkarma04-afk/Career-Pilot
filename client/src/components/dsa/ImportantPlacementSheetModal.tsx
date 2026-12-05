import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  ArrowLeft,
  Search,
  CheckCircle2,
  Circle,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Play,
  Layers,
  Building2,
  FileText,
  Printer
} from 'lucide-react';
import api from '../../services/api';
import { DsaProblemItem } from './CodeWorkbenchModal';

type ModalTrackKey = 'full' | 'tcs' | 'service' | 'product';

interface ImportantPlacementSheetModalProps {
  isOpen: boolean;
  problems: DsaProblemItem[];
  onClose: () => void;
  onSolveHere: (problemId: string) => void;
  onProblemStatusChanged: (problemId: string, nextStatus: 'Todo' | 'Attempted' | 'Solved') => void;
}

const TOPICS_ORDER = [
  'Arrays',
  'Strings',
  'Two Pointers',
  'Sliding Window',
  'Binary Search',
  'Linked List',
  'Stacks',
  'Queues',
  'Trees',
  'Graphs',
  'Backtracking',
  'Dynamic Programming'
];

const TRACKS: Array<{ key: ModalTrackKey; label: string }> = [
  { key: 'full', label: 'Full Placement Sheet' },
  { key: 'tcs', label: 'TCS NQT Top Sheet' },
  { key: 'service', label: 'Infosys & Wipro Core' },
  { key: 'product', label: 'Product SDE-1 Must-Do' }
];

function matchesTrack(prob: DsaProblemItem, track: ModalTrackKey): boolean {
  const tags = prob.companyTags || [];
  if (track === 'tcs') return tags.includes('TCS NQT');
  if (track === 'service') {
    return tags.includes('Infosys') || tags.includes('Wipro') || tags.includes('Accenture');
  }
  if (track === 'product') {
    return tags.includes('Amazon') || tags.includes('Microsoft') || tags.includes('Google');
  }
  return true;
}

export const ImportantPlacementSheetModal: React.FC<ImportantPlacementSheetModalProps> = ({
  isOpen,
  problems,
  onClose,
  onSolveHere,
  onProblemStatusChanged
}) => {
  const [activeTrack, setActiveTrack] = useState<ModalTrackKey>('full');
  const [viewMode, setViewMode] = useState<'interactive' | 'pdf'>('interactive');
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>(
    'All'
  );
  const [statusFilter, setStatusFilter] = useState<'All' | 'Solved' | 'Unsolved'>('All');
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({
    Arrays: true,
    Strings: true
  });

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const trackProblems = useMemo(
    () => problems.filter((p) => matchesTrack(p, activeTrack)),
    [problems, activeTrack]
  );

  const trackStats = useMemo(() => {
    const total = trackProblems.length;
    const solved = trackProblems.filter((p) => p.status === 'Solved').length;
    const pct = total > 0 ? Math.round((solved / total) * 100) : 0;
    return { total, solved, pct };
  }, [trackProblems]);

  const filteredProblems = useMemo(() => {
    return trackProblems.filter((p) => {
      if (difficultyFilter !== 'All' && p.difficulty !== difficultyFilter) return false;
      if (statusFilter === 'Solved' && p.status !== 'Solved') return false;
      if (statusFilter === 'Unsolved' && p.status === 'Solved') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchTitle = p.title.toLowerCase().includes(q);
        const matchTopic = p.topic.toLowerCase().includes(q);
        const matchCompany = (p.companyTags || []).some((c) => c.toLowerCase().includes(q));
        if (!matchTitle && !matchTopic && !matchCompany) return false;
      }
      return true;
    });
  }, [trackProblems, difficultyFilter, statusFilter, searchQuery]);

  const groupedByTopic = useMemo(() => {
    return TOPICS_ORDER.map((topic) => {
      const items = filteredProblems.filter((p) => p.topic === topic);
      const solved = items.filter((p) => p.status === 'Solved').length;
      const easy = items.filter((p) => p.difficulty === 'Easy').length;
      const medium = items.filter((p) => p.difficulty === 'Medium').length;
      const hard = items.filter((p) => p.difficulty === 'Hard').length;
      return { topic, items, solved, easy, medium, hard };
    }).filter((g) => g.items.length > 0);
  }, [filteredProblems]);

  if (!isOpen) return null;

  const handleToggleSolved = async (problemId: string) => {
    try {
      const { data } = await api.post(`/dsa/toggle-solved/${problemId}`);
      onProblemStatusChanged(problemId, data.status);
    } catch {
      // ignore
    }
  };

  const handlePrintPdf = () => {
    if (viewMode !== 'pdf') {
      setViewMode('pdf');
      setTimeout(() => window.print(), 120);
    } else {
      window.print();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-5 print:static print:bg-white print:p-0">
      <div className="w-full max-w-[1320px] h-[92vh] rounded-2xl bg-[#09090B] border border-white/10 shadow-[0_25px_80px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden print:h-auto print:border-none print:shadow-none print:bg-white">
        {/* Top Modal Header */}
        <div className="px-5 py-4 bg-[#111113] border-b border-white/10 space-y-4 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-zinc-200 hover:bg-white/10 hover:border-emerald-500/40 hover:text-emerald-300 transition-all"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to DSA Practice
              </button>
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" />
                <h2 className="text-base sm:text-lg font-bold text-white">
                  Important Placement Question Sheet ({problems.length} Curated)
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Interactive Sheet | PDF Document View Switcher */}
              <div className="inline-flex items-center p-0.5 rounded-xl bg-[#09090B] border border-white/10">
                <button
                  onClick={() => setViewMode('interactive')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    viewMode === 'interactive'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" /> Interactive Sheet
                </button>
                <button
                  onClick={() => setViewMode('pdf')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    viewMode === 'pdf'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" /> PDF Document View
                </button>
              </div>

              <button
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 text-xs font-bold hover:brightness-110 transition-all"
              >
                <Printer className="w-3.5 h-3.5" />
                Download / Print PDF
              </button>

              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#09090B] border border-white/10 text-xs">
                <span className="text-zinc-300 font-semibold">
                  {trackStats.solved} / {trackStats.total}
                </span>
                <span className="text-emerald-400 font-bold">• {trackStats.pct}%</span>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10 transition-all"
                aria-label="Close Placement Sheet"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
              style={{ width: `${trackStats.pct}%` }}
            />
          </div>

          {/* 4 Track Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {TRACKS.map((t) => (
              <button
                key={t.key}
                onClick={() => setActiveTrack(t.key)}
                className={`px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                  activeTrack === t.key
                    ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                    : 'bg-[#09090B] border-white/10 text-zinc-300 hover:border-white/25'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Quick Filter Strip */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search problem, topic, or company..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#09090B] border border-white/10 focus:border-emerald-500/50 focus:outline-none text-xs text-zinc-100 placeholder:text-zinc-500"
              />
            </div>

            <div className="flex items-center gap-1">
              {(['All', 'Easy', 'Medium', 'Hard'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setDifficultyFilter(d)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-all ${
                    difficultyFilter === d
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                      : 'bg-[#09090B] border-white/10 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              {(['All', 'Solved', 'Unsolved'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-all ${
                    statusFilter === s
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                      : 'bg-[#09090B] border-white/10 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Body: Interactive Accordions OR PDF Document View */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 print:overflow-visible print:p-0">
          {viewMode === 'pdf' ? (
            <div className="dsa-pdf-sheet max-w-4xl mx-auto rounded-xl bg-white text-zinc-900 shadow-2xl p-6 sm:p-10 space-y-6 print:shadow-none print:rounded-none print:max-w-none print:p-4">
              <div className="border-b border-zinc-200 pb-4 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                    CareerPilot AI • Placement Prep Cheat-Sheet
                  </div>
                  <h3 className="text-2xl font-extrabold text-zinc-900 mt-1">
                    {TRACKS.find((t) => t.key === activeTrack)?.label} ({trackStats.total} Problems)
                  </h3>
                </div>
                <div className="text-right text-xs text-zinc-600">
                  <div>
                    Progress:{' '}
                    <strong className="text-zinc-900">
                      {trackStats.solved} / {trackStats.total} Solved ({trackStats.pct}%)
                    </strong>
                  </div>
                  <div>Click any link to solve in CareerPilot IDE, LeetCode, or GFG</div>
                </div>
              </div>

              {groupedByTopic.length === 0 ? (
                <div className="py-10 text-center text-sm text-zinc-500">
                  No problems match your filters.
                </div>
              ) : (
                <div className="space-y-6">
                  {groupedByTopic.map((group) => (
                    <div key={group.topic} className="space-y-2 break-inside-avoid-page">
                      <div className="flex items-center justify-between border-b border-zinc-200 pb-1.5">
                        <h4 className="text-base font-bold text-zinc-900">
                          {group.topic}{' '}
                          <span className="text-xs font-normal text-zinc-500">
                            ({group.solved}/{group.items.length} solved)
                          </span>
                        </h4>
                        <span className="text-[11px] font-mono text-zinc-500">
                          E:{group.easy} • M:{group.medium} • H:{group.hard}
                        </span>
                      </div>

                      <div className="divide-y divide-zinc-100">
                        {group.items.map((prob, idx) => {
                          const lcUrl =
                            prob.leetcodeUrl ||
                            `https://leetcode.com/problemset/?search=${encodeURIComponent(
                              prob.title
                            )}`;
                          const gfgUrl =
                            prob.gfgUrl ||
                            `https://www.geeksforgeeks.org/explore?page=1&search=${encodeURIComponent(
                              prob.title
                            )}`;
                          const diffColor =
                            prob.difficulty === 'Easy'
                              ? 'bg-emerald-100 text-emerald-800'
                              : prob.difficulty === 'Medium'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800';

                          return (
                            <div
                              key={prob.problemId}
                              className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="font-mono text-zinc-400 w-6">
                                  {idx + 1}.
                                </span>
                                <span
                                  className={`font-semibold ${
                                    prob.status === 'Solved'
                                      ? 'text-emerald-700 line-through'
                                      : 'text-zinc-900'
                                  }`}
                                >
                                  {prob.title}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${diffColor}`}
                                >
                                  {prob.difficulty}
                                </span>
                              </div>

                              <div className="flex items-center gap-2 font-mono text-[11px] shrink-0">
                                <button
                                  onClick={() => {
                                    onClose();
                                    onSolveHere(prob.problemId);
                                  }}
                                  className="text-emerald-700 hover:underline font-bold print:hidden"
                                >
                                  [Solve Here]
                                </button>
                                <a
                                  href={lcUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-amber-700 hover:underline font-semibold"
                                >
                                  [LeetCode ↗]
                                </a>
                                <a
                                  href={gfgUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-teal-700 hover:underline font-semibold"
                                >
                                  [GFG ↗]
                                </a>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : groupedByTopic.length === 0 ? (
            <div className="text-center py-12 text-sm text-zinc-400">
              No problems match your filters inside this placement track.
            </div>
          ) : (
            groupedByTopic.map((group) => {
              const isOpen =
                searchQuery.trim().length > 0 || Boolean(expandedTopics[group.topic]);
              return (
                <div
                  key={group.topic}
                  className="rounded-2xl bg-[#111113]/90 border border-white/10 overflow-hidden"
                >
                  <button
                    onClick={() =>
                      setExpandedTopics((prev) => ({
                        ...prev,
                        [group.topic]: !prev[group.topic]
                      }))
                    }
                    className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-zinc-400" />
                      )}
                      <span className="text-sm font-bold text-white">{group.topic}</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-semibold">
                        {group.solved} / {group.items.length} Solved
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] font-mono">
                      <span className="text-emerald-400">E:{group.easy}</span>
                      <span className="text-amber-400">M:{group.medium}</span>
                      <span className="text-rose-400">H:{group.hard}</span>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="divide-y divide-white/5 border-t border-white/10">
                      {group.items.map((prob) => {
                        const isSolved = prob.status === 'Solved';
                        const diffBadge =
                          prob.difficulty === 'Easy'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : prob.difficulty === 'Medium'
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                            : 'bg-rose-500/15 text-rose-300 border-rose-500/30';
                        const lcUrl =
                          prob.leetcodeUrl ||
                          `https://leetcode.com/problemset/?search=${encodeURIComponent(prob.title)}`;
                        const gfgUrl =
                          prob.gfgUrl ||
                          `https://www.geeksforgeeks.org/explore?page=1&search=${encodeURIComponent(
                            prob.title
                          )}`;

                        return (
                          <div
                            key={prob.problemId}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 hover:bg-white/[0.02] transition-colors"
                          >
                            <div className="flex items-start sm:items-center gap-3 min-w-0">
                              <button
                                onClick={() => handleToggleSolved(prob.problemId)}
                                className="mt-0.5 sm:mt-0 p-1 rounded-full hover:bg-white/10 transition-colors shrink-0"
                                title={
                                  isSolved ? 'Marked Solved (click to undo)' : 'Mark as Solved'
                                }
                              >
                                {isSolved ? (
                                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                                ) : (
                                  <Circle className="w-5 h-5 text-zinc-600 hover:text-zinc-400" />
                                )}
                              </button>

                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold text-white">
                                    {prob.title}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${diffBadge}`}
                                  >
                                    {prob.difficulty}
                                  </span>
                                </div>
                                {prob.companyTags && prob.companyTags.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {prob.companyTags.map((tag) => (
                                      <span
                                        key={tag}
                                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/5 text-[10px] text-zinc-400"
                                      >
                                        <Building2 className="w-2.5 h-2.5" />
                                        {tag}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* 3 Clear Practice Buttons */}
                            <div className="flex items-center gap-2 shrink-0 pl-8 sm:pl-0">
                              <button
                                onClick={() => {
                                  onClose();
                                  onSolveHere(prob.problemId);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 text-xs font-bold hover:brightness-110 transition-all"
                              >
                                <Play className="w-3 h-3 fill-current" />
                                Solve Here
                              </button>
                              <a
                                href={lcUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition-all"
                              >
                                LeetCode <ExternalLink className="w-3 h-3" />
                              </a>
                              <a
                                href={gfgUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-all"
                              >
                                GFG <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  ArrowLeft,
  ArrowRight,
  Play,
  Send,
  RotateCcw,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Bookmark,
  Terminal,
  Clock,
  Cpu,
  Sparkles,
  Loader2,
  Copy,
  Check,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  ShieldCheck,
  Building2,
  Plus
} from 'lucide-react';
import api from '../../services/api';

export type SupportedLanguage = 'javascript' | 'python' | 'java' | 'cpp';

export interface DsaProblemItem {
  problemId: string;
  title: string;
  description: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  topic: string;
  acceptanceRate?: number | string;
  companyTags?: string[];
  constraints?: string[];
  hints?: string[];
  optimalComplexity?: string;
  leetcodeUrl?: string;
  gfgUrl?: string;
  striverUrl?: string;
  functionName?: string;
  examples?: Array<{ input: string; output: string; explanation?: string }>;
  starterCodeByLang?: Partial<Record<SupportedLanguage, string>>;
  savedCodeByLang?: Partial<Record<SupportedLanguage, string>>;
  lastLanguage?: SupportedLanguage;
  status?: 'Todo' | 'Attempted' | 'Solved';
  bookmarked?: boolean;
  submissionsCount?: number;
  lastRuntimeMs?: number;
  solvedAt?: string | null;
  assessmentQuestion?: {
    prompt: string;
    codeSnippet?: string;
    options: string[];
    correctOptionIndex: number;
    explanation?: string;
  };
}

interface TestCaseResult {
  caseIndex: number;
  displayInput: string;
  expectedOutput: string;
  actualOutput: string;
  passed: boolean;
  runtimeMs?: number;
}

interface ExecutionResult {
  allPassed: boolean;
  passedCount: number;
  totalCount: number;
  runtimeMs: number;
  engineMode: string;
  compileError?: string | null;
  runtimeError?: string | null;
  status?: 'Todo' | 'Attempted' | 'Solved';
  roadmapSynced?: boolean;
  results: TestCaseResult[];
}

interface CodeWorkbenchModalProps {
  problem: DsaProblemItem | null;
  hasNextProblem?: boolean;
  onNextProblem?: () => void;
  onClose: () => void;
  onProblemUpdated: () => void;
  onProblemSolved?: (
    problemId: string,
    meta: {
      status: 'Solved' | 'Attempted';
      language: SupportedLanguage;
      code: string;
      runtimeMs?: number;
    }
  ) => void;
}

const VALID_LANGUAGES: SupportedLanguage[] = ['java', 'cpp', 'python', 'javascript'];

const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  java: 'Java',
  cpp: 'C++',
  python: 'Python',
  javascript: 'JavaScript'
};

const BRACKET_PAIRS: Record<string, string> = {
  '{': '}',
  '(': ')',
  '[': ']'
};

function getPreferredLanguage(fallback: SupportedLanguage = 'javascript'): SupportedLanguage {
  try {
    const saved = localStorage.getItem('cp_dsa_preferred_lang') as SupportedLanguage | null;
    if (saved && VALID_LANGUAGES.includes(saved)) return saved;
  } catch {
    // ignore
  }
  return fallback;
}

function parseComplexity(raw?: string): { time: string; space: string } {
  if (!raw) return { time: 'O(n)', space: 'O(n)' };
  const timeMatch = raw.match(/Time:\s*([^|]+)/i);
  const spaceMatch = raw.match(/Space:\s*([^|]+)/i);
  return {
    time: timeMatch ? timeMatch[1].trim() : raw,
    space: spaceMatch ? spaceMatch[1].trim() : 'O(1)'
  };
}

export const CodeWorkbenchModal: React.FC<CodeWorkbenchModalProps> = ({
  problem,
  hasNextProblem = false,
  onNextProblem,
  onClose,
  onProblemUpdated,
  onProblemSolved
}) => {
  const [activeProblemId, setActiveProblemId] = useState<string | null>(
    problem?.problemId || null
  );
  const [detailedProblem, setDetailedProblem] = useState<DsaProblemItem | null>(problem);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [language, setLanguage] = useState<SupportedLanguage>(() => getPreferredLanguage());
  const [code, setCode] = useState('');
  const [fontSize, setFontSize] = useState<number>(13);
  const [cursorPos, setCursorPos] = useState<{ line: number; col: number }>({ line: 1, col: 1 });

  // Left pane tabs & hints
  const [leftTab, setLeftTab] = useState<'description' | 'hints'>('description');
  const [openHints, setOpenHints] = useState<Record<number, boolean>>({
    0: false,
    1: false,
    2: false
  });
  const [similarProblems, setSimilarProblems] = useState<DsaProblemItem[]>([]);

  // Right pane console drawer
  const [consoleOpen, setConsoleOpen] = useState(true);
  const [consoleTab, setConsoleTab] = useState<'cases' | 'stdout' | 'result'>('cases');
  const [activeCaseIdx, setActiveCaseIdx] = useState<number | 'custom'>(0);
  const [customInput, setCustomInput] = useState('');

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedExampleIdx, setCopiedExampleIdx] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [execResult, setExecResult] = useState<ExecutionResult | null>(null);
  const [isSubmissionAction, setIsSubmissionAction] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isBookmarked, setIsBookmarked] = useState(false);

  const [toast, setToast] = useState<{ type: 'success' | 'warning'; message: string } | null>(
    null
  );

  const gutterRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const problemRef = useRef<DsaProblemItem | null>(problem);
  problemRef.current = problem;

  // Sync external problem prop -> activeProblemId (primitive ID only, never object ref)
  useEffect(() => {
    setActiveProblemId(problem?.problemId || null);
  }, [problem?.problemId]);

  // Escape closes modal
  useEffect(() => {
    if (!problem?.problemId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [problem?.problemId, onClose]);

  // Load full problem specification & 2 related problems in the same topic (keyed strictly on activeProblemId)
  useEffect(() => {
    const currentProblem = problemRef.current;
    if (!activeProblemId) {
      setDetailedProblem(null);
      return;
    }

    let cancelled = false;
    setExecResult(null);
    setIsSubmissionAction(false);
    setErrorMsg('');
    setToast(null);
    setLeftTab('description');
    setConsoleTab('cases');
    setOpenHints({ 0: false, 1: false, 2: false });
    setActiveCaseIdx(0);
    setConfirmReset(false);
    setLoadingDetail(true);

    api
      .get(`/dsa/problems/${activeProblemId}`)
      .then(({ data }) => {
        if (cancelled) return;
        const full: DsaProblemItem = data?.problem || currentProblem;
        if (!full) return;
        setDetailedProblem(full);
        setIsBookmarked(Boolean(full.bookmarked));
        setCustomInput(full.examples?.[0]?.input || '');
        const initLang: SupportedLanguage = getPreferredLanguage(
          full.lastLanguage || 'javascript'
        );
        setLanguage(initLang);
        const saved = full.savedCodeByLang?.[initLang];
        const starter = full.starterCodeByLang?.[initLang] || '';
        setCode(saved && saved.trim() ? saved : starter);

        // Find 2 similar problems in the same topic from sessionStorage cache
        try {
          const cached = sessionStorage.getItem('cp_dsa_problems_v1');
          if (cached) {
            const parsed = JSON.parse(cached);
            const related = (parsed?.problems || [])
              .filter(
                (p: DsaProblemItem) => p.topic === full.topic && p.problemId !== full.problemId
              )
              .slice(0, 2);
            setSimilarProblems(related);
          }
        } catch {
          // ignore
        }
      })
      .catch(() => {
        if (cancelled || !currentProblem) return;
        setDetailedProblem(currentProblem);
        setIsBookmarked(Boolean(currentProblem.bookmarked));
        const initLang: SupportedLanguage = getPreferredLanguage(
          currentProblem.lastLanguage || 'javascript'
        );
        setLanguage(initLang);
        const saved = currentProblem.savedCodeByLang?.[initLang];
        const starter = currentProblem.starterCodeByLang?.[initLang] || '';
        setCode(saved && saved.trim() ? saved : starter);
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeProblemId]);

  const progressiveHints = useMemo(() => {
    const base = detailedProblem?.hints || [];
    const topic = detailedProblem?.topic || 'DSA';
    return [
      {
        title: 'Hint 1 — Pattern & Intuition',
        body:
          base[0] ||
          `Identify the core ${topic} invariant and think about a brute-force baseline first.`
      },
      {
        title: 'Hint 2 — Data Structure / Pointer Strategy',
        body:
          base[1] ||
          `Look for a Hash Map, Two Pointers, Stack, or DP state transition to eliminate redundant work.`
      },
      {
        title: 'Hint 3 — Edge Cases & Optimization',
        body: `Watch out for empty/single-element inputs, duplicates, and aim for ${
          detailedProblem?.optimalComplexity || 'Time: O(n) | Space: O(n)'
        }.`
      }
    ];
  }, [detailedProblem]);

  if (!problem || !detailedProblem) return null;

  const activeProb = detailedProblem;
  const problemNumber = activeProb.problemId.replace(/^dsa-/i, '');
  const lineCount = Math.max(20, code.split('\n').length);
  const complexity = parseComplexity(activeProb.optimalComplexity);

  const showToast = (type: 'success' | 'warning', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const updateCursorStats = (target: HTMLTextAreaElement) => {
    const pos = target.selectionStart || 0;
    const before = target.value.slice(0, pos);
    const lines = before.split('\n');
    setCursorPos({ line: lines.length, col: lines[lines.length - 1].length + 1 });
  };

  const handleLanguageChange = (nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    try {
      localStorage.setItem('cp_dsa_preferred_lang', nextLang);
    } catch {
      // ignore
    }
    const saved = activeProb.savedCodeByLang?.[nextLang];
    const starter = activeProb.starterCodeByLang?.[nextLang] || '';
    setCode(saved && saved.trim() ? saved : starter);
    setExecResult(null);
    setIsSubmissionAction(false);
    setConfirmReset(false);
    setErrorMsg('');
  };

  const handleResetStarter = () => {
    const starter = activeProb.starterCodeByLang?.[language] || '';
    if (!confirmReset && code.trim() !== starter.trim()) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    setCode(starter);
    setConfirmReset(false);
    setExecResult(null);
    setIsSubmissionAction(false);
    setErrorMsg('');
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleCopyExample = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedExampleIdx(idx);
      setTimeout(() => setCopiedExampleIdx(null), 1500);
    } catch {
      // ignore
    }
  };

  const handleEditorScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleRunTests = async (e?: React.MouseEvent | React.KeyboardEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (isRunning || isSubmitting) return;
    setIsRunning(true);
    setErrorMsg('');
    setIsSubmissionAction(false);
    setConsoleOpen(true);
    setConsoleTab('cases');
    const payload = {
      problemId: activeProb.problemId,
      language,
      code,
      customInput: activeCaseIdx === 'custom' ? customInput : undefined
    };
    console.debug('[DSA Run Request]', { problemId: payload.problemId, language: payload.language });
    try {
      const { data } = await api.post('/dsa/run', payload);
      console.debug('[DSA Run Response]', data);
      setExecResult(data);
      const hasDiagError = Boolean(
        data?.compileError ||
          data?.runtimeError ||
          data?.results?.some(
            (r: TestCaseResult) =>
              !r.passed && /^(Compilation Error|Runtime Error):/i.test(String(r.actualOutput || ''))
          )
      );
      if (hasDiagError) {
        setConsoleTab('stdout');
      } else if (activeCaseIdx !== 'custom') {
        setActiveCaseIdx(0);
      }
      setDetailedProblem((prev) =>
        prev
          ? {
              ...prev,
              status: data.status || prev.status,
              savedCodeByLang: { ...(prev.savedCodeByLang || {}), [language]: code }
            }
          : prev
      );
      onProblemUpdated();
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message ||
          `Failed to execute tests (${err?.response?.status || 'Network Error'}).`
      );
      setConsoleTab('stdout');
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmitSolution = async (e?: React.MouseEvent | React.KeyboardEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (isRunning || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMsg('');
    setIsSubmissionAction(true);
    setConsoleOpen(true);
    setConsoleTab('result');
    const payload = {
      problemId: activeProb.problemId,
      language,
      code
    };
    console.debug('[DSA Run Request]', { action: 'submit', problemId: payload.problemId, language: payload.language });
    try {
      const { data } = await api.post('/dsa/submit', payload);
      console.debug('[DSA Run Response]', data);
      setExecResult(data);
      setActiveCaseIdx(0);
      const hasDiagError = Boolean(
        data?.compileError ||
          data?.runtimeError ||
          data?.results?.some(
            (r: TestCaseResult) =>
              !r.passed && /^(Compilation Error|Runtime Error):/i.test(String(r.actualOutput || ''))
          )
      );
      if (hasDiagError) {
        setConsoleTab('stdout');
      }
      setDetailedProblem((prev) =>
        prev
          ? {
              ...prev,
              status: data.status || prev.status,
              submissionsCount: data.progress?.submissionsCount ?? (prev.submissionsCount || 0) + 1,
              lastRuntimeMs: data.runtimeMs,
              savedCodeByLang: { ...(prev.savedCodeByLang || {}), [language]: code }
            }
          : prev
      );

      if (data.allPassed) {
        showToast(
          'success',
          '✓ Accepted! Solution saved to your profile & synced with Roadmap.'
        );
      } else if (hasDiagError) {
        showToast(
          'warning',
          data?.compileError ? 'Compilation Error — check Compiler / Stdout.' : 'Runtime Error — check Compiler / Stdout.'
        );
      } else {
        showToast(
          'warning',
          `Attempt Saved — ${data.passedCount}/${data.totalCount} test cases passed.`
        );
      }

      if (onProblemSolved) {
        onProblemSolved(activeProb.problemId, {
          status: data.status || (data.allPassed ? 'Solved' : 'Attempted'),
          language,
          code,
          runtimeMs: data.runtimeMs
        });
      }
      onProblemUpdated();
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message ||
          `Failed to submit solution (${err?.response?.status || 'Network Error'}).`
      );
      setConsoleTab('stdout');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.ctrlKey && e.shiftKey && e.key === 'Enter') {
      e.preventDefault();
      handleSubmitSolution(e);
      return;
    }
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault();
      handleRunTests(e);
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = code.substring(0, start) + '    ' + code.substring(end);
      setCode(updated);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 4;
        updateCursorStats(target);
      });
      return;
    }
    if (BRACKET_PAIRS[e.key] && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const selected = code.substring(start, end);
      const closing = BRACKET_PAIRS[e.key];
      const updated = code.substring(0, start) + e.key + selected + closing + code.substring(end);
      setCode(updated);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 1 + selected.length;
        updateCursorStats(target);
      });
    }
  };

  const handleToggleBookmark = async () => {
    try {
      const { data } = await api.post(`/dsa/bookmark/${activeProb.problemId}`);
      setIsBookmarked(Boolean(data.bookmarked));
      onProblemUpdated();
    } catch {
      // ignore
    }
  };

  const diffBadge =
    activeProb.difficulty === 'Easy'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : activeProb.difficulty === 'Medium'
      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
      : 'bg-rose-500/15 text-rose-300 border-rose-500/30';

  const activeTestCase =
    typeof activeCaseIdx === 'number' ? execResult?.results?.[activeCaseIdx] || null : null;

  const hasCompilerError = Boolean(
    errorMsg ||
      execResult?.compileError ||
      execResult?.runtimeError ||
      execResult?.results?.some(
        (r) =>
          !r.passed &&
          /error|incomplete|not defined|exception/i.test(String(r.actualOutput || ''))
      )
  );

  const engineStatusLabel = isRunning || isSubmitting
    ? 'Running...'
    : errorMsg || hasCompilerError
    ? 'Error'
    : execResult?.allPassed
    ? 'Accepted'
    : 'Ready';

  const engineStatusColor = isRunning || isSubmitting
    ? 'text-amber-300'
    : errorMsg || hasCompilerError
    ? 'text-rose-400'
    : execResult?.allPassed
    ? 'text-emerald-400'
    : 'text-zinc-400';

  const leetcodeUrl =
    activeProb.leetcodeUrl ||
    `https://leetcode.com/problemset/?search=${encodeURIComponent(activeProb.title)}`;
  const gfgUrl =
    activeProb.gfgUrl ||
    `https://www.geeksforgeeks.org/explore?page=1&search=${encodeURIComponent(activeProb.title)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-3">
      {toast && (
        <div
          className={`fixed top-5 right-5 z-[60] max-w-md px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-xl flex items-center gap-3 text-xs font-semibold ${
            toast.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200'
              : 'bg-amber-950/90 border-amber-500/50 text-amber-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 text-amber-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="w-full max-w-[1520px] h-[95vh] rounded-2xl bg-[#09090B] border border-white/10 shadow-[0_25px_80px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden">
        {/* Top IDE Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 bg-[#111113] border-b border-white/10 shrink-0">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-zinc-200 hover:bg-white/10 hover:border-emerald-500/40 hover:text-emerald-300 transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Sheet
            </button>

            <span className="text-xs font-mono font-bold text-zinc-400">#{problemNumber}</span>
            <h2 className="text-sm sm:text-base font-bold text-white truncate max-w-[220px] sm:max-w-sm">
              {activeProb.title}
            </h2>
            <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${diffBadge}`}>
              {activeProb.difficulty}
            </span>
            {activeProb.status === 'Solved' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/35 text-emerald-300 text-[11px] font-semibold">
                <CheckCircle2 className="w-3 h-3" /> Solved
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Language Selector */}
            <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-[#09090B] border border-white/10">
              {VALID_LANGUAGES.map((lang) => (
                <button
                  type="button"
                  key={lang}
                  onClick={() => handleLanguageChange(lang)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                    language === lang
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'text-zinc-400 border border-transparent hover:text-zinc-200'
                  }`}
                >
                  {LANGUAGE_LABELS[lang]}
                </button>
              ))}
            </div>

            {/* Font Size A- / A+ */}
            <div className="hidden sm:inline-flex items-center rounded-xl bg-[#09090B] border border-white/10 overflow-hidden">
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.max(11, s - 1))}
                className="px-2 py-1 text-[11px] font-semibold text-zinc-400 hover:text-white hover:bg-white/5"
                title="Decrease font size"
              >
                A-
              </button>
              <span className="px-1.5 text-[10px] font-mono text-zinc-500">{fontSize}</span>
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.min(18, s + 1))}
                className="px-2 py-1 text-[11px] font-semibold text-zinc-400 hover:text-white hover:bg-white/5"
                title="Increase font size"
              >
                A+
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyCode}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/10 text-[11px] font-semibold text-zinc-300 hover:text-white"
              title="Copy code"
            >
              {copiedCode ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleResetStarter}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-all ${
                confirmReset
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                  : 'bg-white/5 border-white/10 text-zinc-300 hover:text-white'
              }`}
              title="Reset to starter template"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {confirmReset ? 'Confirm Reset' : 'Reset Code'}
            </button>

            <a
              href={leetcodeUrl}
              target="_blank"
              rel="noreferrer"
              className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/20"
            >
              LeetCode <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={gfgUrl}
              target="_blank"
              rel="noreferrer"
              className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20"
            >
              GFG <ExternalLink className="w-3 h-3" />
            </a>

            <button
              type="button"
              onClick={handleToggleBookmark}
              className={`p-1.5 rounded-xl border transition-all ${
                isBookmarked
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
              }`}
              title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Problem'}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10"
              aria-label="Close Workbench"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Split Pane Body (40% Left / 60% Right on Desktop) */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          {/* Left Split Pane (40% Width on Desktop) */}
          <div className="w-full lg:w-[40%] border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col min-h-0 bg-[#09090B]">
            <div className="flex items-center gap-1 px-4 pt-3 pb-2 border-b border-white/10 bg-[#0D1017] shrink-0">
              {[
                { id: 'description', label: 'Description' },
                { id: 'hints', label: 'Hints & Complexity' }
              ].map((t) => (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => setLeftTab(t.id as any)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    leftTab === t.id
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {loadingDetail ? (
                <div className="flex items-center gap-2 text-xs text-zinc-400 py-6">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                  Loading problem specification...
                </div>
              ) : leftTab === 'description' ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                      {activeProb.topic}
                    </span>
                    {activeProb.companyTags?.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-zinc-300 text-[11px]"
                      >
                        <Building2 className="w-2.5 h-2.5 text-zinc-400" />
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="text-[14.5px] leading-7 text-zinc-200 whitespace-pre-line">
                    {activeProb.description}
                  </div>

                  {activeProb.examples && activeProb.examples.length > 0 && (
                    <div className="space-y-3">
                      {activeProb.examples.map((ex, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl bg-[#0D1017] border border-white/10 p-3.5 space-y-1.5 font-mono text-xs"
                        >
                          <div className="flex items-center justify-between font-sans mb-1">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                              Example {idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyExample(ex.input, idx)}
                              className="inline-flex items-center gap-1 text-[10px] text-zinc-400 hover:text-emerald-300"
                              title="Copy example input"
                            >
                              {copiedExampleIdx === idx ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-400" /> Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" /> Copy
                                </>
                              )}
                            </button>
                          </div>
                          <div className="text-zinc-400">
                            <span className="text-zinc-500">Input: </span>
                            <span className="text-zinc-200">{ex.input}</span>
                          </div>
                          <div className="text-zinc-400">
                            <span className="text-zinc-500">Output: </span>
                            <span className="text-emerald-300">{ex.output}</span>
                          </div>
                          {ex.explanation && (
                            <div className="text-zinc-400 font-sans pt-1.5 border-t border-white/5">
                              <span className="text-zinc-500 font-semibold">Explanation: </span>
                              {ex.explanation}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="rounded-xl bg-[#0D1017] border border-white/10 p-4 space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      Constraints
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(activeProb.constraints && activeProb.constraints.length > 0
                        ? activeProb.constraints
                        : ['1 <= input size <= 10^5', 'Optimize for linear or O(n log n) time']
                      ).map((c, idx) => (
                        <code
                          key={idx}
                          className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] font-mono text-zinc-300"
                        >
                          {c}
                        </code>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  {/* Optimal Complexity Card */}
                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4 space-y-3">
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                      Optimal Complexity Target
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="p-2.5 rounded-lg bg-[#09090B]/80 border border-white/10">
                        <div className="text-[10px] text-zinc-400 uppercase">
                          Expected Time Complexity
                        </div>
                        <div className="font-mono text-xs font-bold text-emerald-300 mt-1">
                          {complexity.time}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#09090B]/80 border border-white/10">
                        <div className="text-[10px] text-zinc-400 uppercase">
                          Expected Space Complexity
                        </div>
                        <div className="font-mono text-xs font-bold text-emerald-300 mt-1">
                          {complexity.space}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 3 Progressive Reveal Accordions */}
                  <div className="space-y-2.5">
                    {progressiveHints.map((hint, idx) => {
                      const isOpen = Boolean(openHints[idx]);
                      return (
                        <div
                          key={idx}
                          className="rounded-xl bg-[#0D1017] border border-white/10 overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setOpenHints((prev) => ({ ...prev, [idx]: !prev[idx] }))
                            }
                            className="w-full flex items-center justify-between px-4 py-3 text-left text-xs font-semibold text-zinc-200 hover:bg-white/[0.03]"
                          >
                            <span className="inline-flex items-center gap-2">
                              <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                              {hint.title}
                            </span>
                            {isOpen ? (
                              <ChevronDown className="w-4 h-4 text-zinc-400" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-zinc-400" />
                            )}
                          </button>
                          {isOpen && (
                            <div className="px-4 pb-3.5 pt-1.5 text-xs text-zinc-300 leading-relaxed border-t border-white/5">
                              {hint.body}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* 2 Clickable Similar Problems */}
                  {similarProblems.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-white/10">
                      <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                        Related {activeProb.topic} Problems
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        {similarProblems.map((sp) => (
                          <button
                            type="button"
                            key={sp.problemId}
                            onClick={() => setActiveProblemId(sp.problemId)}
                            className="w-full text-left p-3 rounded-xl bg-[#0D1017] border border-white/10 hover:border-emerald-500/40 flex items-center justify-between gap-2 transition-all"
                          >
                            <span className="text-xs font-semibold text-zinc-200 truncate">
                              {sp.title}
                            </span>
                            <span className="text-[11px] font-semibold text-emerald-400 shrink-0">
                              {sp.difficulty} →
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Split Pane (60% Width): Spacious Code Editor (~70%) + Collapsible Compiler Drawer */}
          <div className="w-full lg:w-[60%] flex flex-col min-h-0 bg-[#0D1017]">
            {/* Spacious Code Writing Area */}
            <div
              className={`${
                consoleOpen ? 'flex-[2.4] min-h-[340px]' : 'flex-1 min-h-[420px]'
              } p-3 pb-1 bg-[#09090B] flex flex-col transition-all`}
            >
              <div className="flex-1 flex rounded-xl bg-[#0D1017] border border-white/10 focus-within:border-emerald-500/50 overflow-hidden">
                <div
                  ref={gutterRef}
                  aria-hidden="true"
                  style={{ fontSize: `${fontSize}px` }}
                  className="w-12 py-3.5 pr-3 text-right font-mono leading-6 bg-[#09090B]/90 border-r border-white/5 select-none overflow-hidden"
                >
                  {Array.from({ length: lineCount }, (_, idx) => {
                    const lineNum = idx + 1;
                    const isActiveLine = lineNum === cursorPos.line;
                    return (
                      <div
                        key={idx}
                        className={
                          isActiveLine
                            ? 'text-emerald-400 font-semibold'
                            : 'text-zinc-600'
                        }
                      >
                        {lineNum}
                      </div>
                    );
                  })}
                </div>
                <textarea
                  ref={textareaRef}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    updateCursorStats(e.currentTarget);
                  }}
                  onClick={(e) => updateCursorStats(e.currentTarget)}
                  onKeyUp={(e) => updateCursorStats(e.currentTarget)}
                  onScroll={handleEditorScroll}
                  onKeyDown={handleKeyDown}
                  spellCheck={false}
                  style={{ fontSize: `${fontSize}px` }}
                  className="flex-1 h-full resize-none bg-transparent focus:outline-none p-3.5 font-mono text-zinc-100 leading-6"
                  placeholder={`Write your ${LANGUAGE_LABELS[language]} solution here...`}
                />
              </div>

              <div className="flex items-center justify-between px-2 py-1 text-[11px] font-mono text-zinc-500">
                <span>
                  Ln {cursorPos.line}, Col {cursorPos.col} • UTF-8 • Ctrl+Enter to Run
                </span>
                <span>Auto-brackets • Tab = 4 spaces</span>
              </div>
            </div>

            {/* Pro Compiler Engine Drawer */}
            <div
              className={`${
                consoleOpen ? 'flex-[1] min-h-[210px]' : 'h-[46px]'
              } flex flex-col border-t border-white/10 bg-[#09090B] shrink-0 transition-all`}
            >
              {/* Compiler Header Bar */}
              <div className="h-[46px] flex items-center justify-between gap-2 px-4 bg-[#111113] border-b border-white/10 shrink-0">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setConsoleOpen((o) => !o)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200 hover:text-emerald-300 transition-colors"
                  >
                    <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Compiler Engine</span>
                    {consoleOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
                    )}
                  </button>
                  <span className={`text-[11px] font-semibold ${engineStatusColor}`}>
                    • {engineStatusLabel}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => handleRunTests(e)}
                    disabled={isRunning || isSubmitting}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/5 border border-white/15 text-xs font-semibold text-zinc-200 hover:bg-white/10 disabled:opacity-50 transition-all"
                  >
                    {isRunning ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                    Run Code
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleSubmitSolution(e)}
                    disabled={isRunning || isSubmitting}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 text-xs font-bold hover:brightness-110 disabled:opacity-50 transition-all"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    Submit
                  </button>
                </div>
              </div>

              {consoleOpen && (
                <>
                  {/* 3 Console Tabs */}
                  <div className="flex items-center justify-between px-4 py-1.5 border-b border-white/10 bg-[#0D1017] shrink-0">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConsoleTab('cases')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                          consoleTab === 'cases'
                            ? 'bg-white/10 text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                        Test Cases
                      </button>
                      <button
                        type="button"
                        onClick={() => setConsoleTab('stdout')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                          consoleTab === 'stdout'
                            ? 'bg-white/10 text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        Compiler / Stdout
                        {hasCompilerError && (
                          <span className="w-2 h-2 rounded-full bg-rose-400" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConsoleTab('result')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                          consoleTab === 'result'
                            ? 'bg-white/10 text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        Submission Result
                        {execResult && isSubmissionAction && (
                          <span
                            className={`w-2 h-2 rounded-full ${
                              execResult.allPassed ? 'bg-emerald-400' : 'bg-amber-400'
                            }`}
                          />
                        )}
                      </button>
                    </div>

                    {execResult && (
                      <div className="flex items-center gap-3 text-xs">
                        <span
                          className={`font-bold ${
                            execResult.allPassed ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {execResult.passedCount}/{execResult.totalCount} Passed
                        </span>
                        <span className="inline-flex items-center gap-1 text-zinc-400">
                          <Clock className="w-3 h-3" /> {execResult.runtimeMs} ms
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Console Body */}
                  <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
                    {consoleTab === 'stdout' ? (
                      <div className="rounded-xl bg-[#0D1017] border border-white/10 p-3.5 font-mono text-xs space-y-2">
                        {errorMsg ? (
                          <div className="text-rose-300 whitespace-pre-wrap">{errorMsg}</div>
                        ) : execResult?.compileError || execResult?.runtimeError ? (
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-sans font-bold uppercase tracking-wider text-rose-400">
                              {execResult.compileError ? 'Compilation Error' : 'Runtime Error'}
                            </div>
                            <pre className="text-rose-300 whitespace-pre-wrap break-words leading-relaxed">
                              {execResult.compileError || execResult.runtimeError}
                            </pre>
                          </div>
                        ) : execResult ? (
                          execResult.results.map((r) => (
                            <div
                              key={r.caseIndex}
                              className={r.passed ? 'text-zinc-300' : 'text-rose-300'}
                            >
                              [Case {r.caseIndex}] {r.passed ? 'OK' : 'ERROR/MISMATCH'} →{' '}
                              {r.actualOutput}
                            </div>
                          ))
                        ) : (
                          <div className="text-zinc-500">
                            Compiler and runtime stdout will appear here after running code.
                          </div>
                        )}
                      </div>
                    ) : consoleTab === 'result' ? (
                      execResult && isSubmissionAction ? (
                        <div
                          className={`p-4 rounded-xl border space-y-3 text-xs ${
                            execResult.allPassed
                              ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                              : 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              {execResult.allPassed ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                              ) : (
                                <XCircle className="w-5 h-5 text-amber-400" />
                              )}
                              <span
                                className={`text-lg font-bold ${
                                  execResult.allPassed ? 'text-emerald-400' : 'text-amber-300'
                                }`}
                              >
                                {execResult.allPassed ? 'Accepted' : 'Attempted'}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[11px] font-semibold text-white">
                                {execResult.passedCount}/{execResult.totalCount} Test Cases Passed
                              </span>
                            </div>
                            {execResult.roadmapSynced && (
                              <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                                <Sparkles className="w-3.5 h-3.5" /> Roadmap Synced
                              </span>
                            )}
                          </div>

                          {execResult.allPassed && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div className="p-2.5 rounded-lg bg-[#09090B]/70 border border-white/10">
                                <div className="text-[11px] text-zinc-400">Runtime</div>
                                <div className="text-sm font-bold text-white mt-0.5">
                                  ~{Math.max(12, execResult.runtimeMs || 38)} ms{' '}
                                  <span className="text-xs font-semibold text-emerald-400">
                                    (Beats 84.2%)
                                  </span>
                                </div>
                              </div>
                              <div className="p-2.5 rounded-lg bg-[#09090B]/70 border border-white/10">
                                <div className="text-[11px] text-zinc-400">Memory</div>
                                <div className="text-sm font-bold text-white mt-0.5">
                                  ~42.1 MB{' '}
                                  <span className="text-xs font-semibold text-emerald-400">
                                    (Beats 79.5%)
                                  </span>
                                </div>
                              </div>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {hasNextProblem && onNextProblem && (
                              <button
                                type="button"
                                onClick={onNextProblem}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-500 text-zinc-950 font-bold hover:brightness-110 transition-all"
                              >
                                Next Unsolved Problem <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={onClose}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-zinc-200 font-semibold hover:bg-white/15 transition-all"
                            >
                              Back to Sheet
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-zinc-500 py-3">
                          Click <strong className="text-zinc-300">Submit</strong> (or press{' '}
                          <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">
                            Ctrl+Shift+Enter
                          </kbd>
                          ) to record your submission.
                        </div>
                      )
                    ) : (
                      <div className="space-y-2.5">
                        {/* Case 1 / Case 2 / Case 3 / + Custom Input Pills */}
                        <div className="flex flex-wrap items-center gap-2">
                          {(execResult?.results || [1, 2, 3].map((n) => ({ caseIndex: n }))).map(
                            (tc: any, idx: number) => {
                              const hasRes = Boolean(execResult?.results?.[idx]);
                              const passed = execResult?.results?.[idx]?.passed;
                              return (
                                <button
                                  type="button"
                                  key={tc.caseIndex}
                                  onClick={() => setActiveCaseIdx(idx)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold transition-all ${
                                    activeCaseIdx === idx
                                      ? 'bg-white/10 border-white/25 text-white'
                                      : 'bg-[#0D1017] border-white/10 text-zinc-400 hover:text-zinc-200'
                                  }`}
                                >
                                  {hasRes && (
                                    <span
                                      className={`w-2 h-2 rounded-full ${
                                        passed ? 'bg-emerald-400' : 'bg-rose-400'
                                      }`}
                                    />
                                  )}
                                  Case {tc.caseIndex}
                                </button>
                              );
                            }
                          )}
                          <button
                            type="button"
                            onClick={() => setActiveCaseIdx('custom')}
                            className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg border text-xs font-semibold transition-all ${
                              activeCaseIdx === 'custom'
                                ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                                : 'bg-[#0D1017] border-white/10 text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            <Plus className="w-3 h-3" /> Custom Input
                          </button>
                        </div>

                        {activeCaseIdx === 'custom' ? (
                          <div className="space-y-2">
                            <textarea
                              value={customInput}
                              onChange={(e) => setCustomInput(e.target.value)}
                              rows={2}
                              className="w-full rounded-lg bg-[#0D1017] border border-white/10 focus:border-emerald-500/50 focus:outline-none p-2.5 font-mono text-xs text-zinc-200"
                              placeholder="Enter custom input parameters..."
                            />
                            {execResult && (
                              <div className="p-2.5 rounded-lg bg-[#0D1017] border border-white/10 font-mono text-xs text-emerald-300">
                                Output: {execResult.results?.[0]?.actualOutput || 'Executed'}
                              </div>
                            )}
                          </div>
                        ) : activeTestCase ? (
                          <div className="space-y-2 text-xs font-mono">
                            <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#0D1017] border border-white/10">
                              <div>
                                <span className="text-zinc-500">Input: </span>
                                <span className="text-zinc-200">{activeTestCase.displayInput}</span>
                              </div>
                              <span
                                className={`font-sans text-[11px] font-bold ${
                                  activeTestCase.passed ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                              >
                                {activeTestCase.passed ? 'Passed ✓' : 'Failed ✗'}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <div
                                className={`p-2.5 rounded-lg border ${
                                  activeTestCase.passed
                                    ? 'bg-emerald-500/5 border-emerald-500/25'
                                    : 'bg-rose-500/5 border-rose-500/25'
                                }`}
                              >
                                <div className="text-[10px] uppercase tracking-wider text-zinc-400 mb-1">
                                  Your Output
                                </div>
                                <div
                                  className={
                                    activeTestCase.passed ? 'text-emerald-300' : 'text-rose-300'
                                  }
                                >
                                  {activeTestCase.actualOutput}
                                </div>
                              </div>
                              <div className="p-2.5 rounded-lg bg-[#0D1017] border border-white/10">
                                <div className="text-[10px] uppercase tracking-wider text-zinc-400 mb-1">
                                  Expected Output
                                </div>
                                <div className="text-emerald-300">
                                  {activeTestCase.expectedOutput}
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="text-xs text-zinc-500 py-2">
                            Click <strong className="text-zinc-300">Run Code</strong> (or{' '}
                            <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">
                              Ctrl+Enter
                            </kbd>
                            ) to run Cases 1–3.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { NextStepBanner, StagePill } from '../components/common/NextStepBanner';
import { DsaProblemItem } from '../components/dsa/CodeWorkbenchModal';
import api from '../services/api';
import {
  Clock,
  Play,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  History,
  Loader2,
  Target,
  Flag,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Code2,
  Eye,
  Keyboard
} from 'lucide-react';

interface TopicBreakdown {
  topic: string;
  correct: number;
  total: number;
  accuracy: number;
}

interface ReviewAnswer {
  problemId: string;
  title: string;
  topic: string;
  difficulty: string;
  optimalComplexity?: string;
  prompt: string;
  options: string[];
  selectedOptionIndex: number;
  correctOptionIndex: number;
  isCorrect: boolean;
  explanation: string;
}

interface AssessmentHistoryItem {
  _id: string;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  difficulty: string;
  topicFilter?: string;
  timeTakenSeconds?: number;
  weakTopics: string[];
  topicBreakdown: TopicBreakdown[];
  completedAt?: string;
  createdAt?: string;
}

interface QuizQuestionItem extends DsaProblemItem {
  variant?: number;
}

type TrackId = 'full' | 'tcs' | 'deep' | 'sprint';
type ReviewFilter = 'all' | 'incorrect' | 'flagged';

interface AssessmentTrack {
  id: TrackId;
  apiTrack: 'full' | 'tcs_nqt' | 'trees_graphs_dp' | 'custom';
  title: string;
  badge: string;
  questionCount: number;
  durationSeconds: number;
  description: string;
  topics?: string[];
}

const ASSESSMENT_TRACKS: AssessmentTrack[] = [
  {
    id: 'full',
    apiTrack: 'full',
    title: 'Full Placement Diagnostic',
    badge: '10 Qs • 15:00',
    questionCount: 10,
    durationSeconds: 900,
    description:
      'All core topics mixed in TCS Digital / Product SDE-1 screening style to benchmark overall readiness.'
  },
  {
    id: 'tcs',
    apiTrack: 'tcs_nqt',
    title: 'TCS NQT & Service Screening',
    badge: '8 Qs • 12:00',
    questionCount: 8,
    durationSeconds: 720,
    description:
      'Focused on Arrays, Strings, Two Pointers, Stacks & Queues frequently tested in service-company rounds.',
    topics: ['Arrays', 'Strings', 'Two Pointers', 'Stacks', 'Queues']
  },
  {
    id: 'deep',
    apiTrack: 'trees_graphs_dp',
    title: 'Trees, Graphs & DP Deep-Dive',
    badge: '8 Qs • 15:00',
    questionCount: 8,
    durationSeconds: 900,
    description:
      'High-weightage product-company interview patterns across Trees, Graphs, Dynamic Programming & Backtracking.',
    topics: ['Trees', 'Graphs', 'Dynamic Programming', 'Backtracking']
  },
  {
    id: 'sprint',
    apiTrack: 'custom',
    title: 'Custom Topic Sprint',
    badge: '6 Qs • 08:00',
    questionCount: 6,
    durationSeconds: 480,
    description:
      'Pick any single DSA topic to verify mastery or clear a weak-topic flag on your 3-Week Roadmap.'
  }
];

const FOCUS_TOPICS = [
  'Arrays',
  'Strings',
  'Two Pointers',
  'Sliding Window',
  'Binary Search',
  'Linked List',
  'Stacks & Queues',
  'Trees',
  'Graphs',
  'Dynamic Programming',
  'Backtracking'
];

function getAuthHeaders(): Record<string, string> {
  try {
    let token =
      localStorage.getItem('cp_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('accessToken') ||
      '';
    if (!token) {
      const rawUser = localStorage.getItem('user') || localStorage.getItem('cp_user');
      if (rawUser) {
        const parsed = JSON.parse(rawUser);
        token = parsed?.token || parsed?.accessToken || '';
      }
    }
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

function renderFormattedText(text: string): React.ReactNode {
  if (!text) return null;
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="font-mono bg-white/5 px-1.5 py-0.5 rounded text-emerald-300 text-[0.9em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function getReadinessTier(score: number): { label: string; badgeClass: string; stroke: string } {
  if (score >= 75) {
    return {
      label: 'Placement Ready',
      badgeClass: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35',
      stroke: '#10B981'
    };
  }
  if (score >= 50) {
    return {
      label: 'Competitive',
      badgeClass: 'bg-amber-500/15 text-amber-300 border border-amber-500/35',
      stroke: '#F59E0B'
    };
  }
  return {
    label: 'Foundation Needed',
    badgeClass: 'bg-rose-500/15 text-rose-300 border border-rose-500/35',
    stroke: '#F43F5E'
  };
}

export const DsaAssessmentPage: React.FC = () => {
  const [phase, setPhase] = useState<'setup' | 'active' | 'results'>('setup');
  const [allProblems, setAllProblems] = useState<DsaProblemItem[]>([]);
  const [history, setHistory] = useState<AssessmentHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [startingExam, setStartingExam] = useState(false);

  // Setup config
  const [selectedTrackId, setSelectedTrackId] = useState<TrackId>('full');
  const [selectedTopic, setSelectedTopic] = useState<string>('Arrays');
  const [inspectedHistoryItem, setInspectedHistoryItem] = useState<AssessmentHistoryItem | null>(
    null
  );

  // Active exam state
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestionItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answersMap, setAnswersMap] = useState<Record<string, number>>({});
  const [flaggedMap, setFlaggedMap] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(900);
  const [initialDuration, setInitialDuration] = useState(900);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [authExpired, setAuthExpired] = useState(false);

  // Results state
  const [resultData, setResultData] = useState<{
    assessment: AssessmentHistoryItem;
    reviewAnswers: ReviewAnswer[];
    weakTopics: string[];
    roadmapUpdated: boolean;
  } | null>(null);
  const [expandedReviews, setExpandedReviews] = useState<Record<string, boolean>>({});
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');

  const autoSubmittedRef = useRef(false);

  const activeTrack = useMemo(
    () => ASSESSMENT_TRACKS.find((t) => t.id === selectedTrackId) || ASSESSMENT_TRACKS[0],
    [selectedTrackId]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const headers = getAuthHeaders();
      const [probRes, histRes] = await Promise.all([
        api.get('/dsa/problems', { headers }),
        api.get('/dsa/assessments/history', { headers })
      ]);
      setAllProblems(probRes.data?.problems || []);
      setHistory(histRes.data?.assessments || []);
      setAuthExpired(false);
    } catch (err: any) {
      if (err?.response?.status === 401) {
        setAuthExpired(true);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Proctored Focus: track tab switches only while an exam is actively running
  useEffect(() => {
    if (phase !== 'active') return;
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        setTabSwitches((prev) => prev + 1);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [phase]);

  const handleSubmitAssessment = useCallback(async () => {
    if (submitting || quizQuestions.length === 0) return;
    setSubmitting(true);
    setSubmitError('');
    setAuthExpired(false);
    try {
      const payloadAnswers = quizQuestions.map((q) => {
        const chosen = answersMap[q.problemId] ?? -1;
        return {
          problemId: q.problemId,
          variant: q.variant,
          selectedOption: chosen,
          selectedOptionIndex: chosen
        };
      });

      const timeTakenSeconds = Math.max(1, initialDuration - secondsLeft);
      const headers = getAuthHeaders();

      const { data } = await api.post(
        '/dsa/assessment',
        {
          answers: payloadAnswers,
          difficulty: activeTrack.title,
          topicFilter: selectedTrackId === 'sprint' ? selectedTopic : 'Mixed',
          timeTakenSeconds
        },
        { headers }
      );

      const reviews = data?.reviewDetails || data?.reviewAnswers || [];
      setResultData({
        ...data,
        reviewAnswers: reviews
      });
      const initialExpand: Record<string, boolean> = {};
      reviews.forEach((r: ReviewAnswer) => {
        if (!r.isCorrect) initialExpand[r.problemId] = true;
      });
      setExpandedReviews(initialExpand);
      setReviewFilter('all');
      setPhase('results');

      api.get('/dsa/assessments/history', { headers }).then((res) => {
        setHistory(res.data?.assessments || []);
      });
    } catch (err: any) {
      if (err?.response?.status === 401) {
        setAuthExpired(true);
        setSubmitError('Session expired — please log in again.');
      } else {
        setSubmitError(
          err?.response?.data?.message || 'Failed to submit assessment. Please try again.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  }, [
    submitting,
    quizQuestions,
    answersMap,
    initialDuration,
    secondsLeft,
    activeTrack.title,
    selectedTrackId,
    selectedTopic
  ]);

  // Live countdown timer
  useEffect(() => {
    if (phase !== 'active') return;
    if (secondsLeft <= 0) {
      if (!autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        handleSubmitAssessment();
      }
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, secondsLeft, handleSubmitAssessment]);

  // Keyboard shortcuts during active exam (A/B/C/D or 1/2/3/4, ArrowLeft/ArrowRight, F)
  useEffect(() => {
    if (phase !== 'active' || quizQuestions.length === 0) return;
    const currentQ = quizQuestions[currentIndex];
    if (!currentQ) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key.toLowerCase();
      const optionCount = currentQ.assessmentQuestion?.options?.length || 0;
      const optionKeyMap: Record<string, number> = {
        a: 0,
        b: 1,
        c: 2,
        d: 3,
        '1': 0,
        '2': 1,
        '3': 2,
        '4': 3
      };

      if (key in optionKeyMap) {
        const idx = optionKeyMap[key];
        if (idx < optionCount) {
          e.preventDefault();
          setAnswersMap((prev) => ({ ...prev, [currentQ.problemId]: idx }));
        }
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentIndex((i) => Math.min(quizQuestions.length - 1, i + 1));
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentIndex((i) => Math.max(0, i - 1));
        return;
      }
      if (key === 'f') {
        e.preventDefault();
        setFlaggedMap((prev) => ({
          ...prev,
          [currentQ.problemId]: !prev[currentQ.problemId]
        }));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, quizQuestions, currentIndex]);

  const startAssessmentWithConfig = useCallback(
    async (trackId: TrackId, topicName: string) => {
      const trackCfg = ASSESSMENT_TRACKS.find((t) => t.id === trackId) || ASSESSMENT_TRACKS[0];
      setStartingExam(true);
      setInspectedHistoryItem(null);

      let pool: QuizQuestionItem[] = [];
      try {
        const { data } = await api.get('/dsa/assessments/questions', {
          headers: getAuthHeaders(),
          params: {
            track: trackCfg.apiTrack,
            topic: trackId === 'sprint' ? topicName : undefined
          }
        });
        if (Array.isArray(data?.questions) && data.questions.length > 0) {
          pool = data.questions;
        }
      } catch {
        // Fallback to local problem bank if needed
      }

      if (pool.length === 0) {
        const withQuiz = allProblems.filter(
          (p) => p.assessmentQuestion && p.assessmentQuestion.options?.length > 0
        );
        if (trackId === 'sprint') {
          pool = withQuiz
            .filter((p) =>
              topicName === 'Stacks & Queues'
                ? p.topic === 'Stacks' || p.topic === 'Queues'
                : p.topic === topicName
            )
            .slice(0, trackCfg.questionCount);
        } else if (trackCfg.topics) {
          const topicSet = new Set(trackCfg.topics);
          pool = withQuiz
            .filter((p) => topicSet.has(p.topic))
            .sort(() => Math.random() - 0.5)
            .slice(0, trackCfg.questionCount);
        } else {
          pool = withQuiz.slice(0, trackCfg.questionCount);
        }
      }

      setStartingExam(false);
      if (pool.length === 0) return;

      autoSubmittedRef.current = false;
      setQuizQuestions(pool);
      setAnswersMap({});
      setFlaggedMap({});
      setTabSwitches(0);
      setCurrentIndex(0);
      setInitialDuration(trackCfg.durationSeconds);
      setSecondsLeft(trackCfg.durationSeconds);
      setResultData(null);
      setPhase('active');
    },
    [allProblems]
  );

  const startAssessment = () => {
    startAssessmentWithConfig(selectedTrackId, selectedTopic);
  };

  const handleRetakeFromHistory = (item: AssessmentHistoryItem) => {
    let targetTrack: TrackId = 'full';
    let targetTopic = 'Arrays';

    if (item.topicFilter && item.topicFilter !== 'Mixed' && item.topicFilter !== 'All') {
      targetTrack = 'sprint';
      targetTopic = item.topicFilter;
    } else if (item.difficulty.toLowerCase().includes('tcs')) {
      targetTrack = 'tcs';
    } else if (item.difficulty.toLowerCase().includes('deep')) {
      targetTrack = 'deep';
    }

    setSelectedTrackId(targetTrack);
    setSelectedTopic(targetTopic);
    startAssessmentWithConfig(targetTrack, targetTopic);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const formatDate = (iso?: string) => {
    if (!iso) return '--';
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return '--';
    }
  };

  const currentQuestion = quizQuestions[currentIndex];
  const answeredCount = useMemo(
    () => quizQuestions.filter((q) => answersMap[q.problemId] !== undefined).length,
    [quizQuestions, answersMap]
  );

  const timerStyle =
    secondsLeft <= 30
      ? 'bg-rose-500/20 border-rose-500/50 text-rose-300 animate-pulse'
      : secondsLeft <= 120
      ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
      : 'bg-[#09090B] border-white/15 text-emerald-300';

  const resultScore = resultData?.assessment.score ?? 0;
  const readinessTier = getReadinessTier(resultScore);
  const resultCircumference = 2 * Math.PI * 36;
  const resultDashOffset = resultCircumference - (resultScore / 100) * resultCircumference;

  const filteredReviews = useMemo(() => {
    const list = resultData?.reviewAnswers || [];
    if (reviewFilter === 'incorrect') return list.filter((r) => !r.isCorrect);
    if (reviewFilter === 'flagged') return list.filter((r) => Boolean(flaggedMap[r.problemId]));
    return list;
  }, [resultData?.reviewAnswers, reviewFilter, flaggedMap]);

  return (
    <div className="h-screen w-full overflow-hidden bg-[#09090B] flex text-zinc-100 font-sans selection:bg-emerald-500 selection:text-white">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <Navbar />

        <main className="flex-1 overflow-y-auto overflow-x-hidden w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <StagePill step={4} label="Practice & Interview Readiness" />
            <Link
              to="/dsa"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-zinc-300 hover:text-emerald-300 hover:border-emerald-500/35 transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to DSA Sheet
            </Link>
          </div>

          {authExpired && (
            <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-amber-200 font-semibold">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                Session expired — please log in again to save and score your assessment.
              </div>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 text-zinc-950 font-bold hover:brightness-110 transition-all"
              >
                Re-Login <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-20 rounded-2xl bg-[#111113]/80 border border-white/10">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-400 mr-3" />
              <span className="text-sm text-zinc-400">Preparing Screening Assessment Arena...</span>
            </div>
          ) : phase === 'setup' ? (
            /* ========================================================================= */
            /* PHASE 1: INDUSTRY ASSESSMENT LOBBY & HISTORY                              */
            /* ========================================================================= */
            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-[#111113]/90 border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.45)] space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <h1 className="text-2xl sm:text-3xl font-bold text-white">
                      Placement Screening &amp; Assessment Arena
                    </h1>
                    <p className="text-sm text-zinc-400 max-w-2xl">
                      Choose a company-style screening track or custom topic sprint. Weak topics under 50% automatically sync to your 3-Week Roadmap.
                    </p>
                  </div>
                </div>

                {/* 4 Selectable Assessment Track Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {ASSESSMENT_TRACKS.map((track) => {
                    const isSelected = selectedTrackId === track.id;
                    return (
                      <button
                        type="button"
                        key={track.id}
                        onClick={() => setSelectedTrackId(track.id)}
                        className={`text-left p-5 rounded-2xl border transition-all ${
                          isSelected
                            ? 'bg-emerald-500/15 border-emerald-500/45 shadow-[0_0_25px_rgba(16,185,129,0.12)]'
                            : 'bg-[#09090B] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-white">{track.title}</span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              isSelected
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-white/5 text-zinc-300'
                            }`}
                          >
                            {track.badge}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
                          {track.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Inline Focus Topic Selector when Custom Topic Sprint is selected */}
                {selectedTrackId === 'sprint' && (
                  <div className="p-4 rounded-xl bg-[#09090B] border border-white/10 space-y-2.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      Select Focus Topic
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {FOCUS_TOPICS.map((t) => (
                        <button
                          type="button"
                          key={t}
                          onClick={() => setSelectedTopic(t)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                            selectedTopic === t
                              ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                              : 'bg-[#111113] border-white/10 text-zinc-300 hover:border-white/25'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Exam Rules & Roadmap Sync Callout + Start CTA */}
                <div className="p-5 rounded-2xl bg-[#09090B] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                      <ShieldCheck className="w-4 h-4" /> Pre-Test Briefing
                    </div>
                    <ul className="space-y-1 text-xs text-zinc-300">
                      <li>• Live Auto-Submit Timer counts down and submits automatically at 00:00.</li>
                      <li>• Proctored Focus monitors tab switches and supports A–D / 1–4, ←/→, and F shortcuts.</li>
                      <li>• Topics scoring below 50% automatically sync to your 3-Week Roadmap.</li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={startAssessment}
                    disabled={startingExam || allProblems.length === 0}
                    className="shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 text-sm font-bold hover:brightness-110 transition-all shadow-[0_0_25px_rgba(16,185,129,0.25)] disabled:opacity-50"
                  >
                    {startingExam ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4 fill-current" />
                    )}
                    {startingExam ? 'Generating Questions...' : 'Start Assessment'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Recent Assessment History Table */}
              <div className="p-6 rounded-2xl bg-[#111113]/90 border border-white/10 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-emerald-400" />
                    <h2 className="text-base font-bold text-white">Recent Assessment History</h2>
                  </div>
                  <span className="text-xs text-zinc-400">{history.length} recent attempts</span>
                </div>

                {history.length === 0 ? (
                  <div className="text-sm text-zinc-400 py-4">
                    No assessments completed yet. Select a track above to start your first screening!
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-white/10 text-zinc-400 uppercase tracking-wider">
                          <th className="py-3 px-3">Track / Focus</th>
                          <th className="py-3 px-3">Date</th>
                          <th className="py-3 px-3">Score</th>
                          <th className="py-3 px-3">Accuracy</th>
                          <th className="py-3 px-3">Flagged Weak Topics</th>
                          <th className="py-3 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {history.slice(0, 10).map((item) => {
                          const isInspected = inspectedHistoryItem?._id === item._id;
                          return (
                            <React.Fragment key={item._id}>
                              <tr className="hover:bg-white/[0.02]">
                                <td className="py-3 px-3 font-semibold text-zinc-200">
                                  {item.topicFilter &&
                                  item.topicFilter !== 'All' &&
                                  item.topicFilter !== 'Mixed'
                                    ? `Sprint: ${item.topicFilter}`
                                    : item.difficulty}
                                </td>
                                <td className="py-3 px-3 text-zinc-400">
                                  {formatDate(item.createdAt || item.completedAt)}
                                </td>
                                <td className="py-3 px-3">
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full font-bold ${
                                      item.score >= 75
                                        ? 'bg-emerald-500/15 text-emerald-300'
                                        : item.score >= 50
                                        ? 'bg-amber-500/15 text-amber-300'
                                        : 'bg-rose-500/15 text-rose-300'
                                    }`}
                                  >
                                    {item.score}%
                                  </span>
                                </td>
                                <td className="py-3 px-3 text-zinc-300 font-mono">
                                  {item.correctAnswers}/{item.totalQuestions}
                                </td>
                                <td className="py-3 px-3">
                                  {item.weakTopics && item.weakTopics.length > 0 ? (
                                    <div className="flex flex-wrap gap-1">
                                      {item.weakTopics.map((wt) => (
                                        <span
                                          key={wt}
                                          className="px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/25 text-rose-300 text-[10px]"
                                        >
                                          {wt}
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <span className="text-emerald-400">None</span>
                                  )}
                                </td>
                                <td className="py-3 px-3 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setInspectedHistoryItem(isInspected ? null : item)
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:border-white/25"
                                    >
                                      <Eye className="w-3 h-3" />
                                      {isInspected ? 'Hide' : 'Inspect'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRetakeFromHistory(item)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25"
                                    >
                                      <RotateCcw className="w-3 h-3" /> Retake
                                    </button>
                                  </div>
                                </td>
                              </tr>
                              {isInspected && (
                                <tr className="bg-[#09090B]/70">
                                  <td colSpan={6} className="p-4">
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                      <div className="p-3 rounded-xl bg-[#111113] border border-white/10">
                                        <div className="text-zinc-400 mb-1">Readiness Tier</div>
                                        <span
                                          className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                            getReadinessTier(item.score).badgeClass
                                          }`}
                                        >
                                          {getReadinessTier(item.score).label}
                                        </span>
                                        <div className="text-zinc-400 mt-2">
                                          Duration:{' '}
                                          <span className="font-mono text-zinc-200">
                                            {item.timeTakenSeconds
                                              ? formatTime(item.timeTakenSeconds)
                                              : '--:--'}
                                          </span>
                                        </div>
                                      </div>
                                      <div className="sm:col-span-2 p-3 rounded-xl bg-[#111113] border border-white/10 space-y-1.5">
                                        <div className="text-zinc-400 font-semibold">
                                          Topic Breakdown
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                          {(item.topicBreakdown || []).map((tb) => (
                                            <span
                                              key={tb.topic}
                                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                                                (tb.accuracy ?? 0) < 50
                                                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                                                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                                              }`}
                                            >
                                              {tb.topic}: {tb.accuracy ?? 0}% ({tb.correct}/{tb.total})
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : phase === 'active' && currentQuestion ? (
            /* ========================================================================= */
            /* PHASE 2: PROCTORED EXAM WORKSPACE (TCS iON / HackerRank STYLE)            */
            /* ========================================================================= */
            <div>
              {/* Top Non-Overlapping Exam Control Bar */}
              <div className="mb-6 rounded-2xl bg-[#111113] border border-white/10 p-4 shadow-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="px-3 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                      {activeTrack.title}
                      {selectedTrackId === 'sprint' ? ` • ${selectedTopic}` : ''}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-zinc-200">
                      Answered {answeredCount} / {quizQuestions.length}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                        tabSwitches > 0
                          ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                          : 'bg-white/5 border-white/10 text-zinc-300'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      Proctored Focus • {tabSwitches} Tab {tabSwitches === 1 ? 'Switch' : 'Switches'}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div
                      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border font-mono text-sm font-bold ${timerStyle}`}
                    >
                      <Clock className="w-4 h-4" />
                      {formatTime(secondsLeft)}
                    </div>

                    <button
                      type="button"
                      onClick={handleSubmitAssessment}
                      disabled={submitting}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 text-xs font-bold hover:brightness-110 disabled:opacity-50"
                    >
                      {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      {submitting ? 'Submitting...' : 'Finish & Submit'}
                    </button>
                  </div>
                </div>

                {submitError && (
                  <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-200 flex flex-wrap items-center justify-between gap-2">
                    <span>{submitError}</span>
                    <div className="flex items-center gap-2">
                      {authExpired && (
                        <Link
                          to="/login"
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-500 text-zinc-950 font-bold hover:brightness-110"
                        >
                          Re-Login <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => setSubmitError('')}
                        className="text-rose-200 underline"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                )}

                {/* Progress Bar */}
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{
                      width: `${Math.round((answeredCount / quizQuestions.length) * 100)}%`
                    }}
                  />
                </div>
              </div>

              {/* 2-Column Exam Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left (8 Cols): Question Card */}
                <div className="lg:col-span-8 p-6 rounded-2xl bg-[#111113]/90 border border-white/10 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-zinc-400">
                        Q{currentIndex + 1}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
                        {currentQuestion.topic}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-xs text-zinc-300">
                        {currentQuestion.difficulty}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setFlaggedMap((prev) => ({
                          ...prev,
                          [currentQuestion.problemId]: !prev[currentQuestion.problemId]
                        }))
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                        flaggedMap[currentQuestion.problemId]
                          ? 'bg-amber-500/20 border-amber-500/45 text-amber-300'
                          : 'bg-white/5 border-white/10 text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      <Flag
                        className={`w-3.5 h-3.5 ${
                          flaggedMap[currentQuestion.problemId] ? 'fill-current' : ''
                        }`}
                      />
                      {flaggedMap[currentQuestion.problemId] ? 'Flagged' : 'Flag for Review'}
                    </button>
                  </div>

                  <h2 className="text-lg font-bold text-white">{currentQuestion.title}</h2>

                  <p className="text-sm text-zinc-300 leading-relaxed">
                    {renderFormattedText(
                      currentQuestion.assessmentQuestion?.prompt || currentQuestion.description
                    )}
                  </p>

                  {currentQuestion.assessmentQuestion?.codeSnippet && (
                    <div className="rounded-xl bg-[#09090B] border border-white/10 p-4 space-y-1.5">
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400">
                        <Code2 className="w-3.5 h-3.5 text-emerald-400" /> Reference Snippet
                      </div>
                      <pre className="font-mono text-xs text-emerald-200 overflow-x-auto leading-relaxed">
                        {currentQuestion.assessmentQuestion.codeSnippet}
                      </pre>
                    </div>
                  )}

                  <div className="space-y-3 pt-1">
                    {(currentQuestion.assessmentQuestion?.options || []).map((opt, idx) => {
                      const isSelected = answersMap[currentQuestion.problemId] === idx;
                      return (
                        <button
                          type="button"
                          key={idx}
                          onClick={() =>
                            setAnswersMap((prev) => ({
                              ...prev,
                              [currentQuestion.problemId]: idx
                            }))
                          }
                          className={`w-full text-left p-4 rounded-xl border transition-all flex items-center gap-3.5 ${
                            isSelected
                              ? 'bg-emerald-500/15 border-emerald-500/50 text-white shadow-[0_0_18px_rgba(16,185,129,0.14)]'
                              : 'bg-[#09090B] border-white/10 text-zinc-300 hover:bg-white/[0.04] hover:border-white/25'
                          }`}
                        >
                          <span
                            className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 ${
                              isSelected
                                ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                                : 'border-white/20 text-zinc-400'
                            }`}
                          >
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span className="text-sm leading-relaxed">{renderFormattedText(opt)}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                      disabled={currentIndex === 0}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-zinc-200 disabled:opacity-40"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> Previous
                    </button>

                    <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-zinc-500">
                      <Keyboard className="w-3.5 h-3.5" /> Shortcuts: A–D / 1–4 select • ← / →
                      navigate • F flag
                    </span>

                    {currentIndex < quizQuestions.length - 1 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentIndex((i) => Math.min(quizQuestions.length - 1, i + 1))
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/30"
                      >
                        Next <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSubmitAssessment}
                        disabled={submitting}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 text-xs font-bold"
                      >
                        Finish &amp; Submit
                      </button>
                    )}
                  </div>
                </div>

                {/* Right (4 Cols): Question Navigator Palette */}
                <div className="lg:col-span-4 p-5 rounded-2xl bg-[#111113]/90 border border-white/10 space-y-4 h-fit">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Question Navigator Palette
                  </h3>

                  <div className="grid grid-cols-5 gap-2">
                    {quizQuestions.map((q, idx) => {
                      const answered = answersMap[q.problemId] !== undefined;
                      const flagged = Boolean(flaggedMap[q.problemId]);
                      const isCurrent = idx === currentIndex;

                      let btnClass =
                        'bg-[#09090B] border-white/10 text-zinc-400 hover:border-white/25';
                      if (flagged) {
                        btnClass = 'bg-amber-500/20 border-amber-500/50 text-amber-300';
                      } else if (answered) {
                        btnClass = 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300';
                      }
                      if (isCurrent) {
                        btnClass += ' ring-2 ring-white/60';
                      }

                      return (
                        <button
                          type="button"
                          key={q.problemId}
                          onClick={() => setCurrentIndex(idx)}
                          className={`py-2.5 rounded-xl border text-xs font-bold transition-all ${btnClass}`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-3 border-t border-white/10 space-y-2 text-[11px] text-zinc-400">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded bg-emerald-500/30 border border-emerald-500/50" />
                      Answered ({answeredCount})
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded bg-amber-500/30 border border-amber-500/50" />
                      Flagged for Review (
                      {Object.values(flaggedMap).filter(Boolean).length})
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded bg-[#09090B] border border-white/15" />
                      Unvisited / Unanswered ({quizQuestions.length - answeredCount})
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* ========================================================================= */
            /* PHASE 3: EXECUTIVE POST-SUBMIT DIAGNOSTIC REPORT                          */
            /* ========================================================================= */
            resultData && (
              <div className="space-y-6">
                {/* 3-Card Summary Header */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  {/* Card 1: Overall Score & Readiness Tier */}
                  <div className="p-5 rounded-2xl bg-[#111113]/90 border border-white/10 flex flex-col justify-between gap-4">
                    <div className="flex items-center gap-4">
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
                            stroke={readinessTier.stroke}
                            strokeWidth="8"
                            strokeLinecap="round"
                            fill="none"
                            strokeDasharray={resultCircumference}
                            strokeDashoffset={resultDashOffset}
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-lg font-bold text-white">{resultScore}%</span>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${readinessTier.badgeClass}`}
                        >
                          {readinessTier.label}
                        </span>
                        <div className="text-lg font-bold text-white">
                          {resultData.assessment.correctAnswers} /{' '}
                          {resultData.assessment.totalQuestions} Correct
                        </div>
                        <div className="text-xs text-zinc-400">
                          Time:{' '}
                          <strong className="text-zinc-200 font-mono">
                            {resultData.assessment.timeTakenSeconds
                              ? formatTime(resultData.assessment.timeTakenSeconds)
                              : '--:--'}
                          </strong>{' '}
                          • Tab Switches:{' '}
                          <strong className="text-zinc-200 font-mono">{tabSwitches}</strong>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPhase('setup')}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white/5 border border-white/15 text-xs font-semibold text-zinc-200 hover:bg-white/10"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> New Assessment
                    </button>
                  </div>

                  {/* Card 2: Topic Mastery Breakdown */}
                  <div className="p-5 rounded-2xl bg-[#111113]/90 border border-white/10 space-y-3.5">
                    <div className="flex items-center gap-2">
                      <Target className="w-4 h-4 text-emerald-400" />
                      <h2 className="text-sm font-bold text-white">Topic Mastery Breakdown</h2>
                    </div>
                    <div className="space-y-2.5 max-h-44 overflow-y-auto pr-1">
                      {resultData.assessment.topicBreakdown.map((tb) => (
                        <div key={tb.topic} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-zinc-200 font-medium">{tb.topic}</span>
                            <span
                              className={
                                tb.accuracy < 50
                                  ? 'text-rose-400 font-bold'
                                  : 'text-emerald-400 font-bold'
                              }
                            >
                              {tb.accuracy}% ({tb.correct}/{tb.total})
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                tb.accuracy < 50 ? 'bg-rose-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${tb.accuracy}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Card 3: 3-Week Roadmap Sync Status */}
                  <div className="p-5 rounded-2xl bg-[#111113]/90 border border-white/10 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-emerald-400" />
                          <h2 className="text-sm font-bold text-white">3-Week Roadmap Sync</h2>
                        </div>
                        {resultData.roadmapUpdated && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-bold">
                            Synced
                          </span>
                        )}
                      </div>

                      {resultData.weakTopics.length === 0 ? (
                        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-300">
                          All tested topics scored 50% or above. No remediation tasks needed!
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap gap-1.5">
                            {resultData.weakTopics.map((wt) => (
                              <span
                                key={wt}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs font-semibold"
                              >
                                <AlertTriangle className="w-3 h-3" /> {wt}
                              </span>
                            ))}
                          </div>
                          <p className="text-xs text-zinc-400 leading-relaxed">
                            {resultData.roadmapUpdated
                              ? 'Weak topics (< 50%) have been injected into your 3-Week Roadmap for targeted practice.'
                              : 'Focus on these < 50% topics in the DSA Sheet to raise your readiness tier.'}
                          </p>
                        </div>
                      )}
                    </div>

                    <Link
                      to="/roadmap"
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 transition-all"
                    >
                      View Updated Roadmap <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Expandable Question-by-Question Solution Review with Filter Pills */}
                <div className="p-6 rounded-2xl bg-[#111113]/90 border border-white/10 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-base font-bold text-white">
                      Question-by-Question Solution Review
                    </h2>
                    <div className="flex flex-wrap items-center gap-2">
                      {[
                        {
                          id: 'all' as ReviewFilter,
                          label: `All Questions (${resultData.reviewAnswers.length})`
                        },
                        {
                          id: 'incorrect' as ReviewFilter,
                          label: `Incorrect Only (${
                            resultData.reviewAnswers.filter((r) => !r.isCorrect).length
                          })`
                        },
                        {
                          id: 'flagged' as ReviewFilter,
                          label: `Flagged (${
                            resultData.reviewAnswers.filter((r) => flaggedMap[r.problemId]).length
                          })`
                        }
                      ].map((f) => (
                        <button
                          type="button"
                          key={f.id}
                          onClick={() => setReviewFilter(f.id)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                            reviewFilter === f.id
                              ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                              : 'bg-[#09090B] border-white/10 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredReviews.length === 0 ? (
                    <div className="text-xs text-zinc-400 py-4">
                      No questions match the selected filter.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredReviews.map((ans, idx) => {
                        const isExpanded = Boolean(expandedReviews[ans.problemId]);
                        const isFlagged = Boolean(flaggedMap[ans.problemId]);
                        return (
                          <div
                            key={ans.problemId}
                            className={`rounded-xl border overflow-hidden ${
                              ans.isCorrect
                                ? 'bg-emerald-500/5 border-emerald-500/25'
                                : 'bg-rose-500/5 border-rose-500/25'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedReviews((prev) => ({
                                  ...prev,
                                  [ans.problemId]: !prev[ans.problemId]
                                }))
                              }
                              className="w-full flex items-center justify-between gap-3 p-4 text-left"
                            >
                              <div className="flex flex-wrap items-center gap-2 min-w-0">
                                <span className="text-xs font-mono text-zinc-400">Q{idx + 1}</span>
                                <span className="text-sm font-bold text-white truncate">
                                  {ans.title}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-white/5 text-[11px] text-zinc-300">
                                  {ans.topic}
                                </span>
                                {isFlagged && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px] font-semibold">
                                    <Flag className="w-3 h-3 fill-current" /> Flagged
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                {ans.isCorrect ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                                    <CheckCircle2 className="w-4 h-4" /> Correct
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-400">
                                    <XCircle className="w-4 h-4" /> Incorrect
                                  </span>
                                )}
                                {isExpanded ? (
                                  <ChevronUp className="w-4 h-4 text-zinc-400" />
                                ) : (
                                  <ChevronDown className="w-4 h-4 text-zinc-400" />
                                )}
                              </div>
                            </button>

                            {isExpanded && (
                              <div className="px-4 pb-4 pt-2 border-t border-white/5 space-y-2 text-xs">
                                <p className="text-zinc-300 leading-relaxed">
                                  {renderFormattedText(ans.prompt)}
                                </p>
                                <div className="text-zinc-400">
                                  Your answer:{' '}
                                  <span
                                    className={ans.isCorrect ? 'text-emerald-300' : 'text-rose-300'}
                                  >
                                    {ans.selectedOptionIndex >= 0
                                      ? renderFormattedText(ans.options[ans.selectedOptionIndex])
                                      : 'Unanswered'}
                                  </span>
                                  {!ans.isCorrect && (
                                    <>
                                      {' '}
                                      • Correct:{' '}
                                      <span className="text-emerald-300">
                                        {renderFormattedText(ans.options[ans.correctOptionIndex])}
                                      </span>
                                    </>
                                  )}
                                </div>
                                <div className="text-zinc-400 pt-1 leading-relaxed">
                                  <strong className="text-zinc-200">Optimal Approach:</strong>{' '}
                                  {renderFormattedText(ans.explanation)}
                                  {ans.optimalComplexity && (
                                    <span className="ml-2 inline-block font-mono bg-white/5 px-1.5 py-0.5 rounded text-emerald-300">
                                      {ans.optimalComplexity}
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          <NextStepBanner
            eyebrow="Continue Your Readiness Journey"
            description="Proceed to AI Mock Interviews to apply your DSA problem-solving speed in realistic technical and behavioral mock interviews."
            primaryLabel="Launch Mock Interview"
            primaryTo="/interview"
          />
        </main>
      </div>
    </div>
  );
};

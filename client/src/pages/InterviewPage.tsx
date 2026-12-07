import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { StagePill } from '../components/common/NextStepBanner';
import { CoderPadWorkspace, SupportedLang } from '../components/interview/CoderPadWorkspace';
import api from '../services/api';
import {
  Mic,
  MicOff,
  Play,
  Send,
  ArrowRight,
  Clock,
  CheckCircle2,
  XCircle,
  Sparkles,
  History,
  Loader2,
  ChevronDown,
  ChevronUp,
  SkipForward,
  Flag,
  Award,
  TrendingUp,
  Eye,
  Globe,
  Code2,
  Target,
  AlertTriangle,
  RotateCcw,
  Volume2,
  VolumeX,
  Video,
  VideoOff
} from 'lucide-react';

type InterviewMode =
  | 'Full Placement Loop'
  | 'Project & Architecture'
  | 'DSA Coding'
  | 'Core CS & Behavioral';
type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';
type LanguageMode = 'English' | 'Hinglish';

interface CodingProblemPayload {
  problemId: string;
  title: string;
  difficulty: string;
  topic: string;
  statement: string;
  examples?: Array<{ input?: string; output?: string; explanation?: string }>;
  constraints?: string[];
  optimalComplexity?: string;
  starterCodeByLang?: Partial<Record<SupportedLang, string>>;
  testCases?: Array<{
    displayInput?: string;
    displayOutput?: string;
    expectedOutput?: any;
  }>;
}

interface TurnItem {
  questionId: string;
  question: string;
  questionCategory?: string;
  expectedConcepts?: string[];
  studentAnswer?: string;
  codeSubmitted?: string;
  language?: string;
  executionSummary?: string;
  score?: number;
  feedback?: string;
  idealAnswer?: string;
  missedConcepts?: string[];
}

interface InterviewSessionRecord {
  _id: string;
  targetRole: string;
  companyMode: string;
  experience: string;
  type: InterviewMode | string;
  languageMode?: LanguageMode;
  difficulty: string;
  durationMinutes: number;
  maxTurns: number;
  codingProblem?: CodingProblemPayload;
  questions: TurnItem[];
  technicalScore: number;
  communicationScore: number;
  problemSolvingScore: number;
  codeQualityScore: number;
  projectDepthScore: number;
  overallScore: number;
  hiringVerdict: string;
  executiveSummary: string;
  strengths: string[];
  weaknesses: string[];
  improvementSuggestions: string[];
  roadmapSyncTopics: string[];
  status: 'in_progress' | 'completed';
  createdAt?: string;
  completedAt?: string;
}

interface HistoryStats {
  totalSessions: number;
  averageScore: number;
  latestScore: number;
  bestVerdict: string;
  weakTopics: string[];
}

const TARGET_ROLES = [
  'MERN Stack Developer',
  'Backend Developer',
  'Java Developer',
  'Frontend Developer'
];

const COMPANY_MODES = [
  'TCS NQT / Digital / Prime',
  'Infosys SP / Service-to-Product',
  'Product SDE-1'
];

const ROUND_MODES: Array<{
  id: InterviewMode;
  title: string;
  tag: string;
  desc: string;
}> = [
  {
    id: 'Full Placement Loop',
    title: 'Full Placement Loop',
    tag: 'Resume + Live DSA + Behavioral',
    desc: 'Complete multi-stage hiring loop combining architecture, live coding, and core CS.'
  },
  {
    id: 'Project & Architecture',
    title: 'Project & Architecture Grill',
    tag: 'Resume-Synced Deep Dive',
    desc: 'Interrogation on your actual resume projects, schema design, and bottlenecks.'
  },
  {
    id: 'DSA Coding',
    title: 'Live DSA & Complexity',
    tag: 'CoderPad 42/58 Split IDE',
    desc: '4-language coding workbench with live test execution and complexity follow-ups.'
  },
  {
    id: 'Core CS & Behavioral',
    title: 'Core CS & Behavioral',
    tag: 'Fundamentals + STAR',
    desc: 'OS, DBMS, CN, API trade-offs, and structured STAR behavioral scenarios.'
  }
];

const DURATION_OPTIONS = [
  { mins: 15, label: '15 Min • 5 Qs' },
  { mins: 30, label: '30 Min • 7 Qs' },
  { mins: 45, label: '45 Min • 9 Qs' }
];

function getPreferredLang(): SupportedLang {
  try {
    const saved = localStorage.getItem('cp_dsa_preferred_lang') as SupportedLang | null;
    if (saved && ['java', 'cpp', 'python', 'javascript'].includes(saved)) return saved;
  } catch {
    // ignore
  }
  return 'java';
}

export const InterviewPage: React.FC = () => {
  const [view, setView] = useState<'lobby' | 'room' | 'scorecard'>('lobby');
  const [lobbyTab, setLobbyTab] = useState<'setup' | 'history'>('setup');

  // Lobby Setup State
  const [targetRole, setTargetRole] = useState(TARGET_ROLES[0]);
  const [companyMode, setCompanyMode] = useState(COMPANY_MODES[0]);
  const [roundType, setRoundType] = useState<InterviewMode>('Full Placement Loop');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Medium');
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [languageMode, setLanguageMode] = useState<LanguageMode>('English');

  // History State
  const [sessions, setSessions] = useState<InterviewSessionRecord[]>([]);
  const [historyStats, setHistoryStats] = useState<HistoryStats>({
    totalSessions: 0,
    averageScore: 0,
    latestScore: 0,
    bestVerdict: 'Pending',
    weakTopics: []
  });
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Active Room State
  const [session, setSession] = useState<InterviewSessionRecord | null>(null);
  const [starting, setStarting] = useState(false);
  const [responding, setResponding] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(900);
  const [answerText, setAnswerText] = useState('');
  const [scratchpadOpen, setScratchpadOpen] = useState(false);
  const [scratchpadCode, setScratchpadCode] = useState('');
  const [lastEvaluatedTurn, setLastEvaluatedTurn] = useState<TurnItem | null>(null);
  const [roomError, setRoomError] = useState('');

  // Optional Voice Dictation, Camera & Indian Neural TTS Audio
  const [micListening, setMicListening] = useState(false);
  const [ttsMuted, setTtsMuted] = useState(false);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [camEnabled, setCamEnabled] = useState(false);
  const recognitionRef = useRef<any>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioObjectUrlRef = useRef<string | null>(null);
  const speechSeqRef = useRef<number>(0);

  // CoderPad State (DSA Coding / Coding Stage)
  const [language, setLanguage] = useState<SupportedLang>(() => getPreferredLang());
  const [code, setCode] = useState('');
  const [runningTests, setRunningTests] = useState(false);
  const [testRunOutput, setTestRunOutput] = useState<{
    passedCount: number;
    totalCount: number;
    allPassed: boolean;
    results: Array<{ caseIndex: number; passed: boolean; actualOutput: string; expectedOutput: string }>;
  } | null>(null);

  // Scorecard Accordion
  const [expandedTurns, setExpandedTurns] = useState<Record<string, boolean>>({});

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const { data } = await api.get('/interview/sessions');
      setSessions(data?.sessions || []);
      if (data?.stats) setHistoryStats(data.stats);
    } catch {
      // ignore
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const stopSpeechRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setMicListening(false);
  }, []);

  const toggleMicSpeech = useCallback(() => {
    if (micListening) {
      stopSpeechRecognition();
      return;
    }
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setRoomError('Speech-to-Text is not supported in this browser. Please type your response.');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-IN';
      rec.onresult = (event: any) => {
        let finalChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          if (event.results[i].isFinal) {
            finalChunk += event.results[i][0].transcript + ' ';
          }
        }
        if (finalChunk.trim()) {
          setAnswerText((prev) =>
            prev ? `${prev.trim()} ${finalChunk.trim()}` : finalChunk.trim()
          );
        }
      };
      rec.onerror = () => {
        recognitionRef.current = null;
        setMicListening(false);
      };
      rec.onend = () => {
        recognitionRef.current = null;
        setMicListening(false);
      };
      rec.start();
      recognitionRef.current = rec;
      setMicListening(true);
    } catch {
      setMicListening(false);
    }
  }, [micListening, stopSpeechRecognition]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setCamEnabled(false);
  }, []);

  const toggleCamera = useCallback(async () => {
    if (camEnabled) {
      stopCamera();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCamEnabled(true);
    } catch {
      setCamEnabled(false);
    }
  }, [camEnabled, stopCamera]);

  useEffect(() => {
    if (camEnabled && streamRef.current && videoRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [camEnabled, view]);

  const stopAllAudio = useCallback(() => {
    speechSeqRef.current += 1;
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.src = '';
      } catch {
        // ignore
      }
      audioRef.current = null;
    }
    if (audioObjectUrlRef.current) {
      URL.revokeObjectURL(audioObjectUrlRef.current);
      audioObjectUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setAiSpeaking(false);
  }, []);

  const isHrSession =
    session?.type === 'HR / Behavioral' || session?.type === 'Core CS & Behavioral';
  const interviewerName = isHrSession ? 'Ananya Nair' : 'Aarav Verma';
  const interviewerRole = isHrSession ? 'HR Lead' : 'Principal Tech Lead';

  const speakPrompt = useCallback(
    async (text: string) => {
      stopAllAudio();
      if (ttsMuted || !text) return;
      const mySeq = speechSeqRef.current;

      try {
        const res = await api.post(
          '/interview/tts',
          { text, personaRole: interviewerRole, languageMode },
          { responseType: 'blob' }
        );
        if (speechSeqRef.current !== mySeq) return;
        const contentType = String(res.headers?.['content-type'] || '');
        if (contentType.includes('audio') && res.data && res.data.size > 200) {
          const url = URL.createObjectURL(res.data);
          audioObjectUrlRef.current = url;
          const audio = new Audio(url);
          audioRef.current = audio;
          audio.onended = () => {
            if (speechSeqRef.current === mySeq) setAiSpeaking(false);
          };
          audio.onerror = () => {
            if (speechSeqRef.current === mySeq) setAiSpeaking(false);
          };
          setAiSpeaking(true);
          await audio.play();
          return;
        }
      } catch {
        // Fallback to browser en-IN / hi-IN speechSynthesis
      }

      if (speechSeqRef.current !== mySeq || typeof window === 'undefined' || !window.speechSynthesis) {
        return;
      }
      try {
        const clean = text.replace(/[`*_#>-]/g, ' ').replace(/\s+/g, ' ').trim();
        const utter = new SpeechSynthesisUtterance(clean);
        const voices = window.speechSynthesis.getVoices();
        const best =
          voices.find((v) => /en-IN/i.test(v.lang)) ||
          voices.find((v) => /hi-IN/i.test(v.lang)) ||
          voices.find((v) => /india|raveena|heera|neerja|prabhat/i.test(v.name));
        if (best) utter.voice = best;
        utter.lang = 'en-IN';
        utter.rate = 0.95;
        utter.onstart = () => setAiSpeaking(true);
        utter.onend = () => setAiSpeaking(false);
        utter.onerror = () => setAiSpeaking(false);
        window.speechSynthesis.speak(utter);
      } catch {
        setAiSpeaking(false);
      }
    },
    [ttsMuted, interviewerRole, languageMode, stopAllAudio]
  );

  useEffect(() => {
    return () => {
      stopCamera();
      stopSpeechRecognition();
      stopAllAudio();
    };
  }, [stopCamera, stopSpeechRecognition, stopAllAudio]);

  const activeTurn = useMemo(() => {
    if (!session?.questions?.length) return null;
    return session.questions[session.questions.length - 1];
  }, [session]);

  useEffect(() => {
    if (view === 'room' && activeTurn?.question && !ttsMuted) {
      speakPrompt(activeTurn.question);
    }
  }, [view, activeTurn?.questionId, activeTurn?.question, ttsMuted, speakPrompt]);

  useEffect(() => {
    if (view !== 'room' || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [view, secondsLeft]);

  const handleStartInterview = async () => {
    setStarting(true);
    setRoomError('');
    setTestRunOutput(null);
    setAnswerText('');
    setScratchpadCode('');
    setScratchpadOpen(false);
    setLastEvaluatedTurn(null);
    try {
      const { data } = await api.post('/interview/start', {
        targetRole,
        companyMode,
        experience: 'Fresher',
        difficulty,
        type: roundType,
        languageMode,
        durationMinutes
      });
      if (data?.success && data.session) {
        const s: InterviewSessionRecord = data.session;
        setSession(s);
        setSecondsLeft((s.durationMinutes || durationMinutes) * 60);
        if (s.codingProblem) {
          const pref = getPreferredLang();
          setLanguage(pref);
          setCode(s.codingProblem.starterCodeByLang?.[pref] || '');
        }
        setView('room');
      }
    } catch (err: any) {
      setRoomError(err?.response?.data?.message || 'Failed to start interview session.');
    } finally {
      setStarting(false);
    }
  };

  const handleLanguageChange = (nextLang: SupportedLang) => {
    setLanguage(nextLang);
    try {
      localStorage.setItem('cp_dsa_preferred_lang', nextLang);
    } catch {
      // ignore
    }
    if (session?.codingProblem?.starterCodeByLang?.[nextLang]) {
      setCode(session.codingProblem.starterCodeByLang[nextLang] || '');
    }
    setTestRunOutput(null);
  };

  const handleRunSampleTests = async () => {
    if (!session?.codingProblem?.problemId || runningTests) return;
    setRunningTests(true);
    setRoomError('');
    try {
      const { data } = await api.post('/dsa/run', {
        problemId: session.codingProblem.problemId,
        language,
        code
      });
      setTestRunOutput({
        passedCount: data.passedCount ?? 0,
        totalCount: data.totalCount ?? 0,
        allPassed: Boolean(data.allPassed),
        results: data.results || []
      });
    } catch (err: any) {
      setRoomError(err?.response?.data?.message || 'Failed to execute sample tests.');
    } finally {
      setRunningTests(false);
    }
  };

  const isCodingStage = Boolean(
    session &&
      (session.type === 'DSA Coding' ||
        activeTurn?.questionCategory === 'Live DSA Coding')
  );

  const handleEndAndEvaluate = useCallback(async () => {
    if (!session || evaluating) return;
    setEvaluating(true);
    stopSpeechRecognition();
    stopAllAudio();
    stopCamera();

    const execSummary = testRunOutput
      ? `${testRunOutput.passedCount}/${testRunOutput.totalCount} test cases passed`
      : '';

    try {
      const { data } = await api.post('/interview/submit', {
        sessionId: session._id,
        pendingTurn: activeTurn
          ? {
              questionId: activeTurn.questionId,
              studentAnswer: answerText,
              codeSubmitted: isCodingStage ? code : scratchpadCode,
              language,
              executionSummary: execSummary
            }
          : undefined
      });
      if (data?.success && data.session) {
        setSession(data.session);
        const exp: Record<string, boolean> = {};
        (data.session.questions || []).forEach((q: TurnItem, idx: number) => {
          if (idx === 0 || (q.score ?? 0) < 60) exp[q.questionId] = true;
        });
        setExpandedTurns(exp);
        setView('scorecard');
        fetchHistory();
      }
    } catch (err: any) {
      setRoomError(err?.response?.data?.message || 'Failed to evaluate interview.');
    } finally {
      setEvaluating(false);
    }
  }, [
    session,
    evaluating,
    activeTurn,
    answerText,
    isCodingStage,
    code,
    scratchpadCode,
    language,
    testRunOutput,
    stopSpeechRecognition,
    fetchHistory
  ]);

  const handleRespondTurn = async (skip = false) => {
    if (!session || !activeTurn || responding) return;
    setResponding(true);
    setRoomError('');
    stopSpeechRecognition();

    const execSummary = testRunOutput
      ? `${testRunOutput.passedCount}/${testRunOutput.totalCount} test cases passed`
      : '';

    try {
      const { data } = await api.post('/interview/respond', {
        sessionId: session._id,
        questionId: activeTurn.questionId,
        action: skip ? 'skip' : 'answer',
        languageMode,
        studentAnswer: skip ? '[Moved to next question]' : answerText,
        codeSubmitted: isCodingStage ? code : scratchpadCode,
        language,
        executionSummary: execSummary
      });

      if (data?.success && data.session) {
        const updatedSession: InterviewSessionRecord = data.session;
        const evaluatedTurn =
          data.lastEvaluatedTurn ||
          updatedSession.questions.find((q) => q.questionId === activeTurn.questionId) ||
          null;
        setLastEvaluatedTurn(evaluatedTurn);
        setSession(updatedSession);
        setAnswerText('');
        setScratchpadCode('');
        if (data.isFinalTurn) {
          await handleEndAndEvaluate();
        }
      }
    } catch (err: any) {
      setRoomError(err?.response?.data?.message || 'Failed to submit turn response.');
    } finally {
      setResponding(false);
    }
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const verdictColor = (v: string) => {
    if (v === 'Strong Hire') return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    if (v === 'Hire') return 'bg-teal-500/20 text-teal-300 border-teal-500/40';
    if (v === 'Lean Hire') return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
  };

  const isFinalQuestion = Boolean(
    session && session.questions.length >= (session.maxTurns || 5)
  );

  return (
    <div className="h-screen w-full overflow-hidden bg-[#09090B] flex text-zinc-100 font-sans selection:bg-emerald-500 selection:text-white">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <Navbar />

        <main className="flex-1 overflow-y-auto overflow-x-hidden w-full max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* VIEW 1: EXECUTIVE INTERVIEW CONFIGURATION & PAST SESSIONS LOBBY */}
          {view === 'lobby' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <StagePill step={5} label="Technical Hiring Loop & Final Readiness" />
                  <h1 className="text-2xl sm:text-3xl font-bold text-white">
                    Industry Technical Interview Simulator
                  </h1>
                </div>

                <div className="inline-flex items-center p-1 rounded-xl bg-[#111113] border border-white/10">
                  <button
                    type="button"
                    onClick={() => setLobbyTab('setup')}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                      lobbyTab === 'setup'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                    }`}
                  >
                    New Interview Setup
                  </button>
                  <button
                    type="button"
                    onClick={() => setLobbyTab('history')}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                      lobbyTab === 'history'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                    }`}
                  >
                    <History className="w-3.5 h-3.5" /> Past Sessions ({historyStats.totalSessions})
                  </button>
                </div>
              </div>

              {lobbyTab === 'setup' ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* Left Column (7 Cols): Role, Company Bar & Round Format */}
                    <div className="lg:col-span-7 p-5 rounded-2xl bg-[#111113]/90 border border-white/10 space-y-5">
                      <div className="space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                          Target Role
                        </label>
                        <div className="grid grid-cols-2 gap-2.5">
                          {TARGET_ROLES.map((role) => (
                            <button
                              type="button"
                              key={role}
                              onClick={() => setTargetRole(role)}
                              className={`p-3 rounded-xl border text-left text-xs font-semibold transition-all ${
                                targetRole === role
                                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                                  : 'bg-[#09090B] border-white/10 text-zinc-300 hover:border-white/25'
                              }`}
                            >
                              {role}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                          Company Bar
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          {COMPANY_MODES.map((mode) => (
                            <button
                              type="button"
                              key={mode}
                              onClick={() => setCompanyMode(mode)}
                              className={`p-3 rounded-xl border text-left text-xs font-semibold transition-all ${
                                companyMode === mode
                                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                                  : 'bg-[#09090B] border-white/10 text-zinc-300 hover:border-white/25'
                              }`}
                            >
                              {mode}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                          Round Format
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {ROUND_MODES.map((rm) => {
                            const selected = roundType === rm.id;
                            return (
                              <button
                                type="button"
                                key={rm.id}
                                onClick={() => setRoundType(rm.id)}
                                className={`p-4 rounded-xl border text-left space-y-1.5 transition-all ${
                                  selected
                                    ? 'bg-emerald-500/15 border-emerald-500/50 shadow-[0_0_20px_rgba(16,185,129,0.12)]'
                                    : 'bg-[#09090B] border-white/10 hover:border-white/25'
                                }`}
                              >
                                <div className="text-sm font-bold text-white">{rm.title}</div>
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                    selected
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-white/5 text-zinc-400'
                                  }`}
                                >
                                  {rm.tag}
                                </span>
                                <p className="text-[11px] text-zinc-400 leading-relaxed">
                                  {rm.desc}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Right Column (5 Cols): Difficulty, Duration, Language & Launch */}
                    <div className="lg:col-span-5 p-5 rounded-2xl bg-[#111113]/90 border border-white/10 flex flex-col justify-between gap-5">
                      <div className="space-y-5">
                        <div className="space-y-2">
                          <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                            Difficulty
                          </label>
                          <div className="grid grid-cols-3 gap-2.5">
                            {(['Easy', 'Medium', 'Hard'] as DifficultyLevel[]).map((d) => (
                              <button
                                type="button"
                                key={d}
                                onClick={() => setDifficulty(d)}
                                className={`py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                                  difficulty === d
                                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                                    : 'bg-[#09090B] border-white/10 text-zinc-300'
                                }`}
                              >
                                {d}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                            Duration
                          </label>
                          <div className="grid grid-cols-3 gap-2.5">
                            {DURATION_OPTIONS.map((opt) => (
                              <button
                                type="button"
                                key={opt.mins}
                                onClick={() => setDurationMinutes(opt.mins)}
                                className={`py-2.5 px-2 rounded-xl border text-xs font-semibold transition-all ${
                                  durationMinutes === opt.mins
                                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                                    : 'bg-[#09090B] border-white/10 text-zinc-300'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5 text-emerald-400" />
                            Language Mode
                          </label>
                          <div className="grid grid-cols-2 gap-2.5">
                            {(['English', 'Hinglish'] as LanguageMode[]).map((lm) => (
                              <button
                                type="button"
                                key={lm}
                                onClick={() => setLanguageMode(lm)}
                                className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all ${
                                  languageMode === lm
                                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                                    : 'bg-[#09090B] border-white/10 text-zinc-300'
                                }`}
                              >
                                {lm === 'Hinglish' ? 'Hinglish (Conversational)' : 'English (Standard)'}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="p-4 rounded-xl bg-[#09090B] border border-white/10 space-y-2 text-xs text-zinc-300">
                          <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                            <Target className="w-3.5 h-3.5" /> Evaluation Protocol
                          </div>
                          <ul className="space-y-1 text-zinc-400 text-[11px] leading-relaxed">
                            <li>• Immediate per-turn feedback on missed concepts and trade-offs.</li>
                            <li>• Strict 0–100 rubric: skipped or vague answers score 0%.</li>
                            <li>• Final Hiring Verdict syncs automatically with Dashboard &amp; Roadmap.</li>
                          </ul>
                        </div>
                      </div>

                      {roomError && (
                        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-300">
                          {roomError}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleStartInterview}
                        disabled={starting}
                        className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 text-sm font-bold flex items-center justify-center gap-2 hover:brightness-110 transition-all shadow-[0_0_25px_rgba(16,185,129,0.25)] disabled:opacity-50"
                      >
                        {starting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Play className="w-4 h-4 fill-current" />
                        )}
                        {starting ? 'Initializing Loop...' : 'Start Technical Interview →'}
                      </button>
                    </div>
                  </div>

                  {/* Recent Interview Sessions Table */}
                  {sessions.length > 0 && (
                    <div className="p-5 rounded-2xl bg-[#111113]/90 border border-white/10 space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold text-white flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-emerald-400" />
                          Recent Interview Sessions
                        </h2>
                        <span className="text-xs text-zinc-400">
                          Average Score: <strong className="text-emerald-400">{historyStats.averageScore}%</strong>
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-white/10 text-zinc-400 uppercase tracking-wider">
                              <th className="py-2.5 px-3">Date</th>
                              <th className="py-2.5 px-3">Role</th>
                              <th className="py-2.5 px-3">Round Format</th>
                              <th className="py-2.5 px-3">Score &amp; Verdict</th>
                              <th className="py-2.5 px-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {sessions.slice(0, 5).map((s) => (
                              <tr key={s._id} className="hover:bg-white/[0.02]">
                                <td className="py-2.5 px-3 text-zinc-400">
                                  {s.createdAt ? new Date(s.createdAt).toLocaleDateString() : '--'}
                                </td>
                                <td className="py-2.5 px-3 font-semibold text-white">
                                  {s.targetRole}
                                </td>
                                <td className="py-2.5 px-3 text-zinc-300">{s.type}</td>
                                <td className="py-2.5 px-3">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono font-bold text-emerald-300">
                                      {s.overallScore}%
                                    </span>
                                    {s.hiringVerdict && (
                                      <span
                                        className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${verdictColor(
                                          s.hiringVerdict
                                        )}`}
                                      >
                                        {s.hiringVerdict}
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSession(s);
                                      setView('scorecard');
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-semibold hover:bg-emerald-500/25"
                                  >
                                    <Eye className="w-3 h-3" /> View Report →
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* Full Session History Tab */
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-5 rounded-2xl bg-[#111113]/90 border border-white/10">
                      <div className="text-xs text-zinc-400">Total Sessions</div>
                      <div className="text-2xl font-bold text-white mt-1">
                        {historyStats.totalSessions}
                      </div>
                    </div>
                    <div className="p-5 rounded-2xl bg-[#111113]/90 border border-white/10">
                      <div className="text-xs text-zinc-400">Average Score</div>
                      <div className="text-2xl font-bold text-emerald-400 mt-1">
                        {historyStats.averageScore}%
                      </div>
                    </div>
                    <div className="p-5 rounded-2xl bg-[#111113]/90 border border-white/10">
                      <div className="text-xs text-zinc-400">Best Hiring Verdict</div>
                      <div className="text-lg font-bold text-white mt-1 flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-emerald-400" />
                        {historyStats.bestVerdict}
                      </div>
                    </div>
                    <div className="p-5 rounded-2xl bg-[#111113]/90 border border-white/10">
                      <div className="text-xs text-zinc-400">Recurring Focus Areas</div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {historyStats.weakTopics.length > 0 ? (
                          historyStats.weakTopics.slice(0, 3).map((t) => (
                            <span
                              key={t}
                              className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 text-[10px] font-semibold"
                            >
                              {t}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-zinc-500">None flagged</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="p-6 rounded-2xl bg-[#111113]/90 border border-white/10 space-y-4">
                    <h2 className="text-base font-bold text-white flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-emerald-400" />
                      All Completed Interviews
                    </h2>
                    {loadingHistory ? (
                      <div className="py-8 flex items-center justify-center text-xs text-zinc-400">
                        <Loader2 className="w-4 h-4 animate-spin mr-2 text-emerald-400" />
                        Loading sessions...
                      </div>
                    ) : sessions.length === 0 ? (
                      <div className="py-8 text-center text-sm text-zinc-400">
                        No interviews recorded yet. Start a session in New Interview Setup!
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-white/10 text-zinc-400 uppercase tracking-wider">
                              <th className="py-3 px-3">Date</th>
                              <th className="py-3 px-3">Role &amp; Bar</th>
                              <th className="py-3 px-3">Format</th>
                              <th className="py-3 px-3">Score &amp; Verdict</th>
                              <th className="py-3 px-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {sessions.map((s) => (
                              <tr key={s._id} className="hover:bg-white/[0.02]">
                                <td className="py-3 px-3 text-zinc-400">
                                  {s.createdAt ? new Date(s.createdAt).toLocaleDateString() : '--'}
                                </td>
                                <td className="py-3 px-3">
                                  <div className="font-semibold text-white">{s.targetRole}</div>
                                  <div className="text-[11px] text-zinc-400">{s.companyMode}</div>
                                </td>
                                <td className="py-3 px-3 text-zinc-200">{s.type}</td>
                                <td className="py-3 px-3">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono font-bold text-emerald-300">
                                      {s.overallScore}%
                                    </span>
                                    {s.hiringVerdict && (
                                      <span
                                        className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${verdictColor(
                                          s.hiringVerdict
                                        )}`}
                                      >
                                        {s.hiringVerdict}
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-3 px-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSession(s);
                                      setView('scorecard');
                                    }}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-semibold hover:bg-emerald-500/25"
                                  >
                                    <Eye className="w-3.5 h-3.5" /> View Report →
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* VIEW 2: DISTRACTION-FREE LIVE INTERVIEW WORKBENCH */}
          {view === 'room' && session && isCodingStage && session.codingProblem && (
            <CoderPadWorkspace
              problemTitle={session.codingProblem.title || 'Coding Challenge'}
              problemDifficulty={session.codingProblem.difficulty || 'Medium'}
              problemTopic={session.codingProblem.topic || 'DSA'}
              problemStatement={session.codingProblem.statement || ''}
              examples={session.codingProblem.examples || []}
              constraints={session.codingProblem.constraints || []}
              optimalComplexity={session.codingProblem.optimalComplexity || ''}
              currentTurnIndex={session.questions.length}
              maxTurns={session.maxTurns}
              currentQuestion={activeTurn?.question || ''}
              secondsLeft={secondsLeft}
              language={language}
              code={code}
              runningTests={runningTests}
              testRunOutput={testRunOutput}
              answerText={answerText}
              responding={responding}
              evaluating={evaluating}
              isFinalQuestion={isFinalQuestion}
              roomError={roomError}
              personaName={interviewerName}
              ttsMuted={ttsMuted}
              onLanguageChange={handleLanguageChange}
              onCodeChange={setCode}
              onRunSampleTests={handleRunSampleTests}
              onAnswerChange={setAnswerText}
              onSubmitTurn={() => handleRespondTurn(false)}
              onEndAndEvaluate={handleEndAndEvaluate}
              onReplayAudio={() => activeTurn && speakPrompt(activeTurn.question)}
              onToggleTts={() => {
                setTtsMuted((m) => !m);
                stopAllAudio();
              }}
            />
          )}

          {view === 'room' && session && !isCodingStage && activeTurn && (
            <div className="space-y-5">
              {/* Top Session Telemetry Bar */}
              <div className="p-4 rounded-2xl bg-[#111113] border border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold">
                    {session.type} • {session.companyMode}
                  </span>
                  <span className="text-xs font-mono font-semibold text-zinc-300">
                    Q{session.questions.length} of {session.maxTurns}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex items-center p-0.5 rounded-xl bg-[#09090B] border border-white/10">
                    {(['English', 'Hinglish'] as LanguageMode[]).map((lm) => (
                      <button
                        type="button"
                        key={lm}
                        onClick={() => setLanguageMode(lm)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                          languageMode === lm
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {lm}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setTtsMuted((m) => !m);
                      stopAllAudio();
                    }}
                    className="p-2 rounded-xl bg-[#09090B] border border-white/10 text-zinc-300 hover:text-emerald-300"
                    title={ttsMuted ? 'Enable Audio Readout' : 'Mute Audio Readout'}
                  >
                    {ttsMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                  </button>

                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#09090B] border border-white/10 font-mono text-xs font-bold text-emerald-300">
                    <Clock className="w-3.5 h-3.5" /> {formatTimer(secondsLeft)}
                  </span>

                  <button
                    type="button"
                    onClick={handleEndAndEvaluate}
                    disabled={evaluating}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold hover:bg-rose-500/30 disabled:opacity-50"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    {evaluating ? 'Evaluating...' : 'Finish & Generate Hiring Report'}
                  </button>
                </div>
              </div>

              {roomError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-300">
                  {roomError}
                </div>
              )}

              {/* 12-Column Focused Karat-Style Interview Workbench (Zero Cartoon Avatar / Zero Webcam) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left (5 Cols): Executive Interviewer Card + Question Brief + Last Turn Critique */}
                <div className="lg:col-span-5 space-y-4">
                  {/* Minimalist Executive Interviewer Studio Card */}
                  <div className="p-4 rounded-2xl bg-[#111113] border border-white/10 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-full bg-gradient-to-br from-emerald-500/30 via-teal-600/20 to-[#09090B] border flex items-center justify-center text-sm font-bold text-emerald-200 shrink-0 transition-all ${
                          aiSpeaking
                            ? 'border-emerald-400 ring-4 ring-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.45)]'
                            : 'border-white/15'
                        }`}
                      >
                        {isHrSession ? 'AN' : 'AV'}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">{interviewerName}</div>
                        <div className="text-[11px] text-zinc-400 truncate">{interviewerRole}</div>
                        <div className="text-[10px] font-semibold mt-0.5 text-emerald-400">
                          {aiSpeaking ? '● Speaking...' : micListening ? '● Listening...' : '● Ready'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => activeTurn && speakPrompt(activeTurn.question)}
                        className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[11px] font-semibold text-zinc-300 hover:text-emerald-300"
                      >
                        Replay
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTtsMuted((m) => !m);
                          stopAllAudio();
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[11px] font-semibold text-zinc-300 hover:text-amber-300"
                      >
                        {ttsMuted ? 'Unmute' : 'Mute'}
                      </button>
                    </div>
                  </div>

                  <div className="p-5 rounded-2xl bg-[#111113] border border-white/10 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
                        {activeTurn.questionCategory || session.type}
                      </span>
                      <span className="text-[11px] text-zinc-400 font-mono">
                        {session.targetRole}
                      </span>
                    </div>

                    <p className="text-base text-white leading-relaxed font-medium">
                      {activeTurn.question}
                    </p>

                    {activeTurn.expectedConcepts && activeTurn.expectedConcepts.length > 0 && (
                      <div className="pt-3 border-t border-white/10 space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                          Key Evaluation Focus Areas
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {activeTurn.expectedConcepts.map((c) => (
                            <span
                              key={c}
                              className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[11px] text-zinc-300"
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Last Turn Micro-Feedback Card */}
                  {lastEvaluatedTurn && (
                    <div className="p-4 rounded-2xl bg-[#111113] border border-white/10 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-200">
                          Previous Turn Evaluation
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            (lastEvaluatedTurn.score ?? 0) >= 70
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : (lastEvaluatedTurn.score ?? 0) >= 40
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {lastEvaluatedTurn.score ?? 0}%
                        </span>
                      </div>
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        {lastEvaluatedTurn.feedback}
                      </p>
                      {lastEvaluatedTurn.missedConcepts &&
                        lastEvaluatedTurn.missedConcepts.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="text-[10px] font-semibold text-rose-300">Missed:</span>
                            {lastEvaluatedTurn.missedConcepts.map((m) => (
                              <span
                                key={m}
                                className="px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/25 text-rose-300 text-[10px]"
                              >
                                {m}
                              </span>
                            ))}
                          </div>
                        )}
                    </div>
                  )}
                </div>

                {/* Right (7 Cols): Candidate Call Tile + Response Editor & Scratchpad */}
                <div className="lg:col-span-7 p-5 rounded-2xl bg-[#111113] border border-white/10 space-y-4 flex flex-col justify-between">
                  <div className="space-y-3">
                    {/* Compact Candidate Call Tile */}
                    <div className="p-3 rounded-xl bg-[#09090B] border border-white/10 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {camEnabled ? (
                          <video
                            ref={videoRef}
                            autoPlay
                            muted
                            playsInline
                            className="w-16 h-11 rounded-lg object-cover border border-emerald-500/40"
                          />
                        ) : (
                          <div className="w-16 h-11 rounded-lg bg-[#111113] border border-white/10 flex items-center justify-center text-[11px] font-bold text-zinc-400">
                            YOU
                          </div>
                        )}
                        <div>
                          <div className="text-xs font-bold text-white">Candidate Call Tile</div>
                          <div className="text-[11px] text-zinc-400">
                            {camEnabled ? 'Webcam Active' : 'Audio / Text Mode'} •{' '}
                            {micListening ? 'Mic Live' : 'Mic Off'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={toggleCamera}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[11px] font-semibold text-zinc-300 hover:bg-white/10"
                      >
                        {camEnabled ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5 text-emerald-400" />}
                        {camEnabled ? 'Camera Off' : 'Camera On'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                        Your Engineering Response
                      </label>
                      {micListening && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-400 animate-pulse">
                          <Mic className="w-3.5 h-3.5" /> Dictating...
                        </span>
                      )}
                    </div>

                    <textarea
                      value={answerText}
                      onChange={(e) => setAnswerText(e.target.value)}
                      rows={8}
                      placeholder={
                        languageMode === 'Hinglish'
                          ? 'Apna structured technical answer yahan likho ya Mic se dictate karo...'
                          : 'Structure your technical explanation (core mechanism, trade-offs, edge cases)...'
                      }
                      className="w-full rounded-xl bg-[#09090B] border border-white/10 p-4 text-sm text-zinc-100 leading-relaxed focus:border-emerald-500/50 focus:outline-none"
                    />

                    {/* Collapsible Code / Architecture Scratchpad */}
                    <div>
                      <button
                        type="button"
                        onClick={() => setScratchpadOpen((o) => !o)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                      >
                        <Code2 className="w-3.5 h-3.5" />
                        {scratchpadOpen
                          ? 'Hide Code / Architecture Scratchpad'
                          : 'Attach Code / Architecture Snippet (Optional)'}
                      </button>

                      {scratchpadOpen && (
                        <textarea
                          value={scratchpadCode}
                          onChange={(e) => setScratchpadCode(e.target.value)}
                          rows={5}
                          spellCheck={false}
                          placeholder="// Paste pseudo-code, SQL query, schema, or API payload..."
                          className="mt-2 w-full rounded-xl bg-[#09090B] border border-white/10 p-3 font-mono text-xs text-emerald-200 focus:border-emerald-500/50 focus:outline-none"
                        />
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={toggleMicSpeech}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all ${
                          micListening
                            ? 'bg-rose-500/20 border-rose-500/45 text-rose-300'
                            : 'bg-white/5 border-white/10 text-zinc-200 hover:bg-white/10'
                        }`}
                      >
                        {micListening ? (
                          <MicOff className="w-3.5 h-3.5" />
                        ) : (
                          <Mic className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                        {micListening ? 'Stop Mic' : 'Voice Dictation'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRespondTurn(true)}
                        disabled={responding}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-zinc-400 hover:text-zinc-200"
                      >
                        <SkipForward className="w-3.5 h-3.5" /> Skip Question
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRespondTurn(false)}
                      disabled={responding || evaluating}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 text-xs font-bold hover:brightness-110 disabled:opacity-50"
                    >
                      {responding ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      {isFinalQuestion ? 'Finish & Generate Hiring Report' : 'Submit Response →'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 3: HIRING COMMITTEE SCORECARD & DASHBOARD SYNC CONFIRMATION */}
          {view === 'scorecard' && session && (
            <div className="space-y-6">
              {/* Executive Verdict Header */}
              <div className="p-6 rounded-2xl bg-[#111113]/90 border border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-7 flex flex-col sm:flex-row items-start sm:items-center gap-5">
                  <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                    <svg className="w-24 h-24 -rotate-90" viewBox="0 0 88 88">
                      <circle cx="44" cy="44" r="36" stroke="rgba(255,255,255,0.08)" strokeWidth="8" fill="none" />
                      <circle
                        cx="44"
                        cy="44"
                        r="36"
                        stroke={session.overallScore >= 68 ? '#10B981' : session.overallScore >= 50 ? '#F59E0B' : '#F43F5E'}
                        strokeWidth="8"
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={2 * Math.PI * 36}
                        strokeDashoffset={2 * Math.PI * 36 - (session.overallScore / 100) * (2 * Math.PI * 36)}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-xl font-bold text-white">{session.overallScore}%</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-3 py-1 rounded-full border text-xs font-bold ${verdictColor(
                          session.hiringVerdict || 'Needs Prep'
                        )}`}
                      >
                        {session.hiringVerdict || 'Needs Prep'}
                      </span>
                      <span className="text-xs text-zinc-400">
                        {session.type} • {session.targetRole}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-200 leading-relaxed">
                      {session.executiveSummary}
                    </p>
                  </div>
                </div>

                {/* Synced to Dashboard & 3-Week Roadmap Card */}
                <div className="lg:col-span-5 p-4 rounded-xl bg-[#09090B] border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> Synced to Dashboard &amp; 3-Week Roadmap ✓
                    </span>
                    <button
                      type="button"
                      onClick={() => setView('lobby')}
                      className="text-[11px] text-zinc-400 hover:text-white flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> New Loop
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(session.roadmapSyncTopics || []).length > 0 ? (
                      session.roadmapSyncTopics.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-semibold"
                        >
                          <AlertTriangle className="w-3 h-3" /> {t}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-zinc-400">
                        Interview score persisted to your Readiness profile.
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/dashboard"
                      className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-lg bg-white/5 border border-white/15 text-xs font-bold text-white hover:bg-white/10"
                    >
                      Back to Dashboard →
                    </Link>
                    <Link
                      to="/roadmap"
                      className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                    >
                      View Updated Roadmap →
                    </Link>
                  </div>
                </div>
              </div>

              {/* 5-Axis Rubric Breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {[
                  { label: 'Technical Accuracy', score: session.technicalScore },
                  { label: 'Problem Solving', score: session.problemSolvingScore ?? session.technicalScore },
                  { label: 'Code Quality', score: session.codeQualityScore ?? session.technicalScore },
                  { label: 'Communication Clarity', score: session.communicationScore },
                  { label: 'Project Depth', score: session.projectDepthScore ?? session.technicalScore }
                ].map((axis) => (
                  <div
                    key={axis.label}
                    className="p-4 rounded-2xl bg-[#111113]/90 border border-white/10 space-y-2"
                  >
                    <div className="text-xs text-zinc-400">{axis.label}</div>
                    <div className="text-xl font-bold text-white">{axis.score}%</div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          axis.score >= 65 ? 'bg-emerald-500' : axis.score >= 40 ? 'bg-amber-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${axis.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Strengths & Gaps */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-5 rounded-2xl bg-[#111113]/90 border border-white/10 space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Evidence-Based Strengths
                  </div>
                  <ul className="space-y-1.5 text-xs text-zinc-300">
                    {(session.strengths || []).map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-5 rounded-2xl bg-[#111113]/90 border border-white/10 space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                    <XCircle className="w-4 h-4" /> Focus Gaps &amp; Recommendations
                  </div>
                  <ul className="space-y-1.5 text-xs text-zinc-300">
                    {(session.weaknesses || []).map((w, i) => (
                      <li key={i}>• {w}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Question-by-Question Audit */}
              <div className="p-6 rounded-2xl bg-[#111113]/90 border border-white/10 space-y-4">
                <h2 className="text-base font-bold text-white">
                  Question-by-Question Committee Audit
                </h2>
                <div className="space-y-3">
                  {(session.questions || []).map((q, idx) => {
                    const isOpen = Boolean(expandedTurns[q.questionId]);
                    return (
                      <div
                        key={q.questionId || idx}
                        className="rounded-xl bg-[#09090B] border border-white/10 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTurns((prev) => ({
                              ...prev,
                              [q.questionId]: !prev[q.questionId]
                            }))
                          }
                          className="w-full p-4 flex items-center justify-between gap-3 text-left"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-xs font-mono text-zinc-400">Q{idx + 1}</span>
                            <span className="text-sm font-semibold text-white truncate">
                              {q.question}
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5 shrink-0">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                (q.score ?? 0) >= 65
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : (q.score ?? 0) >= 40
                                  ? 'bg-amber-500/15 text-amber-300'
                                  : 'bg-rose-500/15 text-rose-300'
                              }`}
                            >
                              {q.score ?? 0}%
                            </span>
                            {isOpen ? (
                              <ChevronUp className="w-4 h-4 text-zinc-400" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-zinc-400" />
                            )}
                          </div>
                        </button>

                        {isOpen && (
                          <div className="px-4 pb-4 pt-2 border-t border-white/5 space-y-3 text-xs">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div className="p-3 rounded-lg bg-[#111113] border border-white/10">
                                <div className="text-zinc-400 font-semibold mb-1">
                                  Your Response:
                                </div>
                                <p className="text-zinc-200 whitespace-pre-wrap">
                                  {q.studentAnswer || 'No response recorded.'}
                                </p>
                              </div>
                              <div className="p-3 rounded-lg bg-[#111113] border border-white/10">
                                <div className="text-amber-300 font-semibold mb-1">
                                  Critique &amp; Missed Concepts:
                                </div>
                                <p className="text-zinc-300">{q.feedback}</p>
                                {q.missedConcepts && q.missedConcepts.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-2">
                                    {q.missedConcepts.map((m) => (
                                      <span
                                        key={m}
                                        className="px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/25 text-rose-300 text-[10px]"
                                      >
                                        {m}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                            {q.codeSubmitted && (
                              <div>
                                <div className="text-zinc-400 font-semibold mb-1">
                                  Submitted Code ({q.language}):
                                </div>
                                <pre className="p-3 rounded-lg bg-[#111113] border border-white/10 font-mono text-[11px] text-emerald-200 overflow-x-auto">
                                  {q.codeSubmitted}
                                </pre>
                              </div>
                            )}
                            {q.idealAnswer && (
                              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/25">
                                <div className="text-emerald-300 font-semibold mb-1">
                                  Model Senior-Level Answer:
                                </div>
                                <p className="text-emerald-100/90">{q.idealAnswer}</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default InterviewPage;

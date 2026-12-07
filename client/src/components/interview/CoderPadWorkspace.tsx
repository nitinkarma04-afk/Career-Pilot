import React, { useRef } from 'react';
import {
  Clock,
  PhoneOff,
  Code2,
  Play,
  Loader2,
  Terminal,
  Volume2,
  VolumeX,
  Send,
  ShieldCheck,
  Sparkles
} from 'lucide-react';

export type SupportedLang = 'java' | 'cpp' | 'python' | 'javascript';

interface TestRunOutput {
  passedCount: number;
  totalCount: number;
  allPassed: boolean;
  results: Array<{
    caseIndex: number;
    passed: boolean;
    actualOutput: string;
    expectedOutput: string;
  }>;
}

interface CoderPadWorkspaceProps {
  problemTitle: string;
  problemDifficulty: string;
  problemTopic: string;
  problemStatement: string;
  examples?: Array<{ input?: string; output?: string; explanation?: string }>;
  constraints?: string[];
  optimalComplexity?: string;
  currentTurnIndex: number;
  maxTurns: number;
  currentQuestion: string;
  secondsLeft: number;
  language: SupportedLang;
  code: string;
  runningTests: boolean;
  testRunOutput: TestRunOutput | null;
  answerText: string;
  responding: boolean;
  evaluating: boolean;
  isFinalQuestion: boolean;
  roomError: string;
  personaName: string;
  ttsMuted: boolean;
  onLanguageChange: (lang: SupportedLang) => void;
  onCodeChange: (next: string) => void;
  onRunSampleTests: () => void;
  onAnswerChange: (next: string) => void;
  onSubmitTurn: () => void;
  onEndAndEvaluate: () => void;
  onReplayAudio: () => void;
  onToggleTts: () => void;
}

const LANG_LABELS: Record<SupportedLang, string> = {
  java: 'Java',
  cpp: 'C++',
  python: 'Python',
  javascript: 'JavaScript'
};

export const CoderPadWorkspace: React.FC<CoderPadWorkspaceProps> = ({
  problemTitle,
  problemDifficulty,
  problemTopic,
  problemStatement,
  examples = [],
  constraints = [],
  optimalComplexity = '',
  currentTurnIndex,
  maxTurns,
  currentQuestion,
  secondsLeft,
  language,
  code,
  runningTests,
  testRunOutput,
  answerText,
  responding,
  evaluating,
  isFinalQuestion,
  roomError,
  personaName,
  ttsMuted,
  onLanguageChange,
  onCodeChange,
  onRunSampleTests,
  onAnswerChange,
  onSubmitTurn,
  onEndAndEvaluate,
  onReplayAudio,
  onToggleTts
}) => {
  const gutterRef = useRef<HTMLDivElement>(null);
  const codeTextareaRef = useRef<HTMLTextAreaElement>(null);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleCodeKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault();
      onRunSampleTests();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = code.substring(0, start) + '    ' + code.substring(end);
      onCodeChange(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Top CoderPad Bar (Zero Video/Webcam Clutter) */}
      <div className="p-4 rounded-2xl bg-[#111113] border border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold">
            <Code2 className="w-3.5 h-3.5" />
            DSA Coding Workspace
          </span>
          <span className="text-sm font-bold text-white">{problemTitle}</span>
          <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-zinc-300 text-xs font-semibold">
            {problemDifficulty}
          </span>
          <span className="text-xs font-mono text-zinc-400">
            Turn {currentTurnIndex} / {maxTurns}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#09090B] border border-white/10 font-mono text-xs font-bold text-emerald-300">
            <Clock className="w-3.5 h-3.5" /> {formatTimer(secondsLeft)}
          </span>
          <button
            type="button"
            onClick={onEndAndEvaluate}
            disabled={evaluating}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold hover:bg-rose-500/30 disabled:opacity-50"
          >
            <PhoneOff className="w-3.5 h-3.5" />
            {evaluating ? 'Evaluating...' : 'End & Evaluate'}
          </button>
        </div>
      </div>

      {roomError && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-300">
          {roomError}
        </div>
      )}

      {/* 42% / 58% Split-Pane Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Pane (~42% = 5 Cols): Problem Spec + AI Complexity Strip */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-[#111113] border border-white/10 space-y-4 max-h-[680px] overflow-y-auto">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              {problemTopic}
            </span>
            {optimalComplexity && (
              <span className="px-2.5 py-0.5 rounded-lg bg-white/5 border border-white/10 font-mono text-[11px] text-zinc-300">
                Target: {optimalComplexity}
              </span>
            )}
          </div>

          <p className="text-sm text-zinc-200 leading-relaxed whitespace-pre-line">
            {problemStatement}
          </p>

          {examples.length > 0 && (
            <div className="space-y-2.5">
              {examples.slice(0, 2).map((ex, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-[#09090B] border border-white/10 font-mono text-xs space-y-1"
                >
                  <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-zinc-400">
                    Example {idx + 1}
                  </div>
                  <div className="text-zinc-300">
                    <span className="text-zinc-500">Input: </span>
                    {ex.input}
                  </div>
                  <div className="text-emerald-300">
                    <span className="text-zinc-500">Output: </span>
                    {ex.output}
                  </div>
                  {ex.explanation && (
                    <div className="font-sans text-[11px] text-zinc-400 pt-1">
                      {ex.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {constraints.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Constraints
              </div>
              <div className="flex flex-wrap gap-1.5">
                {constraints.map((c, idx) => (
                  <code
                    key={idx}
                    className="px-2 py-0.5 rounded bg-white/5 border border-white/10 font-mono text-[11px] text-zinc-300"
                  >
                    {c}
                  </code>
                ))}
              </div>
            </div>
          )}

          {/* Compact AI Interviewer Follow-Up Strip */}
          {currentQuestion && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> {personaName}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onReplayAudio}
                    className="p-1 rounded bg-white/5 text-zinc-300 hover:text-emerald-300"
                    title="Replay audio"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onToggleTts}
                    className="p-1 rounded bg-white/5 text-zinc-300 hover:text-amber-300"
                    title={ttsMuted ? 'Unmute Voice' : 'Mute Voice'}
                  >
                    {ttsMuted ? (
                      <VolumeX className="w-3.5 h-3.5 text-amber-400" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                  </button>
                </div>
              </div>
              <p className="text-xs text-emerald-100/90 leading-relaxed">{currentQuestion}</p>
            </div>
          )}
        </div>

        {/* Right Pane (~58% = 7 Cols): Full-Height Code Editor + Runner + Submit Bar */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="rounded-2xl bg-[#111113] border border-white/10 overflow-hidden flex-1 flex flex-col">
            <div className="px-4 py-2.5 bg-[#0D1017] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(['java', 'cpp', 'python', 'javascript'] as SupportedLang[]).map((l) => (
                  <button
                    type="button"
                    key={l}
                    onClick={() => onLanguageChange(l)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                      language === l
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                    }`}
                  >
                    {LANG_LABELS[l]}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onRunSampleTests}
                disabled={runningTests}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/5 border border-white/15 text-xs font-semibold text-zinc-200 hover:bg-white/10 disabled:opacity-50"
              >
                {runningTests ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5 text-emerald-400" />
                )}
                Run Sample Tests (Ctrl+Enter)
              </button>
            </div>

            <div className="flex h-[360px] bg-[#09090B]">
              <div
                ref={gutterRef}
                className="w-11 py-3 pr-2.5 text-right font-mono text-xs leading-6 text-zinc-600 bg-[#09090B] border-r border-white/5 select-none overflow-hidden"
              >
                {Array.from({ length: Math.max(16, code.split('\n').length) }, (_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              <textarea
                ref={codeTextareaRef}
                value={code}
                onChange={(e) => onCodeChange(e.target.value)}
                onKeyDown={handleCodeKeyDown}
                onScroll={() => {
                  if (gutterRef.current && codeTextareaRef.current) {
                    gutterRef.current.scrollTop = codeTextareaRef.current.scrollTop;
                  }
                }}
                spellCheck={false}
                className="flex-1 h-full resize-none bg-transparent p-3 font-mono text-xs leading-6 text-zinc-100 focus:outline-none"
              />
            </div>

            {testRunOutput && (
              <div className="p-3.5 bg-[#0D1017] border-t border-white/10 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-200">
                    <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                    Sample Test Results
                  </span>
                  <span
                    className={`font-bold ${
                      testRunOutput.allPassed ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {testRunOutput.passedCount}/{testRunOutput.totalCount} Passed
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {testRunOutput.results.map((r) => (
                    <div
                      key={r.caseIndex}
                      className={`p-2 rounded-lg border font-mono text-[11px] ${
                        r.passed
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                      }`}
                    >
                      Case {r.caseIndex}: {r.passed ? 'Passed ✓' : `Got ${r.actualOutput}`}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 1-Line Complexity / Approach Note + Submit Bar */}
          <div className="p-3.5 rounded-2xl bg-[#111113] border border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <input
              type="text"
              value={answerText}
              onChange={(e) => onAnswerChange(e.target.value)}
              placeholder="Briefly explain Time & Space complexity (e.g. O(n) time, O(n) space via HashMap)..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/10 text-xs text-zinc-100 focus:border-emerald-500/50 focus:outline-none"
            />
            <button
              type="button"
              onClick={onSubmitTurn}
              disabled={responding}
              className="shrink-0 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:brightness-110 disabled:opacity-50"
            >
              {responding ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              {isFinalQuestion ? 'Submit & Finish' : 'Submit Solution & Next →'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

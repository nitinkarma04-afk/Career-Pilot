import React, { useState, useEffect } from 'react';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  Sparkles,
  Copy,
  Check,
  FileText,
  Wand2,
  AlertCircle,
  Target,
  Layers,
} from 'lucide-react';

const GLASS_PANEL =
  "relative rounded-2xl bg-[#111113]/90 backdrop-blur-xl border border-white/[0.09] p-6 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.85)] overflow-hidden before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-emerald-400/50 before:to-transparent";

const FOCUS_STYLES = [
  'Quantified Impact & Metrics',
  'Backend & System Architecture',
  'Frontend & UX Performance',
  'AI / ML & Data Pipelines',
];

export const ResumeGeneratorPage: React.FC = () => {
  const { profile } = useAuth();
  const [targetRole, setTargetRole] = useState(
    profile?.targetRole || 'Software Development Engineer'
  );
  const [focusArea, setFocusArea] = useState(FOCUS_STYLES[0]);
  const [context, setContext] = useState('');
  const [bullets, setBullets] = useState<string[]>([
    'Engineered scalable RESTful APIs using Node.js & Express, reducing average p95 response latency by 32% under peak load.',
    'Architected modular React & TypeScript UI components with strict state management, accelerating feature delivery by 25%.',
    'Optimized SQL indexing and query execution plans across core tables, cutting read latency by 40% on high-volume endpoints.',
    'Containerized multi-service workflows with Docker and automated CI checks, reducing deployment defects by 35%.',
  ]);
  const [generating, setGenerating] = useState(false);
  const [autoFilling, setAutoFilling] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (profile?.targetRole) {
      setTargetRole(profile.targetRole);
    }
  }, [profile?.targetRole]);

  const handleAutoFillFromResume = async () => {
    setAutoFilling(true);
    setErrorMsg(null);
    try {
      const res = await api.get('/resume');
      const latest = res.data?.resume;
      if (!latest) {
        setErrorMsg('No analyzed resume found yet. Upload a PDF in Resume Analyzer first.');
        return;
      }

      const skills = latest.parsedData?.skills?.slice(0, 8).join(', ');
      const topStrengths = latest.strengths?.slice(0, 2).join(' ');
      const roleHint = latest.jobMatch?.targetRole;

      if (roleHint) setTargetRole(roleHint);

      const parts = [
        skills ? `Core stack: ${skills}.` : '',
        topStrengths ? `Highlights: ${topStrengths}` : '',
        latest.projectsAnalysis?.techStackVisibility || '',
      ].filter(Boolean);

      setContext(
        parts.join(' ').trim() ||
          `Built full-stack engineering projects targeting ${targetRole}.`
      );
    } catch (err: any) {
      setErrorMsg(
        err.response?.data?.message || 'Could not load your latest resume context.'
      );
    } finally {
      setAutoFilling(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetRole.trim()) {
      setErrorMsg('Please enter a target role before generating bullets.');
      return;
    }

    setGenerating(true);
    setErrorMsg(null);
    try {
      const res = await api.post('/resume/generate-bullets', {
        targetRole: targetRole.trim(),
        focusArea,
        context: context.trim(),
      });

      if (res.data?.success && Array.isArray(res.data.bullets)) {
        setBullets(res.data.bullets);
      }
    } catch (err: any) {
      setErrorMsg(
        err.response?.data?.message || 'Failed to generate bullets. Please try again.'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyAll = () => {
    navigator.clipboard.writeText(bullets.map((b) => `• ${b}`).join('\n'));
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 1800);
  };

  const handleCopySingle = (bullet: string, idx: number) => {
    navigator.clipboard.writeText(bullet);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx((prev) => (prev === idx ? null : prev)), 1800);
  };

  return (
    <div
      className="min-h-screen bg-[#09090B] flex text-zinc-100 font-sans selection:bg-emerald-500 selection:text-zinc-950 overflow-x-clip relative"
      style={{
        backgroundImage:
          'radial-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <Navbar
          title="AI Resume Bullet Studio"
          subtitle="Generate XYZ-formula, ATS-optimized engineering resume bullets tailored to your target role"
        />

        <main className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto w-full space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-['Plus_Jakarta_Sans',sans-serif] text-xl sm:text-2xl font-bold text-zinc-50 tracking-tight">
                AI Resume Bullet Studio
              </h1>
              <p className="text-xs text-zinc-400 mt-1">
                Craft high-impact, XYZ-formula engineering bullets aligned with ATS rubrics.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAutoFillFromResume}
              disabled={autoFilling}
              className="px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 hover:bg-emerald-500/20 text-xs font-semibold text-emerald-300 inline-flex items-center gap-2 transition-all self-start sm:self-auto cursor-pointer disabled:opacity-50"
            >
              <FileText className="w-4 h-4" />
              <span>
                {autoFilling ? 'Loading Resume...' : 'Auto-fill from My Latest Resume'}
              </span>
            </button>
          </div>

          {errorMsg && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Input Studio Form */}
          <form onSubmit={handleGenerate} className={`${GLASS_PANEL} space-y-5`}>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-emerald-400/20 to-zinc-950 border border-emerald-400/30 text-emerald-300 flex items-center justify-center flex-shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-zinc-50">
                  Configure Bullet Generation
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Specify your target role, impact focus, and project or internship context.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-zinc-400 mb-1.5 flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-emerald-400" />
                  Target Role
                </label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g. Software Development Engineer"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950/85 border border-white/10 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-400 mb-1.5 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-emerald-400" />
                  Focus Style
                </label>
                <select
                  value={focusArea}
                  onChange={(e) => setFocusArea(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950/85 border border-white/10 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                >
                  {FOCUS_STYLES.map((style) => (
                    <option key={style} value={style}>
                      {style}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Project / Internship Context (Optional)
              </label>
              <textarea
                rows={3}
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="e.g. Built a real-time placement tracker with React, Node.js, MongoDB, and Redis caching for 1,200+ students..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950/85 border border-white/10 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 transition-all"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={generating}
                className="gradient-button px-6 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {generating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
                    <span>Generating 5 XYZ Bullets...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4" />
                    <span>Generate AI Impact Bullets</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Generated Bullets Output */}
          <div className={`${GLASS_PANEL} space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
              <div>
                <h3 className="text-sm font-bold text-zinc-50">
                  Generated XYZ Impact Bullets ({bullets.length})
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Tailored for <span className="text-emerald-300 font-semibold">{targetRole}</span> •{' '}
                  {focusArea}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopyAll}
                className="px-3.5 py-2 rounded-xl bg-zinc-900 border border-white/15 hover:border-emerald-500/40 text-xs font-semibold text-zinc-100 inline-flex items-center gap-1.5 transition-all cursor-pointer"
              >
                {copiedAll ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Copied ✓</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copy All</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-3">
              {bullets.map((bullet, idx) => {
                const isCopied = copiedIdx === idx;
                return (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-zinc-950/85 border border-white/[0.08] hover:border-emerald-500/35 transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 text-xs text-zinc-200 leading-relaxed">
                      <span className="text-emerald-400 font-bold mt-0.5">•</span>
                      <span>{bullet}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopySingle(bullet, idx)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 text-[11px] font-semibold text-emerald-300 inline-flex items-center gap-1.5 flex-shrink-0 transition-all cursor-pointer self-start"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied ✓</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

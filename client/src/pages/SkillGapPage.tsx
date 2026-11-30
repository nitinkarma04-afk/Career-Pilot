import React, { useState, useEffect } from 'react';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { NextStepBanner, StagePill } from '../components/common/NextStepBanner';
import { useAuth } from '../context/AuthContext';
import {
  Target,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Briefcase,
  Copy,
  Check,
  Plus,
  FileCheck2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import api from '../services/api';
import { SkillGap, JobDescription } from '../types';

type GapFilter = 'All' | 'High' | 'Medium' | 'Strong';

const GLASS_PANEL =
  "relative rounded-2xl bg-[#111113]/90 backdrop-blur-xl border border-white/[0.09] p-6 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.85)] overflow-hidden transition-all duration-200 hover:border-emerald-500/30 before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-emerald-400/50 before:to-transparent";

export const SkillGapPage: React.FC = () => {
  const { profile, refreshProfile } = useAuth();
  const [skillGap, setSkillGap] = useState<SkillGap | null>(null);
  const [job, setJob] = useState<JobDescription | null>(null);
  const [syncedFromResume, setSyncedFromResume] = useState(false);
  const [backendSkillScore, setBackendSkillScore] = useState<number | null>(null);

  const [jobDescriptionText, setJobDescriptionText] = useState('');
  const [showJdInput, setShowJdInput] = useState(false);
  const [company, setCompany] = useState('');
  const [jobTitle, setJobTitle] = useState(
    profile?.targetRole || 'Software Development Engineer'
  );
  const [roleInitialized, setRoleInitialized] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [addingSkill, setAddingSkill] = useState<string | null>(null);
  const [copiedSkill, setCopiedSkill] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeFilter, setActiveFilter] = useState<GapFilter>('All');

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (!roleInitialized && profile?.targetRole) {
      setJobTitle(profile.targetRole);
      setRoleInitialized(true);
    }
  }, [profile?.targetRole, roleInitialized]);

  const fetchData = async () => {
    try {
      const [resGap, resJob] = await Promise.all([
        api
          .get('/skills')
          .catch(() => ({
            data: { skillGap: null, skillScore: null, syncedFromResume: false },
          })),
        api.get('/jobs').catch(() => ({ data: { job: null } })),
      ]);

      if (resGap.data.skillGap) {
        setSkillGap(resGap.data.skillGap);
      }
      if (typeof resGap.data.skillScore === 'number') {
        setBackendSkillScore(resGap.data.skillScore);
      }
      if (typeof resGap.data.syncedFromResume === 'boolean') {
        setSyncedFromResume(resGap.data.syncedFromResume);
      }

      if (resJob.data.job) {
        setJob(resJob.data.job);
        if (resJob.data.job.description) {
          setJobDescriptionText(resJob.data.job.description);
        }
        if (resJob.data.job.company) {
          setCompany(resJob.data.job.company);
        }
        if (!profile?.targetRole && resJob.data.job.jobTitle) {
          setJobTitle(resJob.data.job.jobTitle);
        }
      }
    } catch (err) {
      console.error('Failed to load skill gap data:', err);
    }
  };

  const handleRunAnalysis = async () => {
    setAnalyzing(true);
    setErrorMsg('');
    const resolvedRole = jobTitle.trim() || profile?.targetRole || 'Software Development Engineer';
    const trimmedJd = jobDescriptionText.trim();
    const trimmedCompany = company.trim();

    try {
      if (trimmedJd) {
        const jobRes = await api.post('/jobs', {
          company: trimmedCompany || 'Target Company',
          jobTitle: resolvedRole,
          description: trimmedJd,
        });
        if (jobRes.data?.job) {
          setJob(jobRes.data.job);
        }
      }

      const res = await api.post('/skills/analyze', {
        targetRole: resolvedRole,
        jobDescription: trimmedJd,
        company: trimmedCompany,
      });

      const updatedGap = res.data?.skillGap;
      if (typeof res.data?.skillScore === 'number') {
        setBackendSkillScore(res.data.skillScore);
      }
      if (typeof res.data?.syncedFromResume === 'boolean') {
        setSyncedFromResume(res.data.syncedFromResume);
      }

      if (
        updatedGap &&
        Array.isArray(updatedGap.gapItems) &&
        Array.isArray(updatedGap.highPriorityGaps)
      ) {
        setSkillGap({ ...updatedGap });
      } else {
        await fetchData();
      }
    } catch (err: any) {
      console.error('Skill gap analysis failed:', err);
      setErrorMsg(
        err.response?.data?.message || 'Skill gap analysis failed. Please try again.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCopySkill = (skill: string) => {
    navigator.clipboard.writeText(skill);
    setCopiedSkill(skill);
    setTimeout(() => setCopiedSkill((prev) => (prev === skill ? null : prev)), 1600);
  };

  const handleMarkSkillLearned = async (skillName: string) => {
    setAddingSkill(skillName);
    setErrorMsg('');
    try {
      const existingSkills = Array.isArray(profile?.skills) ? profile.skills : [];
      const alreadyExists = existingSkills.some(
        (s) => s.name.trim().toLowerCase() === skillName.trim().toLowerCase()
      );
      const updatedSkills = alreadyExists
        ? existingSkills.map((s) =>
            s.name.trim().toLowerCase() === skillName.trim().toLowerCase()
              ? { ...s, proficiencyLevel: Math.max(s.proficiencyLevel || 0, 75), proficiency: 'Intermediate' as const }
              : s
          )
        : [
            ...existingSkills,
            {
              name: skillName,
              proficiencyLevel: 75,
              proficiency: 'Intermediate' as const,
            },
          ];

      await api.put('/profile', { skills: updatedSkills });
      await refreshProfile();

      // Re-run analysis immediately so readiness gauge & lists update
      const res = await api.post('/skills/analyze', {
        targetRole: jobTitle.trim() || profile?.targetRole || 'Software Development Engineer',
        jobDescription: jobDescriptionText.trim(),
        company: company.trim(),
      });
      if (res.data?.skillGap) setSkillGap({ ...res.data.skillGap });
      if (typeof res.data?.skillScore === 'number') setBackendSkillScore(res.data.skillScore);
      if (typeof res.data?.syncedFromResume === 'boolean') {
        setSyncedFromResume(res.data.syncedFromResume);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Could not save skill to your profile.');
    } finally {
      setAddingSkill(null);
    }
  };

  // Readiness calculation for circular SVG gauge
  const totalItems = skillGap?.gapItems?.length || 0;
  const strongCount = skillGap?.strongSkills?.length || 0;
  const mediumCount = skillGap?.mediumPriorityGaps?.length || 0;
  const highCount = skillGap?.highPriorityGaps?.length || 0;

  const computedReadiness =
    totalItems > 0
      ? Math.round(((strongCount + mediumCount * 0.5) / totalItems) * 100)
      : backendSkillScore || 0;
  const readinessPct = Math.min(100, Math.max(0, computedReadiness));

  const getReadinessBadge = (pct: number) => {
    if (pct >= 75) {
      return {
        label: 'Role Ready',
        cls: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
        stroke: '#10B981',
      };
    }
    if (pct >= 45) {
      return {
        label: 'Good Progress',
        cls: 'bg-teal-500/15 border-teal-500/35 text-teal-300',
        stroke: '#2DD4BF',
      };
    }
    return {
      label: 'Early Stage',
      cls: 'bg-amber-500/15 border-amber-500/35 text-amber-300',
      stroke: '#F59E0B',
    };
  };

  const readinessBadge = getReadinessBadge(readinessPct);
  const gaugeRadius = 48;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeDashOffset =
    gaugeCircumference - (readinessPct / 100) * gaugeCircumference;

  const filteredGapItems = (skillGap?.gapItems || []).filter((item) => {
    if (activeFilter === 'All') return true;
    return item.priority === activeFilter;
  });

  const inputClass =
    'w-full px-4 py-2.5 rounded-xl bg-zinc-950/85 border border-white/10 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all';

  return (
    <div
      className="landing-page min-h-screen bg-[#09090B] flex text-zinc-100 overflow-x-clip relative"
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
          title="Skill Gap Analysis"
          subtitle="See what skills you already have and what to learn next for your target role"
        />

        <main className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <StagePill step={2} label="Skill Gap Analysis" />
              <div>
                <h1 className="font-['Plus_Jakarta_Sans',sans-serif] text-2xl sm:text-3xl font-extrabold text-zinc-50 tracking-tight">
                  Skill Gap Analysis
                </h1>
                <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                  Compare your resume and profile skills against real role requirements.
                </p>
              </div>
            </div>

            {syncedFromResume && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-semibold text-emerald-300 self-start sm:self-auto">
                <FileCheck2 className="w-3.5 h-3.5" />
                Synced with your latest resume ✓
              </span>
            )}
          </div>

          {/* 1. Top Hero Card — Role Readiness Ring + Summary */}
          {skillGap && (
            <div className={`${GLASS_PANEL} grid grid-cols-1 lg:grid-cols-12 gap-6 items-center`}>
              <div className="lg:col-span-5 flex items-center gap-5">
                <div className="relative w-28 h-28 flex-shrink-0 flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-2 rounded-full bg-emerald-500/10 blur-2xl"
                  />
                  <svg className="relative w-28 h-28 -rotate-90" viewBox="0 0 116 116">
                    <circle
                      cx="58"
                      cy="58"
                      r={gaugeRadius}
                      fill="none"
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="8.5"
                    />
                    <circle
                      cx="58"
                      cy="58"
                      r={gaugeRadius}
                      fill="none"
                      stroke={readinessBadge.stroke}
                      strokeWidth="8.5"
                      strokeLinecap="round"
                      strokeDasharray={gaugeCircumference}
                      strokeDashoffset={gaugeDashOffset}
                      className="transition-all duration-1000 ease-out drop-shadow-[0_0_10px_rgba(16,185,129,0.5)]"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-['Plus_Jakarta_Sans',sans-serif] text-2xl font-extrabold tabular-nums text-zinc-50">
                      {readinessPct}%
                    </span>
                    <span className="text-[10px] text-zinc-400 font-medium">Match</span>
                  </div>
                </div>

                <div className="space-y-1.5 min-w-0">
                  <span
                    className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${readinessBadge.cls}`}
                  >
                    {readinessBadge.label}
                  </span>
                  <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-lg font-bold text-zinc-50 tracking-tight truncate">
                    {skillGap.targetRole || jobTitle}
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Based on your profile skills{syncedFromResume ? ' & latest resume' : ''}.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-zinc-950/75 border border-emerald-500/25 space-y-1">
                  <span className="text-[11px] font-medium text-zinc-400 block">
                    Skills You Have
                  </span>
                  <span className="text-2xl font-extrabold tabular-nums text-emerald-400 block">
                    {strongCount}
                  </span>
                  <span className="text-[10px] text-emerald-300/80 block">Strong fit</span>
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-950/75 border border-amber-500/25 space-y-1">
                  <span className="text-[11px] font-medium text-zinc-400 block">
                    Needs Practice
                  </span>
                  <span className="text-2xl font-extrabold tabular-nums text-amber-300 block">
                    {mediumCount}
                  </span>
                  <span className="text-[10px] text-amber-300/80 block">Brush up</span>
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-950/75 border border-rose-500/25 space-y-1">
                  <span className="text-[11px] font-medium text-zinc-400 block">
                    Missing Core Skills
                  </span>
                  <span className="text-2xl font-extrabold tabular-nums text-rose-400 block">
                    {highCount}
                  </span>
                  <span className="text-[10px] text-rose-300/80 block">Learn next</span>
                </div>
              </div>
            </div>
          )}

          {/* 2. Clean Role & Optional JD Benchmark Card */}
          <div className={`${GLASS_PANEL} space-y-4`}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
              <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-zinc-300 mb-1.5 flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-emerald-400" />
                    Target Role
                  </label>
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Backend Developer, Full Stack Developer"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-zinc-300 mb-1.5 flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-emerald-400" />
                    Target Company
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Target Company (Optional)"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="lg:col-span-3 flex justify-end">
                <button
                  type="button"
                  onClick={handleRunAnalysis}
                  disabled={analyzing}
                  className="w-full px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 font-bold text-xs inline-flex items-center justify-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_24px_-6px_rgba(16,185,129,0.55)] hover:brightness-110 transition-all cursor-pointer disabled:opacity-60"
                >
                  {analyzing ? (
                    <>
                      <div className="w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
                      <span>Analyzing...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" /> Analyze Skill Gap
                    </>
                  )}
                </button>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowJdInput((prev) => !prev)}
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {showJdInput ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
                <span>
                  {showJdInput
                    ? 'Hide Job Description box'
                    : '+ Paste a Job Description to match'}
                </span>
              </button>

              {showJdInput && (
                <div className="mt-3">
                  <textarea
                    rows={4}
                    value={jobDescriptionText}
                    onChange={(e) => setJobDescriptionText(e.target.value)}
                    placeholder="Paste a real job description here to automatically extract required & preferred skills..."
                    className={inputClass}
                  />
                </div>
              )}
            </div>

            {job?.jobTitle && jobDescriptionText.trim() && (
              <p className="text-[11px] text-zinc-400">
                Matching against saved JD for{' '}
                <span className="text-emerald-300 font-semibold">{job.jobTitle}</span>
                {job.company ? ` at ${job.company}` : ''}.
              </p>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          {/* 3. 2-Column Priority Breakdown + Skill Matrix */}
          {skillGap ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left Card (6 Cols): Worth learning next */}
                <div className={`${GLASS_PANEL} lg:col-span-6 space-y-5`}>
                  <div>
                    <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-zinc-50 tracking-tight">
                      Worth learning next
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Click any skill to copy it, or mark it as learned to add it to your profile.
                    </p>
                  </div>

                  {/* Must-Have for This Role */}
                  <div className="space-y-2.5">
                    <span className="text-xs font-semibold text-rose-300 block">
                      Must-Have for This Role ({highCount})
                    </span>
                    {skillGap.highPriorityGaps.length === 0 ? (
                      <p className="text-xs text-emerald-300">
                        You cover all core requirements for this role!
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {skillGap.highPriorityGaps.map((gap) => {
                          const isCopied = copiedSkill === gap;
                          const isAdding = addingSkill === gap;
                          return (
                            <div
                              key={gap}
                              className="p-2.5 rounded-xl bg-zinc-950/75 border border-rose-500/20 flex items-center justify-between gap-2"
                            >
                              <button
                                type="button"
                                onClick={() => handleCopySkill(gap)}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300 hover:text-rose-200 cursor-pointer"
                                title="Click to copy skill name"
                              >
                                <span>{gap}</span>
                                {isCopied ? (
                                  <span className="text-[10px] text-emerald-300 inline-flex items-center gap-0.5">
                                    <Check className="w-3 h-3" /> Copied ✓
                                  </span>
                                ) : (
                                  <Copy className="w-3 h-3 opacity-60" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleMarkSkillLearned(gap)}
                                disabled={isAdding}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 text-[11px] font-semibold text-emerald-300 inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <Plus className="w-3 h-3" />
                                {isAdding ? 'Saving...' : 'Mark as Learned'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Level Up / Practice More */}
                  <div className="space-y-2.5 pt-2 border-t border-white/[0.08]">
                    <span className="text-xs font-semibold text-amber-300 block">
                      Level Up / Practice More ({mediumCount})
                    </span>
                    {skillGap.mediumPriorityGaps.length === 0 ? (
                      <p className="text-xs text-zinc-500">No skills waiting for practice.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {skillGap.mediumPriorityGaps.map((gap) => {
                          const isCopied = copiedSkill === gap;
                          return (
                            <button
                              key={gap}
                              type="button"
                              onClick={() => handleCopySkill(gap)}
                              className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 hover:border-amber-400/60 text-amber-300 text-xs font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer"
                              title="Click to copy"
                            >
                              <span>{gap}</span>
                              {isCopied && (
                                <span className="text-[10px] text-emerald-300">Copied ✓</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Card (6 Cols): Skills you already have */}
                <div className={`${GLASS_PANEL} lg:col-span-6 space-y-4`}>
                  <div>
                    <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-zinc-50 tracking-tight">
                      Skills you already have
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Verified from your profile and uploaded resume.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {skillGap.strongSkills.length === 0 ? (
                      <p className="text-xs text-zinc-500">
                        Upload your resume or add skills in your profile to see strong matches here.
                      </p>
                    ) : (
                      skillGap.strongSkills.map((sk) => (
                        <span
                          key={sk}
                          className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          {sk}
                        </span>
                      ))
                    )}
                  </div>

                  {/* Proficiency Breakdown with Filter Pills */}
                  <div className="pt-3 border-t border-white/[0.08] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-300">
                        Detailed Skill Levels
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        {(
                          [
                            { id: 'All', label: 'All' },
                            { id: 'High', label: 'Missing' },
                            { id: 'Medium', label: 'Needs Practice' },
                            { id: 'Strong', label: 'Strong' },
                          ] as const
                        ).map((pill) => {
                          const isActive = activeFilter === pill.id;
                          return (
                            <button
                              key={pill.id}
                              type="button"
                              onClick={() => setActiveFilter(pill.id)}
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-all cursor-pointer ${
                                isActive
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                  : 'bg-zinc-950/60 border-white/10 text-zinc-400 hover:text-zinc-200'
                              }`}
                            >
                              {pill.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                      {filteredGapItems.length === 0 ? (
                        <p className="text-xs text-zinc-500 py-4 text-center">
                          No skills match this filter.
                        </p>
                      ) : (
                        filteredGapItems.map((item, idx) => {
                          const prof = Math.min(
                            100,
                            Math.max(0, item.currentProficiency || 0)
                          );
                          const isStrong = item.priority === 'Strong' || prof >= 70;
                          const isMedium =
                            !isStrong && (item.priority === 'Medium' || prof >= 40);
                          const barClass = isStrong
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                            : isMedium
                              ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                              : 'bg-gradient-to-r from-rose-500 to-red-400';

                          return (
                            <div
                              key={`${item.skill}-${idx}`}
                              className="p-3 rounded-xl bg-zinc-950/70 border border-white/[0.07] space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-semibold text-zinc-100 truncate">
                                  {item.skill}
                                </span>
                                <span className="tabular-nums text-[11px] text-zinc-400">
                                  {prof}% / {item.requiredProficiency || 80}%
                                </span>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-zinc-800/90 overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-700 ${barClass}`}
                                  style={{ width: `${Math.max(4, prof)}%` }}
                                />
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className={`${GLASS_PANEL} p-12 text-center space-y-3`}>
              <Target className="w-10 h-10 text-emerald-400/70 mx-auto" />
              <h3 className="text-base font-bold text-zinc-200">
                Ready to Check Your Skill Fit
              </h3>
              <p className="text-xs text-zinc-400 max-w-md mx-auto">
                Click <strong>Analyze Skill Gap</strong> above to compare your profile and resume skills against {jobTitle}.
              </p>
            </div>
          )}

          {/* 4. Direct Bridge to Roadmap */}
          <NextStepBanner
            description="Ready to close your missing skills with a week-by-week study plan?"
            primaryLabel="Next: Generate Personalized Roadmap"
            primaryTo="/roadmap"
          />
        </main>
      </div>
    </div>
  );
};

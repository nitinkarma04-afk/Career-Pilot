import React, { useState, useEffect } from 'react';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { NextStepBanner, StagePill } from '../components/common/NextStepBanner';
import { Target, AlertTriangle, CheckCircle2, Sparkles, Layers } from 'lucide-react';
import api from '../services/api';
import { SkillGap, JobDescription } from '../types';

type GapFilter = 'All' | 'High' | 'Medium' | 'Strong';

export const SkillGapPage: React.FC = () => {
  const [skillGap, setSkillGap] = useState<SkillGap | null>(null);
  const [job, setJob] = useState<JobDescription | null>(null);
  const [jobDescriptionText, setJobDescriptionText] = useState('');
  const [company, setCompany] = useState('InnovateTech');
  const [jobTitle, setJobTitle] = useState('Software Development Engineer');
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeFilter, setActiveFilter] = useState<GapFilter>('All');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [resGap, resJob] = await Promise.all([
        api.get('/skills').catch(() => ({ data: { skillGap: null } })),
        api.get('/jobs').catch(() => ({ data: { job: null } }))
      ]);

      if (resGap.data.skillGap) setSkillGap(resGap.data.skillGap);
      if (resJob.data.job) {
        setJob(resJob.data.job);
        setJobDescriptionText(resJob.data.job.description || '');
        setCompany(resJob.data.job.company || '');
        setJobTitle(resJob.data.job.jobTitle || '');
      }
    } catch (err) {
      console.error('Failed to load skill gap data:', err);
    }
  };

  const handleRunAnalysis = async () => {
    setAnalyzing(true);
    setErrorMsg('');
    try {
      // Save job description only when description text is provided
      if (jobDescriptionText.trim()) {
        const jobRes = await api.post('/jobs', {
          company,
          jobTitle,
          description: jobDescriptionText.trim(),
          requiredSkills: ['React', 'JavaScript', 'SQL', 'DSA'],
          preferredSkills: ['Docker', 'TypeScript', 'System Design']
        });
        if (jobRes.data?.job) {
          setJob(jobRes.data.job);
        }
      }

      // Run skill gap engine
      const res = await api.post('/skills/analyze');
      const updatedGap = res.data?.skillGap;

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
      setErrorMsg(err.response?.data?.message || 'Skill gap analysis failed. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const filteredGapItems = (skillGap?.gapItems || []).filter((item) => {
    if (activeFilter === 'All') return true;
    return item.priority === activeFilter;
  });

  const inputClass =
    'w-full px-4 py-2.5 rounded-xl bg-zinc-950/80 border border-white/10 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all';

  return (
    <div
      className="landing-page min-h-screen bg-[#09090B] flex text-zinc-100 relative"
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
          title="Skill-Gap Engine"
          subtitle="Analyze technical proficiency against target job requirements"
        />

        <main className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full space-y-6">
          <StagePill step={2} label="Skill Gap Analysis" />
          {/* A. Target Job Description Input Card */}
          <div className="relative p-6 rounded-2xl bg-[#111113]/85 backdrop-blur-md border border-white/10 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.75)] space-y-5 overflow-hidden">
            {/* Top 1px Emerald Specular Highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-10 right-10 h-[1px] bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent"
            />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] flex-shrink-0">
                  <Target className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold tracking-tight text-zinc-50">
                    Target Job Description Input
                  </h3>
                  <p className="text-xs text-zinc-400">
                    {job?.jobTitle
                      ? `Active target: ${job.jobTitle}`
                      : 'Benchmark your profile against live role requirements'}
                  </p>
                </div>
              </div>

              <button
                onClick={handleRunAnalysis}
                disabled={analyzing}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 font-semibold text-xs inline-flex items-center justify-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_24px_-6px_rgba(16,185,129,0.55)] hover:brightness-110 transition-all cursor-pointer disabled:opacity-60"
              >
                {analyzing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Run Skill-Gap Engine
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Company Name
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Job Title
                </label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Paste Job Description
              </label>
              <textarea
                rows={4}
                value={jobDescriptionText}
                onChange={(e) => setJobDescriptionText(e.target.value)}
                placeholder="Paste the target job description requirements here..."
                className={inputClass}
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          {/* Analysis Results */}
          {skillGap && (
            <div className="space-y-6">
              {/* B. 3 Priority Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* High Priority Missing Skills */}
                <div className="relative p-6 rounded-2xl bg-[#111113]/85 backdrop-blur-md border border-white/10 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.75)] space-y-3 overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-8 right-8 h-[1px] bg-gradient-to-r from-transparent via-rose-500/50 to-transparent"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-rose-400 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" /> High Priority Missing
                    </h4>
                    <span className="px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/25 text-[10px] font-semibold text-rose-300">
                      {skillGap.highPriorityGaps.length} Missing
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    Immediate learning required for target role
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {skillGap.highPriorityGaps.length === 0 ? (
                      <span className="text-xs text-zinc-500">None — great coverage!</span>
                    ) : (
                      skillGap.highPriorityGaps.map((gap, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs font-medium hover:-translate-y-0.5 transition-transform"
                        >
                          {gap}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                {/* Medium Priority Gaps */}
                <div className="relative p-6 rounded-2xl bg-[#111113]/85 backdrop-blur-md border border-white/10 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.75)] space-y-3 overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-8 right-8 h-[1px] bg-gradient-to-r from-transparent via-amber-400/50 to-transparent"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-amber-400 flex items-center gap-2">
                      <Layers className="w-4 h-4" /> Medium Priority Gaps
                    </h4>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-[10px] font-semibold text-amber-300">
                      {skillGap.mediumPriorityGaps.length}{' '}
                      {skillGap.mediumPriorityGaps.length === 1 ? 'Gap' : 'Gaps'}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    Needs refinement and practice
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {skillGap.mediumPriorityGaps.length === 0 ? (
                      <span className="text-xs text-zinc-500">No medium gaps</span>
                    ) : (
                      skillGap.mediumPriorityGaps.map((gap, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs font-medium hover:-translate-y-0.5 transition-transform"
                        >
                          {gap}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                {/* Strong Matching Skills */}
                <div className="relative p-6 rounded-2xl bg-[#111113]/85 backdrop-blur-md border border-white/10 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.75)] space-y-3 overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-8 right-8 h-[1px] bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" /> Strong Matching
                    </h4>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[10px] font-semibold text-emerald-300">
                      {skillGap.strongSkills.length} Strong
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    Proficiency meets target expectations
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {skillGap.strongSkills.length === 0 ? (
                      <span className="text-xs text-zinc-500">Add skills to match</span>
                    ) : (
                      skillGap.strongSkills.map((sk, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs font-medium hover:-translate-y-0.5 transition-transform"
                        >
                          {sk}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* C. Modern Skill Gap Breakdown Matrix */}
              <div className="relative p-6 rounded-2xl bg-[#111113]/85 backdrop-blur-md border border-white/10 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.75)] space-y-5 overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-10 right-10 h-[1px] bg-gradient-to-r from-transparent via-emerald-400/40 to-transparent"
                />

                {/* Header + Filter Pills */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="font-display text-base font-bold text-zinc-50">
                      Skill Gap Breakdown
                    </h4>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Current proficiency vs. required role benchmark
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'All', label: 'All' },
                        { id: 'High', label: 'High Priority' },
                        { id: 'Medium', label: 'Medium' },
                        { id: 'Strong', label: 'Strong' },
                      ] as const
                    ).map((pill) => {
                      const isActive = activeFilter === pill.id;
                      return (
                        <button
                          key={pill.id}
                          type="button"
                          onClick={() => setActiveFilter(pill.id)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
                            isActive
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : 'bg-zinc-950/60 border-white/10 text-zinc-400 hover:text-zinc-200 hover:border-white/20'
                          }`}
                        >
                          {pill.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2-Column Responsive Skill Grid */}
                {filteredGapItems.length === 0 ? (
                  <div className="py-8 text-center text-xs text-zinc-500">
                    No skills match the selected filter.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {filteredGapItems.map((item, idx) => {
                      const prof = Math.min(100, Math.max(0, item.currentProficiency || 0));
                      const req = Math.min(100, Math.max(10, item.requiredProficiency || 80));
                      const isStrong = item.priority === 'Strong' || prof >= 70;
                      const isMedium = !isStrong && (item.priority === 'Medium' || prof >= 40);

                      const barClass = isStrong
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                        : isMedium
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-400 shadow-[0_0_12px_rgba(245,158,11,0.35)]'
                          : 'bg-gradient-to-r from-rose-500 to-red-400';

                      const badgeClass = isStrong
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : isMedium
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-300';

                      return (
                        <div
                          key={`${item.skill}-${idx}`}
                          className="bg-zinc-950/60 border border-white/[0.07] hover:border-white/15 rounded-xl p-4 transition-all space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-semibold text-sm text-zinc-100 truncate">
                                {item.skill}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold flex-shrink-0 ${badgeClass}`}
                              >
                                {item.priority}
                              </span>
                            </div>

                            <span className="text-xs text-zinc-400 flex-shrink-0">
                              {prof === 0 ? (
                                <span className="text-rose-400/90 font-medium">
                                  0% — Needs Focus
                                </span>
                              ) : (
                                <>
                                  <strong className="text-zinc-100">{prof}%</strong>{' '}
                                  <span className="text-zinc-500">/ Target {req}%</span>
                                </>
                              )}
                            </span>
                          </div>

                          {/* Semantic Glowing Progress Bar + Required Threshold Marker */}
                          <div className="relative pt-1 pb-3">
                            <div className="w-full h-2 rounded-full bg-zinc-800/90 overflow-hidden">
                              {prof > 0 && (
                                <div
                                  style={{ width: `${prof}%` }}
                                  className={`h-full rounded-full transition-all duration-700 ${barClass}`}
                                />
                              )}
                            </div>

                            {/* Required Threshold Tick Marker */}
                            <div
                              title={`Target proficiency: ${req}%`}
                              style={{ left: `${req}%` }}
                              className="absolute top-0 -translate-x-1/2 flex flex-col items-center pointer-events-none"
                            >
                              <div className="w-0.5 h-4 bg-zinc-300/70 rounded-full" />
                              <span className="text-[9px] text-zinc-500 font-mono mt-0.5">
                                {req}%
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          <NextStepBanner
            description="Found your missing skills? Follow a structured 3-week plan to close them."
            primaryLabel="Next: Open 3-Week Roadmap"
            primaryTo="/roadmap"
          />
        </main>
      </div>
    </div>
  );
};

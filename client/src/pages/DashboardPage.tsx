import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  GraduationCap,
  Flame,
  UploadCloud,
  Briefcase,
  Video,
  TrendingUp,
  FileText,
  Target,
} from 'lucide-react';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { RadarChart } from '../components/RadarChart';
import { ReadinessGrowthChart } from '../components/dashboard/ReadinessGrowthChart';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  Resume,
  SkillGap,
  Roadmap,
  DSAAssessment,
  InterviewSession,
} from '../types';

const GLASS_CARD =
  "relative rounded-2xl bg-gradient-to-b from-[#141518]/95 via-[#111113]/95 to-[#0B0C0E] backdrop-blur-xl border border-white/[0.09] p-5 sm:p-6 shadow-[0_18px_45px_-16px_rgba(0,0,0,0.88)] overflow-hidden transition-all duration-300 ease-out hover:-translate-y-1 hover:border-emerald-500/35 hover:shadow-[0_18px_40px_-14px_rgba(16,185,129,0.22)] before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-emerald-400/55 before:to-transparent";

const KPI_CARD =
  "relative rounded-2xl bg-gradient-to-b from-[#15161A]/95 to-[#0B0C0E] backdrop-blur-xl border border-white/[0.09] p-4 sm:p-5 shadow-[0_14px_34px_-16px_rgba(0,0,0,0.88)] overflow-hidden transition-all duration-300 ease-out hover:-translate-y-1 hover:border-emerald-500/35 hover:shadow-[0_18px_40px_-14px_rgba(16,185,129,0.22)] before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-emerald-400/55 before:to-transparent";

const SQUIRCLE_BADGE =
  'w-8 h-8 rounded-lg bg-gradient-to-b from-emerald-400/20 to-zinc-950 border border-emerald-400/30 text-emerald-300 flex items-center justify-center flex-shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]';

export const DashboardPage: React.FC = () => {
  const { user, profile } = useAuth();
  const [resume, setResume] = useState<Resume | null>(null);
  const [skillGap, setSkillGap] = useState<SkillGap | null>(null);
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [dsaAssessment, setDsaAssessment] = useState<DSAAssessment | null>(null);
  const [interview, setInterview] = useState<InterviewSession | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [resResume, resSkills, resRoadmap, resDsa, resInterview] =
          await Promise.all([
            api.get('/resume').catch(() => ({ data: { resume: null } })),
            api.get('/skills').catch(() => ({ data: { skillGap: null } })),
            api.get('/roadmap').catch(() => ({ data: { roadmap: null } })),
            api
              .get('/dsa/assessment/history')
              .catch(() => ({ data: { history: [] } })),
            api
              .get('/interview/sessions')
              .catch(() => ({ data: { sessions: [] } })),
          ]);

        setResume(resResume.data.resume || null);
        setSkillGap(resSkills.data.skillGap || null);
        setRoadmap(resRoadmap.data.roadmap || null);

        if (resDsa.data.history && resDsa.data.history.length > 0) {
          setDsaAssessment(resDsa.data.history[0]);
        }
        if (resInterview.data.sessions && resInterview.data.sessions.length > 0) {
          setInterview(resInterview.data.sessions[0]);
        }
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Compute honest, strictly user-specific metrics
  const resumeScore = resume?.atsScore ? Math.round(resume.atsScore) : 0;

  let skillMatchScore = 0;
  if (
    skillGap &&
    skillGap.matchingSkills.length + skillGap.missingSkills.length > 0
  ) {
    skillMatchScore = Math.round(
      (skillGap.matchingSkills.length /
        (skillGap.matchingSkills.length + skillGap.missingSkills.length)) *
        100
    );
  } else if (profile?.skills && profile.skills.length > 0) {
    skillMatchScore = Math.min(85, profile.skills.length * 15);
  }

  const dsaScore = dsaAssessment?.score ? Math.round(dsaAssessment.score) : 0;
  const interviewScore = interview?.overallScore
    ? Math.round(interview.overallScore)
    : 0;

  let roadmapScore = 0;
  let totalTasksCount = 0;
  let completedTasksCount = 0;
  if (roadmap?.weeks && roadmap.weeks.length > 0) {
    roadmap.weeks.forEach((w) => {
      w.tasks.forEach((t) => {
        totalTasksCount += 1;
        if (t.status === 'completed') completedTasksCount += 1;
      });
    });
    roadmapScore =
      totalTasksCount > 0
        ? Math.round((completedTasksCount / totalTasksCount) * 100)
        : 0;
  }

  // Exact 5-factor weighted formula
  const totalReadinessScore = Math.round(
    resumeScore * 0.2 +
      skillMatchScore * 0.3 +
      dsaScore * 0.2 +
      interviewScore * 0.2 +
      roadmapScore * 0.1
  );

  const getReadinessStatus = (score: number) => {
    if (score === 0) return 'Not Started';
    if (score < 40) return 'Needs Foundation';
    if (score < 70) return 'On Track';
    return 'Placement Ready';
  };

  const readinessStatusLabel = getReadinessStatus(totalReadinessScore);

  const dsaRadarData =
    dsaAssessment?.topicBreakdown && dsaAssessment.topicBreakdown.length > 0
      ? dsaAssessment.topicBreakdown.map((t) => ({
          label: t.topic,
          value: t.percentage,
        }))
      : [
          { label: 'Arrays', value: dsaScore > 0 ? 50 : 0 },
          { label: 'Strings', value: dsaScore > 0 ? 45 : 0 },
          { label: 'Linked List', value: dsaScore > 0 ? 30 : 0 },
          { label: 'Trees', value: dsaScore > 0 ? 25 : 0 },
          { label: 'Graphs', value: dsaScore > 0 ? 20 : 0 },
          { label: 'DP', value: dsaScore > 0 ? 15 : 0 },
        ];

  const firstName = user?.name ? user.name.split(' ')[0] : 'Nitin';
  const roleName = profile?.targetRole || 'Software Development Engineer';
  const educationSummary =
    profile?.degree || profile?.qualification
      ? `${profile.degree || profile.qualification}${
          profile.institution ? ` • ${profile.institution}` : ''
        }`
      : null;

  const activeWeek =
    roadmap?.weeks?.find((w) => w.status === 'in_progress') ||
    roadmap?.weeks?.[0];

  const roadmapCurrentWeek = (roadmap as (Roadmap & { currentWeek?: number }) | null)?.currentWeek;
  const activeWeekNumber =
    roadmapScore === 0
      ? 1
      : Math.min(3, Math.max(1, roadmapCurrentWeek ?? activeWeek?.weekNumber ?? 1));

  const missingGapsCount =
    skillGap && skillGap.gapItems && skillGap.gapItems.length > 0
      ? skillGap.gapItems.filter((g) => g.priority !== 'Strong' && g.currentProficiency < 70).length
      : skillGap?.missingSkills?.length ?? 3;

  return (
    <div
      className="landing-page h-screen w-full overflow-hidden bg-[#09090B] flex text-zinc-100 font-sans selection:bg-emerald-500 selection:text-zinc-950 relative"
      style={{
        backgroundImage:
          'radial-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      {/* Ambient Top Emerald Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-[720px] h-80 bg-emerald-500/[0.10] blur-[140px] rounded-full z-0"
      />

      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden relative z-10">
        <Navbar />

        <main className="relative flex-1 overflow-y-auto overflow-x-hidden px-4 sm:px-6 lg:px-8 py-6 space-y-5 max-w-[1400px] w-full mx-auto">
          {/* Atmospheric Emerald Ambient Spotlight Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/3 w-[520px] h-[260px] bg-emerald-500/[0.12] blur-[120px] rounded-full"
          />

          {/* Incomplete Onboarding Alert Banner */}
          {user && user.onboardingStatus !== 'completed' && (
            <div className="relative p-4 rounded-2xl bg-amber-500/[0.08] border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400 flex-shrink-0">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-amber-300">
                    Finish Setting Up Your Career Profile
                  </h4>
                  <p className="text-xs text-zinc-300 mt-0.5">
                    Complete onboarding to unlock personalized roadmaps and ATS benchmarks.
                  </p>
                </div>
              </div>

              <Link
                to="/onboarding"
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors flex-shrink-0"
              >
                Resume Onboarding <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {/* A. Executive Header */}
          <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-['Plus_Jakarta_Sans',sans-serif] text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-50">
                Welcome back, {firstName}!
              </h1>
              <div className="text-xs sm:text-sm text-zinc-400 mt-2 flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-semibold text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                  {roleName}
                </span>
                {educationSummary && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-xs font-medium text-zinc-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                    <GraduationCap className="w-3.5 h-3.5 text-emerald-400/80" />
                    {educationSummary}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Link
                to="/profile"
                className="px-4 py-2 rounded-xl bg-white/[0.04] border border-white/15 hover:border-emerald-500/40 hover:bg-white/[0.08] text-xs font-medium text-zinc-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-all"
              >
                Edit Profile
              </Link>
              <Link
                to="/roadmap"
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 text-xs font-semibold inline-flex items-center gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_25px_-5px_rgba(16,185,129,0.5)] hover:brightness-110 transition-all"
              >
                <Compass className="w-3.5 h-3.5" /> View Roadmap
              </Link>
            </div>
          </div>

          {loading && (
            <div className="text-xs text-zinc-500 animate-pulse">
              Syncing live placement analytics...
            </div>
          )}

          {/* B. Row 1 — Asymmetric Analytics Hero */}
          <div
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-card-enter"
            style={{ animationDelay: '60ms' }}
          >
            {/* Left (7 Cols): 3D Glowing Placement Readiness Chart */}
            <div className="relative lg:col-span-7 flex flex-col justify-between bg-gradient-to-b from-emerald-500/[0.07] via-[#111113]/95 to-[#0B0C0E] border border-emerald-500/25 rounded-2xl p-6 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.9),0_0_35px_-15px_rgba(16,185,129,0.2)] overflow-hidden transition-all duration-300 ease-out hover:-translate-y-1 hover:border-emerald-500/40 hover:shadow-[0_20px_50px_-14px_rgba(16,185,129,0.24)] before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-emerald-400/75 before:to-transparent">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold tracking-tight text-zinc-50">
                    Placement Readiness Growth
                  </h2>
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="tabular-nums font-extrabold tracking-tight text-3xl sm:text-4xl text-emerald-400">
                      {totalReadinessScore}
                      <span className="text-base text-zinc-500 font-semibold">/100</span>
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300">
                      {readinessStatusLabel}
                    </span>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-[11px] font-medium text-zinc-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  Week {activeWeekNumber} • Active Track
                </span>
              </div>

              <ReadinessGrowthChart
                readinessScore={totalReadinessScore}
                roadmapProgress={roadmapScore}
                currentWeek={activeWeekNumber}
              />
            </div>

            {/* Right (5 Cols): 2x2 Tactile 3D Metric Tiles */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
              {/* 1. Resume Score (AI) */}
              <Link
                to="/resume"
                className={`${KPI_CARD} flex flex-col justify-between gap-3 group`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-400">
                    Resume Score (AI)
                  </span>
                  <div className={SQUIRCLE_BADGE}>
                    <FileText className="w-4 h-4" />
                  </div>
                </div>
                <div className="flex items-end justify-between gap-2">
                  <div className="space-y-1">
                    <span className="tabular-nums font-extrabold tracking-tight text-2xl sm:text-3xl text-zinc-50 block">
                      {resumeScore}
                      <span className="text-xs text-zinc-500 font-semibold">/100</span>
                    </span>
                    {resumeScore === 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-semibold text-emerald-300 shadow-[0_0_14px_-4px_rgba(16,185,129,0.6)]">
                        Upload PDF →
                      </span>
                    )}
                  </div>
                  <svg className="w-14 h-6 overflow-visible flex-shrink-0" viewBox="0 0 64 24">
                    <path
                      d="M 2,20 Q 16,18 28,12 T 62,4"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
                <span className="text-[11px] font-semibold text-emerald-400 group-hover:text-emerald-300 inline-flex items-center gap-1">
                  View Analysis <ArrowRight className="w-3 h-3" />
                </span>
              </Link>

              {/* 2. Skill Match */}
              <Link
                to="/skills"
                className={`${KPI_CARD} flex flex-col justify-between gap-3 group`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-400">
                    Skill Match
                  </span>
                  <div className={SQUIRCLE_BADGE}>
                    <Target className="w-4 h-4" />
                  </div>
                </div>
                <div className="flex items-end justify-between gap-2">
                  <span className="tabular-nums font-extrabold tracking-tight text-2xl sm:text-3xl text-zinc-50">
                    {skillMatchScore}%
                  </span>
                  <svg className="w-14 h-6 overflow-visible flex-shrink-0" viewBox="0 0 64 24">
                    <path
                      d="M 2,18 Q 20,16 34,11 T 62,6"
                      fill="none"
                      stroke={skillMatchScore >= 60 ? '#10B981' : '#F59E0B'}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
                <span className="text-[11px] font-semibold text-emerald-400 group-hover:text-emerald-300 inline-flex items-center gap-1">
                  View Skills <ArrowRight className="w-3 h-3" />
                </span>
              </Link>

              {/* 3. Roadmap Progress */}
              <Link
                to="/roadmap"
                className={`${KPI_CARD} flex flex-col justify-between gap-3 group`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-400">
                    Roadmap Progress
                  </span>
                  <div className={SQUIRCLE_BADGE}>
                    <Compass className="w-4 h-4" />
                  </div>
                </div>
                <div className="space-y-2">
                  <span className="tabular-nums font-extrabold tracking-tight text-2xl sm:text-3xl text-zinc-50 block">
                    {roadmapScore}%
                  </span>
                  <div className="w-full h-1.5 rounded-full bg-zinc-800/90 overflow-hidden">
                    <div
                      style={{ width: `${Math.max(4, roadmapScore)}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300"
                    />
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-emerald-400 group-hover:text-emerald-300 inline-flex items-center gap-1">
                  Open Plan <ArrowRight className="w-3 h-3" />
                </span>
              </Link>

              {/* 4. Interview Score */}
              <Link
                to="/interview"
                className={`${KPI_CARD} flex flex-col justify-between gap-3 group`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-400">
                    Interview Score
                  </span>
                  <div className={SQUIRCLE_BADGE}>
                    <Video className="w-4 h-4" />
                  </div>
                </div>
                <div className="space-y-1">
                  {interviewScore > 0 ? (
                    <span className="tabular-nums font-extrabold tracking-tight text-2xl sm:text-3xl text-zinc-50 block">
                      {interviewScore}
                      <span className="text-xs text-zinc-500 font-semibold">/100</span>
                    </span>
                  ) : (
                    <>
                      <span className="tabular-nums font-extrabold tracking-tight text-2xl sm:text-3xl text-zinc-50 block">
                        0
                        <span className="text-xs text-zinc-500 font-semibold">/100</span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-semibold text-emerald-300 shadow-[0_0_14px_-4px_rgba(16,185,129,0.6)]">
                        Try 1st Mock →
                      </span>
                    </>
                  )}
                </div>
                <span className="text-[11px] font-semibold text-emerald-400 group-hover:text-emerald-300 inline-flex items-center gap-1">
                  Start Mock <ArrowRight className="w-3 h-3" />
                </span>
              </Link>
            </div>
          </div>

          {/* C. Row 2 — Actionable Work & Skill Matrix */}
          <div
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-card-enter"
            style={{ animationDelay: '120ms' }}
          >
            {/* Left (6 Cols): Current Roadmap Tasks */}
            <div className={`${GLASS_CARD} lg:col-span-6 flex flex-col justify-between`}>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold tracking-tight text-zinc-50">
                      Current Roadmap
                    </h2>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Week {activeWeek?.weekNumber || 1} of {roadmap?.weeks?.length || 3}
                    </p>
                  </div>
                  <span className="tabular-nums px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-400">
                    {roadmapScore}% Completed
                  </span>
                </div>

                <div className="space-y-2.5">
                  {activeWeek && activeWeek.tasks.length > 0 ? (
                    activeWeek.tasks.slice(0, 4).map((task) => {
                      const isDone = task.status === 'completed';
                      return (
                        <div
                          key={task.taskId || task.title}
                          className="bg-zinc-950/60 border border-white/[0.06] hover:border-emerald-500/30 rounded-xl p-3.5 flex items-center justify-between gap-3 transition-all"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {isDone ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-zinc-500 flex-shrink-0" />
                            )}
                            <span
                              className={`text-xs font-medium truncate ${
                                isDone
                                  ? 'text-zinc-500 line-through'
                                  : 'text-zinc-100'
                              }`}
                            >
                              {task.title}
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-white/10 text-[10px] font-medium text-zinc-400 inline-flex items-center gap-1 flex-shrink-0">
                            <Clock className="w-3 h-3 text-emerald-400" />
                            {task.estimatedTime || '3h'}
                          </span>
                        </div>
                      );
                    })
                  ) : (
                    [
                      { title: 'Core Programming Fundamentals', time: '5h', done: false },
                      { title: 'Array & String DSA Practice', time: '4h', done: false },
                      { title: 'Resume ATS Alignment', time: '3h', done: resumeScore > 0 },
                    ].map((item) => (
                      <div
                        key={item.title}
                        className="bg-zinc-950/60 border border-white/[0.06] hover:border-emerald-500/30 rounded-xl p-3.5 flex items-center justify-between gap-3 transition-all"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {item.done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-zinc-500 flex-shrink-0" />
                          )}
                          <span
                            className={`text-xs font-medium truncate ${
                              item.done
                                ? 'text-zinc-500 line-through'
                                : 'text-zinc-100'
                            }`}
                          >
                            {item.title}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-white/10 text-[10px] font-medium text-zinc-400 inline-flex items-center gap-1 flex-shrink-0">
                          <Clock className="w-3 h-3 text-emerald-400" /> {item.time}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <Link
                to="/roadmap"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                Open Full Roadmap <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Right (6 Cols): Target Skill Gaps */}
            <div className={`${GLASS_CARD} lg:col-span-6 flex flex-col justify-between`}>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold tracking-tight text-zinc-50">
                    Target Skill Gaps
                  </h2>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-[11px] font-semibold text-amber-300">
                      {missingGapsCount} Gaps to Close
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-medium text-emerald-300 truncate max-w-[160px]">
                      {roleName}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  {skillGap && skillGap.gapItems && skillGap.gapItems.length > 0 ? (
                    skillGap.gapItems.slice(0, 4).map((item) => {
                      const isStrong = item.priority === 'Strong' || item.currentProficiency >= 70;
                      const isMedium = !isStrong && (item.priority === 'Medium' || item.currentProficiency >= 40);
                      const barClass = isStrong
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                        : isMedium
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                          : 'bg-gradient-to-r from-rose-500 to-red-400';
                      const badgeClass = isStrong
                        ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                        : isMedium
                          ? 'bg-amber-500/10 border-amber-500/25 text-amber-300'
                          : 'bg-rose-500/10 border-rose-500/25 text-rose-300';

                      return (
                        <div
                          key={item.skill}
                          className="p-3 rounded-xl bg-zinc-950/60 border border-white/[0.06] space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-zinc-100 truncate">
                              {item.skill}
                            </span>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <span className="tabular-nums text-[11px] text-zinc-400">
                                {item.currentProficiency}%
                              </span>
                              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${badgeClass}`}>
                                {item.priority}
                              </span>
                            </div>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                            <div
                              style={{ width: `${Math.max(4, item.currentProficiency)}%` }}
                              className={`h-full rounded-full ${barClass}`}
                            />
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    [
                      { skill: 'System Design', pct: 25, priority: 'High' },
                      { skill: 'DSA & Problem Solving', pct: 55, priority: 'Medium' },
                      { skill: 'REST APIs & Security', pct: 75, priority: 'Strong' },
                      { skill: 'SQL & Indexing', pct: 30, priority: 'High' },
                    ].map((item) => {
                      const isStrong = item.priority === 'Strong';
                      const isMedium = item.priority === 'Medium';
                      const barClass = isStrong
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                        : isMedium
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                          : 'bg-gradient-to-r from-rose-500 to-red-400';
                      const badgeClass = isStrong
                        ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                        : isMedium
                          ? 'bg-amber-500/10 border-amber-500/25 text-amber-300'
                          : 'bg-rose-500/10 border-rose-500/25 text-rose-300';

                      return (
                        <div
                          key={item.skill}
                          className="p-3 rounded-xl bg-zinc-950/60 border border-white/[0.06] space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-zinc-100 truncate">
                              {item.skill}
                            </span>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <span className="tabular-nums text-[11px] text-zinc-400">
                                {item.pct}%
                              </span>
                              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${badgeClass}`}>
                                {item.priority}
                              </span>
                            </div>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                            <div
                              style={{ width: `${item.pct}%` }}
                              className={`h-full rounded-full ${barClass}`}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <Link
                to="/skills"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                View Full Matrix <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* D. Row 3 — Scrollable Lower Intelligence Section */}
          <div
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-card-enter"
            style={{ animationDelay: '180ms' }}
          >
            {/* Left (6 Cols): DSA Performance Radar */}
            <div className={`${GLASS_CARD} lg:col-span-6 flex flex-col justify-between`}>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold tracking-tight text-zinc-50">
                    DSA Performance Radar
                  </h2>
                  <span className="tabular-nums text-xs font-semibold text-emerald-400">
                    {dsaScore > 0 ? `${dsaScore}%` : 'Unassessed'}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Topic-level diagnostic breakdown across core data structures
                </p>

                <RadarChart data={dsaRadarData} size={235} />
              </div>

              <Link
                to="/dsa/assessment"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                Take Assessment <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Right (6 Cols): Quick Launchpad & Momentum Card */}
            <div className={`${GLASS_CARD} lg:col-span-6 flex flex-col justify-between gap-5`}>
              {/* Compact Learning Streak Summary */}
              <div className="p-4 rounded-xl bg-zinc-950/70 border border-white/[0.08] flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center flex-shrink-0">
                    <Flame className="w-5 h-5 text-amber-400 fill-amber-400" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-zinc-300">
                      Learning Momentum
                    </p>
                    <p className="tabular-nums text-lg font-extrabold text-zinc-50">
                      {Math.max(
                        1,
                        completedTasksCount +
                          (resume ? 1 : 0) +
                          (dsaAssessment ? 1 : 0)
                      )}{' '}
                      <span className="text-xs font-medium text-zinc-400">
                        milestones active
                      </span>
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300">
                  {readinessStatusLabel}
                </span>
              </div>

              {/* 3 Quick-Action Rows */}
              <div className="space-y-2.5">
                {[
                  {
                    label: 'Upload & Re-score Resume',
                    sub: 'Scan your PDF against ATS rubrics & keywords',
                    to: '/resume',
                    icon: UploadCloud,
                  },
                  {
                    label: 'Run JD Skill-Gap Check',
                    sub: 'Benchmark your skills against a target role',
                    to: '/skills',
                    icon: Briefcase,
                  },
                  {
                    label: 'Start AI Mock Interview',
                    sub: 'Simulate technical & behavioral rounds',
                    to: '/interview',
                    icon: Video,
                  },
                ].map((action) => {
                  const Icon = action.icon;
                  return (
                    <Link
                      key={action.label}
                      to={action.to}
                      className="p-3.5 rounded-xl bg-zinc-950/60 border border-white/[0.07] hover:border-emerald-500/40 hover:bg-emerald-500/[0.04] transition-all flex items-center justify-between gap-3 group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 flex items-center justify-center flex-shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-zinc-100 group-hover:text-emerald-300 transition-colors truncate">
                            {action.label}
                          </p>
                          <p className="text-[11px] text-zinc-400 truncate">
                            {action.sub}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

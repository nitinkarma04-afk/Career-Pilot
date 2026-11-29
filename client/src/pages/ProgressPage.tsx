import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  FileText,
  Map,
  Target,
  Code2,
  Sparkles,
} from 'lucide-react';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  Resume,
  SkillGap,
  Roadmap,
  DSAAssessment,
  InterviewSession,
} from '../types';

export const ProgressPage: React.FC = () => {
  const { profile } = useAuth();
  const [resume, setResume] = useState<Resume | null>(null);
  const [skillGap, setSkillGap] = useState<SkillGap | null>(null);
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [dsaAssessment, setDsaAssessment] = useState<DSAAssessment | null>(null);
  const [interview, setInterview] = useState<InterviewSession | null>(null);

  useEffect(() => {
    const fetchProgress = async () => {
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
      if (resDsa.data.history?.length > 0)
        setDsaAssessment(resDsa.data.history[0]);
      if (resInterview.data.sessions?.length > 0)
        setInterview(resInterview.data.sessions[0]);
    };

    fetchProgress();
  }, []);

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
  } else if (profile?.skills?.length) {
    skillMatchScore = Math.min(85, profile.skills.length * 15);
  }

  const dsaScore = dsaAssessment?.score ? Math.round(dsaAssessment.score) : 0;
  const interviewScore = interview?.overallScore
    ? Math.round(interview.overallScore)
    : 0;

  let roadmapScore = 0;
  let totalTasks = 0;
  let completedTasks = 0;
  roadmap?.weeks?.forEach((w) => {
    w.tasks.forEach((t) => {
      totalTasks += 1;
      if (t.status === 'completed') completedTasks += 1;
    });
  });
  if (totalTasks > 0) {
    roadmapScore = Math.round((completedTasks / totalTasks) * 100);
  }

  const overallReadiness = Math.round(
    resumeScore * 0.2 +
      skillMatchScore * 0.3 +
      dsaScore * 0.2 +
      interviewScore * 0.2 +
      roadmapScore * 0.1
  );

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (overallReadiness / 100) * circumference;

  const milestones = [
    {
      title: 'Profile & Target Role Setup',
      desc: `Target Role: ${profile?.targetRole || 'Software Development Engineer'}`,
      done: Boolean(profile?.targetRole),
      link: '/profile',
    },
    {
      title: 'Resume ATS Scan',
      desc:
        resumeScore > 0
          ? `Latest ATS Score: ${resumeScore}/100`
          : 'Upload your resume PDF to get ATS feedback',
      done: resumeScore > 0,
      link: '/resume',
    },
    {
      title: 'Skill Gap Analysis',
      desc:
        skillGap
          ? `${skillGap.matchingSkills.length} matched skills • ${skillGap.missingSkills.length} gaps identified`
          : 'Run role-specific skill gap analysis',
      done: Boolean(skillGap),
      link: '/skills',
    },
    {
      title: 'DSA Diagnostic Assessment',
      desc:
        dsaScore > 0
          ? `Diagnostic Score: ${dsaScore}%`
          : 'Complete a timed DSA topic diagnostic',
      done: dsaScore > 0,
      link: '/dsa/assessment',
    },
    {
      title: 'AI Mock Interview',
      desc:
        interviewScore > 0
          ? `Latest Interview Score: ${interviewScore}/100`
          : 'Practice a role-tailored AI mock interview',
      done: interviewScore > 0,
      link: '/interview',
    },
  ];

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
        className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-[680px] h-72 bg-emerald-500/[0.10] blur-[140px] rounded-full z-0"
      />

      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <Navbar
          title="Placement Progress"
          subtitle="Track your readiness across every career milestone"
        />

        <main className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full space-y-6">
          {/* Hero Readiness Banner */}
          <div className="emerald-rim-card p-6 sm:p-8 rounded-2xl bg-[#111113]/90 backdrop-blur-md border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-6 overflow-hidden">
            <div className="space-y-2 text-center sm:text-left">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300">
                <Sparkles className="w-3 h-3" /> Live Readiness Analytics
              </span>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-50">
                Overall Placement Readiness
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-lg">
                Calculated from your Resume ATS score (20%), Skill Match (30%), DSA (20%), Mock Interviews (20%), and Roadmap Completion (10%).
              </p>
            </div>

            <div className="relative w-28 h-28 flex-shrink-0 flex items-center justify-center">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="rgba(16,185,129,0.14)"
                  strokeWidth="7"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-2xl font-bold text-zinc-50">
                  {overallReadiness}
                </span>
                <span className="text-[10px] text-emerald-400 font-semibold">
                  / 100
                </span>
              </div>
            </div>
          </div>

          {/* 4-Card Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                title: 'Resume ATS Trend',
                value: resumeScore > 0 ? `${resumeScore}/100` : 'Not Scanned',
                sub: resume?.fileName || 'Upload PDF to evaluate ATS',
                icon: FileText,
                to: '/resume',
              },
              {
                title: 'Roadmap Completion',
                value: `${roadmapScore}%`,
                sub: `${completedTasks} of ${totalTasks} tasks completed`,
                icon: Map,
                to: '/roadmap',
              },
              {
                title: 'Skill Gaps Closed',
                value: `${skillMatchScore}%`,
                sub: skillGap
                  ? `${skillGap.matchingSkills.length} strong/matched skills`
                  : 'Run skill gap scan',
                icon: Target,
                to: '/skills',
              },
              {
                title: 'DSA & Interview Readiness',
                value:
                  dsaScore > 0 || interviewScore > 0
                    ? `${Math.round((dsaScore + interviewScore) / 2)}%`
                    : 'Unassessed',
                sub: `DSA: ${dsaScore}% • Interview: ${interviewScore}%`,
                icon: Code2,
                to: '/dsa/assessment',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.title}
                  to={card.to}
                  className="emerald-rim-card p-5 rounded-2xl bg-[#111113]/90 border border-white/10 hover:border-emerald-500/40 transition-all flex flex-col justify-between gap-4 overflow-hidden group"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
                      <Icon className="w-4 h-4" />
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-emerald-400 transition-colors" />
                  </div>
                  <div>
                    <p className="text-xs text-zinc-400">{card.title}</p>
                    <p className="font-display text-2xl font-bold text-zinc-50 mt-1">
                      {card.value}
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-1 truncate">
                      {card.sub}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Weekly Milestone Timeline */}
          <div className="emerald-rim-card p-6 rounded-2xl bg-[#111113]/90 border border-white/10 space-y-5 overflow-hidden">
            <div>
              <h2 className="font-display text-lg font-bold text-zinc-50">
                Placement Milestone Timeline
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Complete each milestone to maximize your interview readiness score.
              </p>
            </div>

            <div className="space-y-3">
              {milestones.map((m) => (
                <Link
                  key={m.title}
                  to={m.link}
                  className="p-4 rounded-xl bg-zinc-950/70 border border-white/[0.08] hover:border-emerald-500/40 transition-all flex items-center justify-between gap-4 group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {m.done ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-zinc-600 flex-shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-100 truncate">
                        {m.title}
                      </p>
                      <p className="text-xs text-zinc-400 truncate mt-0.5">
                        {m.desc}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex-shrink-0 ${
                      m.done
                        ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
                        : 'bg-zinc-900 border border-white/10 text-zinc-400 group-hover:text-emerald-300'
                    }`}
                  >
                    {m.done ? 'Completed' : 'Start →'}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

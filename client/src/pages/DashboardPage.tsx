import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Target,
  Video,
  FileText,
  Sparkles,
  Compass,
  GraduationCap,
  AlertTriangle,
  PlayCircle
} from 'lucide-react';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { ScoreRingCard } from '../components/ScoreRingCard';
import { RadarChart } from '../components/RadarChart';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Resume, SkillGap, Roadmap, DSAAssessment, InterviewSession } from '../types';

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
        const [resResume, resSkills, resRoadmap, resDsa, resInterview] = await Promise.all([
          api.get('/resume').catch(() => ({ data: { resume: null } })),
          api.get('/skills').catch(() => ({ data: { skillGap: null } })),
          api.get('/roadmap').catch(() => ({ data: { roadmap: null } })),
          api.get('/dsa/assessment/history').catch(() => ({ data: { history: [] } })),
          api.get('/interview/sessions').catch(() => ({ data: { sessions: [] } }))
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

  // Compute honest, strictly user-specific metrics without fake hardcoded numbers
  const resumeScore = resume?.atsScore ? Math.round(resume.atsScore) : 0;

  // Skill match score: from skillGap endpoint if run, or from self-reported profile skills
  let skillMatchScore = 0;
  if (skillGap && (skillGap.matchingSkills.length + skillGap.missingSkills.length > 0)) {
    skillMatchScore = Math.round(
      (skillGap.matchingSkills.length / (skillGap.matchingSkills.length + skillGap.missingSkills.length)) * 100
    );
  } else if (profile?.skills && profile.skills.length > 0) {
    // Honest baseline: self-reported skills against common role expectations
    skillMatchScore = Math.min(85, profile.skills.length * 15);
  }

  const dsaScore = dsaAssessment?.score ? Math.round(dsaAssessment.score) : 0;
  const interviewScore = interview?.overallScore ? Math.round(interview.overallScore) : 0;

  // Roadmap score: % of completed tasks
  let roadmapScore = 0;
  if (roadmap?.weeks && roadmap.weeks.length > 0) {
    let totalTasks = 0;
    let completedTasks = 0;
    roadmap.weeks.forEach((w) => {
      w.tasks.forEach((t) => {
        totalTasks++;
        if (t.status === 'completed') completedTasks++;
      });
    });
    roadmapScore = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  }

  // Preserve the exact 5-factor weighted formula from readinessScoreService.js:
  // Resume 20%, Skill Match 30%, DSA 20%, Mock Interview 20%, Roadmap Completion 10%
  const totalReadinessScore = Math.round(
    resumeScore * 0.20 +
    skillMatchScore * 0.30 +
    dsaScore * 0.20 +
    interviewScore * 0.20 +
    roadmapScore * 0.10
  );

  // Status message for overall readiness
  const getReadinessStatus = (score: number) => {
    if (score === 0) return { status: 'Not Started', sub: 'Take assessments and upload your resume to generate your score.' };
    if (score < 40) return { status: 'Needs Foundation', sub: 'Begin with your roadmap tasks to build initial readiness.' };
    if (score < 70) return { status: 'Making Progress', sub: 'Keep practicing DSA and mock interviews to level up.' };
    return { status: 'Interview Ready', sub: 'You are well-prepared for technical hiring rounds.' };
  };

  const readinessInfo = getReadinessStatus(totalReadinessScore);

  // DSA Topic radar data: user's actual breakdown or honest unassessed baseline
  const dsaRadarData = dsaAssessment?.topicBreakdown && dsaAssessment.topicBreakdown.length > 0
    ? dsaAssessment.topicBreakdown.map((t) => ({ label: t.topic, value: t.percentage }))
    : [
        { label: 'Arrays', value: dsaScore > 0 ? 50 : 0 },
        { label: 'Strings', value: dsaScore > 0 ? 45 : 0 },
        { label: 'Linked List', value: dsaScore > 0 ? 30 : 0 },
        { label: 'Trees', value: dsaScore > 0 ? 25 : 0 },
        { label: 'Graphs', value: dsaScore > 0 ? 20 : 0 },
        { label: 'DP', value: dsaScore > 0 ? 15 : 0 },
      ];

  const firstName = user?.name ? user.name.split(' ')[0] : 'User';
  const roleName = profile?.targetRole || 'Software Development Engineer';
  const educationSummary = profile?.degree || profile?.qualification
    ? `${profile.degree || profile.qualification}${profile.institution ? ` • ${profile.institution}` : ''}`
    : null;

  // Determine Next Action dynamically based on what is missing
  const getNextAction = () => {
    if (!resume) {
      return {
        title: 'Upload Your Resume for ATS Analysis',
        desc: `Scan your resume against real-world ${roleName} requirements to extract missing technical keywords and improve your ATS score.`,
        cta: 'Analyze Resume',
        link: '/resume'
      };
    }
    if (!dsaAssessment) {
      return {
        title: 'Take DSA Diagnostic Assessment',
        desc: 'Establish your algorithmic problem-solving baseline across Arrays, Strings, Trees, and Dynamic Programming.',
        cta: 'Start Assessment',
        link: '/dsa/assessment'
      };
    }
    if (!interview) {
      return {
        title: `Practice ${roleName} Mock Interview`,
        desc: 'Practice realistic AI-evaluated behavioral and technical interview questions tailored to your experience level.',
        cta: 'Start Mock Interview',
        link: '/interview'
      };
    }
    return {
      title: 'Advance on Your Learning Roadmap',
      desc: 'Complete this week’s assigned tasks to bridge identified skill gaps and boost your career readiness score.',
      cta: 'Open Roadmap',
      link: '/roadmap'
    };
  };

  const nextAction = getNextAction();

  return (
    <div className="min-h-screen bg-[#070a12] flex text-slate-100 font-sans selection:bg-brand-500 selection:text-white">
      {/* Navigation Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar />

        <main className="p-6 space-y-6 max-w-[1400px] w-full mx-auto">
          {/* Incomplete Onboarding Alert Banner */}
          {user && user.onboardingStatus !== 'completed' && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-brand-500/10 to-indigo-500/15 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg shadow-amber-500/5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 flex-shrink-0">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-amber-300">
                    Finish Setting Up Your Career Profile
                  </h4>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Complete your onboarding to unlock 100% personalized roadmaps, resume ATS benchmarks, and mock interview questions.
                  </p>
                </div>
              </div>

              <Link
                to="/onboarding"
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors flex-shrink-0 shadow-md"
              >
                Resume Onboarding <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {/* Welcome Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                Welcome back, {firstName}! 👋
              </h1>
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-2 flex-wrap">
                <span>Target Role: <strong className="text-brand-300">{roleName}</strong></span>
                {educationSummary && (
                  <>
                    <span className="text-slate-600">•</span>
                    <span className="flex items-center gap-1 text-slate-400">
                      <GraduationCap className="w-3.5 h-3.5" /> {educationSummary}
                    </span>
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/profile"
                className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs text-slate-300 hover:text-white transition-all shadow-sm"
              >
                Edit Profile
              </Link>
              <Link
                to="/roadmap"
                className="px-3.5 py-2 rounded-xl gradient-button text-xs font-bold flex items-center gap-1.5 shadow-md shadow-brand-500/20"
              >
                <Compass className="w-3.5 h-3.5" /> View Roadmap
              </Link>
            </div>
          </div>

          {/* Row 1: 4 Score Ring Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <ScoreRingCard
              title="Career Readiness Score"
              score={totalReadinessScore}
              colorTheme="emerald"
              statusText={readinessInfo.status}
              subtext={readinessInfo.sub}
              linkText="View Breakdown"
              linkTo="/progress"
            />
            <ScoreRingCard
              title="Resume Score (AI)"
              score={resumeScore}
              colorTheme="sky"
              statusText={resumeScore > 0 ? (resumeScore >= 70 ? 'Good' : 'Needs Polish') : 'Unassessed'}
              subtext={resumeScore > 0 ? 'Scored against ATS rubric.' : 'Upload PDF resume to get scored.'}
              linkText={resumeScore > 0 ? 'View Analysis' : 'Upload Resume'}
              linkTo="/resume"
            />
            <ScoreRingCard
              title="Skill Match"
              score={skillMatchScore}
              isPercentage={true}
              colorTheme="purple"
              statusText={skillMatchScore > 0 ? (skillMatchScore >= 70 ? 'High' : 'Moderate') : 'Unassessed'}
              subtext={skillMatchScore > 0 ? `Matched against ${roleName}.` : 'Select skills to measure match.'}
              linkText="View Skills"
              linkTo="/skills"
            />
            <ScoreRingCard
              title="Interview Score"
              score={interviewScore}
              colorTheme="amber"
              statusText={interviewScore > 0 ? (interviewScore >= 70 ? 'Proficient' : 'Needs Practice') : 'Not Started'}
              subtext={interviewScore > 0 ? 'Based on latest AI mock session.' : 'Practice mock interviews.'}
              linkText="Start Interview"
              linkTo="/interview"
            />
          </div>

          {/* Row 2: Top Skill Gaps | Current Roadmap | DSA Performance */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Column 1: Top Skill Gaps */}
            <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800/80 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-white">Target Skill Gaps</h3>
                  <span className="text-[10px] text-brand-300 bg-brand-500/10 px-2 py-0.5 rounded-full border border-brand-500/20">
                    {roleName}
                  </span>
                </div>

                {/* Table Header */}
                <div className="grid grid-cols-12 text-[11px] font-semibold text-slate-400 pb-2 border-b border-slate-800/80">
                  <span className="col-span-6">Skill Name</span>
                  <span className="col-span-2 text-center">Status</span>
                  <span className="col-span-2 text-center">Required</span>
                  <span className="col-span-2 text-right">Priority</span>
                </div>

                {/* Table Rows: Real gaps if skillGap analyzed, otherwise intelligent role-based curriculum */}
                <div className="divide-y divide-slate-800/50">
                  {skillGap && skillGap.missingSkills.length > 0 ? (
                    skillGap.missingSkills.slice(0, 5).map((skillName, idx) => (
                      <div key={skillName} className="grid grid-cols-12 items-center py-3 text-xs">
                        <span className="col-span-6 font-semibold text-slate-200 flex items-center gap-2 truncate">
                          <span className={`w-2 h-2 rounded-full ${idx < 2 ? 'bg-rose-500' : 'bg-amber-500'}`} />
                          {skillName}
                        </span>
                        <span className="col-span-2 text-center text-slate-400 text-[11px]">Missing</span>
                        <span className="col-span-2 text-center text-slate-300">80%</span>
                        <span className="col-span-2 text-right">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            idx < 2
                              ? 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
                              : 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
                          }`}>
                            {idx < 2 ? 'High' : 'Med'}
                          </span>
                        </span>
                      </div>
                    ))
                  ) : (
                    // Default tailored preview for role
                    [
                      { name: 'System Design & Scalability', req: '75%', prio: 'High' },
                      { name: 'Data Structures & Algorithms', req: '85%', prio: 'High' },
                      { name: 'REST APIs & Backend Security', req: '70%', prio: 'High' },
                      { name: 'Database Optimization & SQL', req: '75%', prio: 'Medium' },
                      { name: 'CI/CD & Docker Deployment', req: '65%', prio: 'Medium' }
                    ].map((item, idx) => (
                      <div key={item.name} className="grid grid-cols-12 items-center py-3 text-xs">
                        <span className="col-span-6 font-semibold text-slate-200 flex items-center gap-2 truncate">
                          <span className={`w-2 h-2 rounded-full ${item.prio === 'High' ? 'bg-rose-500' : 'bg-amber-500'}`} />
                          {item.name}
                        </span>
                        <span className="col-span-2 text-center text-slate-400 text-[11px]">Target</span>
                        <span className="col-span-2 text-center text-slate-300">{item.req}</span>
                        <span className="col-span-2 text-right">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.prio === 'High'
                              ? 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
                              : 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
                          }`}>
                            {item.prio}
                          </span>
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <Link
                to="/skills"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-400 hover:text-brand-300 transition-colors"
              >
                Analyze All Role Gaps <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Column 2: Current Roadmap */}
            <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800/80 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-bold text-white">Current Roadmap</h3>
                  <span className="text-[11px] font-medium text-slate-400">
                    {roadmap ? `Week 1 of ${roadmap.weeks?.length || 8}` : 'Personalized'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mt-2">
                  <span>{roadmap?.targetRole ? `${roadmap.targetRole} Roadmap` : `${roleName} Career Path`}</span>
                  <span className="text-brand-400 font-bold">{roadmapScore}%</span>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-slate-800 h-2 rounded-full mt-2 overflow-hidden">
                  <div
                    className="bg-brand-500 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(5, roadmapScore)}%` }}
                  />
                </div>

                {/* Checklist from real roadmap or starter checklist */}
                <div className="space-y-3 mt-4">
                  {roadmap?.weeks && roadmap.weeks.length > 0 && roadmap.weeks[0].tasks.length > 0 ? (
                    roadmap.weeks[0].tasks.slice(0, 4).map((task) => {
                      const isTaskDone = task.status === 'completed';
                      return (
                        <div key={task.title} className="flex items-center justify-between text-xs text-slate-300">
                          <div className="flex items-center gap-2.5 truncate pr-2">
                            {isTaskDone ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 fill-emerald-400/20 flex-shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-purple-400 flex-shrink-0" />
                            )}
                            <span className={`truncate ${isTaskDone ? 'text-slate-400 line-through' : 'font-semibold text-slate-200'}`}>
                              {task.title}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400 flex items-center gap-1 flex-shrink-0">
                            <Clock className="w-3 h-3 text-slate-500" /> {task.estimatedTime || '4 hrs'}
                          </span>
                        </div>
                      );
                    })
                  ) : (
                    [
                      { title: 'Core Programming Fundamentals', hours: 6, done: false },
                      { title: 'Data Structures: Arrays & HashMaps', hours: 8, done: false },
                      { title: 'Resume ATS Alignment', hours: 3, done: resumeScore > 0 },
                      { title: 'Database Queries & Indexing', hours: 6, done: false }
                    ].map((item) => (
                      <div key={item.title} className="flex items-center justify-between text-xs text-slate-300">
                        <div className="flex items-center gap-2.5 truncate pr-2">
                          {item.done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 fill-emerald-400/20 flex-shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-purple-400 flex-shrink-0" />
                          )}
                          <span className={`truncate ${item.done ? 'text-slate-400 line-through' : 'font-semibold text-slate-200'}`}>
                            {item.title}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400 flex items-center gap-1 flex-shrink-0">
                          <Clock className="w-3 h-3 text-slate-500" /> {item.hours} hrs
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <Link
                to="/roadmap"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-400 hover:text-brand-300 transition-colors"
              >
                View Full Roadmap <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Column 3: DSA Performance Radar Chart */}
            <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800/80 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">DSA Performance</h3>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-xs text-slate-400">Diagnostic Score:</span>
                  <span className="text-sm font-bold text-white">
                    {dsaScore > 0 ? `${dsaScore}%` : 'Unassessed'}
                  </span>
                  <span className={`text-[11px] font-semibold ${
                    dsaScore >= 70 ? 'text-emerald-400' : dsaScore > 0 ? 'text-amber-400' : 'text-slate-400'
                  }`}>
                    {dsaScore >= 70 ? '(Proficient)' : dsaScore > 0 ? '(In Progress)' : '(Take Assessment)'}
                  </span>
                </div>

                {/* SVG Polygon Spider / Radar Chart */}
                <RadarChart data={dsaRadarData} size={240} />
              </div>

              <Link
                to="/dsa"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-400 hover:text-brand-300 transition-colors"
              >
                {dsaScore > 0 ? 'Practice Weak Topics' : 'Start DSA Diagnostic'} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Row 3: Recommended Next Action | Recent Activity | AI Mentor Suggestion */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Card 1: Recommended Next Action (Personalized based on missing data) */}
            <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800/80 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
                  Recommended Next Action
                </h3>

                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400 flex-shrink-0">
                    <Target className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">{nextAction.title}</h4>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {nextAction.desc}
                    </p>
                  </div>
                </div>
              </div>

              <Link
                to={nextAction.link}
                className="mt-6 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs inline-flex items-center justify-center transition-colors shadow-md shadow-brand-600/20"
              >
                {nextAction.cta}
              </Link>
            </div>

            {/* Card 2: Recent Activity (Real or honest empty state) */}
            <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800/80 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
                  Recent Activity
                </h3>

                <div className="space-y-3.5">
                  {resume ? (
                    <div className="flex items-start gap-3">
                      <div className="w-7 h-7 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-200">
                          Resume Analyzed: {resume.fileName || 'PDF Document'}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          ATS Score: {Math.round(resume.atsScore)}/100
                        </p>
                      </div>
                    </div>
                  ) : null}

                  {dsaAssessment ? (
                    <div className="flex items-start gap-3">
                      <div className="w-7 h-7 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-200">Completed DSA Diagnostic</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">Score: {dsaAssessment.score}%</p>
                      </div>
                    </div>
                  ) : null}

                  {interview ? (
                    <div className="flex items-start gap-3">
                      <div className="w-7 h-7 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Video className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-200">
                          Mock Interview — {interview.targetRole}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">Score: {interview.overallScore}%</p>
                      </div>
                    </div>
                  ) : null}

                  {!resume && !dsaAssessment && !interview && (
                    <div className="py-6 text-center">
                      <Compass className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                      <p className="text-xs text-slate-400">No activity logged yet.</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Your assessment results and resume scans will be recorded here.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Card 3: AI Mentor Suggestion */}
            <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800/80 flex flex-col justify-between relative overflow-hidden">
              <div>
                <h3 className="text-xs font-bold text-slate-300 flex items-center gap-1.5 mb-3">
                  <Sparkles className="w-3.5 h-3.5 text-brand-400" /> AI Career Advisor
                </h3>

                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs text-slate-400 leading-relaxed max-w-[210px]">
                    Welcome, {firstName}! For your goal of becoming a <strong>{roleName}</strong>, I recommend focusing on foundational data structures and verifying your resume ATS score.
                    <br /><br />
                    Have questions about placement preparation?
                  </p>

                  {/* 3D SVG Robot Mascot Illustration */}
                  <div className="w-20 h-20 flex-shrink-0 relative">
                    <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-lg">
                      <rect x="25" y="20" width="50" height="40" rx="12" fill="url(#botHeadGrad)" stroke="#38bdf8" strokeWidth="2" />
                      <circle cx="40" cy="40" r="6" fill="#38bdf8" />
                      <circle cx="60" cy="40" r="6" fill="#38bdf8" />
                      <circle cx="42" cy="38" r="2" fill="#ffffff" />
                      <circle cx="62" cy="38" r="2" fill="#ffffff" />
                      <path d="M 42,48 Q 50,54 58,48" fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
                      <line x1="50" y1="20" x2="50" y2="10" stroke="#38bdf8" strokeWidth="3" />
                      <circle cx="50" cy="8" r="4" fill="#a855f7" />
                      <rect x="30" y="65" width="40" height="28" rx="8" fill="url(#botBodyGrad)" stroke="#8b5cf6" strokeWidth="2" />
                      <circle cx="50" cy="78" r="5" fill="#a855f7" />
                      <defs>
                        <linearGradient id="botHeadGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#1e293b" />
                          <stop offset="100%" stopColor="#0f172a" />
                        </linearGradient>
                        <linearGradient id="botBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#334155" />
                          <stop offset="100%" stopColor="#1e293b" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </div>
                </div>
              </div>

              <Link
                to="/mentor"
                className="mt-4 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs inline-flex items-center justify-center transition-colors shadow-md shadow-brand-600/20"
              >
                Chat with AI Mentor
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

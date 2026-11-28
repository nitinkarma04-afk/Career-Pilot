import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  FileText,
  Target,
  Map,
  Code2,
  Mic,
  Bot,
  Sparkles,
  UploadCloud,
  ChevronDown,
  ShieldCheck,
  Cpu,
  Layers,
  GraduationCap,
  Unlock,
  Github,
  Linkedin,
  Twitter,
  Plus,
  Database,
  Cloud,
  Brain,
  LogIn,
  Menu,
  X,
} from 'lucide-react';
import { Tilt3DCard } from '../components/landing/Tilt3DCard';
import { RevealSection } from '../components/landing/RevealSection';

const CareerPilotLogo: React.FC = () => (
  <div className="flex items-center gap-2.5 group">
    <div className="relative w-9 h-9 rounded-xl bg-[#111113] border border-emerald-500/35 flex items-center justify-center shadow-[0_0_22px_-4px_rgba(16,185,129,0.5)] group-hover:border-emerald-400/70 transition-all duration-300">
      {/* Custom Geometric Compass / Arrow-Wing SVG */}
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="w-5 h-5"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M12 2.5L20 19.5L12 15.5L4 19.5L12 2.5Z"
          stroke="#10B981"
          strokeWidth="1.65"
          strokeLinejoin="round"
          fill="rgba(16, 185, 129, 0.14)"
        />
        <path
          d="M12 7L15.2 14.5L12 12.8L8.8 14.5L12 7Z"
          fill="#34D399"
        />
      </svg>
    </div>
    <span className="font-display font-bold text-lg tracking-tight text-[#FAFAFA]">
      CareerPilot{' '}
      <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
        AI
      </span>
    </span>
  </div>
);

const PLATFORM_MENU = [
  {
    icon: FileText,
    title: 'Resume Intelligence',
    desc: 'ATS scoring & keyword match',
    href: '#resume-ai',
  },
  {
    icon: Target,
    title: 'Skill Gap Matrix',
    desc: 'Role-specific gap detection',
    href: '#features',
  },
  {
    icon: Map,
    title: 'Adaptive AI Roadmap',
    desc: 'Weekly auto-unlocking plan',
    href: '#features',
  },
  {
    icon: Code2,
    title: 'DSA & Mock Interviews',
    desc: 'Practice & AI evaluation',
    href: '#features',
  },
];

const CAREER_TRACKS = [
  {
    icon: Layers,
    title: 'Full-Stack MERN',
    subtitle: 'ATS + Skill Matrix + 3-Week Plan',
  },
  {
    icon: Code2,
    title: 'Java & TCS NQT Prep',
    subtitle: 'DSA Practice + Core Java',
  },
  {
    icon: Cpu,
    title: 'Backend Engineer',
    subtitle: 'Node.js, SQL, Docker, System Design',
  },
  {
    icon: Sparkles,
    title: 'Frontend Developer',
    subtitle: 'React, TypeScript, UI Architecture',
  },
  {
    icon: Database,
    title: 'Data Analyst',
    subtitle: 'Python, SQL, Analytics Roadmap',
  },
  {
    icon: Mic,
    title: 'Mock Interview AI',
    subtitle: 'Live Feedback & Readiness Score',
  },
  {
    icon: Cloud,
    title: 'DevOps & Cloud',
    subtitle: 'Docker, CI/CD, AWS, Linux',
  },
  {
    icon: Brain,
    title: 'ML & AI Engineer',
    subtitle: 'Python, RAG, Deep Learning',
  },
];

const FEATURES = [
  {
    icon: FileText,
    title: 'Resume Intelligence',
    desc: 'AI-powered resume parsing, ATS scoring, and job description matching with actionable rewrite tips.',
  },
  {
    icon: Target,
    title: 'Skill Gap Analysis',
    desc: 'Compare your current proficiency against live role requirements to pinpoint high-priority gaps.',
  },
  {
    icon: Map,
    title: 'Personalized Roadmap',
    desc: 'Get a structured 3-week AI roadmap tailored to your target role that unlocks as you progress.',
  },
  {
    icon: Code2,
    title: 'DSA Practice',
    desc: 'Curated coding problems, topic-wise assessments, and automated weak-topic feedback loops.',
  },
  {
    icon: Mic,
    title: 'Mock Interview',
    desc: 'Role-specific technical and behavioral mock interviews with structured scoring and feedback.',
  },
  {
    icon: Bot,
    title: 'AI Career Mentor',
    desc: 'Context-aware career guidance available 24/7 to answer doubts and keep your prep on track.',
  },
];

const STEPS = [
  {
    num: '01',
    icon: UploadCloud,
    title: 'Upload Resume',
    desc: 'Parse skills & get instant ATS feedback.',
    previewType: 'ats' as const,
  },
  {
    num: '02',
    icon: Target,
    title: 'Spot Skill Gaps',
    desc: 'Compare your profile against your target role.',
    previewType: 'skills' as const,
  },
  {
    num: '03',
    icon: Map,
    title: 'Follow AI Roadmap',
    desc: 'Complete weekly tasks & auto-unlock milestones.',
    previewType: 'roadmap' as const,
  },
  {
    num: '04',
    icon: Mic,
    title: 'Crack Interviews',
    desc: 'Practice DSA & AI mock interviews with confidence.',
    previewType: 'interview' as const,
  },
];

const HIGHLIGHTS = [
  {
    icon: Cpu,
    title: 'Live Gemini AI',
    desc: 'Real-time personalized roadmaps',
  },
  {
    icon: ShieldCheck,
    title: 'Instant ATS Scoring',
    desc: 'Role-specific resume feedback',
  },
  {
    icon: Layers,
    title: 'Adaptive Skill Matrix',
    desc: 'Dynamic role-to-skill gap tracking',
  },
  {
    icon: GraduationCap,
    title: '100% Free for Students',
    desc: 'Built for campus placement prep',
  },
];

const FAQS = [
  {
    q: 'Is CareerPilot AI free for students?',
    a: 'Yes. CareerPilot AI is built for engineering students preparing for internships and campus placements, with full access to resume analysis, skill gap tracking, DSA practice, and AI roadmaps at zero cost.',
  },
  {
    q: 'Which tech roles are supported for Skill Gap & Roadmaps?',
    a: 'You can target Software Development Engineer, Full Stack / MERN Developer, Frontend Developer, Backend Developer, Java Developer, Data Analyst, Data Scientist, DevOps Engineer, Machine Learning Engineer, or any custom role.',
  },
  {
    q: 'How does the AI Roadmap adapt to my progress?',
    a: 'Your 3-week roadmap starts at 0% and is tailored to your target role, current skills, high-priority gaps, and weak DSA topics. Completing all tasks in a week automatically unlocks the next week.',
  },
  {
    q: 'Do I need a resume to get started?',
    a: 'No. You can complete onboarding in under two minutes by selecting your target role and skills, then upload your resume anytime for ATS scoring and deeper keyword matching.',
  },
  {
    q: 'How is my Career Readiness Score calculated?',
    a: 'Your 0–100 Career Readiness Score blends your Resume ATS score (20%), Skill Match (30%), DSA Performance (20%), Mock Interview score (20%), and Roadmap Completion (10%) so you always know what moves the needle next.',
  },
];

export const LandingPage: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [platformOpen, setPlatformOpen] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [showScrollTop, setShowScrollTop] = useState<boolean>(false);
  const [metricsMounted, setMetricsMounted] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mountTimer = window.setTimeout(() => {
      setMetricsMounted(true);
    }, 80);

    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setPlatformOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPlatformOpen(false);
    };
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 420);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.clearTimeout(mountTimer);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className="landing-page overflow-x-hidden w-full min-h-screen bg-[#09090B] text-zinc-100 font-sans selection:bg-emerald-500 selection:text-zinc-950 relative"
      style={{
        backgroundImage:
          'radial-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      {/* ========================================================= */}
      {/* A. INDUSTRY-GRADE RESPONSIVE NAVBAR */}
      {/* ========================================================= */}
      <nav className="sticky top-0 w-full z-50 backdrop-blur-md bg-[#09090B]/80 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Custom Logo */}
          <Link to="/" className="flex-shrink-0" onClick={() => setMobileMenuOpen(false)}>
            <CareerPilotLogo />
          </Link>

          {/* Center: Floating Glass Pill Nav (Desktop >= lg) */}
          <div className="hidden lg:flex items-center bg-white/[0.03] border border-white/10 rounded-full px-2 py-1 gap-1">
            {/* Platform Dropdown */}
            <div
              ref={dropdownRef}
              className="relative"
              onMouseEnter={() => setPlatformOpen(true)}
              onMouseLeave={() => setPlatformOpen(false)}
            >
              <button
                type="button"
                onClick={() => setPlatformOpen((prev) => !prev)}
                aria-expanded={platformOpen}
                className="flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-white/[0.05] transition-colors"
              >
                <span>Platform</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    platformOpen ? 'rotate-180 text-emerald-400' : ''
                  }`}
                />
              </button>

              {platformOpen && (
                <div className="absolute left-0 top-full pt-2 w-[440px] z-50">
                  <div className="p-3 rounded-2xl bg-[#111113]/95 backdrop-blur-xl border border-white/10 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.9)] grid grid-cols-2 gap-2">
                    {PLATFORM_MENU.map((item) => {
                      const Icon = item.icon;
                      return (
                        <a
                          key={item.title}
                          href={item.href}
                          onClick={() => setPlatformOpen(false)}
                          className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-white/[0.04] border border-transparent hover:border-emerald-500/30 transition-all group/item"
                        >
                          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center flex-shrink-0 group-hover/item:border-emerald-400/50">
                            <Icon className="w-4 h-4 text-emerald-400" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#FAFAFA]">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-[#A1A1AA] mt-0.5">
                              {item.desc}
                            </div>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <a
              href="#features"
              className="px-3.5 py-1.5 rounded-full text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-white/[0.05] transition-colors"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="px-3.5 py-1.5 rounded-full text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-white/[0.05] transition-colors"
            >
              How It Works
            </a>
            <a
              href="#roles-marquee"
              className="px-3.5 py-1.5 rounded-full text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-white/[0.05] transition-colors"
            >
              Career Tracks
            </a>
            <a
              href="#faq"
              className="px-3.5 py-1.5 rounded-full text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-white/[0.05] transition-colors"
            >
              FAQ
            </a>
          </div>

          {/* Right: Desktop Auth Actions */}
          <div className="hidden lg:flex items-center gap-2.5">
            <Link
              to="/login"
              className="px-4 py-2 rounded-lg border border-white/15 bg-white/[0.04] text-zinc-100 hover:bg-white/[0.08] hover:border-emerald-500/40 transition-all duration-300 inline-flex items-center gap-1.5 text-xs font-medium"
            >
              <LogIn className="w-3.5 h-3.5 text-emerald-400" />
              Log in
            </Link>

            <Link
              to="/register"
              className="group relative overflow-hidden px-4 py-2 rounded-lg bg-gradient-to-r from-[#10B981] to-[#34D399] text-zinc-950 text-xs font-semibold inline-flex items-center gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_24px_-6px_rgba(16,185,129,0.65)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_0_32px_-4px_rgba(16,185,129,0.85)] hover:brightness-110 transition-all duration-300"
            >
              <span>Get Started Free</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          </div>

          {/* Mobile/Tablet Hamburger Button (< lg) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden p-2 rounded-lg border border-white/15 bg-white/[0.04] text-zinc-200 hover:border-emerald-500/40 hover:text-white transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile / Tablet Frosted-Glass Drawer (< lg) */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-white/10 bg-[#09090B]/95 backdrop-blur-xl px-4 sm:px-6 py-5 space-y-4">
            <div className="flex flex-col space-y-1">
              {[
                { label: 'Features', href: '#features' },
                { label: 'How It Works', href: '#how-it-works' },
                { label: 'Career Tracks', href: '#roles-marquee' },
                { label: 'Resume AI', href: '#resume-ai' },
                { label: 'FAQ', href: '#faq' },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-xl text-sm font-medium text-zinc-300 hover:text-[#FAFAFA] hover:bg-white/[0.05] transition-colors"
                >
                  {link.label}
                </a>
              ))}
            </div>

            <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row gap-2.5">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full sm:w-auto flex-1 px-4 py-2.5 rounded-xl border border-white/15 bg-white/[0.04] text-zinc-100 hover:bg-white/[0.08] hover:border-emerald-500/40 transition-all inline-flex items-center justify-center gap-1.5 text-xs font-medium"
              >
                <LogIn className="w-3.5 h-3.5 text-emerald-400" />
                Log in
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full sm:w-auto flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#10B981] to-[#34D399] text-zinc-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-[0_0_24px_-6px_rgba(16,185,129,0.65)]"
              >
                Get Started Free <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </nav>

      {/* ========================================================= */}
      {/* B. HERO SECTION WITH INTERACTIVE 3D DASHBOARD PREVIEW */}
      {/* ========================================================= */}
      <section className="pt-14 sm:pt-20 pb-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        <div
          className="absolute -top-24 left-1/2 -translate-x-1/2 w-[900px] h-[520px] pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(16, 185, 129, 0.14) 0%, rgba(16, 185, 129, 0.04) 45%, transparent 72%)',
          }}
        />

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-center relative z-10">
          {/* Hero Left Column */}
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-900/80 border border-white/10 text-[11px] font-medium text-zinc-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
              <span>AI-Powered Placement Copilot</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-tight text-[#FAFAFA]">
              From Placement Confusion to{' '}
              <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
                Placement Ready.
              </span>
            </h1>

            <p className="text-sm sm:text-base leading-relaxed text-[#A1A1AA] max-w-lg">
              Get instant ATS scoring, pinpoint role-specific skill gaps, and follow a live AI roadmap that adapts as you practice DSA and mock interviews.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <Link
                to="/register"
                className="group px-5 py-3 rounded-xl bg-gradient-to-r from-[#10B981] to-[#34D399] text-zinc-950 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_30px_-8px_rgba(16,185,129,0.65)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_0_36px_-4px_rgba(16,185,129,0.85)] hover:brightness-110 transition-all duration-300"
              >
                Start Your Career Journey{' '}
                <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>

              <a
                href="#how-it-works"
                className="px-5 py-3 rounded-xl bg-zinc-900/70 border border-white/10 text-zinc-200 hover:border-emerald-500/40 hover:text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center transition-all duration-300"
              >
                See How It Works
              </a>
            </div>

            {/* Micro-Trust Line */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs text-[#A1A1AA]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Free for Students
              </span>
              <span className="text-zinc-700 hidden sm:inline">•</span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Instant ATS Score
              </span>
              <span className="text-zinc-700 hidden sm:inline">•</span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Live AI Roadmaps
              </span>
            </div>
          </div>

          {/* Hero Right Column: Auto-Levitating 3D Dashboard + Border Beam + Floor Shadow */}
          <div className="hero-float-wrapper relative py-4 sm:py-6">
            {/* Soft 3D Emerald Floor Shadow */}
            <div
              aria-hidden="true"
              className="animate-floor-shadow pointer-events-none mx-auto absolute -bottom-5 left-1/2 -translate-x-1/2 w-[82%] h-10 rounded-full blur-2xl"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(16, 185, 129, 0.28) 0%, rgba(0, 0, 0, 0.7) 55%, transparent 80%)',
              }}
            />

            <div className="animate-float-hero relative">
              {/* Floating 3D Badge 1: Top-Right */}
              <div
                style={{ transform: 'translateZ(34px)' }}
                className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#111113]/95 backdrop-blur-md border border-emerald-500/40 shadow-[0_14px_32px_-8px_rgba(16,185,129,0.45)] absolute top-2 right-2 lg:-top-4 lg:right-4 z-30 animate-float-slow"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[11px] font-semibold text-[#FAFAFA]">ATS Score: 88%</span>
              </div>

              {/* Floating 3D Badge 2: Bottom-Left */}
              <div
                style={{ transform: 'translateZ(34px)' }}
                className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#111113]/95 backdrop-blur-md border border-white/15 shadow-[0_14px_32px_-8px_rgba(0,0,0,0.85)] absolute bottom-2 left-2 lg:-bottom-4 lg:left-4 z-30 animate-float-slow-delayed"
              >
                <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[11px] font-semibold text-[#FAFAFA]">Week 2 Unlocked</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              </div>

              {/* Floating 3D Badge 3: Lower-Right Edge */}
              <div
                style={{ transform: 'translateZ(28px)' }}
                className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#111113]/95 backdrop-blur-md border border-emerald-500/30 shadow-[0_14px_30px_-8px_rgba(16,185,129,0.35)] absolute bottom-10 -right-3 z-30 animate-float-badge-3"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[11px] font-semibold text-[#FAFAFA]">AI Roadmap: Live</span>
              </div>

              <Tilt3DCard
                maxTilt={6}
                className="relative p-[1px] rounded-2xl overflow-hidden shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]"
              >
                {/* Animated Emerald Border Beam */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-2xl overflow-hidden"
                >
                  <div
                    className="animate-border-beam absolute top-1/2 left-1/2 w-[180%] aspect-square"
                    style={{
                      background:
                        'conic-gradient(from 0deg, transparent 0deg 275deg, rgba(16, 185, 129, 0.75) 315deg, rgba(52, 211, 153, 0.95) 345deg, transparent 360deg)',
                    }}
                  />
                </div>

                {/* Inner Obsidian Dashboard Frame */}
                <div className="relative p-3 sm:p-4 rounded-[15px] bg-[#111113]/95 backdrop-blur-md border border-white/10">
                  {/* Window Controls Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-white/10 px-1 sm:px-2 gap-2">
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                      <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                    </div>
                    <span className="text-[10px] sm:text-[11px] text-zinc-400 font-mono truncate">
                      Dashboard — Nitin Sharma (SDE Aspirant)
                    </span>
                  </div>

                  {/* Inner Dashboard Layout Preview */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 mt-3">
                    <div className="hidden sm:block sm:col-span-3 p-2.5 rounded-xl bg-[#09090B] border border-white/10 space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#FAFAFA] mb-2">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                        <span>CareerPilot</span>
                      </div>
                      <div className="space-y-1 text-[10px] text-zinc-400 font-medium">
                        <div className="p-1.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold">
                          Dashboard
                        </div>
                        <div className="p-1.5 rounded-md">Profile</div>
                        <div className="p-1.5 rounded-md">Resume AI</div>
                        <div className="p-1.5 rounded-md">Skill Gaps</div>
                        <div className="p-1.5 rounded-md">Roadmap</div>
                        <div className="p-1.5 rounded-md">DSA Practice</div>
                      </div>
                    </div>

                    <div className="col-span-1 sm:col-span-9 space-y-3">
                      <div className="p-3 rounded-xl bg-[#09090B] border border-white/10 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="text-xs font-semibold text-[#FAFAFA] truncate">
                            Welcome back, Nitin
                          </h4>
                          <p className="text-[10px] text-[#A1A1AA] truncate">
                            Target Role: Software Development Engineer
                          </p>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-medium text-emerald-400 flex-shrink-0">
                          On Track
                        </span>
                      </div>

                      {/* Animated Circular Score Rings */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { label: 'Readiness', val: 78, stroke: '#10B981' },
                          { label: 'Resume', val: 88, stroke: '#34D399' },
                          { label: 'Skill Match', val: 74, stroke: '#10B981' },
                          { label: 'Interview', val: 72, stroke: '#2DD4BF' },
                        ].map((metric) => {
                          const radius = 16;
                          const circumference = 2 * Math.PI * radius;
                          const targetOffset = circumference - (metric.val / 100) * circumference;
                          return (
                            <div
                              key={metric.label}
                              className="p-2.5 rounded-xl bg-[#09090B] border border-white/10 text-center"
                            >
                              <div className="relative w-10 h-10 mx-auto flex items-center justify-center">
                                <svg className="w-10 h-10 -rotate-90" viewBox="0 0 40 40">
                                  <circle
                                    cx="20"
                                    cy="20"
                                    r={radius}
                                    fill="none"
                                    stroke="rgba(255,255,255,0.08)"
                                    strokeWidth="2.5"
                                  />
                                  <circle
                                    cx="20"
                                    cy="20"
                                    r={radius}
                                    fill="none"
                                    stroke={metric.stroke}
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeDasharray={circumference}
                                    strokeDashoffset={metricsMounted ? targetOffset : circumference}
                                    className="transition-all duration-1000 ease-out"
                                  />
                                </svg>
                                <span className="absolute text-[11px] font-bold text-[#FAFAFA]">
                                  {metric.val}
                                </span>
                              </div>
                              <span className="text-[9px] text-[#A1A1AA] font-medium block mt-1.5">
                                {metric.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="p-2.5 rounded-xl bg-[#09090B] border border-white/10">
                          <span className="text-[10px] font-semibold text-zinc-200 block mb-1.5">
                            Priority Skill Gaps
                          </span>
                          <div className="space-y-1 text-[10px]">
                            <div className="flex justify-between text-[#A1A1AA]">
                              <span>System Design</span>
                              <span className="text-amber-400 font-medium">High</span>
                            </div>
                            <div className="flex justify-between text-[#A1A1AA]">
                              <span>Docker</span>
                              <span className="text-emerald-400 font-medium">In Progress</span>
                            </div>
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#09090B] border border-white/10">
                          <span className="text-[10px] font-semibold text-zinc-200 block mb-1.5">
                            AI Roadmap Progress
                          </span>
                          <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden mb-1.5">
                            <div
                              style={{ width: metricsMounted ? '58%' : '0%' }}
                              className="bg-gradient-to-r from-[#10B981] to-[#34D399] h-full transition-all duration-1000 ease-out"
                            />
                          </div>
                          <span className="text-[10px] text-emerald-400 font-medium">
                            Week 2 • 58% Completed
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Tilt3DCard>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* C. MOVING CAREER TRACKS MARQUEE (#roles-marquee) */}
      {/* ========================================================= */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent" />
      <section
        id="roles-marquee"
        className="py-10 bg-zinc-950/70 scroll-mt-24 overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-5 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-emerald-400">
            Role-Tailored Career Tracks
          </span>
          <span className="text-[11px] text-[#A1A1AA] hidden sm:inline">
            Hover any track to pause
          </span>
        </div>

        <div className="relative marquee-container overflow-hidden">
          {/* Left & Right Edge Fade Masks */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-28 bg-gradient-to-r from-[#09090B] to-transparent z-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-28 bg-gradient-to-l from-[#09090B] to-transparent z-10" />

          <div className="marquee-track gap-4 py-1">
            {[...CAREER_TRACKS, ...CAREER_TRACKS].map((track, idx) => {
              const Icon = track.icon;
              return (
                <div
                  key={`${track.title}-${idx}`}
                  style={{ '--beam-delay': `${(idx % 4) * 1.5}s` } as React.CSSProperties}
                  className="emerald-rim-card min-w-[260px] sm:min-w-[300px] flex-shrink-0 p-4 rounded-2xl bg-[#111113]/85 backdrop-blur-md border border-white/10 hover:border-emerald-500/45 transition-all duration-300 flex items-center gap-3.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#FAFAFA] truncate">
                      {track.title}
                    </div>
                    <div className="text-[11px] text-[#A1A1AA] truncate mt-0.5">
                      {track.subtitle}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* D. AUTHENTIC PRODUCT HIGHLIGHTS STRIP */}
      {/* ========================================================= */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent" />
      <section className="py-10 px-4 sm:px-6 lg:px-8 bg-zinc-950/60">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3.5 p-3 rounded-xl border border-transparent hover:border-white/10 transition-colors"
              >
                <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#FAFAFA]">{item.title}</h3>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ========================================================= */}
      {/* E. FEATURES BENTO GRID WITH 3D TILT (#features) */}
      {/* ========================================================= */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent" />
      <section id="features" className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <RevealSection className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-widest block mb-2">
              Platform Capabilities
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#FAFAFA]">
              Everything You Need to Succeed
            </h2>
            <p className="text-sm text-[#A1A1AA] mt-3">
              A unified workspace connecting resume diagnostics, skill gap tracking, DSA practice, and AI mentorship.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  style={{ '--beam-delay': `${(idx % 3) * 1.5}s` } as React.CSSProperties}
                  className="emerald-rim-card rounded-2xl overflow-hidden"
                >
                  <Tilt3DCard
                    maxTilt={7}
                    className="h-full p-6 rounded-2xl bg-zinc-900/60 backdrop-blur-md border border-white/10 hover:border-emerald-500/40 transition-colors"
                  >
                    <div
                      style={{ transform: 'translateZ(20px)' }}
                      className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-5"
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-semibold tracking-tight text-[#FAFAFA] mb-2">
                      {feat.title}
                    </h3>
                    <p className="text-xs sm:text-sm leading-relaxed text-[#A1A1AA]">
                      {feat.desc}
                    </p>
                  </Tilt3DCard>
                </div>
              );
            })}
          </div>
        </RevealSection>
      </section>

      {/* ========================================================= */}
      {/* F. HOW IT WORKS — INTERACTIVE 3D CARD SHOWCASE (#how-it-works) */}
      {/* ========================================================= */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent" />
      <section
        id="how-it-works"
        className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8 bg-zinc-950/40 scroll-mt-24"
      >
        <RevealSection className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-widest block mb-2">
              How It Works
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#FAFAFA]">
              Four Steps to Interview Readiness
            </h2>
            <p className="text-sm text-[#A1A1AA] mt-3">
              Every module feeds directly into your readiness score and adapts your next milestone automatically.
            </p>
          </div>

          <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 group/steps">
            <div className="hidden lg:block absolute top-14 left-[12%] right-[12%] h-px bg-white/10 pointer-events-none overflow-hidden">
              <div className="w-full h-full bg-gradient-to-r from-emerald-500/20 via-emerald-400/50 to-emerald-500/20 opacity-60 group-hover/steps:opacity-100 transition-opacity duration-500" />
              <div className="animate-connector-pulse absolute top-0 left-0 h-full w-1/3 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_12px_rgba(52,211,153,0.9)]" />
            </div>

            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  style={{ '--beam-delay': `${idx * 1.4}s` } as React.CSSProperties}
                  className="emerald-rim-card rounded-2xl overflow-hidden"
                >
                  <Tilt3DCard
                    maxTilt={8}
                    className="h-full p-5 rounded-2xl bg-[#111113]/90 backdrop-blur-md border border-white/10 hover:border-emerald-500/45 flex flex-col justify-between gap-5"
                  >
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div
                        style={{ transform: 'translateZ(20px)' }}
                        className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shadow-[0_0_18px_-4px_rgba(16,185,129,0.45)]"
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <span
                        style={{ transform: 'translateZ(20px)' }}
                        className="px-2.5 py-1 rounded-full bg-[#09090B] border border-emerald-500/30 text-[11px] font-bold text-emerald-400 font-mono"
                      >
                        {step.num}
                      </span>
                    </div>

                    <h3 className="text-base font-semibold tracking-tight text-[#FAFAFA] mb-1.5">
                      {step.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#A1A1AA]">
                      {step.desc}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-[#09090B] border border-white/10">
                    {step.previewType === 'ats' && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-zinc-400">ATS Score</span>
                          <span className="text-emerald-400 font-semibold">88%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                          <div className="h-full w-[88%] bg-gradient-to-r from-[#10B981] to-[#34D399]" />
                        </div>
                      </div>
                    )}

                    {step.previewType === 'skills' && (
                      <div className="flex flex-wrap gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-medium">
                          React ✓
                        </span>
                        <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] font-medium">
                          + Docker
                        </span>
                        <span className="px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[10px] font-medium">
                          + SQL
                        </span>
                      </div>
                    )}

                    {step.previewType === 'roadmap' && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-zinc-300 font-medium flex items-center gap-1">
                            <Unlock className="w-3 h-3 text-emerald-400" /> Week 2 Unlocked
                          </span>
                          <span className="text-emerald-400 font-semibold">58%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                          <div className="h-full w-[58%] bg-gradient-to-r from-[#10B981] to-[#34D399]" />
                        </div>
                      </div>
                    )}

                    {step.previewType === 'interview' && (
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-zinc-400">Mock Score</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold text-emerald-400">
                          84 / 100
                        </span>
                      </div>
                    )}
                  </div>
                </Tilt3DCard>
                </div>
              );
            })}
          </div>
        </RevealSection>
      </section>

      {/* ========================================================= */}
      {/* G. RESUME INTELLIGENCE SHOWCASE (#resume-ai) */}
      {/* ========================================================= */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent" />
      <section id="resume-ai" className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <RevealSection className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-center">
          <div className="space-y-5">
            <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-widest block">
              Resume Intelligence
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#FAFAFA]">
              Your Resume, Analyzed by AI
            </h2>
            <p className="text-sm leading-relaxed text-[#A1A1AA]">
              Get an objective ATS score, keyword coverage breakdown, and tailored bullet-point improvements before you apply.
            </p>

            <div className="space-y-3 pt-1 text-xs sm:text-sm font-medium text-zinc-200">
              {[
                'ATS Score & Formatting Diagnostics',
                'Target Job Description Keyword Match',
                'Missing Technical Skills Detection',
                'Actionable Bullet-Point Rewrites',
              ].map((item) => (
                <div key={item} className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="pt-4">
              <Link
                to="/resume"
                className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#10B981] to-[#34D399] text-zinc-950 font-semibold text-xs sm:text-sm inline-flex items-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_24px_-6px_rgba(16,185,129,0.55)] hover:brightness-110 transition-all duration-300"
              >
                <UploadCloud className="w-4 h-4" />
                Analyze My Resume
              </Link>
            </div>
          </div>

          <div>
            <div
              style={{ '--beam-delay': '1.2s' } as React.CSSProperties}
              className="emerald-rim-card p-4 sm:p-6 rounded-2xl bg-zinc-900/60 backdrop-blur-md border border-white/10 hover:border-emerald-500/35 transition-colors overflow-hidden"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-5 p-4 rounded-xl bg-[#09090B] border border-white/10 text-[10px] text-[#A1A1AA] space-y-2.5">
                  <div>
                    <div className="font-semibold text-[#FAFAFA] text-xs">
                      Nitin Sharma
                    </div>
                    <div className="text-emerald-400 font-medium">
                      Software Development Engineer
                    </div>
                  </div>
                  <p className="leading-relaxed">
                    Computer Science undergraduate experienced in React, Node.js, TypeScript, and SQL. Focused on building reliable full-stack systems.
                  </p>
                  <div className="border-t border-white/10 pt-2.5 space-y-1">
                    <span className="font-semibold text-zinc-200 block">
                      Key Projects
                    </span>
                    <p>
                      CloudTask API: Built RESTful services with Node.js, Redis caching, and PostgreSQL.
                    </p>
                  </div>
                </div>

                <div className="sm:col-span-7 space-y-3.5">
                  <div className="p-3.5 rounded-xl bg-[#09090B] border border-white/10 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] text-[#A1A1AA] font-medium uppercase tracking-wider block">
                        ATS Readiness Score
                      </span>
                      <span className="text-xs font-semibold text-emerald-400 mt-0.5 block">
                        Strong foundation — add cloud metrics to reach 90+
                      </span>
                    </div>
                    <div className="w-12 h-12 rounded-full border-2 border-emerald-400 text-xs font-bold text-[#FAFAFA] flex items-center justify-center flex-shrink-0 shadow-[0_0_20px_-6px_rgba(16,185,129,0.6)]">
                      88
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#09090B] border border-white/10">
                    <div className="flex justify-between text-xs font-medium mb-2">
                      <span className="text-zinc-200">Matched Role Keywords</span>
                      <span className="text-emerald-400 font-semibold">
                        19 / 24 <span className="text-[10px] text-[#A1A1AA]">(79%)</span>
                      </span>
                    </div>
                    <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-[#10B981] to-[#34D399] h-full w-[79%]" />
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#09090B] border border-white/10">
                    <span className="text-[10px] font-semibold text-[#A1A1AA] uppercase tracking-wider block mb-2">
                      Recommended Keywords to Add
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {['Docker', 'System Design', 'CI/CD', 'AWS'].map((skill) => (
                        <span
                          key={skill}
                          className="px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[10px] font-medium"
                        >
                          + {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* ========================================================= */}
      {/* H. UPGRADED 2-COLUMN SAAS FAQ SECTION (#faq) */}
      {/* ========================================================= */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent" />
      <section
        id="faq"
        className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8 bg-zinc-950/40 scroll-mt-24"
      >
        <RevealSection className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-start">
          {/* Left Column: Sticky on desktop only */}
          <div className="lg:sticky lg:top-28 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-semibold text-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Got Questions?
            </div>

            <div className="space-y-3">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#FAFAFA]">
                Everything You Need to Know
              </h2>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Clear answers on how CareerPilot AI evaluates your resume, tracks skill gaps, and builds your placement roadmap.
              </p>
            </div>

            <div
              style={{ '--beam-delay': '0.8s' } as React.CSSProperties}
              className="emerald-rim-card p-5 rounded-2xl bg-[#111113]/90 border border-white/10 hover:border-emerald-500/35 transition-colors space-y-3 overflow-hidden"
            >
              <div className="text-sm font-semibold text-[#FAFAFA]">
                Still unsure?
              </div>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                Jump in with a free student account and see your personalized skill gap and ATS readiness in under two minutes.
              </p>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#10B981] to-[#34D399] text-zinc-950 font-semibold text-xs hover:brightness-110 transition-all duration-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_24px_-6px_rgba(16,185,129,0.5)]"
              >
                Try CareerPilot Free <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Right Column: Interactive Accordion Cards */}
          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  style={{ '--beam-delay': `${(idx % 3) * 1.6}s` } as React.CSSProperties}
                  className={`emerald-rim-card rounded-xl bg-[#111113]/90 border transition-all duration-200 overflow-hidden ${
                    isOpen
                      ? 'border-emerald-500/40 border-l-2 border-l-emerald-400 shadow-[0_0_28px_-12px_rgba(16,185,129,0.3)]'
                      : 'border-white/10 hover:border-white/20'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 flex items-center justify-between text-left gap-4"
                  >
                    <span className="text-sm font-semibold text-[#FAFAFA]">
                      {item.q}
                    </span>
                    <span
                      className={`w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center flex-shrink-0 transition-transform duration-300 ${
                        isOpen ? 'rotate-45 bg-emerald-500/20' : ''
                      }`}
                    >
                      <Plus className="w-4 h-4 text-emerald-400" />
                    </span>
                  </button>

                  <div
                    className={`grid transition-all duration-300 ease-out ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="px-5 pb-4 pt-1 text-xs sm:text-sm leading-relaxed text-[#A1A1AA]">
                        {item.a}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </RevealSection>
      </section>

      {/* ========================================================= */}
      {/* I. FINAL CTA BANNER */}
      {/* ========================================================= */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent" />
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <RevealSection className="max-w-5xl mx-auto">
          <div
            style={{ '--beam-delay': '0.5s' } as React.CSSProperties}
            className="emerald-rim-card p-8 sm:p-12 rounded-2xl bg-[#111113] border border-white/10 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-8"
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 80% 50%, rgba(16, 185, 129, 0.15) 0%, transparent 60%)',
              }}
            />

            <div className="max-w-xl space-y-2.5 relative z-10 text-center md:text-left">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" /> Start Today
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAFAFA]">
                Ready to Build Your Career Readiness?
              </h2>
              <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">
                Create your free account, analyze your resume, and get a personalized 3-week AI roadmap in minutes.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 relative z-10 flex-shrink-0">
              <Link
                to="/register"
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#10B981] to-[#34D399] text-zinc-950 font-semibold text-xs sm:text-sm inline-flex items-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_28px_-6px_rgba(16,185,129,0.65)] hover:brightness-110 transition-all duration-300"
              >
                Get Started Free <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="px-5 py-3 rounded-xl bg-zinc-900/80 border border-white/10 text-zinc-200 hover:border-emerald-500/40 hover:text-white font-medium text-xs sm:text-sm transition-all duration-300"
              >
                Log in
              </Link>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* ========================================================= */}
      {/* J. INDUSTRY-LEVEL 4-COLUMN SAAS FOOTER */}
      {/* ========================================================= */}
      <footer className="border-t border-white/10 pt-14 pb-8 px-4 sm:px-6 lg:px-8 bg-[#09090B]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-12 border-b border-white/10">
          <div className="space-y-4">
            <Link to="/" className="inline-block">
              <CareerPilotLogo />
            </Link>
            <p className="text-xs sm:text-sm text-[#A1A1AA] max-w-sm leading-relaxed">
              Helping engineering students bridge skill gaps, optimize resumes, and master interviews with adaptive AI guidance.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-medium text-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                All Systems Operational
              </span>

              <div className="flex items-center gap-2.5 text-[#A1A1AA]">
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub"
                  className="p-1.5 rounded-lg border border-white/10 hover:border-emerald-500/40 hover:text-[#FAFAFA] transition-colors"
                >
                  <Github className="w-3.5 h-3.5" />
                </a>
                <a
                  href="https://linkedin.com"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn"
                  className="p-1.5 rounded-lg border border-white/10 hover:border-emerald-500/40 hover:text-[#FAFAFA] transition-colors"
                >
                  <Linkedin className="w-3.5 h-3.5" />
                </a>
                <a
                  href="https://x.com"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="X"
                  className="p-1.5 rounded-lg border border-white/10 hover:border-emerald-500/40 hover:text-[#FAFAFA] transition-colors"
                >
                  <Twitter className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#FAFAFA]">
              Platform
            </h4>
            <ul className="space-y-2.5 text-xs text-[#A1A1AA]">
              <li>
                <a href="#features" className="hover:text-emerald-400 transition-colors">
                  Features
                </a>
              </li>
              <li>
                <a href="#resume-ai" className="hover:text-emerald-400 transition-colors">
                  Resume AI
                </a>
              </li>
              <li>
                <a href="#roles-marquee" className="hover:text-emerald-400 transition-colors">
                  Career Tracks
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-emerald-400 transition-colors">
                  AI Roadmap
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#FAFAFA]">
              How It Works
            </h4>
            <ul className="space-y-2.5 text-xs text-[#A1A1AA]">
              <li>
                <a href="#how-it-works" className="hover:text-emerald-400 transition-colors">
                  4-Step Workflow
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-emerald-400 transition-colors">
                  FAQ
                </a>
              </li>
              <li>
                <Link to="/register" className="hover:text-emerald-400 transition-colors">
                  Get Started Free
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-emerald-400 transition-colors">
                  Student Login
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <div className="p-4 rounded-2xl bg-[#111113]/90 border border-white/10 hover:border-emerald-500/35 transition-colors space-y-3">
              <div className="text-xs font-semibold text-[#FAFAFA]">
                Ready to check your ATS score?
              </div>
              <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
                Upload your resume or start onboarding to generate your personalized career plan.
              </p>
              <Link
                to="/register"
                className="w-full py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-[#10B981] to-[#34D399] text-zinc-950 font-semibold text-xs inline-flex items-center justify-center gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] hover:brightness-110 transition-all duration-300"
              >
                Launch CareerPilot <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex flex-wrap items-center gap-3">
            <span>© 2026 CareerPilot AI</span>
            <span className="text-zinc-700">•</span>
            <span>Built for Engineering Placements</span>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-medium text-emerald-300">
            <Sparkles className="w-3 h-3 text-emerald-400" />
            Powered by Google Gemini AI
          </span>
        </div>
      </footer>

      {/* ========================================================= */}
      {/* K. FLOATING SCROLL-TO-TOP EMERALD GLASS BUTTON */}
      {/* ========================================================= */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Scroll to top"
        className={`fixed bottom-6 right-6 z-40 p-3 rounded-xl bg-[#111113]/90 backdrop-blur-md border border-emerald-500/35 text-emerald-400 shadow-[0_10px_30px_-8px_rgba(16,185,129,0.45)] hover:border-emerald-400 hover:bg-emerald-500/15 transition-all duration-300 ${
          showScrollTop
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <ArrowUp className="w-4 h-4" />
      </button>
    </div>
  );
};

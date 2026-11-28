import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Sparkles, 
  ArrowRight, 
  Play, 
  CheckCircle2, 
  FileText, 
  Target, 
  Map, 
  Code2, 
  Mic, 
  Bot, 
  ClipboardCheck, 
  Lightbulb, 
  TrendingUp, 
  Rocket, 
  Smile, 
  Trophy, 
  Star,
  Sun,
  Moon,
  Hexagon,
  Twitter,
  Linkedin,
  Github,
  MessageSquare
} from 'lucide-react';
import { motion } from 'framer-motion';

export const LandingPage: React.FC = () => {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const isDark = theme === 'dark';

  return (
    <div className={`min-h-screen transition-colors duration-300 font-sans selection:bg-brand-500 selection:text-white ${
      isDark ? 'bg-[#070a12] text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      
      {/* ========================================================= */}
      {/* TOP NAVBAR */}
      {/* ========================================================= */}
      <nav className={`border-b fixed top-0 w-full z-50 transition-colors backdrop-blur-xl ${
        isDark ? 'border-slate-800/80 bg-[#070a12]/80' : 'border-slate-200 bg-white/80'
      }`}>
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 via-sky-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-brand-500/20">
              <Hexagon className="w-5 h-5 text-white fill-white/20" />
            </div>
            <span className={`font-extrabold text-xl tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
              CareerPilot <span className="text-brand-500">AI</span>
            </span>
          </Link>

          {/* Nav Links */}
          <div className={`hidden md:flex items-center gap-8 text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            <a href="#features" className="hover:text-brand-500 transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-brand-500 transition-colors">How It Works</a>
            <a href="#mentor" className="hover:text-brand-500 transition-colors">AI Mentor</a>
            <a href="#pricing" className="hover:text-brand-500 transition-colors">Pricing</a>
            <a href="#about" className="hover:text-brand-500 transition-colors">About</a>
          </div>

          {/* Actions: Theme Toggle + Login + Get Started */}
          <div className="flex items-center gap-3">
            {/* Dark/Light Mode Theme Switcher */}
            <button
              onClick={toggleTheme}
              title={`Switch to ${isDark ? 'Light' : 'Dark'} Mode`}
              className={`p-2 rounded-xl border transition-all ${
                isDark 
                  ? 'bg-slate-900 border-slate-800 text-amber-400 hover:bg-slate-800' 
                  : 'bg-slate-100 border-slate-300 text-indigo-600 hover:bg-slate-200'
              }`}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <Link
              to="/login"
              className={`text-xs font-bold px-3.5 py-2 hover:text-brand-500 transition-colors ${
                isDark ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              Log in
            </Link>

            <Link
              to="/register"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 text-white text-xs font-bold shadow-md shadow-brand-600/30 hover:opacity-95 transition-opacity"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </nav>

      {/* ========================================================= */}
      {/* SECTION 1: HERO SECTION */}
      {/* ========================================================= */}
      <section className="pt-32 pb-20 px-6 relative overflow-hidden">
        {/* Glow Effects */}
        <div className="absolute top-20 left-1/4 w-[400px] h-[400px] bg-brand-500/10 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute top-40 right-10 w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-[140px] pointer-events-none" />

        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-12 items-center">
          {/* Hero Left Content (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-[11px] font-bold ${
              isDark ? 'bg-brand-500/10 border-brand-500/20 text-brand-300' : 'bg-brand-50 border-brand-200 text-brand-700'
            }`}>
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              <span>AI-POWERED CAREER INTELLIGENCE</span>
            </div>

            <h1 className={`text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}>
              From Career Confusion to{' '}
              <span className="bg-gradient-to-r from-brand-500 via-purple-500 to-indigo-500 bg-clip-text text-transparent">
                Career Readiness.
              </span>
            </h1>

            <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              CareerPilot AI analyzes your skills, identifies gaps, builds personalized roadmaps and helps you practice, evaluate and grow—continuously.
            </p>

            <div className="flex items-center gap-3 pt-2">
              <Link
                to="/register"
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-brand-600/30 hover:scale-[1.02] transition-all"
              >
                Start Your Career Journey <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                to="/login"
                className={`px-5 py-3 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${
                  isDark 
                    ? 'bg-slate-900/80 border-slate-800 text-slate-300 hover:bg-slate-800' 
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Play className="w-3.5 h-3.5 fill-current" /> Explore CareerPilot
              </Link>
            </div>

            {/* Feature Bullets */}
            <div className={`flex flex-wrap items-center gap-4 text-[11px] font-semibold pt-4 ${
              isDark ? 'text-slate-400' : 'text-slate-500'
            }`}>
              <span className="flex items-center gap-1.5">⚙ AI-Powered</span>
              <span className="flex items-center gap-1.5">📜 Personalized Roadmaps</span>
              <span className="flex items-center gap-1.5">🔄 Continuous Growth</span>
            </div>
          </div>

          {/* Hero Right Mockup Preview (7 Cols) */}
          <div className="lg:col-span-7 relative">
            <div className={`p-4 rounded-3xl border shadow-2xl transition-all ${
              isDark 
                ? 'bg-slate-900/90 border-slate-800 shadow-black/80' 
                : 'bg-slate-900 border-slate-800 shadow-2xl'
            }`}>
              {/* Window Controls Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 px-2">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                </div>
                <span className="text-[10px] text-slate-500 font-mono">Dashboard — Abhay Kumar (SDE Aspirant)</span>
              </div>

              {/* Inner Dashboard Layout Preview */}
              <div className="grid grid-cols-12 gap-3 mt-3">
                {/* Mini Sidebar Preview (3 cols) */}
                <div className="col-span-3 p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white mb-2">
                    <Hexagon className="w-3.5 h-3.5 text-brand-400" /> Dashboard
                  </div>
                  <div className="space-y-1 text-[10px] text-slate-400 font-medium">
                    <div className="p-1.5 rounded bg-brand-600 text-white font-semibold">Dashboard</div>
                    <div className="p-1.5 rounded hover:bg-slate-900">Profile</div>
                    <div className="p-1.5 rounded hover:bg-slate-900">Resume</div>
                    <div className="p-1.5 rounded hover:bg-slate-900">Skills</div>
                    <div className="p-1.5 rounded hover:bg-slate-900">Roadmap</div>
                    <div className="p-1.5 rounded hover:bg-slate-900">DSA Practice</div>
                  </div>
                </div>

                {/* Main Dashboard Preview (9 cols) */}
                <div className="col-span-9 space-y-3">
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-white">Welcome back, Alex! 👋</h4>
                      <p className="text-[10px] text-slate-400">Here's your career overview for today.</p>
                    </div>
                  </div>

                  {/* 4 Rings Row */}
                  <div className="grid grid-cols-4 gap-2">
                    <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-center">
                      <div className="w-8 h-8 rounded-full border-2 border-emerald-500 text-[10px] font-bold text-white flex items-center justify-center mx-auto">72</div>
                      <span className="text-[8px] text-emerald-400 font-bold block mt-1">Readiness</span>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-center">
                      <div className="w-8 h-8 rounded-full border-2 border-sky-500 text-[10px] font-bold text-white flex items-center justify-center mx-auto">76</div>
                      <span className="text-[8px] text-sky-400 font-bold block mt-1">Resume</span>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-center">
                      <div className="w-8 h-8 rounded-full border-2 border-purple-500 text-[10px] font-bold text-white flex items-center justify-center mx-auto">78</div>
                      <span className="text-[8px] text-purple-400 font-bold block mt-1">Skill Match</span>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-center">
                      <div className="w-8 h-8 rounded-full border-2 border-amber-500 text-[10px] font-bold text-white flex items-center justify-center mx-auto">72</div>
                      <span className="text-[8px] text-amber-400 font-bold block mt-1">Interview</span>
                    </div>
                  </div>

                  {/* 2 Subcards */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80">
                      <span className="text-[9px] font-bold text-slate-300 block mb-1">Top Skill Gaps</span>
                      <div className="space-y-1 text-[9px]">
                        <div className="flex justify-between text-slate-400"><span>DP</span><span className="text-rose-400 font-bold">High</span></div>
                        <div className="flex justify-between text-slate-400"><span>SQL</span><span className="text-rose-400 font-bold">High</span></div>
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80">
                      <span className="text-[9px] font-bold text-slate-300 block mb-1">Current Roadmap</span>
                      <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mb-1">
                        <div className="bg-brand-500 h-full w-[45%]" />
                      </div>
                      <span className="text-[8px] text-brand-400 font-semibold">45% Completed</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 2: FEATURES GRID */}
      {/* ========================================================= */}
      <section id="features" className={`py-20 px-6 transition-colors border-t ${
        isDark ? 'bg-slate-950/60 border-slate-800/80' : 'bg-slate-100/70 border-slate-200'
      }`}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold text-brand-500 uppercase tracking-widest block mb-2">
              ONE PLATFORM. YOUR ENTIRE CAREER JOURNEY.
            </span>
            <h2 className={`text-3xl sm:text-4xl font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Everything You Need to Succeed
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: FileText,
                title: 'Resume Intelligence',
                desc: 'AI-powered resume analysis, ATS scoring and JD matching with smart suggestions.',
                colorBg: 'bg-purple-500/10 text-purple-400'
              },
              {
                icon: Target,
                title: 'Skill Gap Analysis',
                desc: 'Identify your weak areas and get priority skills to focus on.',
                colorBg: 'bg-rose-500/10 text-rose-400'
              },
              {
                icon: Map,
                title: 'Personalized Roadmap',
                desc: 'Get a step-by-step roadmap that adapts to your progress and goals.',
                colorBg: 'bg-emerald-500/10 text-emerald-400'
              },
              {
                icon: Code2,
                title: 'DSA Practice',
                desc: 'Curated problems, topic-wise practice and performance tracking.',
                colorBg: 'bg-sky-500/10 text-sky-400'
              },
              {
                icon: Mic,
                title: 'Mock Interview',
                desc: 'AI-powered mock interviews with detailed feedback and improvement tips.',
                colorBg: 'bg-amber-500/10 text-amber-400'
              },
              {
                icon: Bot,
                title: 'AI Career Mentor',
                desc: 'Your personal AI mentor available 24/7 to guide your career journey.',
                colorBg: 'bg-purple-500/10 text-purple-400'
              }
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className={`p-6 rounded-2xl border transition-all duration-300 hover:-translate-y-1 ${
                    isDark 
                      ? 'bg-slate-900/80 border-slate-800/80 hover:border-slate-700' 
                      : 'bg-white border-slate-200 shadow-md hover:shadow-lg'
                  }`}
                >
                  <div className={`w-12 h-12 rounded-2xl ${feat.colorBg} flex items-center justify-center mb-5`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className={`text-base font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {feat.title}
                  </h3>
                  <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 3: HOW IT WORKS (Continuous Journey of Growth) */}
      {/* ========================================================= */}
      <section id="how-it-works" className="py-20 px-6 relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold text-brand-500 uppercase tracking-widest block mb-2">
              HOW CAREERPILOT WORKS
            </span>
            <h2 className={`text-3xl sm:text-4xl font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              A Continuous Journey of Growth
            </h2>
          </div>

          {/* 6 Step Nodes Row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 relative">
            {[
              { num: '01', title: 'Analyze', desc: 'We analyze your resume, skills, experience and target role.', icon: ClipboardCheck, iconBg: 'bg-sky-500/10 text-sky-400' },
              { num: '02', title: 'Identify', desc: 'Identify skill gaps and areas that need improvement.', icon: Target, iconBg: 'bg-rose-500/10 text-rose-400' },
              { num: '03', title: 'Recommend', desc: 'Get personalized roadmap and learning recommendations.', icon: Lightbulb, iconBg: 'bg-amber-500/10 text-amber-400' },
              { num: '04', title: 'Practice', desc: 'Practice DSA, complete tasks and build your skills.', icon: Code2, iconBg: 'bg-purple-500/10 text-purple-400' },
              { num: '05', title: 'Evaluate', desc: 'Take assessments and mock interviews to evaluate yourself.', icon: TrendingUp, iconBg: 'bg-indigo-500/10 text-indigo-400' },
              { num: '06', title: 'Adapt', desc: 'Roadmap updates automatically based on your performance.', icon: Rocket, iconBg: 'bg-emerald-500/10 text-emerald-400' },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className={`p-4 rounded-2xl border text-center flex flex-col justify-between items-center transition-all ${
                    isDark 
                      ? 'bg-slate-900/80 border-slate-800/80 hover:border-slate-700' 
                      : 'bg-white border-slate-200 shadow-sm hover:shadow-md'
                  }`}
                >
                  <div className={`w-12 h-12 rounded-full ${step.iconBg} flex items-center justify-center mb-3`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-400 text-[10px] font-bold mb-1">
                    {step.num}
                  </span>
                  <h4 className={`text-xs font-bold mb-1.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {step.title}
                  </h4>
                  <p className={`text-[10px] leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Highlight pill banner */}
          <div className="mt-8 text-center">
            <div className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full border text-xs font-semibold ${
              isDark ? 'bg-purple-500/10 border-purple-500/20 text-purple-300' : 'bg-purple-50 border-purple-200 text-purple-700'
            }`}>
              <Sparkles className="w-4 h-4 text-purple-500" />
              <span>Your career plan evolves as your performance changes.</span>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 4: RESUME INTELLIGENCE SPOTLIGHT */}
      {/* ========================================================= */}
      <section className={`py-20 px-6 border-t ${
        isDark ? 'bg-slate-950/60 border-slate-800/80' : 'bg-slate-100/70 border-slate-200'
      }`}>
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-12 items-center">
          {/* Left Column (5 Cols) */}
          <div className="lg:col-span-5 space-y-5">
            <span className="text-xs font-bold text-brand-500 uppercase tracking-widest block">
              RESUME INTELLIGENCE
            </span>
            <h2 className={`text-3xl sm:text-4xl font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Your Resume, Analyzed by AI
            </h2>
            <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Get detailed analysis, ATS score, keyword match and improvement suggestions to make your resume stand out.
            </p>

            <div className="space-y-2.5 pt-2 text-xs font-semibold">
              <div className="flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="w-4 h-4" /> <span>ATS Score & Resume Quality</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="w-4 h-4" /> <span>Job Description Matching</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="w-4 h-4" /> <span>Missing Skills Detection</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="w-4 h-4" /> <span>Actionable Improvement Tips</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="w-4 h-4" /> <span>AI Resume Generator</span>
              </div>
            </div>

            <div className="pt-4">
              <Link
                to="/resume"
                className="px-5 py-3 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 text-white font-bold text-xs inline-flex items-center gap-2 shadow-lg shadow-brand-600/30"
              >
                Analyze My Resume 📤
              </Link>
            </div>
          </div>

          {/* Right Column: Resume Analysis Mockup Card (7 Cols) */}
          <div className="lg:col-span-7">
            <div className={`p-6 rounded-3xl border shadow-xl ${
              isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'
            }`}>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                {/* Left Mini Document (5 cols) */}
                <div className="sm:col-span-5 p-3 rounded-xl bg-slate-950 border border-slate-800 text-[9px] text-slate-400 space-y-2">
                  <div className="font-bold text-white text-xs">Abhay Kumar</div>
                  <div className="text-brand-400">Software Developer</div>
                  <p className="line-clamp-4 leading-normal">
                    Computer Science graduate with experience in React, Node.js, and SQL. Looking for an entry-level SDE role to build scalable web applications.
                  </p>
                  <div className="border-t border-slate-800 pt-2 space-y-1">
                    <span className="font-bold text-slate-300 block">Projects</span>
                    <p className="line-clamp-2">E-commerce Platform: Built with React & Node</p>
                  </div>
                </div>

                {/* Right Analysis Details (7 cols) */}
                <div className="sm:col-span-7 space-y-4">
                  {/* ATS Ring & Status */}
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold block">ATS Score</span>
                      <span className="text-xs font-bold text-emerald-400">Your resume is good but has room for improvement.</span>
                    </div>
                    <div className="w-12 h-12 rounded-full border-4 border-emerald-500 text-xs font-extrabold text-white flex items-center justify-center flex-shrink-0">
                      76
                    </div>
                  </div>

                  {/* Matched Skills Bar */}
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-slate-300">Matched Skills</span>
                      <span className="text-brand-400 font-bold">18 / 25 <span className="text-[10px] text-slate-400">(72%)</span></span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div className="bg-brand-500 h-full w-[72%]" />
                    </div>
                  </div>

                  {/* Missing Skills Pill Tags */}
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 block mb-2">Missing Skills</span>
                    <div className="flex flex-wrap gap-1.5">
                      {['SQL', 'Docker', 'System Design', 'AWS', 'Kubernetes'].map(skill => (
                        <span key={skill} className="px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] font-semibold">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 5: STATS BANNER */}
      {/* ========================================================= */}
      <section className={`py-12 px-6 border-y ${
        isDark ? 'bg-slate-900/60 border-slate-800/80' : 'bg-slate-900 text-white border-slate-800'
      }`}>
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div>
            <div className="text-3xl font-extrabold text-white flex items-center justify-center gap-2">
              <Smile className="w-6 h-6 text-purple-400" /> 10K+
            </div>
            <p className="text-xs text-slate-400 font-semibold mt-1">Active Learners</p>
          </div>

          <div>
            <div className="text-3xl font-extrabold text-white flex items-center justify-center gap-2">
              <TrendingUp className="w-6 h-6 text-sky-400" /> 95%
            </div>
            <p className="text-xs text-slate-400 font-semibold mt-1">Satisfaction Rate</p>
          </div>

          <div>
            <div className="text-3xl font-extrabold text-white flex items-center justify-center gap-2">
              <Trophy className="w-6 h-6 text-amber-400" /> 500K+
            </div>
            <p className="text-xs text-slate-400 font-semibold mt-1">Problems Solved</p>
          </div>

          <div>
            <div className="text-3xl font-extrabold text-white flex items-center justify-center gap-2">
              <Rocket className="w-6 h-6 text-emerald-400" /> 85%
            </div>
            <p className="text-xs text-slate-400 font-semibold mt-1">Career Growth Rate</p>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 6: TESTIMONIALS */}
      {/* ========================================================= */}
      <section className="py-20 px-6 relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold text-brand-500 uppercase tracking-widest block mb-2">
              TRUSTED BY LEARNERS
            </span>
            <h2 className={`text-3xl sm:text-4xl font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Loved by Students Like You
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                name: 'Rohit Sharma',
                role: 'B.Tech CSE, 3rd Year',
                quote: 'CareerPilot AI helped me identify my weak areas and the roadmap kept me consistent. I cracked my SDE internship!',
                avatarBg: 'bg-emerald-500'
              },
              {
                name: 'Sneha Patil',
                role: 'B.Tech IT, 4th Year',
                quote: 'The AI mentor feels like a real coach. It understands my progress and tells me exactly what to do next.',
                avatarBg: 'bg-purple-500'
              },
              {
                name: 'Aman Verma',
                role: 'B.Tech ECE, Final Year',
                quote: 'From resume analysis to mock interviews, everything in one platform. Super helpful!',
                avatarBg: 'bg-sky-500'
              }
            ].map((testi) => (
              <div
                key={testi.name}
                className={`p-6 rounded-2xl border flex flex-col justify-between transition-all ${
                  isDark 
                    ? 'bg-slate-900/80 border-slate-800/80 hover:border-slate-700' 
                    : 'bg-white border-slate-200 shadow-md hover:shadow-lg'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1 text-amber-400 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className={`text-xs leading-relaxed italic ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    "{testi.quote}"
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-6">
                  <div className={`w-9 h-9 rounded-full ${testi.avatarBg} text-white font-bold text-xs flex items-center justify-center shadow`}>
                    {testi.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className={`text-xs font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {testi.name}
                    </h4>
                    <p className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {testi.role}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 7: CTA BANNER */}
      {/* ========================================================= */}
      <section className="py-16 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="p-10 rounded-3xl bg-gradient-to-r from-brand-600 via-purple-600 to-indigo-600 text-white relative overflow-hidden shadow-2xl flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="max-w-xl space-y-3 relative z-10">
              <h2 className="text-3xl font-extrabold tracking-tight">Ready to Transform Your Career?</h2>
              <p className="text-xs sm:text-sm text-purple-100 leading-relaxed">
                Join thousands of students who are already on their path to career success with CareerPilot AI.
              </p>
            </div>

            <div className="flex items-center gap-3 relative z-10 flex-shrink-0">
              <Link
                to="/register"
                className="px-6 py-3 rounded-xl bg-white text-brand-700 font-bold text-xs shadow-lg hover:bg-slate-100 transition-all flex items-center gap-1.5"
              >
                Get Started Free <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/20 transition-all"
              >
                Explore Features
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 8: FOOTER */}
      {/* ========================================================= */}
      <footer className={`border-t py-12 px-6 transition-colors ${
        isDark ? 'bg-slate-950 border-slate-800/80 text-slate-400' : 'bg-slate-900 text-slate-400 border-slate-800'
      }`}>
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
          {/* Logo Column */}
          <div className="col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center">
                <Hexagon className="w-4 h-4 text-white fill-white/20" />
              </div>
              <span className="font-extrabold text-lg text-white">CareerPilot AI</span>
            </div>
            <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
              From Career Confusion to Career Readiness.
            </p>
            <div className="flex items-center gap-3 text-slate-400">
              <a href="#" className="hover:text-white transition"><Twitter className="w-4 h-4" /></a>
              <a href="#" className="hover:text-white transition"><Linkedin className="w-4 h-4" /></a>
              <a href="#" className="hover:text-white transition"><Github className="w-4 h-4" /></a>
              <a href="#" className="hover:text-white transition"><MessageSquare className="w-4 h-4" /></a>
            </div>
          </div>

          {/* Links Columns */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">Product</h4>
            <ul className="space-y-2 text-xs">
              <li><a href="#features" className="hover:text-white transition">Features</a></li>
              <li><a href="#roadmap" className="hover:text-white transition">Roadmap</a></li>
              <li><a href="#mentor" className="hover:text-white transition">AI Mentor</a></li>
              <li><a href="#pricing" className="hover:text-white transition">Pricing</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">Resources</h4>
            <ul className="space-y-2 text-xs">
              <li><a href="#" className="hover:text-white transition">Blog</a></li>
              <li><a href="#" className="hover:text-white transition">Guides</a></li>
              <li><a href="#" className="hover:text-white transition">FAQ</a></li>
              <li><a href="#" className="hover:text-white transition">Documentation</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">Company</h4>
            <ul className="space-y-2 text-xs">
              <li><a href="#" className="hover:text-white transition">About Us</a></li>
              <li><a href="#" className="hover:text-white transition">Contact</a></li>
              <li><a href="#" className="hover:text-white transition">Careers</a></li>
              <li><a href="#" className="hover:text-white transition">Privacy Policy</a></li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto border-t border-slate-800/80 pt-6 text-center text-xs text-slate-500">
          © 2026 CareerPilot AI. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

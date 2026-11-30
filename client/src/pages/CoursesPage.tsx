import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { CourseCard } from '../components/courses/CourseCard';
import { ImportPlaylistModal } from '../components/courses/ImportPlaylistModal';
import { 
  GraduationCap, 
  Plus, 
  Search, 
  Filter, 
  Sparkles, 
  BookOpen, 
  CheckCircle2, 
  Clock, 
  TrendingUp, 
  RefreshCw,
  FolderOpen,
  X,
  ExternalLink,
} from 'lucide-react';
import api from '../services/api';
import { Course, CourseAnalytics, SkillGap } from '../types';

const TRUSTED_PLATFORMS = [
  {
    name: 'GeeksforGeeks (GFG)',
    monogram: 'GFG',
    url: 'https://www.geeksforgeeks.org/',
    desc: 'DSA, Core CS Subjects & Interview Prep',
    topics: ['DSA', 'Core CS', 'Interview Prep'],
  },
  {
    name: 'W3Schools',
    monogram: 'W3',
    url: 'https://www.w3schools.com/',
    desc: 'Fast Web Dev, SQL, JavaScript & Python Docs',
    topics: ['SQL', 'JavaScript', 'Python'],
  },
  {
    name: 'MDN Web Docs',
    monogram: 'MDN',
    url: 'https://developer.mozilla.org/',
    desc: 'Deep JavaScript, Browser APIs & Web Standards',
    topics: ['Web APIs', 'JavaScript', 'CSS'],
  },
  {
    name: 'TakeUForward (Striver A2Z)',
    monogram: 'TUF',
    url: 'https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/',
    desc: 'Structured A2Z DSA Sheet & Patterns',
    topics: ['A2Z Sheet', 'Patterns', 'DP & Graphs'],
  },
];

const AI_COMPANIONS = [
  {
    name: 'Google Gemini',
    monogram: 'G',
    url: 'https://gemini.google.com/',
    desc: 'Concept breakdowns, code reviews & system design walkthroughs',
    topics: ['Code Review', 'System Design', 'Study Plans'],
  },
  {
    name: 'ChatGPT',
    monogram: 'GPT',
    url: 'https://chat.openai.com/',
    desc: 'Interactive debugging, SQL query practice & mock Q&A',
    topics: ['Debugging', 'SQL Practice', 'Mock Q&A'],
  },
  {
    name: 'Claude AI',
    monogram: 'CL',
    url: 'https://claude.ai/',
    desc: 'Clean architecture explanations & long-context doc analysis',
    topics: ['Architecture', 'Docs Analysis', 'Refactoring'],
  },
];

const KPI_CARD_CLASS =
  "relative p-4 rounded-2xl bg-[#111113]/90 backdrop-blur-xl border border-white/[0.09] shadow-[0_16px_40px_-16px_rgba(0,0,0,0.85)] overflow-hidden before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-emerald-400/50 before:to-transparent";

export const CoursesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const topicParam = searchParams.get('topic')?.trim() || '';
  const [courses, setCourses] = useState<Course[]>([]);
  const [analytics, setAnalytics] = useState<CourseAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState<'All' | 'not_started' | 'in_progress' | 'completed'>('All');
  const [sortBy, setSortBy] = useState<'recent' | 'progress_desc' | 'progress_asc' | 'lessons_desc' | 'title_asc'>('recent');

  // Category Edit Modal State
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [newCategory, setNewCategory] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);

  // Free Study Hub & Skill-Gap Shortcuts (always default to 'courses')
  const [activeHubTab, setActiveHubTab] = useState<'courses' | 'library'>('courses');
  const [skillGap, setSkillGap] = useState<SkillGap | null>(null);
  const [selectedGapSkill, setSelectedGapSkill] = useState<string | null>(
    topicParam || null
  );

  useEffect(() => {
    if (topicParam) {
      setSelectedGapSkill(topicParam);
    }
  }, [topicParam]);

  useEffect(() => {
    fetchCoursesAndAnalytics();
    api
      .get('/skills')
      .then((res) => {
        if (res.data?.skillGap) {
          setSkillGap(res.data.skillGap);
        }
      })
      .catch(() => {});
  }, []);

  const fetchCoursesAndAnalytics = async () => {
    setLoading(true);
    try {
      const [coursesRes, analyticsRes] = await Promise.all([
        api.get('/courses'),
        api.get('/courses/analytics/summary')
      ]);

      if (coursesRes.data.success) {
        setCourses(coursesRes.data.courses || []);
      }
      if (analyticsRes.data.success) {
        setAnalytics(analyticsRes.data.analytics || null);
      }
    } catch (err) {
      console.error('Failed to load courses:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshCourse = async (courseId: string) => {
    try {
      const res = await api.post(`/courses/${courseId}/refresh`);
      if (res.data.success && res.data.course) {
        setCourses((prev) =>
          prev.map((c) => (c._id === courseId ? res.data.course : c))
        );
        // Refresh overall analytics
        const aRes = await api.get('/courses/analytics/summary');
        if (aRes.data.success) setAnalytics(aRes.data.analytics);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to refresh playlist metadata');
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    try {
      const res = await api.delete(`/courses/${courseId}`);
      if (res.data.success) {
        setCourses((prev) => prev.filter((c) => c._id !== courseId));
        const aRes = await api.get('/courses/analytics/summary');
        if (aRes.data.success) setAnalytics(aRes.data.analytics);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete course');
    }
  };

  const handleSaveCategory = async () => {
    if (!editingCourse || !newCategory) return;
    setSavingCategory(true);
    try {
      const res = await api.patch(`/courses/${editingCourse._id}`, { category: newCategory });
      if (res.data.success && res.data.course) {
        setCourses((prev) =>
          prev.map((c) => (c._id === editingCourse._id ? res.data.course : c))
        );
        setEditingCourse(null);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update course category');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleImportSuccess = (newCourse: Course) => {
    setCourses((prev) => [newCourse, ...prev]);
    fetchCoursesAndAnalytics();
  };

  // Filter and Sort Courses
  const filteredCourses = useMemo(() => {
    let result = [...courses];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.channelTitle?.toLowerCase().includes(q) ||
          c.category?.toLowerCase().includes(q)
      );
    }

    if (selectedCategory !== 'All') {
      result = result.filter((c) => c.category === selectedCategory);
    }

    if (selectedStatus !== 'All') {
      result = result.filter((c) => c.status === selectedStatus);
    }

    if (sortBy === 'progress_desc') {
      result.sort((a, b) => (b.completionPercentage || 0) - (a.completionPercentage || 0));
    } else if (sortBy === 'progress_asc') {
      result.sort((a, b) => (a.completionPercentage || 0) - (b.completionPercentage || 0));
    } else if (sortBy === 'title_asc') {
      result.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'lessons_desc') {
      result.sort((a, b) => (b.lessons?.length || 0) - (a.lessons?.length || 0));
    } else {
      // Default: recently studied
      result.sort((a, b) => {
        const timeA = a.lastStudiedAt ? new Date(a.lastStudiedAt).getTime() : new Date(a.createdAt).getTime();
        const timeB = b.lastStudiedAt ? new Date(b.lastStudiedAt).getTime() : new Date(b.createdAt).getTime();
        return timeB - timeA;
      });
    }

    return result;
  }, [courses, searchQuery, selectedCategory, selectedStatus, sortBy]);

  // Available categories present in courses
  const allCategories = useMemo(() => {
    const set = new Set<string>();
    courses.forEach((c) => {
      if (c.category) set.add(c.category);
    });
    return Array.from(set);
  }, [courses]);

  const completedCoursesCount = courses.filter(
    (c) => c.status === 'completed' || c.completionPercentage === 100
  ).length;
  const remainingCoursesCount = Math.max(0, courses.length - completedCoursesCount);

  return (
    <div className="min-h-screen bg-[#09090B] flex text-zinc-100">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          title="My Learning Hub"
          subtitle="Organize your learning, focus on every lesson, and track your progress."
        />

        <main className="p-6 max-w-7xl mx-auto w-full space-y-6">
          {/* Top Hub Welcome & Quick Action Bar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold mb-2">
                <GraduationCap className="w-3.5 h-3.5" /> Curated YouTube Courses
              </div>
              <h1 className="font-['Plus_Jakarta_Sans',sans-serif] text-2xl font-bold text-zinc-50 tracking-tight">
                My Learning Hub
              </h1>
              <p className="text-xs text-zinc-400 mt-1">
                Organize your learning, focus on every lesson, and track your progress.
              </p>
            </div>

            <button
              onClick={() => setIsImportModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs flex items-center gap-2 shadow-[0_0_20px_-6px_rgba(16,185,129,0.6)] active:scale-[0.98] transition-all flex-shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add YouTube Course
            </button>
          </div>

          {/* Real Learning Statistics Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
            {/* 1. Saved Courses */}
            <div className={KPI_CARD_CLASS}>
              <div className="flex items-center justify-between text-zinc-400 mb-2">
                <span className="text-xs font-medium">Saved Courses</span>
                <BookOpen className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold tabular-nums text-zinc-50">
                {courses.length}
              </div>
              <p className="text-[10px] text-zinc-400 mt-1 tabular-nums">
                {completedCoursesCount} finished • {remainingCoursesCount} active
              </p>
            </div>

            {/* 2. Total Lessons */}
            <div className={KPI_CARD_CLASS}>
              <div className="flex items-center justify-between text-zinc-400 mb-2">
                <span className="text-xs font-medium">Total Lessons</span>
                <GraduationCap className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold tabular-nums text-zinc-50">
                {analytics?.totalLessons ?? 0}
              </div>
              <p className="text-[10px] text-zinc-400 mt-1 tabular-nums">
                Across {courses.length} saved courses
              </p>
            </div>

            {/* 3. Completed */}
            <div className={KPI_CARD_CLASS}>
              <div className="flex items-center justify-between text-zinc-400 mb-2">
                <span className="text-xs font-medium">Completed</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold tabular-nums text-emerald-400">
                {analytics?.completedLessons ?? 0}{' '}
                <span className="text-xs font-semibold text-zinc-400">videos</span>
              </div>
              <p className="text-[10px] text-zinc-400 mt-1 tabular-nums">
                {completedCoursesCount} of {courses.length} courses completed
              </p>
            </div>

            {/* 4. Remaining */}
            <div className={KPI_CARD_CLASS}>
              <div className="flex items-center justify-between text-zinc-400 mb-2">
                <span className="text-xs font-medium">Remaining</span>
                <Clock className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-2xl font-bold tabular-nums text-amber-300">
                {analytics?.remainingLessons ?? 0}{' '}
                <span className="text-xs font-semibold text-zinc-400">videos</span>
              </div>
              <p className="text-[10px] text-zinc-400 mt-1 tabular-nums">
                {remainingCoursesCount} courses left to finish
              </p>
            </div>

            {/* 5. Overall Completion Percentage */}
            <div className="relative col-span-2 md:col-span-1 p-4 rounded-2xl bg-gradient-to-br from-emerald-950/40 via-[#111113] to-[#09090B] border border-emerald-500/35 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.85)] overflow-hidden before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-emerald-400/70 before:to-transparent">
              <div className="flex items-center justify-between text-emerald-300 mb-2">
                <span className="text-xs font-semibold">Overall Progress</span>
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold tabular-nums text-zinc-50">
                {analytics?.overallCompletionPercentage ?? 0}%
              </div>
              <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden mt-2">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                  style={{ width: `${analytics?.overallCompletionPercentage ?? 0}%` }}
                />
              </div>
              <p className="text-[10px] text-zinc-400 mt-1.5 tabular-nums">
                {analytics?.completedLessons ?? 0}/{analytics?.totalLessons ?? 0} lessons done
              </p>
            </div>
          </div>

          {/* Top View Switcher Pills */}
          <div className="bg-[#111113] border border-white/10 p-1 rounded-xl inline-flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveHubTab('courses')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer tabular-nums inline-flex items-center gap-2 ${
                activeHubTab === 'courses'
                  ? 'bg-white/[0.08] text-zinc-50 border border-white/15 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
              <span>My YouTube Courses ({courses.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveHubTab('library')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-2 ${
                activeHubTab === 'library'
                  ? 'bg-white/[0.08] text-zinc-50 border border-white/15 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Free Study &amp; AI Library</span>
              <span className="px-2 py-0.5 rounded-md bg-zinc-800/80 text-zinc-300 border border-white/10 text-[10px] font-medium">
                Docs &amp; AI
              </span>
            </button>
          </div>

          {activeHubTab === 'library' ? (
            /* Dedicated Free Study & AI Library Tab */
            <div className="space-y-6">
              {/* Row 1: Trusted Docs & DSA Portals (4 Cards) */}
              <div className="space-y-3">
                <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-sm font-bold text-zinc-200 tracking-tight">
                  Trusted Docs &amp; DSA Portals
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {TRUSTED_PLATFORMS.map((platform) => (
                    <div
                      key={platform.name}
                      className="relative rounded-2xl bg-[#111113]/90 backdrop-blur-xl border border-white/[0.08] hover:-translate-y-1 hover:border-white/20 p-6 shadow-[0_18px_40px_-15px_rgba(0,0,0,0.9)] transition-all duration-200 group overflow-hidden flex flex-col justify-between gap-5"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-zinc-900 border border-white/10 text-emerald-400 font-extrabold text-xs flex items-center justify-center flex-shrink-0">
                            {platform.monogram}
                          </div>
                          <div>
                            <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-zinc-50 group-hover:text-zinc-100 transition-colors">
                              {platform.name}
                            </h3>
                            <p className="text-xs text-zinc-400 mt-0.5">{platform.desc}</p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {platform.topics.map((topic) => (
                            <span
                              key={topic}
                              className="px-2.5 py-0.5 rounded-full bg-zinc-900 border border-white/10 text-[11px] font-medium text-zinc-300"
                            >
                              {topic}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex justify-end pt-2 border-t border-white/[0.06]">
                        <a
                          href={platform.url}
                          target="_blank"
                          rel="noreferrer"
                          className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold inline-flex items-center gap-1.5 transition-all"
                        >
                          <span>Open Portal</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Row 2: AI Study Companions (3 Cards) */}
              <div className="space-y-3">
                <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-sm font-bold text-zinc-200 tracking-tight">
                  AI Study Companions
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {AI_COMPANIONS.map((ai) => (
                    <div
                      key={ai.name}
                      className="relative rounded-2xl bg-[#111113]/90 backdrop-blur-xl border border-white/[0.08] hover:-translate-y-1 hover:border-white/20 p-5 shadow-[0_18px_40px_-15px_rgba(0,0,0,0.9)] transition-all duration-200 group overflow-hidden flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/10 text-emerald-400 font-extrabold text-xs flex items-center justify-center flex-shrink-0">
                            {ai.monogram}
                          </div>
                          <div>
                            <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-sm font-bold text-zinc-50 group-hover:text-zinc-100 transition-colors">
                              {ai.name}
                            </h3>
                            <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                              {ai.desc}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {ai.topics.map((topic) => (
                            <span
                              key={topic}
                              className="px-2 py-0.5 rounded-full bg-zinc-900 border border-white/10 text-[10px] font-medium text-zinc-300"
                            >
                              {topic}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex justify-end pt-2 border-t border-white/[0.06]">
                        <a
                          href={ai.url}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3.5 py-1.5 rounded-xl bg-zinc-900 border border-white/15 hover:border-emerald-500/40 text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-all"
                        >
                          <span>Open {ai.name}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Your Skill-Gap Study Launcher */}
              {(() => {
                const gapChips = Array.from(
                  new Set([
                    ...(topicParam ? [topicParam] : []),
                    ...(skillGap?.highPriorityGaps || []),
                    ...(skillGap?.mediumPriorityGaps || []),
                  ])
                ).slice(0, 10);

                return (
                  <div className="relative rounded-2xl bg-[#111113]/90 backdrop-blur-xl border border-white/[0.08] p-6 space-y-4 overflow-hidden">
                    <div>
                      <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-zinc-50 flex items-center gap-2 tracking-tight">
                        <Sparkles className="w-4 h-4 text-emerald-400" />
                        Your Skill-Gap Study Launcher
                      </h3>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Select any skill or roadmap topic below to launch docs, AI explanations, or YouTube tutorials.
                      </p>
                    </div>

                    {gapChips.length === 0 ? (
                      <p className="text-xs text-zinc-500">
                        Run a Skill Gap check or click &ldquo;Learn in Courses →&rdquo; from your Roadmap to see study shortcuts here.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex flex-wrap gap-2">
                          {gapChips.map((sk) => {
                            const isSelected = selectedGapSkill === sk;
                            return (
                              <button
                                key={sk}
                                type="button"
                                onClick={() =>
                                  setSelectedGapSkill((prev) => (prev === sk ? null : sk))
                                }
                                className={`px-3 py-1.5 rounded-full border text-xs font-semibold transition-all cursor-pointer ${
                                  isSelected
                                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-[0_0_14px_-5px_rgba(16,185,129,0.5)]'
                                    : 'bg-zinc-950 border-white/10 text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-300'
                                }`}
                              >
                                {sk}
                              </button>
                            );
                          })}
                        </div>

                        {selectedGapSkill && (
                          <div className="p-4 rounded-xl bg-zinc-950/90 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-3">
                            <span className="text-xs text-zinc-300">
                              Study resources for{' '}
                              <strong className="text-emerald-300">{selectedGapSkill}</strong>:
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                              <a
                                href={`https://www.geeksforgeeks.org/?s=${encodeURIComponent(
                                  selectedGapSkill
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 text-xs font-semibold text-emerald-300 inline-flex items-center gap-1"
                              >
                                Read on GFG ↗
                              </a>
                              <a
                                href={`https://www.google.com/search?q=site:w3schools.com+${encodeURIComponent(
                                  selectedGapSkill
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1.5 rounded-lg bg-teal-500/10 border border-teal-500/30 hover:bg-teal-500/20 text-xs font-semibold text-teal-300 inline-flex items-center gap-1"
                              >
                                W3Schools ↗
                              </a>
                              <a
                                href={`https://gemini.google.com/app?q=${encodeURIComponent(
                                  `Explain ${selectedGapSkill} with real engineering examples and interview tips`
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1.5 rounded-lg bg-white/[0.06] border border-white/15 hover:border-emerald-500/40 text-xs font-semibold text-zinc-100 inline-flex items-center gap-1"
                              >
                                Ask Gemini ↗
                              </a>
                              <a
                                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                                  `${selectedGapSkill} tutorial`
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-zinc-950 inline-flex items-center gap-1"
                              >
                                YouTube Tutorials ↗
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          ) : (
            <>
              {/* Search, Filter Tabs & Sort Controls */}
          <div className="p-4 rounded-2xl glass-panel border border-white/10 space-y-3">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              {/* Search input */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by course title, topic, or channel name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#111113]/90 border border-white/15 focus:border-emerald-500 text-xs text-white placeholder:text-zinc-500 outline-none transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Status Tabs */}
              <div className="flex items-center gap-1 bg-[#111113] p-1 rounded-xl border border-white/10 overflow-x-auto">
                {(['All', 'in_progress', 'completed', 'not_started'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setSelectedStatus(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                      selectedStatus === st
                        ? 'bg-emerald-500 text-zinc-950 font-bold shadow-md shadow-emerald-500/30'
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
                    }`}
                  >
                    {st === 'All'
                      ? 'All Courses'
                      : st === 'in_progress'
                      ? 'In Progress'
                      : st === 'completed'
                      ? 'Completed'
                      : 'Not Started'}
                  </button>
                ))}
              </div>

              {/* Sort By Dropdown */}
              <div className="flex items-center gap-2">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="px-3 py-2 rounded-xl bg-[#111113] border border-white/15 text-xs text-zinc-200 outline-none focus:border-emerald-500 cursor-pointer"
                >
                  <option value="recent">Recently Studied</option>
                  <option value="progress_desc">Highest Progress</option>
                  <option value="progress_asc">Lowest Progress</option>
                  <option value="lessons_desc">Most Lessons</option>
                  <option value="title_asc">Title (A - Z)</option>
                </select>
              </div>
            </div>

            {/* Category Pills Filter */}
            {allCategories.length > 0 && (
              <div className="flex items-center gap-2 pt-2 border-t border-white/10/60 overflow-x-auto pb-1 text-xs">
                <span className="text-[11px] font-semibold text-zinc-400 flex items-center gap-1 whitespace-nowrap">
                  <Filter className="w-3 h-3" /> Category:
                </span>
                <button
                  onClick={() => setSelectedCategory('All')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                    selectedCategory === 'All'
                      ? 'bg-emerald-500 text-zinc-950 font-bold'
                      : 'bg-[#111113] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  All Categories
                </button>
                {allCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors ${
                      selectedCategory === cat
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 font-semibold'
                        : 'bg-[#111113] text-zinc-400 hover:text-zinc-200 border border-transparent'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Courses Grid or Empty State */}
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center text-zinc-400 space-y-3">
              <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" />
              <p className="text-xs font-semibold">Loading courses library...</p>
            </div>
          ) : filteredCourses.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCourses.map((course) => (
                <CourseCard
                  key={course._id}
                  course={course}
                  onRefresh={handleRefreshCourse}
                  onDelete={handleDeleteCourse}
                  onEditCategory={(c) => {
                    setEditingCourse(c);
                    setNewCategory(c.category || 'General');
                  }}
                />
              ))}
            </div>
          ) : (
            /* Intentional Empty State */
            <div className="p-10 rounded-2xl glass-panel border border-white/10 text-center max-w-xl mx-auto space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                <FolderOpen className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-white">
                {courses.length === 0 ? 'Your Course Library is Empty' : 'No Matching Courses Found'}
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed max-w-md mx-auto">
                {courses.length === 0
                  ? 'Import any public YouTube playlist to create structured, distraction-free courses. Track completed videos, resume playback, and view your progress.'
                  : 'Try clearing your search query or switching filters to see other saved courses.'}
              </p>

              {courses.length === 0 ? (
                <button
                  onClick={() => setIsImportModalOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs inline-flex items-center gap-2 shadow-lg shadow-emerald-500/25 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Import Your First Course
                </button>
              ) : (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                    setSelectedStatus('All');
                  }}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Reset Filters
                </button>
              )}
            </div>
          )}
            </>
          )}
        </main>
      </div>

      {/* Import Playlist Modal */}
      <ImportPlaylistModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportSuccess={handleImportSuccess}
      />

      {/* Edit Category Modal */}
      {editingCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-[#111113] border border-white/15 shadow-2xl p-6 text-zinc-100">
            <h3 className="text-sm font-bold text-white mb-2">Change Course Category</h3>
            <p className="text-xs text-zinc-400 mb-4 line-clamp-1 font-medium">
              {editingCourse.title}
            </p>
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#111113] border border-white/15 text-xs text-white outline-none mb-5"
            >
              {[
                'Web Development',
                'Data Structures & Algorithms',
                'System Design',
                'Machine Learning & AI',
                'DevOps & Cloud',
                'Mobile Development',
                'Computer Science Fundamentals',
                'Career & Interview Prep',
                'General'
              ].map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <div className="flex items-center justify-end gap-2.5">
              <button
                onClick={() => setEditingCourse(null)}
                className="px-3.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveCategory}
                disabled={savingCategory}
                className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-zinc-950 shadow cursor-pointer"
              >
                {savingCategory ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

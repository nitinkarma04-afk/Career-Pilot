import React, { useState, useEffect, useMemo } from 'react';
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
  X
} from 'lucide-react';
import api from '../services/api';
import { Course, CourseAnalytics } from '../types';

export const CoursesPage: React.FC = () => {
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

  useEffect(() => {
    fetchCoursesAndAnalytics();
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
              <h1 className="text-2xl font-bold text-white tracking-tight">My Learning Hub</h1>
              <p className="text-xs text-zinc-400 mt-1">
                Organize your learning, focus on every lesson, and track your progress.
              </p>
            </div>

            <button
              onClick={() => setIsImportModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-500 hover:to-teal-400 text-white font-semibold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/30 active:scale-[0.98] transition-all flex-shrink-0"
            >
              <Plus className="w-4 h-4" /> Add YouTube Playlist
            </button>
          </div>

          {/* Real Learning Statistics Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
            {/* Total Courses */}
            <div className="p-4 rounded-2xl glass-panel border border-white/10">
              <div className="flex items-center justify-between text-zinc-400 mb-2">
                <span className="text-xs font-medium">Saved Courses</span>
                <BookOpen className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold text-white">
                {analytics?.totalCourses ?? courses.length}
              </div>
              <p className="text-[10px] text-zinc-400 mt-1">Active curriculum</p>
            </div>

            {/* Total Lessons */}
            <div className="p-4 rounded-2xl glass-panel border border-white/10">
              <div className="flex items-center justify-between text-zinc-400 mb-2">
                <span className="text-xs font-medium">Total Lessons</span>
                <GraduationCap className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold text-white">
                {analytics?.totalLessons ?? 0}
              </div>
              <p className="text-[10px] text-zinc-400 mt-1">Across all playlists</p>
            </div>

            {/* Completed Lessons */}
            <div className="p-4 rounded-2xl glass-panel border border-white/10">
              <div className="flex items-center justify-between text-zinc-400 mb-2">
                <span className="text-xs font-medium">Completed</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold text-emerald-400">
                {analytics?.completedLessons ?? 0}
              </div>
              <p className="text-[10px] text-zinc-400 mt-1">Finished videos</p>
            </div>

            {/* Remaining Lessons */}
            <div className="p-4 rounded-2xl glass-panel border border-white/10">
              <div className="flex items-center justify-between text-zinc-400 mb-2">
                <span className="text-xs font-medium">Remaining</span>
                <Clock className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-2xl font-bold text-amber-300">
                {analytics?.remainingLessons ?? 0}
              </div>
              <p className="text-[10px] text-zinc-400 mt-1">To watch &amp; master</p>
            </div>

            {/* Overall Completion Percentage */}
            <div className="col-span-2 md:col-span-1 p-4 rounded-2xl bg-gradient-to-br from-emerald-950/40 via-zinc-950 to-zinc-950 border border-emerald-500/30">
              <div className="flex items-center justify-between text-emerald-300 mb-2">
                <span className="text-xs font-semibold">Overall Progress</span>
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold text-white">
                {analytics?.overallCompletionPercentage ?? 0}%
              </div>
              {/* Mini progress bar */}
              <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden mt-2">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-500"
                  style={{ width: `${analytics?.overallCompletionPercentage ?? 0}%` }}
                />
              </div>
            </div>
          </div>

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
                        ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/30'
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
                      ? 'bg-slate-200 text-zinc-950 font-bold'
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
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:opacity-95 text-white font-bold text-xs inline-flex items-center gap-2 shadow-lg shadow-emerald-500/25 transition-all"
                >
                  <Plus className="w-4 h-4" /> Import Your First Playlist
                </button>
              ) : (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                    setSelectedStatus('All');
                  }}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-slate-700 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Reset Filters
                </button>
              )}
            </div>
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
          <div className="w-full max-w-sm rounded-2xl bg-[#0e1424] border border-white/15 shadow-2xl p-6 text-zinc-100">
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
                className="px-3.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-slate-700 text-xs font-semibold text-zinc-300"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveCategory}
                disabled={savingCategory}
                className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-white shadow"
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

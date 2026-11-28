import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { 
  ArrowLeft, 
  Play, 
  CheckCircle2, 
  Circle, 
  Clock, 
  RefreshCw, 
  ExternalLink, 
  Trash2, 
  Search, 
  BookOpen, 
  CheckSquare, 
  Sparkles,
  Tag
} from 'lucide-react';
import { Badge } from '../components/Badge';
import api from '../services/api';
import { Course, CourseLesson } from '../types';

export const CourseDetailsPage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [togglingLessonId, setTogglingLessonId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [lessonFilter, setLessonFilter] = useState<'all' | 'completed' | 'incomplete'>('all');

  useEffect(() => {
    if (courseId) {
      fetchCourse();
    }
  }, [courseId]);

  const fetchCourse = async () => {
    try {
      const res = await api.get(`/courses/${courseId}`);
      if (res.data.success && res.data.course) {
        setCourse(res.data.course);
      }
    } catch (err) {
      console.error('Failed to load course details:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleLessonComplete = async (lesson: CourseLesson) => {
    if (!course) return;
    setTogglingLessonId(lesson.videoId);
    const newCompleted = !lesson.isCompleted;

    try {
      const res = await api.patch(
        `/courses/${course._id}/lessons/${lesson.videoId}/progress`,
        { isCompleted: newCompleted }
      );

      if (res.data.success && res.data.course) {
        setCourse(res.data.course);
      }
    } catch (err) {
      console.error('Failed to update lesson completion:', err);
    } finally {
      setTogglingLessonId(null);
    }
  };

  const handleRefresh = async () => {
    if (!course) return;
    setRefreshing(true);
    try {
      const res = await api.post(`/courses/${course._id}/refresh`);
      if (res.data.success && res.data.course) {
        setCourse(res.data.course);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to refresh metadata');
    } finally {
      setRefreshing(false);
    }
  };

  const handleDelete = async () => {
    if (!course) return;
    if (window.confirm(`Are you sure you want to remove "${course.title}" from your courses?`)) {
      try {
        const res = await api.delete(`/courses/${course._id}`);
        if (res.data.success) {
          navigate('/courses');
        }
      } catch (err: any) {
        alert(err.response?.data?.message || 'Failed to delete course');
      }
    }
  };

  // Next video to continue
  const nextVideo = useMemo(() => {
    if (!course || !course.lessons) return null;
    return (
      course.lessons.find((l) => l.videoId === course.lastSelectedVideoId) ||
      course.lessons.find((l) => !l.isCompleted) ||
      course.lessons[0]
    );
  }, [course]);

  // Derived progress values
  const totalLessons = course?.lessons?.length || 0;
  const completedLessons = course?.lessons?.filter((l) => l.isCompleted)?.length || 0;
  const remainingLessons = Math.max(0, totalLessons - completedLessons);
  const progressPercentage =
    totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  // Filter lessons
  const filteredLessons = useMemo(() => {
    if (!course?.lessons) return [];
    return course.lessons.filter((l) => {
      const matchesSearch =
        searchQuery.trim() === '' ||
        l.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        l.description?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus =
        lessonFilter === 'all'
          ? true
          : lessonFilter === 'completed'
          ? l.isCompleted
          : !l.isCompleted;

      return matchesSearch && matchesStatus;
    });
  }, [course?.lessons, searchQuery, lessonFilter]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex text-slate-100">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <Navbar title="Course Details" />
          <div className="p-12 flex flex-col items-center justify-center text-slate-400 space-y-3">
            <RefreshCw className="w-8 h-8 text-brand-500 animate-spin" />
            <p className="text-xs font-semibold">Loading course and lessons...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-slate-950 flex text-slate-100">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <Navbar title="Course Not Found" />
          <div className="p-12 text-center max-w-md mx-auto space-y-4">
            <h2 className="text-lg font-bold text-white">Course Not Found</h2>
            <p className="text-xs text-slate-400">
              The course you are looking for may have been removed or is inaccessible.
            </p>
            <Link
              to="/courses"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
            >
              <ArrowLeft className="w-4 h-4" /> Back to My Learning Hub
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex text-slate-100">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar title={course.title} subtitle={`Course Checklist • ${course.channelTitle || 'YouTube'}`} />

        <main className="p-6 max-w-6xl mx-auto w-full space-y-6">
          {/* Breadcrumb Back Link */}
          <div>
            <Link
              to="/courses"
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to My Learning Hub
            </Link>
          </div>

          {/* Hero Banner Card */}
          <div className="p-6 sm:p-7 rounded-2xl glass-panel border border-slate-800/80 shadow-2xl relative overflow-hidden">
            <div className="flex flex-col lg:flex-row items-start gap-6">
              {/* Thumbnail */}
              <div className="w-full sm:w-64 aspect-video rounded-xl overflow-hidden bg-slate-900 border border-slate-700/80 flex-shrink-0 relative">
                <img
                  src={course.thumbnailUrl || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&q=80'}
                  alt={course.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-2.5">
                  <span className="text-[10px] font-semibold text-white bg-black/60 px-2 py-0.5 rounded backdrop-blur-sm">
                    {course.channelTitle || 'YouTube'}
                  </span>
                </div>
              </div>

              {/* Main Metadata */}
              <div className="flex-1 min-w-0 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20">
                    {course.category || 'General'}
                  </span>
                  <Badge variant={progressPercentage === 100 ? 'completed' : progressPercentage > 0 ? 'in_progress' : 'pending'}>
                    {progressPercentage === 100 ? 'Completed' : progressPercentage > 0 ? 'In Progress' : 'Not Started'}
                  </Badge>
                </div>

                <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-snug">
                  {course.title}
                </h1>

                {course.description && (
                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {course.description}
                  </p>
                )}

                {/* Progress Metric Bar */}
                <div className="pt-2">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-400 font-medium">Curriculum Progress</span>
                    <span className="font-bold text-white">{progressPercentage}% Completed</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-500 via-sky-400 to-emerald-400 transition-all duration-500"
                      style={{ width: `${progressPercentage}%` }}
                    />
                  </div>

                  {/* Counters */}
                  <div className="flex items-center gap-4 text-xs text-slate-400 mt-2.5 font-medium">
                    <span className="flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-brand-400" /> {totalLessons} Lessons
                    </span>
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> {completedLessons} Completed
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-400" /> {remainingLessons} Remaining
                    </span>
                  </div>
                </div>

                {/* Main Action CTAs */}
                <div className="pt-3 flex flex-wrap items-center gap-3">
                  {nextVideo && (
                    <button
                      onClick={() => navigate(`/courses/${course._id}/learn/${nextVideo.videoId}`)}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 via-brand-500 to-indigo-600 hover:opacity-95 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-brand-500/25 active:scale-[0.98] transition-all"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      <span>{completedLessons === 0 ? 'Start Course Now' : 'Continue Learning'}</span>
                    </button>
                  )}

                  <button
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-brand-400' : ''}`} />
                    <span>Refresh Playlist</span>
                  </button>

                  <a
                    href={course.playlistUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>YouTube</span>
                  </a>

                  <button
                    onClick={handleDelete}
                    className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-semibold text-rose-400 flex items-center gap-1.5 transition-colors ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Lesson Checklist Header & Search/Filters */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-brand-400" /> Lesson Checklist
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Check off videos as you master each concept. Click any lesson to enter distraction-free mode.
                </p>
              </div>

              {/* Search input */}
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter lessons..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 focus:border-brand-500 text-xs text-white placeholder-slate-500 outline-none"
                />
              </div>
            </div>

            {/* Filter tabs */}
            <div className="flex items-center gap-2 text-xs">
              {(['all', 'incomplete', 'completed'] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setLessonFilter(filter)}
                  className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                    lessonFilter === filter
                      ? 'bg-brand-600 text-white font-semibold shadow'
                      : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {filter === 'all'
                    ? `All (${totalLessons})`
                    : filter === 'completed'
                    ? `Completed (${completedLessons})`
                    : `Incomplete (${remainingLessons})`}
                </button>
              ))}
            </div>

            {/* Lessons List Table/Rows */}
            <div className="space-y-2.5">
              {filteredLessons.map((lesson, idx) => {
                const isCurrent = lesson.videoId === course.lastSelectedVideoId;
                const isToggling = togglingLessonId === lesson.videoId;

                return (
                  <div
                    key={lesson.videoId}
                    className={`p-3.5 rounded-2xl border transition-all duration-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 ${
                      lesson.isCompleted
                        ? 'bg-slate-900/40 border-slate-800/60 opacity-80'
                        : isCurrent
                        ? 'bg-slate-900/90 border-brand-500/40 shadow-lg shadow-brand-500/10'
                        : 'bg-slate-900/70 border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    {/* Left: Checkbox + Position + Thumbnail + Title */}
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      {/* Checkbox button */}
                      <button
                        onClick={() => handleToggleLessonComplete(lesson)}
                        disabled={isToggling}
                        className="flex-shrink-0 p-1 text-slate-400 hover:text-emerald-400 transition-colors"
                        title={lesson.isCompleted ? 'Mark incomplete' : 'Mark completed'}
                      >
                        {lesson.isCompleted ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 fill-emerald-500/20" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-500 hover:text-slate-300" />
                        )}
                      </button>

                      {/* Position Index */}
                      <span className="text-xs font-mono font-bold text-slate-500 w-6 flex-shrink-0">
                        #{String(lesson.position || idx + 1).padStart(2, '0')}
                      </span>

                      {/* Mini Thumbnail with Duration Overlay */}
                      <div
                        onClick={() => navigate(`/courses/${course._id}/learn/${lesson.videoId}`)}
                        className="relative w-24 aspect-video rounded-lg overflow-hidden bg-slate-950 flex-shrink-0 cursor-pointer group/thumb border border-slate-800"
                      >
                        <img
                          src={lesson.thumbnailUrl || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=300&q=80'}
                          alt={lesson.title}
                          className="w-full h-full object-cover group-hover/thumb:scale-105 transition-transform"
                        />
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover/thumb:opacity-100 transition-opacity">
                          <Play className="w-4 h-4 fill-white text-white drop-shadow" />
                        </div>
                        <span className="absolute bottom-1 right-1 text-[9px] font-mono font-bold bg-black/80 px-1 py-0.2 rounded text-slate-300">
                          {lesson.durationFormatted || '00:00'}
                        </span>
                      </div>

                      {/* Lesson Title & Info */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h4
                            onClick={() => navigate(`/courses/${course._id}/learn/${lesson.videoId}`)}
                            className={`text-xs font-bold truncate cursor-pointer hover:text-brand-400 transition-colors ${
                              lesson.isCompleted ? 'text-slate-400 line-through' : 'text-white'
                            }`}
                          >
                            {lesson.title}
                          </h4>
                          {isCurrent && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-brand-500/20 text-brand-300 border border-brand-500/30 flex-shrink-0">
                              Last Studied
                            </span>
                          )}
                        </div>
                        {lesson.description && (
                          <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                            {lesson.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Right: Learn Mode Button */}
                    <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0">
                      <button
                        onClick={() => navigate(`/courses/${course._id}/learn/${lesson.videoId}`)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                          isCurrent
                            ? 'bg-brand-600 hover:bg-brand-500 text-white shadow-md shadow-brand-600/30'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white'
                        }`}
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>{isCurrent ? 'Resume' : 'Learn'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              {filteredLessons.length === 0 && (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No lessons found matching your filter criteria.
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle2, 
  Circle, 
  Menu, 
  X, 
  BookOpen, 
  Sparkles, 
  ExternalLink,
  Check,
  RefreshCw,
  GraduationCap
} from 'lucide-react';
import { YouTubePlayer } from '../components/courses/YouTubePlayer';
import api from '../services/api';
import { Course, CourseLesson } from '../types';

export const CourseLearnPage: React.FC = () => {
  const { courseId, videoId } = useParams<{ courseId: string; videoId?: string }>();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isTogglingCompletion, setIsTogglingCompletion] = useState(false);
  const [videoFinished, setVideoFinished] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Load course details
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

        // If no videoId in URL, default to course.lastSelectedVideoId or first incomplete lesson
        if (!videoId && res.data.course.lessons?.length > 0) {
          const defaultVideo =
            res.data.course.lessons.find((l: CourseLesson) => l.videoId === res.data.course.lastSelectedVideoId) ||
            res.data.course.lessons.find((l: CourseLesson) => !l.isCompleted) ||
            res.data.course.lessons[0];

          navigate(`/courses/${courseId}/learn/${defaultVideo.videoId}`, { replace: true });
        }
      }
    } catch (err) {
      console.error('Failed to load course for learning mode:', err);
    } finally {
      setLoading(false);
    }
  };

  // Find active lesson
  const currentLessonIndex = useMemo(() => {
    if (!course?.lessons || !videoId) return 0;
    const idx = course.lessons.findIndex((l) => l.videoId === videoId);
    return idx >= 0 ? idx : 0;
  }, [course?.lessons, videoId]);

  const currentLesson: CourseLesson | undefined = course?.lessons?.[currentLessonIndex];
  const totalLessons = course?.lessons?.length || 0;
  const completedLessons = course?.lessons?.filter((l) => l.isCompleted)?.length || 0;
  const progressPercentage =
    totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  const hasPrevious = currentLessonIndex > 0;
  const hasNext = currentLessonIndex < totalLessons - 1;

  // Reset video finished state when videoId changes
  useEffect(() => {
    setVideoFinished(false);
  }, [videoId]);

  // Periodic playback position updater
  const handlePlaybackTimeUpdate = (seconds: number) => {
    if (!course || !currentLesson) return;

    setSaveStatus('saving');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);

    saveTimerRef.current = setTimeout(async () => {
      try {
        await api.patch(
          `/courses/${course._id}/lessons/${currentLesson.videoId}/progress`,
          { playbackPosition: seconds }
        );
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2500);
      } catch (err) {
        console.warn('Could not save playback position:', err);
        setSaveStatus('idle');
      }
    }, 1000);
  };

  // Toggle lesson complete/incomplete
  const handleToggleComplete = async () => {
    if (!course || !currentLesson) return;
    setIsTogglingCompletion(true);
    const newStatus = !currentLesson.isCompleted;

    try {
      const res = await api.patch(
        `/courses/${course._id}/lessons/${currentLesson.videoId}/progress`,
        { isCompleted: newStatus }
      );

      if (res.data.success && res.data.course) {
        setCourse(res.data.course);
      }
    } catch (err) {
      console.error('Failed to update lesson completion:', err);
    } finally {
      setIsTogglingCompletion(false);
    }
  };

  // Navigate to previous lesson
  const handlePrevLesson = () => {
    if (hasPrevious && course?.lessons) {
      const prevLesson = course.lessons[currentLessonIndex - 1];
      navigate(`/courses/${course._id}/learn/${prevLesson.videoId}`);
    }
  };

  // Navigate to next lesson
  const handleNextLesson = () => {
    if (hasNext && course?.lessons) {
      const nextLesson = course.lessons[currentLessonIndex + 1];
      navigate(`/courses/${course._id}/learn/${nextLesson.videoId}`);
    }
  };

  const handleVideoEnded = () => {
    setVideoFinished(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center text-slate-300">
        <RefreshCw className="w-8 h-8 text-brand-500 animate-spin mb-3" />
        <p className="text-xs font-semibold">Entering Distraction-Free Learning Mode...</p>
      </div>
    );
  }

  if (!course || !currentLesson) {
    return (
      <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center text-slate-300 p-6 text-center">
        <h2 className="text-lg font-bold text-white mb-2">Lesson Not Found</h2>
        <p className="text-xs text-slate-400 mb-4 max-w-sm">
          The requested video could not be found in this course.
        </p>
        <Link
          to={`/courses/${courseId || ''}`}
          className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
        >
          Return to Course Checklist
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col select-none overflow-x-hidden">
      {/* Distraction-Free Focused Header */}
      <header className="h-14 bg-[#0b0f19]/90 border-b border-slate-800/80 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-40 backdrop-blur-md">
        {/* Left: Navigation back links */}
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <Link
            to={`/courses/${course._id}`}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors flex items-center gap-1.5 text-xs font-semibold flex-shrink-0"
            title="Return to Checklist"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back to Course</span>
          </Link>

          <div className="hidden md:block h-4 w-px bg-slate-800" />

          {/* Course Title and Lesson Index Pill */}
          <div className="min-w-0">
            <h1 className="text-xs font-bold text-white truncate max-w-xs sm:max-w-md lg:max-w-xl">
              {course.title}
            </h1>
            <p className="text-[10px] text-slate-400">
              Lesson {currentLessonIndex + 1} of {totalLessons} • {course.category}
            </p>
          </div>
        </div>

        {/* Right: Progress Pill & Toggle Drawer */}
        <div className="flex items-center gap-3 flex-shrink-0">
          {/* Progress pill indicator */}
          <div className="hidden sm:flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1 rounded-full text-xs font-semibold">
            <span className="text-emerald-400">{progressPercentage}%</span>
            <div className="w-16 h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>

          {/* Toggle Lessons Drawer Button */}
          <button
            onClick={() => setDrawerOpen(!drawerOpen)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              drawerOpen
                ? 'bg-brand-600 border-brand-500 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Playlist ({completedLessons}/{totalLessons})</span>
          </button>
        </div>
      </header>

      {/* Main Focus Stage: Theater Layout */}
      <div className="flex-1 flex overflow-hidden relative">
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 flex flex-col items-center">
          <div className="w-full max-w-5xl space-y-4">
            {/* Embedded YouTube Player */}
            <YouTubePlayer
              key={currentLesson.videoId}
              videoId={currentLesson.videoId}
              initialPlaybackPosition={currentLesson.lastPlaybackPosition || 0}
              onPlaybackTimeUpdate={handlePlaybackTimeUpdate}
              onVideoEnded={handleVideoEnded}
              autoPlay={false}
            />

            {/* Video Finished Prompt Banner */}
            {videoFinished && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/60 via-slate-900 to-indigo-950/40 border border-emerald-500/40 flex flex-col sm:flex-row items-center justify-between gap-3 animate-fade-in shadow-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Lesson Completed!</h4>
                    <p className="text-[11px] text-slate-300">
                      Great job! Mark this lesson as complete to update your CareerPilot learning progress.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {!currentLesson.isCompleted && (
                    <button
                      onClick={handleToggleComplete}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow"
                    >
                      <Check className="w-3.5 h-3.5" /> Mark Completed
                    </button>
                  )}
                  {hasNext && (
                    <button
                      onClick={handleNextLesson}
                      className="px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs flex items-center gap-1.5 shadow"
                    >
                      Next Lesson <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Focused Control Bar */}
            <div className="p-4 rounded-2xl glass-panel border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              {/* Title & Channel */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs text-brand-400 font-bold">
                    Lesson #{String(currentLesson.position || currentLessonIndex + 1).padStart(2, '0')}
                  </span>
                  {currentLesson.durationFormatted && (
                    <span className="text-[10px] text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                      {currentLesson.durationFormatted}
                    </span>
                  )}
                  {saveStatus === 'saving' && (
                    <span className="text-[10px] text-amber-400 flex items-center gap-1">
                      <RefreshCw className="w-2.5 h-2.5 animate-spin" /> Saving position...
                    </span>
                  )}
                  {saveStatus === 'saved' && (
                    <span className="text-[10px] text-emerald-400 flex items-center gap-1">
                      <Check className="w-2.5 h-2.5" /> Progress saved
                    </span>
                  )}
                </div>

                <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  {currentLesson.title}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Channel: {course.channelTitle || 'YouTube Creator'}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2.5 self-end md:self-center flex-shrink-0">
                {/* Previous Lesson */}
                <button
                  onClick={handlePrevLesson}
                  disabled={!hasPrevious}
                  className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 disabled:opacity-40 disabled:pointer-events-none text-slate-300 hover:text-white transition-colors"
                  title="Previous Lesson"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {/* Mark Complete / Incomplete */}
                <button
                  onClick={handleToggleComplete}
                  disabled={isTogglingCompletion}
                  className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all ${
                    currentLesson.isCompleted
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30'
                      : 'bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-500/20'
                  }`}
                >
                  {currentLesson.isCompleted ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>Completed</span>
                    </>
                  ) : (
                    <>
                      <Circle className="w-4 h-4 text-white/80" />
                      <span>Mark Complete</span>
                    </>
                  )}
                </button>

                {/* Next Lesson */}
                <button
                  onClick={handleNextLesson}
                  disabled={!hasNext}
                  className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 disabled:opacity-40 disabled:pointer-events-none text-slate-300 hover:text-white transition-colors"
                  title="Next Lesson"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Description Card (if available) */}
            {currentLesson.description && (
              <div className="p-5 rounded-2xl glass-card border border-slate-800/80">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                  Lesson Overview
                </h3>
                <p className="text-xs text-slate-400 whitespace-pre-line leading-relaxed">
                  {currentLesson.description}
                </p>
              </div>
            )}
          </div>
        </main>

        {/* Collapsible Lesson Navigation Drawer */}
        <aside
          className={`fixed lg:static top-14 bottom-0 right-0 z-30 w-80 bg-[#0b0f19] border-l border-slate-800 flex flex-col transition-transform duration-300 shadow-2xl ${
            drawerOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
          }`}
        >
          {/* Drawer Header */}
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-white">Course Curriculum</h3>
              <p className="text-[10px] text-slate-400">
                {completedLessons} of {totalLessons} completed ({progressPercentage}%)
              </p>
            </div>
            <button
              onClick={() => setDrawerOpen(false)}
              className="lg:hidden p-1 rounded-lg text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Lessons List in Drawer */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {course.lessons.map((lesson, idx) => {
              const isSelected = lesson.videoId === currentLesson.videoId;

              return (
                <div
                  key={lesson.videoId}
                  onClick={() => {
                    navigate(`/courses/${course._id}/learn/${lesson.videoId}`);
                    setDrawerOpen(false);
                  }}
                  className={`p-2.5 rounded-xl cursor-pointer transition-all flex items-center gap-2.5 text-xs ${
                    isSelected
                      ? 'bg-brand-600/20 text-white border border-brand-500/40 shadow'
                      : lesson.isCompleted
                      ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  {/* Completion check indicator */}
                  <span className="flex-shrink-0">
                    {lesson.isCompleted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Circle className={`w-4 h-4 ${isSelected ? 'text-brand-400' : 'text-slate-600'}`} />
                    )}
                  </span>

                  {/* Lesson title and duration */}
                  <div className="min-w-0 flex-1">
                    <p className={`truncate font-medium ${isSelected ? 'font-bold text-white' : ''}`}>
                      {lesson.title}
                    </p>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                      <span>#{idx + 1}</span>
                      {lesson.durationFormatted && <span>• {lesson.durationFormatted}</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
};

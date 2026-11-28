import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Play, 
  CheckCircle2, 
  MoreVertical, 
  RefreshCw, 
  Trash2, 
  BookOpen, 
  Clock, 
  ExternalLink,
  Tag
} from 'lucide-react';
import { Course } from '../../types';
import { Badge } from '../Badge';

interface CourseCardProps {
  course: Course;
  onRefresh: (courseId: string) => Promise<void>;
  onDelete: (courseId: string) => Promise<void>;
  onEditCategory: (course: Course) => void;
}

export const CourseCard: React.FC<CourseCardProps> = ({
  course,
  onRefresh,
  onDelete,
  onEditCategory
}) => {
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Derived progress values
  const totalLessons = course.lessons?.length || 0;
  const completedLessons = course.lessons?.filter((l) => l.isCompleted)?.length || 0;
  const remainingLessons = Math.max(0, totalLessons - completedLessons);
  const progressPercentage =
    totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  // Determine next video to study
  const nextVideo =
    course.lessons?.find((l) => l.videoId === course.lastSelectedVideoId) ||
    course.lessons?.find((l) => !l.isCompleted) ||
    course.lessons?.[0];

  const handleRefreshClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowMenu(false);
    setIsRefreshing(true);
    try {
      await onRefresh(course._id);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleDeleteClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowMenu(false);
    if (window.confirm(`Are you sure you want to remove "${course.title}" from your courses?`)) {
      setIsDeleting(true);
      try {
        await onDelete(course._id);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const getStatusBadge = () => {
    if (course.status === 'completed' || progressPercentage === 100) {
      return <Badge variant="completed">Completed</Badge>;
    }
    if (course.status === 'in_progress' || completedLessons > 0) {
      return <Badge variant="in_progress">In Progress</Badge>;
    }
    return <Badge variant="pending">Not Started</Badge>;
  };

  const formatLastStudied = (dateStr?: string | null) => {
    if (!dateStr) return 'Not started yet';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffHours < 1) return 'Studied just now';
    if (diffHours < 24) return `Studied ${diffHours}h ago`;
    if (diffDays === 1) return 'Studied yesterday';
    if (diffDays < 7) return `Studied ${diffDays}d ago`;
    return `Studied on ${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
  };

  return (
    <div className="glass-card rounded-2xl overflow-hidden border border-slate-800/80 hover:border-slate-700/80 flex flex-col justify-between transition-all duration-300 group shadow-lg shadow-black/20">
      <div>
        {/* Course Thumbnail & Top Badges */}
        <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
          <img
            src={course.thumbnailUrl || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&q=80'}
            alt={course.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&q=80';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0f19] via-transparent to-black/40" />

          {/* Category & Status Pills */}
          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 z-10">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-900/90 text-sky-300 border border-sky-500/30 backdrop-blur-md">
              {course.category || 'General'}
            </span>
            {getStatusBadge()}
          </div>

          {/* Context Menu Dropdown */}
          <div className="absolute top-3 right-3 z-10">
            <div className="relative">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMenu(!showMenu);
                }}
                className="w-8 h-8 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center backdrop-blur-md border border-white/10 transition-colors"
                title="Course Options"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {showMenu && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowMenu(false);
                    }}
                  />
                  <div className="absolute right-0 mt-2 w-48 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl z-30 py-1.5 text-xs">
                    <button
                      onClick={handleRefreshClick}
                      disabled={isRefreshing}
                      className="w-full px-3 py-2 text-left text-slate-300 hover:text-white hover:bg-slate-800 flex items-center gap-2"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-brand-400' : ''}`} />
                      <span>Refresh Playlist</span>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowMenu(false);
                        onEditCategory(course);
                      }}
                      className="w-full px-3 py-2 text-left text-slate-300 hover:text-white hover:bg-slate-800 flex items-center gap-2"
                    >
                      <Tag className="w-3.5 h-3.5 text-amber-400" />
                      <span>Change Category</span>
                    </button>
                    <a
                      href={course.playlistUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="w-full px-3 py-2 text-left text-slate-300 hover:text-white hover:bg-slate-800 flex items-center gap-2"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                      <span>Open on YouTube</span>
                    </a>
                    <div className="border-t border-slate-800 my-1" />
                    <button
                      onClick={handleDeleteClick}
                      disabled={isDeleting}
                      className="w-full px-3 py-2 text-left text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 flex items-center gap-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Course</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Channel Name overlay at bottom of thumbnail */}
          <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs text-slate-300 font-medium">
            <span className="truncate max-w-[70%] font-semibold text-white drop-shadow">
              {course.channelTitle || 'YouTube Creator'}
            </span>
            <span className="flex items-center gap-1 text-[11px] text-slate-300 bg-black/60 px-2 py-0.5 rounded-md backdrop-blur-sm">
              <BookOpen className="w-3 h-3 text-brand-400" /> {totalLessons} lessons
            </span>
          </div>
        </div>

        {/* Course Info */}
        <div className="p-5">
          <Link to={`/courses/${course._id}`}>
            <h3 className="font-bold text-sm text-white hover:text-brand-400 transition-colors line-clamp-2 leading-snug">
              {course.title}
            </h3>
          </Link>

          {course.description && (
            <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
              {course.description}
            </p>
          )}

          {/* Progress Bar & Details */}
          <div className="mt-4 pt-4 border-t border-slate-800/80">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-400 font-medium">Course Progress</span>
              <span className="font-bold text-white">{progressPercentage}%</span>
            </div>

            {/* Progress track */}
            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-500 via-sky-400 to-emerald-400 transition-all duration-500"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>

            {/* Lessons status counters */}
            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2 font-medium">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-white font-semibold">{completedLessons}</span> completed
              </span>
              <span>
                <span className="text-white font-semibold">{remainingLessons}</span> remaining
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Card Action Footer */}
      <div className="p-5 pt-0 flex items-center gap-2.5">
        {nextVideo ? (
          <button
            onClick={() => navigate(`/courses/${course._id}/learn/${nextVideo.videoId}`)}
            className="flex-1 py-2.5 px-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-brand-600/20 active:scale-[0.98] transition-all"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>{completedLessons === 0 ? 'Start Course' : 'Continue Learning'}</span>
          </button>
        ) : null}

        <Link
          to={`/courses/${course._id}`}
          className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-white font-semibold text-xs flex items-center justify-center transition-colors"
        >
          Checklist
        </Link>
      </div>
    </div>
  );
};

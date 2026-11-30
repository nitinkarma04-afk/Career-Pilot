import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Youtube,
  Sparkles,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ArrowRight,
  HelpCircle,
  ChevronDown,
  Check,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { Course } from '../../types';

interface ImportPlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess: (course: Course) => void;
}

const CATEGORIES = [
  'Web Development',
  'Data Structures & Algorithms',
  'System Design',
  'Machine Learning & AI',
  'DevOps & Cloud',
  'Mobile Development',
  'Computer Science Fundamentals',
  'Career & Interview Prep',
  'General',
];

const SAMPLE_PRESETS = [
  {
    name: 'Full Stack Web Dev (Playlist)',
    url: 'https://www.youtube.com/playlist?list=PL4cUxeGndae83jE_tC_k43iZ2d1rP56_d',
    category: 'Web Development',
  },
  {
    name: 'DSA Technical Prep (Playlist)',
    url: 'https://www.youtube.com/playlist?list=PLot-Xpze53lf5C3HSjCnyFghlW0G1UnXo',
    category: 'Data Structures & Algorithms',
  },
  {
    name: 'System Design Primer (Playlist)',
    url: 'https://www.youtube.com/playlist?list=PLMC9HnG_svUXS44v2QcA1hYwZ7hIeq3kM',
    category: 'System Design',
  },
];

const ACRONYM_MAP: Record<string, string> = {
  ai: 'AI',
  ml: 'ML',
  mern: 'MERN',
  devops: 'DevOps',
  ui: 'UI',
  ux: 'UX',
  qa: 'QA',
  sde: 'SDE',
};

const formatRoleLabel = (role = '') =>
  role
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const lower = word.toLowerCase();
      if (ACRONYM_MAP[lower]) return ACRONYM_MAP[lower];
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');

const inferDefaultCategory = (targetRole = ''): string => {
  const lower = targetRole.toLowerCase();
  if (lower.includes('ml') || lower.includes('ai') || lower.includes('data')) {
    return 'Machine Learning & AI';
  }
  if (lower.includes('devops') || lower.includes('cloud') || lower.includes('sre')) {
    return 'DevOps & Cloud';
  }
  if (lower.includes('mobile') || lower.includes('android') || lower.includes('ios')) {
    return 'Mobile Development';
  }
  return 'Web Development';
};

const isValidYouTubeInput = (raw: string): boolean => {
  const trimmed = raw.trim();
  if (!trimmed) return false;

  // Raw Playlist ID or 11-char Video ID
  if (/^(PL|UU|FL|RD|OLAK)[a-zA-Z0-9_-]{10,64}$/.test(trimmed)) return true;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return true;

  try {
    const url = new URL(trimmed);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    const isYT =
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtu.be' ||
      host.endsWith('.youtube.com');
    if (!isYT) return false;

    if (url.searchParams.get('list')) return true;
    if (url.searchParams.get('v')) return true;
    if (host === 'youtu.be' && url.pathname.replace(/^\/+/, '').length >= 11) return true;
    if (/^\/(?:embed|shorts|live)\/[a-zA-Z0-9_-]{11}/.test(url.pathname)) return true;
    return false;
  } catch {
    return false;
  }
};

export const ImportPlaylistModal: React.FC<ImportPlaylistModalProps> = ({
  isOpen,
  onClose,
  onImportSuccess,
}) => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [category, setCategory] = useState(inferDefaultCategory(profile?.targetRole));
  const [catOpen, setCatOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicateCourseId, setDuplicateCourseId] = useState<string | null>(null);
  const catDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        catDropdownRef.current &&
        !catDropdownRef.current.contains(e.target as Node)
      ) {
        setCatOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCatOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  if (!isOpen) return null;

  const formattedRole = profile?.targetRole ? formatRoleLabel(profile.targetRole) : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = playlistUrl.trim();
    if (!trimmed || !isValidYouTubeInput(trimmed)) {
      setError(
        'Please enter a valid YouTube Playlist URL (?list=...) or Single Video URL (youtube.com/watch?v=... or youtu.be/...).'
      );
      return;
    }

    setLoading(true);
    setError(null);
    setDuplicateCourseId(null);

    try {
      const res = await api.post('/courses/import', {
        playlistUrl: trimmed,
        category,
      });

      if (res.data.success && res.data.course) {
        onImportSuccess(res.data.course);
        onClose();
      }
    } catch (err: any) {
      console.error('Import error:', err);
      const message =
        err.response?.data?.message || err.message || 'Failed to import YouTube course.';
      setError(message);
      if (err.response?.status === 409 && err.response?.data?.courseId) {
        setDuplicateCourseId(err.response.data.courseId);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleApplyPreset = (preset: (typeof SAMPLE_PRESETS)[0]) => {
    setPlaylistUrl(preset.url);
    setCategory(preset.category);
    setError(null);
    setDuplicateCourseId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div
        className="relative w-full max-w-lg rounded-2xl bg-[#111113]/95 backdrop-blur-xl border border-white/15 shadow-2xl p-6 sm:p-7 text-zinc-100 overflow-visible before:content-[''] before:absolute before:inset-x-4 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-emerald-400/60 before:to-transparent"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="absolute top-5 right-5 p-1.5 rounded-lg text-zinc-400 hover:text-zinc-50 hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400 flex-shrink-0">
            <Youtube className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-lg font-bold text-zinc-50 tracking-tight">
              Add YouTube Course or Video
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Paste any YouTube Playlist or Single Video link to track lessons in-app.
            </p>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
            <div className="flex-1">
              <p className="font-medium leading-relaxed">{error}</p>
              {duplicateCourseId && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate(`/courses/${duplicateCourseId}`);
                  }}
                  className="mt-2 text-xs font-semibold text-emerald-300 hover:text-emerald-200 underline flex items-center gap-1 cursor-pointer"
                >
                  View Existing Course <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Import Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              YouTube Playlist or Video URL <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={playlistUrl}
              onChange={(e) => setPlaylistUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... or https://www.youtube.com/playlist?list=..."
              disabled={loading}
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950/85 border border-white/15 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none transition-all"
              required
            />
            <p className="text-[11px] text-zinc-500 mt-1.5 flex items-center gap-1">
              <HelpCircle className="w-3 h-3 text-emerald-400 flex-shrink-0" />
              <span>
                Supports playlists (?list=), watch links (with or without &amp;t=), youtu.be, and /shorts.
              </span>
            </p>
          </div>

          {/* Custom Obsidian Glass Dropdown for Course Category */}
          <div ref={catDropdownRef} className="relative">
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Course Category{' '}
              {formattedRole ? (
                <span className="text-emerald-400 font-medium">
                  (Suggested for {formattedRole})
                </span>
              ) : null}
            </label>

            <button
              type="button"
              disabled={loading}
              onClick={() => setCatOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={catOpen}
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950/85 border border-white/15 hover:border-emerald-500/45 text-xs font-medium text-zinc-100 flex items-center justify-between gap-2 outline-none transition-all cursor-pointer"
            >
              <span className="truncate">{category}</span>
              <ChevronDown
                className={`w-4 h-4 text-zinc-400 flex-shrink-0 transition-transform duration-200 ${
                  catOpen ? 'rotate-180 text-emerald-400' : ''
                }`}
              />
            </button>

            {catOpen && (
              <div
                role="listbox"
                aria-label="Course Category"
                className="absolute left-0 right-0 top-full mt-2 bg-[#111113]/95 backdrop-blur-xl border border-white/15 rounded-xl shadow-2xl p-1.5 z-50 max-h-56 overflow-y-auto space-y-0.5"
              >
                {CATEGORIES.map((cat) => {
                  const isSelected = cat === category;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        setCategory(cat);
                        setCatOpen(false);
                      }}
                      className={`w-full px-3 py-2 rounded-lg text-xs text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-500/15 text-emerald-300 font-semibold'
                          : 'text-zinc-300 hover:bg-white/[0.05] hover:text-zinc-50'
                      }`}
                    >
                      <span className="truncate">{cat}</span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Presets */}
          <div className="pt-1">
            <span className="text-[11px] font-semibold text-zinc-400 mb-2 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-emerald-400" /> Try a sample playlist preset:
            </span>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  disabled={loading}
                  onClick={() => handleApplyPreset(preset)}
                  className="px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-900 border border-white/10 hover:border-emerald-500/40 text-[11px] text-zinc-300 hover:text-emerald-300 transition-colors cursor-pointer"
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/[0.08] mt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-zinc-900 border border-white/10 hover:bg-zinc-800 text-xs font-semibold text-zinc-300 hover:text-zinc-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !playlistUrl.trim()}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-zinc-950 flex items-center gap-2 shadow-[0_0_20px_-6px_rgba(16,185,129,0.6)] disabled:opacity-50 transition-all cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Importing...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Add Course</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

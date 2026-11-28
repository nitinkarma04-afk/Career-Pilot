import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  X, 
  Youtube, 
  Sparkles, 
  AlertCircle, 
  Loader2, 
  CheckCircle2, 
  ArrowRight,
  HelpCircle
} from 'lucide-react';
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
  'General'
];

// Presets for quick student demonstration and testing
const SAMPLE_PRESETS = [
  {
    name: 'Full Stack Web Dev',
    url: 'https://www.youtube.com/playlist?list=PL4cUxeGndae83jE_tC_k43iZ2d1rP56_d',
    category: 'Web Development'
  },
  {
    name: 'DSA Technical Prep',
    url: 'https://www.youtube.com/playlist?list=PLot-Xpze53lf5C3HSjCnyFghlW0G1UnXo',
    category: 'Data Structures & Algorithms'
  },
  {
    name: 'System Design Primer',
    url: 'https://www.youtube.com/playlist?list=PLMC9HnG_svUXS44v2QcA1hYwZ7hIeq3kM',
    category: 'System Design'
  }
];

export const ImportPlaylistModal: React.FC<ImportPlaylistModalProps> = ({
  isOpen,
  onClose,
  onImportSuccess
}) => {
  const navigate = useNavigate();
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [category, setCategory] = useState('Web Development');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicateCourseId, setDuplicateCourseId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playlistUrl.trim()) {
      setError('Please provide a YouTube playlist URL or Playlist ID.');
      return;
    }

    setLoading(true);
    setError(null);
    setDuplicateCourseId(null);

    try {
      const res = await api.post('/courses/import', {
        playlistUrl: playlistUrl.trim(),
        category
      });

      if (res.data.success && res.data.course) {
        onImportSuccess(res.data.course);
        onClose();
      }
    } catch (err: any) {
      console.error('Import error:', err);
      const message = err.response?.data?.message || err.message || 'Failed to import playlist.';
      setError(message);
      if (err.response?.status === 409 && err.response?.data?.courseId) {
        setDuplicateCourseId(err.response.data.courseId);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleApplyPreset = (preset: typeof SAMPLE_PRESETS[0]) => {
    setPlaylistUrl(preset.url);
    setCategory(preset.category);
    setError(null);
    setDuplicateCourseId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div 
        className="relative w-full max-w-lg rounded-2xl bg-[#0e1424] border border-slate-700/80 shadow-2xl p-6 sm:p-7 text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          disabled={loading}
          className="absolute top-5 right-5 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500 flex-shrink-0">
            <Youtube className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Import YouTube Playlist</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Transform any YouTube playlist into an organized, trackable course.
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
                  className="mt-2 text-xs font-semibold text-rose-300 hover:text-white underline flex items-center gap-1"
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
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              YouTube Playlist URL or Playlist ID <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={playlistUrl}
                onChange={(e) => setPlaylistUrl(e.target.value)}
                placeholder="https://www.youtube.com/playlist?list=PL4cUxeGndae83jE_tC_k..."
                disabled={loading}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-xs text-white placeholder-slate-500 outline-none transition-all"
                required
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
              <HelpCircle className="w-3 h-3" /> Supports playlist URLs and watch links containing a &amp;list= parameter.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Course Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={loading}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-xs text-white outline-none transition-all"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Quick Presets */}
          <div className="pt-2">
            <span className="text-[11px] font-semibold text-slate-400 block mb-2 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400" /> Try a sample playlist preset:
            </span>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  disabled={loading}
                  onClick={() => handleApplyPreset(preset)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-[11px] text-slate-300 hover:text-white transition-colors"
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800 mt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !playlistUrl.trim()}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 via-brand-500 to-indigo-600 hover:opacity-95 text-xs font-bold text-white flex items-center gap-2 shadow-lg shadow-brand-500/20 disabled:opacity-50 transition-all"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Importing Playlist...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Import Playlist</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

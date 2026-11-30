import React, { useState, useEffect, useRef } from 'react';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { NextStepBanner } from '../components/common/NextStepBanner';
import {
  Upload,
  FileText,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Download,
  Trash2,
  ChevronDown,
  ChevronUp,
  X,
  Target,
  Briefcase,
  History,
  FileCheck2,
  AlertCircle,
  Clock,
  Copy,
  Check,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Resume, CategoryScore } from '../types';

const GLASS_PANEL =
  "relative rounded-2xl bg-[#111113]/90 backdrop-blur-xl border border-white/[0.09] p-6 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.85)] overflow-hidden transition-all duration-200 hover:border-emerald-500/30 before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-emerald-400/50 before:to-transparent";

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

const formatRoleLabel = (role: string) =>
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

const PRESET_ROLES = [
  'Software Development Engineer',
  'Full Stack Developer',
  'MERN Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'DevOps / Cloud Engineer',
  'AI / ML Engineer',
  'Data Scientist / ML Engineer',
];

interface ActionPlanItem {
  id: string;
  title: string;
  detail: string;
  tag: 'QUICK WIN' | 'STAND OUT' | 'SKILL GAP' | 'FORMATTING';
}

export const ResumePage: React.FC = () => {
  const { profile } = useAuth();
  const [resume, setResume] = useState<Resume | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [downloadingReport, setDownloadingReport] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Role Sync & Optional Job Description Matching
  const [showJdInput, setShowJdInput] = useState(false);
  const [jobDescription, setJobDescription] = useState('');
  const [targetRole, setTargetRole] = useState(
    profile?.targetRole || 'Software Development Engineer'
  );
  const [roleInitialized, setRoleInitialized] = useState(false);

  // Interactive UI States
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [copiedSkill, setCopiedSkill] = useState<string | null>(null);
  const [copiedRewriteIdx, setCopiedRewriteIdx] = useState<number | null>(null);
  const [completedActions, setCompletedActions] = useState<{ [id: string]: boolean }>({});
  const [history, setHistory] = useState<Resume[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<{ [key: string]: boolean }>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const roleMenuRef = useRef<HTMLDivElement>(null);

  const availableRoles = (() => {
    const seen = new Set<string>();
    const result: string[] = [];
    const candidates = [
      ...(profile?.targetRole ? [profile.targetRole] : []),
      ...(resume?.jobMatch?.targetRole ? [resume.jobMatch.targetRole] : []),
      ...PRESET_ROLES,
    ];
    candidates.forEach((raw) => {
      const formatted = formatRoleLabel(raw);
      const key = formatted.toLowerCase();
      if (formatted && !seen.has(key)) {
        seen.add(key);
        result.push(formatted);
      }
    });
    return result;
  })();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (roleMenuRef.current && !roleMenuRef.current.contains(e.target as Node)) {
        setRoleMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setRoleMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    fetchLatestResume();
    fetchResumeHistory();
  }, []);

  useEffect(() => {
    if (!roleInitialized) {
      if (profile?.targetRole) {
        setTargetRole(formatRoleLabel(profile.targetRole));
        setRoleInitialized(true);
      } else if (resume?.jobMatch?.targetRole) {
        setTargetRole(formatRoleLabel(resume.jobMatch.targetRole));
        setRoleInitialized(true);
      }
    }
  }, [profile?.targetRole, resume?.jobMatch?.targetRole, roleInitialized]);

  const fetchLatestResume = async () => {
    try {
      const res = await api.get('/resume');
      if (res.data.success && res.data.resume) {
        setResume(res.data.resume);
      }
    } catch (err: any) {
      console.warn('Failed to fetch latest resume:', err?.response?.data?.message || err.message);
    }
  };

  const fetchResumeHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await api.get('/resume/history?limit=10');
      if (res.data.success) {
        setHistory(res.data.history || []);
      }
    } catch (err: any) {
      console.warn('Failed to load resume history:', err?.response?.data?.message || err.message);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    validateAndSetFile(droppedFile);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    validateAndSetFile(selectedFile || null);
  };

  const validateAndSetFile = (f: File | null) => {
    setErrorMessage(null);
    if (!f) return;

    if (!f.name.toLowerCase().endsWith('.pdf') && f.type !== 'application/pdf') {
      setErrorMessage('Please select a PDF document (.pdf). Other formats are not supported.');
      setFile(null);
      return;
    }

    if (f.size > 5 * 1024 * 1024) {
      setErrorMessage('File size exceeds the 5MB limit. Please upload a smaller PDF resume.');
      setFile(null);
      return;
    }

    setFile(f);
  };

  const removeFile = () => {
    setFile(null);
    setErrorMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleUploadAndAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setUploadStage('Uploading your PDF safely...');
    setErrorMessage(null);

    const formData = new FormData();
    formData.append('resume', file);
    if (targetRole) formData.append('targetRole', targetRole);
    if (jobDescription.trim()) formData.append('jobDescription', jobDescription.trim());

    const timer1 = setTimeout(() => setUploadStage('Reading your resume sections...'), 700);
    const timer2 = setTimeout(() => setUploadStage('Checking role skills & keywords...'), 2000);
    const timer3 = setTimeout(() => setUploadStage('Preparing your report...'), 3400);

    try {
      const res = await api.post('/resume/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.success && res.data.resume) {
        setResume(res.data.resume);
        setCompletedActions({});
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        fetchResumeHistory();
      }
    } catch (err: any) {
      const msg =
        err.response?.data?.message || 'Failed to upload and analyze resume. Please try again.';
      setErrorMessage(msg);
    } finally {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      setUploading(false);
      setUploadStage(null);
    }
  };

  const handleReanalyze = async () => {
    if (!resume?._id) return;
    setAnalyzing(true);
    setErrorMessage(null);

    try {
      const res = await api.post(`/resume/analysis/${resume._id}/reanalyze`, {
        targetRole,
        jobDescription: jobDescription.trim(),
      });

      if (res.data.success && res.data.resume) {
        setResume(res.data.resume);
        setCompletedActions({});
        fetchResumeHistory();
      }
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.message || 'Re-analysis failed. Please upload your PDF again.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDownloadReport = async () => {
    if (!resume?._id) return;
    setDownloadingReport(true);
    try {
      const res = await api.get(`/resume/analysis/${resume._id}/report`, {
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'text/plain;charset=utf-8' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const safeName = (resume.originalName || 'resume').replace(/[^a-zA-Z0-9_-]/g, '_');
      link.download = `CareerPilot_Audit_${safeName}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      setErrorMessage('Failed to download report. Please try again.');
    } finally {
      setDownloadingReport(false);
    }
  };

  const handleSelectHistoryItem = async (historyId: string) => {
    try {
      const res = await api.get(`/resume/analysis/${historyId}`);
      if (res.data.success && res.data.resume) {
        setResume(res.data.resume);
        setCompletedActions({});
        setShowHistoryModal(false);
      }
    } catch (err: any) {
      setErrorMessage('Failed to load selected analysis.');
    }
  };

  const handleDeleteHistoryItem = async (historyId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this resume analysis?')) return;

    try {
      await api.delete(`/resume/analysis/${historyId}`);
      setHistory((prev) => prev.filter((item) => item._id !== historyId));
      if (resume?._id === historyId) {
        setResume(null);
      }
    } catch (err: any) {
      setErrorMessage('Failed to delete resume analysis.');
    }
  };

  const toggleCategoryExpand = (categoryName: string) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [categoryName]: !prev[categoryName],
    }));
  };

  const handleCopySkill = (skill: string) => {
    navigator.clipboard.writeText(skill);
    setCopiedSkill(skill);
    setTimeout(() => setCopiedSkill((prev) => (prev === skill ? null : prev)), 1800);
  };

  const handleCopyRewrite = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedRewriteIdx(idx);
    setTimeout(() => setCopiedRewriteIdx((prev) => (prev === idx ? null : prev)), 1800);
  };

  const toggleActionDone = (id: string) => {
    setCompletedActions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getScoreRating = (score: number) => {
    if (score >= 80) {
      return {
        label: 'Strong Fit',
        encouragement: 'Your resume is well-structured and lines up closely with what recruiters look for.',
        color: 'text-emerald-300',
        pill: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
        stroke: '#10B981',
      };
    }
    if (score >= 65) {
      return {
        label: 'Good Match',
        encouragement: 'You have a solid foundation. A few targeted skill additions will make it even stronger.',
        color: 'text-emerald-300',
        pill: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
        stroke: '#10B981',
      };
    }
    return {
      label: 'Needs Polish',
      encouragement: 'Good start! Follow the quick wins below to highlight your skills and projects.',
      color: 'text-amber-300',
      pill: 'bg-amber-500/15 border-amber-500/35 text-amber-300',
      stroke: '#F59E0B',
    };
  };

  const getSectionStatusLabel = (pct: number) => {
    if (pct >= 85) return { text: 'Excellent', cls: 'text-emerald-300' };
    if (pct >= 75) return { text: 'Good', cls: 'text-emerald-400' };
    if (pct >= 55) return { text: 'Could improve', cls: 'text-amber-300' };
    return { text: 'Add more', cls: 'text-amber-400' };
  };

  // Animated Circular SVG Progress Ring
  const gaugeRadius = 52;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const clampedScore = Math.min(100, Math.max(0, resume?.atsScore || 0));
  const gaugeDashOffset =
    gaugeCircumference - (clampedScore / 100) * gaugeCircumference;
  const scoreRating = getScoreRating(clampedScore);

  // Skills for Section 2 & 3
  const matchedSkills: string[] = resume
    ? resume.jobMatch?.matchingSkills?.length
      ? resume.jobMatch.matchingSkills
      : resume.recommendedKeywords?.some((k) => k.inResume)
        ? resume.recommendedKeywords.filter((k) => k.inResume).map((k) => k.keyword)
        : (resume.parsedData?.skills || []).slice(0, 8)
    : [];

  const missingSkills: string[] = resume
    ? Array.from(
        new Set([
          ...(resume.missingSkills || []),
          ...(resume.jobMatch?.missingSkills || []),
        ])
      ).filter(Boolean)
    : [];

  const detectedSkillsCount = resume?.parsedData?.skills?.length || matchedSkills.length;
  const firstEdu = resume?.parsedData?.education?.[0];
  const educationSummary = firstEdu?.degree
    ? `${firstEdu.degree}${firstEdu.year ? ` (${firstEdu.year})` : ''}`
    : 'Detected in resume';

  // Action Plan Items for Section 4
  const actionPlanItems: ActionPlanItem[] = resume
    ? [
        ...(resume.prioritizedRecommendations || []).map((rec, idx) => ({
          id: `rec-${idx}`,
          title: rec.category || 'Recommended Polish',
          detail: rec.recommendation,
          tag:
            rec.priority === 'high'
              ? ('SKILL GAP' as const)
              : rec.priority === 'medium'
                ? ('QUICK WIN' as const)
                : ('STAND OUT' as const),
        })),
        ...(resume.formattingSuggestions || []).slice(0, 2).map((sug, idx) => ({
          id: `fmt-${idx}`,
          title: 'Formatting & Readability',
          detail: sug,
          tag: 'FORMATTING' as const,
        })),
      ].slice(0, 5)
    : [];

  const savedActionsCount = actionPlanItems.filter((item) => completedActions[item.id]).length;

  const getTagStyle = (tag: ActionPlanItem['tag']) => {
    switch (tag) {
      case 'SKILL GAP':
        return 'bg-rose-500/10 border-rose-500/30 text-rose-300';
      case 'QUICK WIN':
        return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300';
      case 'STAND OUT':
        return 'bg-teal-500/10 border-teal-500/30 text-teal-300';
      case 'FORMATTING':
        return 'bg-amber-500/10 border-amber-500/30 text-amber-300';
    }
  };

  return (
    <div
      className="min-h-screen bg-[#09090B] flex text-zinc-100 font-sans selection:bg-emerald-500 selection:text-zinc-950 overflow-x-clip relative"
      style={{
        backgroundImage:
          'radial-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <Navbar
          title="Resume Analyzer"
          subtitle="Make your experience stand out. We'll help you find the next step."
        />

        <main className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full space-y-8">
          {/* =============================================================== */}
          {/* SECTION 1: Clean Split Upload Hero Card                         */}
          {/* =============================================================== */}
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                  YOUR CAREER, ONE STEP AT A TIME
                </span>
                <div>
                  <h1 className="font-['Plus_Jakarta_Sans',sans-serif] text-2xl sm:text-3xl font-extrabold text-zinc-50 tracking-tight">
                    Resume Analyzer
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                    Make your experience stand out. We&apos;ll help you find the next step.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowHistoryModal(!showHistoryModal)}
                className="px-4 py-2.5 rounded-xl bg-[#111113]/90 border border-white/10 hover:border-emerald-500/35 text-xs font-semibold text-zinc-300 hover:text-zinc-50 inline-flex items-center gap-2 transition-all self-start sm:self-auto cursor-pointer"
              >
                <History className="w-4 h-4 text-emerald-400" />
                <span className="tabular-nums">Analysis History ({history.length})</span>
              </button>
            </div>

            {/* Error Alert */}
            {errorMessage && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-start justify-between gap-3 text-xs">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Heads up: </span>
                    <span>{errorMessage}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorMessage(null)}
                  className="text-rose-400 hover:text-rose-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* 2-Column Upload Card */}
            <form
              onSubmit={handleUploadAndAnalyze}
              className="relative rounded-2xl bg-[#111113]/90 backdrop-blur-xl border border-white/[0.09] p-6 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.85)] overflow-visible transition-all duration-200 hover:border-emerald-500/30 before:content-[''] before:absolute before:inset-x-4 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-emerald-400/50 before:to-transparent grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
            >
              {/* Left Column (8 Cols): Dropzone + Optional JD + Submit */}
              <div className="lg:col-span-8 flex flex-col justify-between space-y-4">
                <div>
                  <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-base sm:text-lg font-bold text-zinc-50">
                    Let&apos;s analyze your resume
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Upload your PDF resume and discover how ready you are for your target role.
                  </p>
                </div>

                {!file ? (
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                      isDragging
                        ? 'border-emerald-400 bg-emerald-500/10'
                        : 'border-emerald-500/30 bg-zinc-950/60 hover:border-emerald-400/60 hover:bg-emerald-500/[0.04]'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handleFileChange}
                      className="hidden"
                      id="resume-file-input"
                    />
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-emerald-400/20 to-zinc-950 border border-emerald-400/35 flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
                        <Upload className="w-5 h-5 text-emerald-300" />
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-semibold text-zinc-200">
                          Drag &amp; drop your resume here or{' '}
                          <span className="text-emerald-400 underline">
                            browse files from your device
                          </span>
                        </p>
                        <p className="text-[11px] text-zinc-500 mt-1">PDF • Up to 5 MB</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-zinc-950/85 border border-emerald-500/35 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center flex-shrink-0">
                        <FileCheck2 className="w-5 h-5 text-emerald-300" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-zinc-50 truncate">{file.name}</p>
                        <p className="text-[11px] text-zinc-400">
                          {formatFileSize(file.size)} • Ready to check
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={removeFile}
                      className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-rose-400 transition-colors cursor-pointer"
                      title="Remove file"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Collapsible JD Matching */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowJdInput(!showJdInput)}
                    className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Briefcase className="w-3.5 h-3.5" />
                    {showJdInput
                      ? 'Hide job description box'
                      : '+ Match against a Job Description'}
                  </button>

                  {showJdInput && (
                    <div className="mt-3 p-4 rounded-xl bg-zinc-950/80 border border-white/10 space-y-2">
                      <label className="text-xs font-semibold text-zinc-300 block">
                        Paste Job Description (Optional)
                      </label>
                      <textarea
                        value={jobDescription}
                        onChange={(e) => setJobDescription(e.target.value)}
                        placeholder="Paste the job posting requirements here to see how closely your resume matches..."
                        rows={3}
                        className="w-full bg-[#09090B] border border-white/10 rounded-xl p-3 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-emerald-500/60"
                      />
                    </div>
                  )}
                </div>

                {/* Bottom Bar: Privacy Note + Upload & Analyze */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    Your file stays private and encrypted.
                  </span>

                  <button
                    type="submit"
                    disabled={!file || uploading}
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs inline-flex items-center justify-center gap-2 shadow-[0_0_24px_-6px_rgba(16,185,129,0.55)] transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {uploading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
                        <span>{uploadStage || 'Analyzing...'}</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Upload &amp; Analyze</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Right Column (4 Cols): Role Selector & 3D AI Ready Badge */}
              <div className="lg:col-span-4 rounded-2xl bg-zinc-950/75 border border-white/[0.08] p-5 flex flex-col justify-between gap-5">
                <div className="flex flex-col items-center text-center pt-2">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400/25 via-emerald-500/10 to-zinc-950 border border-emerald-400/40 flex items-center justify-center shadow-[0_12px_30px_-8px_rgba(16,185,129,0.45)]">
                      <FileText className="w-7 h-7 text-emerald-300" />
                    </div>
                    <span className="absolute -top-2 -right-8 px-2.5 py-0.5 rounded-full bg-emerald-500 text-zinc-950 text-[10px] font-extrabold shadow-lg">
                      AI Ready ✓
                    </span>
                  </div>
                </div>

                <div className="space-y-2" ref={roleMenuRef}>
                  <label className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-emerald-400" />
                    Analyze for a role
                  </label>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setRoleMenuOpen((prev) => !prev)}
                      aria-haspopup="listbox"
                      aria-expanded={roleMenuOpen}
                      className="w-full bg-[#111113] border border-white/15 hover:border-emerald-500/45 text-xs font-medium text-zinc-100 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 focus:outline-none focus:border-emerald-500/60 transition-all cursor-pointer"
                    >
                      <span className="truncate">{formatRoleLabel(targetRole)}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-zinc-400 flex-shrink-0 transition-transform duration-200 ${
                          roleMenuOpen ? 'rotate-180 text-emerald-400' : ''
                        }`}
                      />
                    </button>

                    {roleMenuOpen && (
                      <div
                        role="listbox"
                        aria-label="Target Role"
                        className="absolute left-0 right-0 top-full mt-2 bg-[#111113]/95 backdrop-blur-xl border border-white/15 rounded-xl shadow-2xl p-1.5 z-40 max-h-60 overflow-y-auto space-y-0.5"
                      >
                        {availableRoles.map((role) => {
                          const isSelected =
                            role.toLowerCase() === targetRole.trim().toLowerCase();
                          return (
                            <button
                              key={role}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                setTargetRole(role);
                                setRoleMenuOpen(false);
                              }}
                              className={`w-full px-3 py-2 rounded-lg text-xs text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-emerald-500/15 text-emerald-300 font-semibold'
                                  : 'text-zinc-300 hover:bg-white/[0.05] hover:text-zinc-50'
                              }`}
                            >
                              <span className="truncate">{role}</span>
                              {isSelected && (
                                <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    We&apos;ll focus your feedback on the skills employers look for.
                  </p>
                </div>
              </div>
            </form>
          </section>

          {/* =============================================================== */}
          {/* REPORT SECTIONS (2, 3, 4)                                       */}
          {/* =============================================================== */}
          {resume ? (
            <div className="space-y-8">
              {/* =========================================================== */}
              {/* SECTION 2: Report Header + Top 2-Card Summary               */}
              {/* =========================================================== */}
              <section className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-400 block">
                      YOUR REPORT
                    </span>
                    <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-xl sm:text-2xl font-bold text-zinc-50 tracking-tight mt-0.5">
                      A clearer picture of your next step
                    </h2>
                    <p className="text-xs text-zinc-400 mt-1">
                      Simple, practical feedback to help you feel ready for{' '}
                      <span className="text-zinc-200 font-semibold">{targetRole}</span> roles.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleDownloadReport}
                      disabled={downloadingReport}
                      className="px-4 py-2 rounded-xl bg-zinc-900/90 border border-white/15 hover:border-emerald-500/40 text-xs font-semibold text-zinc-100 inline-flex items-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{downloadingReport ? 'Downloading...' : 'Download report'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleReanalyze}
                      disabled={analyzing}
                      className="px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 hover:bg-emerald-500/25 text-xs font-semibold text-emerald-300 inline-flex items-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${analyzing ? 'animate-spin' : ''}`}
                      />
                      <span>{analyzing ? 'Re-analyzing...' : 'Re-analyze'}</span>
                    </button>
                  </div>
                </div>

                {/* Top 2-Card Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Left Card (5 Cols): ATS match score */}
                  <div className={`${GLASS_PANEL} lg:col-span-5 flex flex-col justify-between gap-5`}>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-zinc-50">
                        ATS match score
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${scoreRating.pill}`}
                      >
                        {scoreRating.label}
                      </span>
                    </div>

                    <div className="flex flex-col items-center text-center gap-4 py-1">
                      <div className="relative w-32 h-32 flex items-center justify-center">
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-2 rounded-full bg-emerald-500/10 blur-2xl"
                        />
                        <svg className="relative w-32 h-32 -rotate-90" viewBox="0 0 124 124">
                          <circle
                            cx="62"
                            cy="62"
                            r={gaugeRadius}
                            fill="none"
                            stroke="rgba(255,255,255,0.08)"
                            strokeWidth="9"
                          />
                          <circle
                            cx="62"
                            cy="62"
                            r={gaugeRadius}
                            fill="none"
                            stroke={scoreRating.stroke}
                            strokeWidth="9"
                            strokeLinecap="round"
                            strokeDasharray={gaugeCircumference}
                            strokeDashoffset={gaugeDashOffset}
                            className="transition-all duration-1000 ease-out drop-shadow-[0_0_12px_rgba(16,185,129,0.55)]"
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span
                            className={`font-['Plus_Jakarta_Sans',sans-serif] text-3xl font-extrabold tabular-nums ${scoreRating.color}`}
                          >
                            {resume.atsScore}
                          </span>
                          <span className="text-[11px] text-zinc-400 font-medium">
                            out of 100
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-zinc-300 leading-relaxed max-w-xs">
                        {scoreRating.encouragement}
                      </p>
                    </div>

                    <p className="text-[11px] text-zinc-500 pt-3 border-t border-white/[0.08]">
                      A higher score means your resume matches more of the role&apos;s requirements.
                    </p>
                  </div>

                  {/* Right Card (7 Cols): Resume overview */}
                  <div className={`${GLASS_PANEL} lg:col-span-7 flex flex-col justify-between gap-5`}>
                    <div>
                      <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-zinc-50">
                        Resume overview
                      </h3>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        The key details at a glance
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="bg-zinc-950/75 border border-white/[0.07] rounded-xl p-3.5 space-y-1">
                        <span className="text-[11px] font-medium text-zinc-400">
                          Skills detected
                        </span>
                        <p className="text-base font-bold text-zinc-50 tabular-nums">
                          {detectedSkillsCount} skills
                        </p>
                        <p className="text-[11px] text-emerald-300 tabular-nums">
                          {matchedSkills.length} match this role
                        </p>
                      </div>

                      <div className="bg-zinc-950/75 border border-white/[0.07] rounded-xl p-3.5 space-y-1">
                        <span className="text-[11px] font-medium text-zinc-400">
                          Length &amp; Metrics
                        </span>
                        <p className="text-base font-bold text-zinc-50 tabular-nums">
                          {resume.wordCount || resume.parsedData?.wordCount || 0} words
                        </p>
                        <p className="text-[11px] text-zinc-400 tabular-nums">
                          {resume.pageCount || resume.parsedData?.pageCount || 1} page •{' '}
                          {resume.parsedData?.metricCount || 0} numbers
                        </p>
                      </div>

                      <div className="bg-zinc-950/75 border border-white/[0.07] rounded-xl p-3.5 space-y-1">
                        <span className="text-[11px] font-medium text-zinc-400">
                          Education
                        </span>
                        <p className="text-sm font-bold text-zinc-50 truncate" title={educationSummary}>
                          {educationSummary}
                        </p>
                        <p className="text-[11px] text-zinc-400 truncate">
                          {firstEdu?.institution || resume.originalName}
                        </p>
                      </div>

                      <div className="bg-zinc-950/75 border border-white/[0.07] rounded-xl p-3.5 space-y-1">
                        <span className="text-[11px] font-medium text-zinc-400">
                          Formatting
                        </span>
                        <p className="text-base font-bold text-emerald-300">
                          ✓ Easy to scan
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          Clear section structure
                        </p>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-zinc-300">
                        Keyword matching looks for skills and phrases that fit your selected role.
                      </span>
                      <span className="tabular-nums px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-bold text-emerald-300 flex-shrink-0">
                        {matchedSkills.length} found
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* =========================================================== */}
              {/* SECTION 3: Middle 2-Column Diagnostic                       */}
              {/* =========================================================== */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left Card (6 Cols): Resume section check */}
                <div className={`${GLASS_PANEL} lg:col-span-6 flex flex-col justify-between gap-4`}>
                  <div>
                    <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-zinc-50">
                      Resume section check
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      See what&apos;s already working and what to polish.
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {resume.categoryScores?.map((cat: CategoryScore, idx: number) => {
                      const pct = Math.round((cat.score / cat.maxScore) * 100);
                      const status = getSectionStatusLabel(pct);
                      const isExpanded = !!expandedCategories[cat.category];

                      return (
                        <div
                          key={idx}
                          className="rounded-xl bg-zinc-950/75 border border-white/[0.08] hover:border-emerald-500/30 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => toggleCategoryExpand(cat.category)}
                            className="w-full p-3.5 text-left space-y-2 cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-zinc-100 truncate">
                                {cat.category}
                              </span>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                <span className={`text-[11px] font-semibold ${status.cls}`}>
                                  {status.text}
                                </span>
                                <span className="tabular-nums font-bold text-zinc-200">
                                  {pct}%
                                </span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                                )}
                              </div>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-zinc-800/90 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-700 ${
                                  pct >= 75 ? 'bg-emerald-400' : 'bg-amber-400'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </button>

                          {isExpanded && (
                            <div className="px-3.5 pb-3.5 pt-2 border-t border-white/[0.06] space-y-2 text-xs">
                              {cat.evidence?.[0] && (
                                <p className="text-zinc-300">
                                  <strong className="text-emerald-300">Found:</strong>{' '}
                                  {cat.evidence[0]}
                                </p>
                              )}
                              {cat.recommendations?.[0] && (
                                <p className="text-amber-300">
                                  <strong>Tip:</strong> {cat.recommendations[0]}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-[11px] text-zinc-500 pt-2 border-t border-white/[0.08]">
                    Focus first on sections marked &quot;Could improve&quot; or &quot;Add more&quot;.
                  </p>
                </div>

                {/* Right Card (6 Cols): Skills for this role */}
                <div className={`${GLASS_PANEL} lg:col-span-6 flex flex-col justify-between gap-5`}>
                  <div className="space-y-5">
                    <div>
                      <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-zinc-50">
                        Skills for this role
                      </h3>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        A skill gap is a helpful next step, not a setback.
                      </p>
                    </div>

                    {/* Matched skills */}
                    <div className="space-y-2.5">
                      <span className="text-xs font-semibold text-emerald-300 block">
                        Matched skills ({matchedSkills.length})
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {matchedSkills.length > 0 ? (
                          matchedSkills.map((sk, i) => (
                            <span
                              key={i}
                              className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-medium text-emerald-300"
                            >
                              ✓ {sk}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-zinc-500 italic">
                            Upload a resume with technical skills to see matches.
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Worth learning next */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-amber-300">
                          Worth learning next ({missingSkills.length})
                        </span>
                        <span className="text-[10px] text-zinc-500">Click to copy</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {missingSkills.length > 0 ? (
                          missingSkills.map((sk, i) => {
                            const isCopied = copiedSkill === sk;
                            return (
                              <button
                                key={i}
                                type="button"
                                onClick={() => handleCopySkill(sk)}
                                className={`px-3 py-1 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                                  isCopied
                                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                                    : 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:border-amber-400/60'
                                }`}
                              >
                                <span>{isCopied ? '✓' : '+'}</span>
                                <span>{sk}</span>
                                {isCopied && (
                                  <span className="text-[10px] text-emerald-300">
                                    Copied ✓
                                  </span>
                                )}
                              </button>
                            );
                          })
                        ) : (
                          <span className="text-xs text-emerald-300">
                            Great coverage! No major missing skills detected.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-zinc-500 pt-3 border-t border-white/[0.08]">
                    You don&apos;t need every skill. Start with one or two that fit your projects.
                  </p>
                </div>
              </section>

              {/* =========================================================== */}
              {/* SECTION 4: Action Plan, Weak Sentence Upgrades & Bridge     */}
              {/* =========================================================== */}
              <section className="space-y-6">
                {/* Your Action Plan */}
                {actionPlanItems.length > 0 && (
                  <div className={`${GLASS_PANEL} space-y-4`}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-zinc-50">
                          Your Action Plan
                        </h3>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          Small improvements, stronger applications
                        </p>
                      </div>
                      <span className="tabular-nums px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-300">
                        {savedActionsCount} of {actionPlanItems.length} completed
                      </span>
                    </div>

                    <div className="space-y-3">
                      {actionPlanItems.map((item, idx) => {
                        const isDone = !!completedActions[item.id];
                        return (
                          <div
                            key={item.id}
                            className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                              isDone
                                ? 'bg-emerald-500/[0.06] border-emerald-500/30'
                                : 'bg-zinc-950/75 border-white/[0.08]'
                            }`}
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <span className="tabular-nums w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center justify-center flex-shrink-0">
                                0{idx + 1}
                              </span>
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`text-xs font-bold ${
                                      isDone ? 'text-zinc-400 line-through' : 'text-zinc-100'
                                    }`}
                                  >
                                    {item.title}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${getTagStyle(
                                      item.tag
                                    )}`}
                                  >
                                    {item.tag}
                                  </span>
                                </div>
                                <p className="text-xs text-zinc-400">{item.detail}</p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleActionDone(item.id)}
                              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 flex-shrink-0 transition-all cursor-pointer self-start sm:self-center ${
                                isDone
                                  ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                                  : 'bg-zinc-900 border border-white/15 hover:border-emerald-500/40 text-zinc-200'
                              }`}
                            >
                              {isDone ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Saved ✓</span>
                                </>
                              ) : (
                                <span>Mark done</span>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Upgrade Weak Sentences (Before -> After) */}
                {resume.bulletImprovements && resume.bulletImprovements.length > 0 && (
                  <div className={`${GLASS_PANEL} space-y-4`}>
                    <div>
                      <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-zinc-50">
                        Upgrade Weak Sentences
                      </h3>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Clearer, stronger versions of your existing bullet points ready to paste into your resume.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {resume.bulletImprovements.map((imp, idx) => {
                        const isCopied = copiedRewriteIdx === idx;
                        return (
                          <div
                            key={idx}
                            className="p-4 rounded-xl bg-zinc-950/80 border border-white/[0.08] flex flex-col justify-between gap-3 text-xs"
                          >
                            <div className="space-y-3">
                              <div className="space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
                                  BEFORE
                                </span>
                                <p className="text-zinc-400 italic leading-relaxed">
                                  &ldquo;{imp.originalText}&rdquo;
                                </p>
                              </div>

                              <div className="p-3 rounded-lg bg-emerald-500/[0.07] border border-emerald-500/25 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">
                                  AFTER
                                </span>
                                <p className="text-emerald-200 font-medium leading-relaxed">
                                  &ldquo;{imp.suggestedRewrite}&rdquo;
                                </p>
                              </div>
                            </div>

                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => handleCopyRewrite(imp.suggestedRewrite, idx)}
                                className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 hover:bg-emerald-500/25 text-[11px] font-semibold text-emerald-300 inline-flex items-center gap-1.5 transition-all cursor-pointer"
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Copied ✓</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            </div>
          ) : (
            /* Empty State */
            <div className={`${GLASS_PANEL} p-16 text-center space-y-3`}>
              <div className="w-16 h-16 rounded-2xl bg-zinc-950 border border-white/10 flex items-center justify-center mx-auto text-zinc-600">
                <FileText className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-zinc-300">No Resume Analyzed Yet</h3>
              <p className="text-xs text-zinc-500 max-w-md mx-auto">
                Upload your PDF resume above to get your ATS match score, role skill breakdown, and simple steps to make your application stand out.
              </p>
            </div>
          )}

          {/* History Drawer / Modal */}
          {showHistoryModal && (
            <div className="fixed inset-0 bg-[#09090B]/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
              <div className="bg-[#111113] border border-white/10 rounded-2xl p-6 max-w-2xl w-full max-h-[85vh] flex flex-col space-y-4 shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <History className="w-5 h-5 text-emerald-400" />
                    <h3 className="text-sm font-bold text-zinc-50">
                      Your Resume Analysis History
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowHistoryModal(false)}
                    className="p-1 rounded-lg text-zinc-400 hover:text-zinc-50 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="overflow-y-auto space-y-2 flex-1 pr-1">
                  {loadingHistory ? (
                    <div className="py-12 text-center text-xs text-zinc-400 flex flex-col items-center gap-2">
                      <div className="w-5 h-5 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                      <span>Loading history...</span>
                    </div>
                  ) : history.length === 0 ? (
                    <div className="py-12 text-center text-xs text-zinc-500">
                      No previous resume analyses found.
                    </div>
                  ) : (
                    history.map((item) => (
                      <div
                        key={item._id}
                        onClick={() => item._id && handleSelectHistoryItem(item._id)}
                        className={`p-3.5 rounded-xl border flex items-center justify-between gap-4 cursor-pointer transition-all ${
                          resume?._id === item._id
                            ? 'bg-emerald-500/10 border-emerald-500/40'
                            : 'bg-[#09090B]/60 border-white/10 hover:border-white/15'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-[#111113] border border-white/10 flex items-center justify-center font-bold text-emerald-300 text-sm flex-shrink-0 tabular-nums">
                            {item.atsScore}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-zinc-50 truncate">
                              {item.originalName}
                            </p>
                            <div className="flex items-center gap-3 text-[11px] text-zinc-400 mt-0.5">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {new Date(
                                  item.analyzedAt || item.createdAt || ''
                                ).toLocaleDateString()}
                              </span>
                              {item.jobMatch?.targetRole && (
                                <span className="truncate">• {item.jobMatch.targetRole}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button
                            type="button"
                            onClick={(e) =>
                              item._id && handleDeleteHistoryItem(item._id, e)
                            }
                            className="p-2 rounded-lg bg-zinc-800/80 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 transition-colors cursor-pointer"
                            title="Delete analysis"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Clear Next Step Banner */}
          <NextStepBanner
            description="Want to learn your missing skills with a step-by-step plan?"
            primaryLabel="Next: Open Skill Gap Analysis"
            primaryTo="/skills"
          />
        </main>
      </div>
    </div>
  );
};

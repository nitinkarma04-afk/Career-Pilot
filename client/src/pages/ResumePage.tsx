import React, { useState, useEffect, useRef } from 'react';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { NextStepBanner, StagePill } from '../components/common/NextStepBanner';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  Download,
  Trash2,
  ChevronDown,
  ChevronUp,
  X,
  Target,
  Briefcase,
  Layers,
  Award,
  ExternalLink,
  History,
  FileCheck2,
  AlertCircle,
  HelpCircle,
  Clock
} from 'lucide-react';
import { Badge } from '../components/Badge';
import api from '../services/api';
import { Resume, CategoryScore } from '../types';

export const ResumePage: React.FC = () => {
  const [resume, setResume] = useState<Resume | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [downloadingReport, setDownloadingReport] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Optional Job Description Matching
  const [showJdInput, setShowJdInput] = useState(false);
  const [jobDescription, setJobDescription] = useState('');
  const [targetRole, setTargetRole] = useState('Software Development Engineer');

  // History & Accordion states
  const [history, setHistory] = useState<Resume[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<{ [key: string]: boolean }>({});

  const fileInputRef = useRef<HTMLInputElement>(null);

  const availableRoles = [
    'Software Development Engineer',
    'Full Stack Developer',
    'Frontend Developer',
    'Backend Developer',
    'DevOps / Cloud Engineer',
    'Data Scientist / ML Engineer'
  ];

  useEffect(() => {
    fetchLatestResume();
    fetchResumeHistory();
  }, []);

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
    setUploadStage('Stage 1/4: Uploading PDF document securely...');
    setErrorMessage(null);

    const formData = new FormData();
    formData.append('resume', file);
    if (targetRole) formData.append('targetRole', targetRole);
    if (jobDescription.trim()) formData.append('jobDescription', jobDescription.trim());

    const timer1 = setTimeout(() => setUploadStage('Stage 2/4: Extracting text & parsing structural entities...'), 700);
    const timer2 = setTimeout(() => setUploadStage('Stage 3/4: Running Gemini ATS contextual evaluation...'), 2000);
    const timer3 = setTimeout(() => setUploadStage('Stage 4/4: Calculating scores & fact-preserving recommendations...'), 3500);

    try {
      const res = await api.post('/resume/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data.success && res.data.resume) {
        setResume(res.data.resume);
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        fetchResumeHistory();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to upload and analyze resume. Please try again.';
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
    setUploadStage('Re-evaluating with updated target role & job description...');
    setErrorMessage(null);

    try {
      const res = await api.post(`/resume/analysis/${resume._id}/reanalyze`, {
        targetRole,
        jobDescription: jobDescription.trim()
      });

      if (res.data.success && res.data.resume) {
        setResume(res.data.resume);
        fetchResumeHistory();
      }
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Re-analysis failed. Please upload your PDF again.');
    } finally {
      setAnalyzing(false);
      setUploadStage(null);
    }
  };

  const handleDownloadReport = async () => {
    if (!resume?._id) return;
    setDownloadingReport(true);
    try {
      const res = await api.get(`/resume/analysis/${resume._id}/report`, {
        responseType: 'blob'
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
      setHistory(prev => prev.filter(item => item._id !== historyId));
      if (resume?._id === historyId) {
        setResume(null);
      }
    } catch (err: any) {
      setErrorMessage('Failed to delete resume analysis.');
    }
  };

  const toggleCategoryExpand = (categoryName: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [categoryName]: !prev[categoryName]
    }));
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getScoreRating = (score: number) => {
    if (score >= 80) return { label: 'Excellent ATS Fit', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30' };
    if (score >= 65) return { label: 'Good Baseline', color: 'text-emerald-300', bg: 'bg-emerald-500/10 border-emerald-500/30' };
    return { label: 'Needs Improvement', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30' };
  };

  return (
    <div className="min-h-screen bg-[#09090B] flex text-zinc-100">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          title="Resume & ATS Module"
          subtitle="Upload real PDF resumes for deep ATS parsing, explainable scoring, keyword gap analysis, and job matching"
        />

        <main className="p-6 max-w-6xl mx-auto w-full space-y-6">
          {/* Top Control Bar with History Trigger */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <StagePill step={1} label="Resume Diagnostic" />
              <div>
                <h2 className="text-xl font-bold text-white tracking-tight">AI Resume Diagnostic Suite</h2>
                <p className="text-xs text-zinc-400">
                  Deterministic ATS evaluation combined with optional role-tailored matching.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowHistoryModal(!showHistoryModal)}
              className="px-4 py-2 rounded-xl bg-[#111113] border border-white/10 hover:border-white/15 text-xs font-semibold text-zinc-300 hover:text-white flex items-center gap-2 transition-colors"
            >
              <History className="w-4 h-4 text-emerald-400" />
              <span>Analysis History ({history.length})</span>
            </button>
          </div>

          {/* Error Alert */}
          {errorMessage && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-start justify-between gap-3 text-xs animate-fadeIn">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Analysis Notice: </span>
                  <span>{errorMessage}</span>
                </div>
              </div>
              <button
                onClick={() => setErrorMessage(null)}
                className="text-rose-400 hover:text-rose-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Upload Card */}
          <div className="p-6 rounded-2xl glass-panel border border-white/10 space-y-5">
            <div>
              <h3 className="text-base font-bold text-white mb-1 flex items-center gap-2">
                <Upload className="w-4 h-4 text-emerald-400" />
                Upload PDF Resume for Analysis
              </h3>
              <p className="text-xs text-zinc-400">
                Supported format: Text-based PDF (up to 5MB). The system extracts sections, checks keyword density, and computes an explainable ATS score.
              </p>
            </div>

            <form onSubmit={handleUploadAndAnalyze} className="space-y-4">
              {/* Drag and Drop Dropzone */}
              {!file ? (
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                    isDragging
                      ? 'border-emerald-400 bg-emerald-500/10'
                      : 'border-emerald-500/35 bg-emerald-500/[0.03] hover:border-emerald-400/60 hover:bg-emerald-500/[0.06]'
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
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                      <FileText className="w-6 h-6 text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-zinc-200">
                        Drag and drop your PDF resume here, or <span className="text-emerald-400 underline">browse files</span>
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-1">PDF format only • Maximum file size 5MB</p>
                    </div>
                  </div>
                </div>
              ) : (
                /* Selected File Card */
                <div className="p-4 rounded-xl bg-[#111113]/90 border border-emerald-500/30 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center flex-shrink-0">
                      <FileCheck2 className="w-5 h-5 text-emerald-300" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{file.name}</p>
                      <p className="text-[11px] text-zinc-400">{formatFileSize(file.size)} • Ready for analysis</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={removeFile}
                    className="p-1.5 rounded-lg bg-zinc-800 hover:bg-slate-700 text-zinc-400 hover:text-rose-400 transition-colors"
                    title="Remove file"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Target Role & Optional Job Description Toggle */}
              <div className="pt-2 border-t border-white/10/60 space-y-3">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Target className="w-4 h-4 text-sky-400" />
                    <span className="text-xs font-semibold text-zinc-300">Target Role:</span>
                    <select
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      className="bg-[#111113] border border-white/10 text-xs text-white rounded-lg px-3 py-1.5 focus:outline-none focus:border-emerald-500"
                    >
                      {availableRoles.map(role => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowJdInput(!showJdInput)}
                    className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
                  >
                    <Briefcase className="w-3.5 h-3.5" />
                    {showJdInput ? 'Hide Job Description Matching' : '+ Match Against Job Description'}
                  </button>
                </div>

                {/* Optional Job Description Input */}
                {showJdInput && (
                  <div className="p-4 rounded-xl bg-[#111113]/75 border border-white/10 space-y-2 animate-fadeIn">
                    <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-emerald-400" />
                      Job Description (Optional)
                    </label>
                    <p className="text-[11px] text-zinc-400">
                      Paste the requirements or description for the role you are applying to. CareerPilot AI will compute a separate job match score and identify missing required skills.
                    </p>
                    <textarea
                      value={jobDescription}
                      onChange={(e) => setJobDescription(e.target.value)}
                      placeholder="e.g. We are looking for a Software Development Engineer with experience in React, Node.js, TypeScript, Docker, and AWS..."
                      rows={4}
                      className="w-full bg-[#09090B] border border-white/10 rounded-lg p-3 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="submit"
                  disabled={!file || uploading}
                  className="gradient-button px-6 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {uploading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>{uploadStage || 'Parsing & Evaluating PDF...'}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Upload & Run ATS Analysis</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Analysis Results View */}
          {resume ? (
            <div className="space-y-6 animate-fadeIn">
              {/* ATS Score Header Card */}
              <div className="p-6 rounded-2xl bg-gradient-to-r from-zinc-950 via-brand-950/40 to-zinc-950 border border-white/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl">
                <div className="flex items-center gap-5">
                  {/* Score Ring */}
                  <div className={`w-24 h-24 rounded-2xl border flex flex-col items-center justify-center flex-shrink-0 shadow-lg ${getScoreRating(resume.atsScore).bg}`}>
                    <span className={`text-3xl font-extrabold ${getScoreRating(resume.atsScore).color}`}>
                      {resume.atsScore}
                    </span>
                    <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">/ 100</span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold text-white tracking-tight">
                        CareerPilot ATS Score
                      </h2>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${getScoreRating(resume.atsScore).bg} ${getScoreRating(resume.atsScore).color}`}>
                        {getScoreRating(resume.atsScore).label}
                      </span>
                    </div>

                    <p className="text-xs text-zinc-300">
                      File: <span className="font-semibold text-white">{resume.originalName}</span>
                      {resume.fileSize ? ` (${formatFileSize(resume.fileSize)})` : ''}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-zinc-400 pt-1">
                      <span>Candidate: <strong className="text-zinc-200">{resume.parsedData?.candidateName || 'Candidate'}</strong></span>
                      <span>Analyzed: <strong className="text-zinc-200">{new Date(resume.analyzedAt).toLocaleDateString()}</strong></span>
                      <span>Engine: <strong className="text-emerald-300">{resume.analysisMethod === 'ai_enhanced' ? 'AI-Enhanced' : 'Deterministic Heuristic'}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2.5 self-stretch md:self-auto justify-end">
                  <button
                    onClick={handleReanalyze}
                    disabled={analyzing}
                    className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-slate-700 text-xs font-semibold text-white flex items-center gap-2 transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${analyzing ? 'animate-spin text-emerald-400' : ''}`} />
                    <span>{analyzing ? 'Re-evaluating...' : 'Re-analyze'}</span>
                  </button>

                  <button
                    onClick={handleDownloadReport}
                    disabled={downloadingReport}
                    className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-semibold text-white flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{downloadingReport ? 'Generating Report...' : 'Download Report'}</span>
                  </button>
                </div>
              </div>

              {/* Dual-Engine Scoring Breakdown */}
              {resume.scoringBreakdown && (
                <div className="p-5 rounded-2xl glass-panel border border-white/10 bg-zinc-950/60 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-white/10">
                    <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">Deterministic ATS Rubric</span>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-xl font-bold text-white">{resume.scoringBreakdown.deterministicScore}</span>
                      <span className="text-xs text-zinc-500 font-semibold">/ 100</span>
                    </div>
                    <span className="text-[11px] text-zinc-400 mt-0.5 block">7-category structural & keyword rules</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-white/10">
                    <span className="text-[10px] text-emerald-300 font-bold uppercase tracking-wider block">Gemini Quality Score</span>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-xl font-bold text-emerald-400">{resume.scoringBreakdown.aiQualityScore}</span>
                      <span className="text-xs text-zinc-500 font-semibold">/ 100</span>
                    </div>
                    <span className="text-[11px] text-zinc-400 mt-0.5 block">Contextual semantic alignment</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-white/10">
                    <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block">Blended Final Score</span>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-xl font-bold text-emerald-300">{resume.scoringBreakdown.finalScore}</span>
                      <span className="text-xs text-zinc-500 font-semibold">/ 100</span>
                    </div>
                    <span className="text-[11px] text-zinc-400 mt-0.5 block truncate" title={resume.scoringBreakdown.formula}>
                      {resume.scoringBreakdown.formula}
                    </span>
                  </div>
                </div>
              )}

              {/* Job Description Match Banner (if available) */}
              {resume.jobMatch && resume.jobMatch.jobMatchScore != null && (
                <div className="p-6 rounded-2xl glass-panel border border-sky-500/30 bg-gradient-to-r from-sky-950/30 via-zinc-950 to-zinc-950 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
                        <Briefcase className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white flex items-center gap-2">
                          Job-Specific Alignment Score: <span className="text-sky-300 text-base">{resume.jobMatch.jobMatchScore}%</span>
                        </h4>
                        <p className="text-xs text-zinc-400">
                          Target Role: <span className="text-zinc-200 font-semibold">{resume.jobMatch.targetRole || targetRole}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-zinc-300 bg-[#111113]/75 p-3 rounded-xl border border-white/10">
                    {resume.jobMatch.summary}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    <div>
                      <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 mb-2">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Matching Job Skills ({resume.jobMatch.matchingSkills?.length || 0})
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {resume.jobMatch.matchingSkills?.length ? (
                          resume.jobMatch.matchingSkills.map((sk, i) => (
                            <span key={i} className="px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 text-xs font-semibold">
                              ✓ {sk}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-zinc-500 italic">No direct keyword overlap detected.</span>
                        )}
                      </div>
                    </div>

                    <div>
                      <span className="text-xs font-bold text-rose-400 flex items-center gap-1.5 mb-2">
                        <AlertTriangle className="w-3.5 h-3.5" /> Missing Role Requirements ({resume.jobMatch.missingSkills?.length || 0})
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {resume.jobMatch.missingSkills?.length ? (
                          resume.jobMatch.missingSkills.map((sk, i) => (
                            <span key={i} className="px-2.5 py-1 rounded-md bg-rose-500/10 text-rose-300 border border-rose-500/20 text-xs font-semibold">
                              ! {sk}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-zinc-500 italic">All key job skills represented.</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 7-Category ATS Rubric Score Breakdown */}
              <div className="p-6 rounded-2xl glass-panel border border-white/10 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Layers className="w-4 h-4 text-emerald-400" />
                      ATS Heuristic Rubric (7 Categories)
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Transparent weights deterministically summing to your overall score of {resume.atsScore}/100.
                    </p>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  {resume.categoryScores && resume.categoryScores.map((cat: CategoryScore, i: number) => {
                    const isExpanded = !!expandedCategories[cat.category];
                    const percentage = Math.round((cat.score / cat.maxScore) * 100);

                    return (
                      <div
                        key={i}
                        className="rounded-xl bg-[#111113]/75 border border-white/10 hover:border-white/15 transition-colors"
                      >
                        <div
                          onClick={() => toggleCategoryExpand(cat.category)}
                          className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 cursor-pointer select-none"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-zinc-200">{cat.category}</span>
                              <span className="text-[10px] text-zinc-500 font-semibold px-2 py-0.5 rounded-full bg-zinc-800">
                                Weight: {cat.weight}%
                              </span>
                            </div>
                            <p className="text-xs text-zinc-400 mt-1 line-clamp-1">{cat.explanation}</p>
                          </div>

                          <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                            <div className="flex items-center gap-2 min-w-[120px]">
                              <div className="w-24 h-2 rounded-full bg-zinc-800 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    percentage >= 80 ? 'bg-emerald-400' : percentage >= 60 ? 'bg-emerald-400' : 'bg-amber-400'
                                  }`}
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                              <span className="text-xs font-bold text-white whitespace-nowrap">
                                {cat.score}/{cat.maxScore}
                              </span>
                            </div>

                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-zinc-400" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-zinc-400" />
                            )}
                          </div>
                        </div>

                        {/* Expanded Details: Evidence & Recommendations */}
                        {isExpanded && (
                          <div className="px-4 pb-4 pt-1 border-t border-white/10/60 space-y-3 text-xs animate-fadeIn">
                            {cat.evidence && cat.evidence.length > 0 && (
                              <div>
                                <span className="font-semibold text-zinc-300 block mb-1">Detected Evidence:</span>
                                <ul className="space-y-1">
                                  {cat.evidence.map((ev, evIdx) => (
                                    <li key={evIdx} className="text-zinc-400 flex items-start gap-2">
                                      <span className="text-emerald-400">•</span>
                                      <span>{ev}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {cat.recommendations && cat.recommendations.length > 0 && (
                              <div className="bg-[#09090B]/60 p-3 rounded-lg border border-white/10">
                                <span className="font-semibold text-amber-400 block mb-1">Actionable Recommendations:</span>
                                <ul className="space-y-1">
                                  {cat.recommendations.map((rec, recIdx) => (
                                    <li key={recIdx} className="text-zinc-300 flex items-start gap-2">
                                      <span className="text-amber-400">→</span>
                                      <span>{rec}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Strengths & Missing Skills Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Strengths */}
                <div className="p-6 rounded-2xl glass-panel space-y-3 border border-emerald-500/20">
                  <h4 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> Detected Strengths ({resume.strengths?.length || 0})
                  </h4>
                  <ul className="space-y-2">
                    {resume.strengths?.map((str, i) => (
                      <li key={i} className="text-xs text-zinc-300 bg-[#111113]/75 p-3 rounded-lg border border-white/10 flex items-start gap-2">
                        <span className="text-emerald-400 font-bold">•</span>
                        <span>{str}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Missing Skills */}
                <div className="p-6 rounded-2xl glass-panel space-y-3 border border-rose-500/20">
                  <h4 className="text-sm font-bold text-rose-400 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" /> Benchmark Skill Gaps
                  </h4>
                  <p className="text-[11px] text-zinc-400">
                    The following role benchmarks were not found in your resume text:
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {resume.missingSkills?.map((sk, i) => (
                      <Badge key={i} variant="High">{sk}</Badge>
                    ))}
                  </div>
                </div>

                {/* Formatting Suggestions */}
                <div className="p-6 rounded-2xl glass-panel space-y-3 border border-amber-500/20">
                  <h4 className="text-sm font-bold text-amber-400 flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Formatting & Structure Suggestions
                  </h4>
                  <ul className="space-y-2">
                    {resume.formattingSuggestions?.map((sug, i) => (
                      <li key={i} className="text-xs text-zinc-300 bg-[#111113]/75 p-3 rounded-lg border border-white/10 flex items-start gap-2">
                        <span className="text-amber-400">•</span>
                        <span>{sug}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Recommended ATS Keywords */}
                <div className="p-6 rounded-2xl glass-panel space-y-3 border border-sky-500/20">
                  <h4 className="text-sm font-bold text-sky-400 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" /> Recommended ATS Keywords
                  </h4>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {resume.recommendedKeywords?.map((kw, i) => (
                      <span
                        key={i}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold border flex items-center gap-1.5 ${
                          kw.inResume
                            ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                            : 'bg-sky-500/10 text-sky-300 border-sky-500/20'
                        }`}
                        title={kw.recommendation}
                      >
                        <span>{kw.inResume ? '✓' : '+'}</span>
                        <span>{kw.keyword}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Prioritized Recommendations */}
              {resume.prioritizedRecommendations && resume.prioritizedRecommendations.length > 0 && (
                <div className="p-6 rounded-2xl glass-panel border border-emerald-500/20 space-y-3">
                  <h4 className="text-sm font-bold text-emerald-300 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    Prioritized Actionable Next Steps
                  </h4>
                  <div className="space-y-2">
                    {resume.prioritizedRecommendations.map((rec, i) => {
                      const badgeColor = rec.priority === 'high'
                        ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                        : rec.priority === 'medium'
                        ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                        : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30';
                      return (
                        <div key={i} className="p-3 rounded-xl bg-[#111113]/70 border border-white/10 flex items-start gap-3 text-xs">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border flex-shrink-0 mt-0.5 ${badgeColor}`}>
                            {rec.priority}
                          </span>
                          <div className="flex-1 min-w-0">
                            <span className="text-[11px] font-bold text-zinc-400 block">{rec.category}</span>
                            <p className="text-zinc-200 mt-0.5">{rec.recommendation}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Experience & Projects Impact */}
              {(resume.experienceAnalysis || resume.projectsAnalysis) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {resume.experienceAnalysis && (
                    <div className="p-6 rounded-2xl glass-panel border border-white/10 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-white flex items-center gap-2">
                          <Briefcase className="w-4 h-4 text-sky-400" />
                          Experience Quality Evaluation
                        </h4>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/10 text-sky-300 border border-sky-500/30">
                          {resume.experienceAnalysis.qualityRating || 'Evaluated'}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-300 bg-[#111113]/75 p-3 rounded-xl border border-white/10">
                        {resume.experienceAnalysis.responsibilitiesVsAchievements || 'Evaluated against engineering benchmarks.'}
                      </p>
                      {resume.experienceAnalysis.missingMetrics && resume.experienceAnalysis.missingMetrics.length > 0 && (
                        <div className="pt-1">
                          <span className="text-[11px] font-semibold text-amber-400 block mb-1">Missing Metrics to Quantify:</span>
                          <ul className="space-y-1">
                            {resume.experienceAnalysis.missingMetrics.map((met, i) => (
                              <li key={i} className="text-xs text-zinc-400 flex items-start gap-2">
                                <span className="text-amber-400">•</span>
                                <span>{met}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {resume.projectsAnalysis && (
                    <div className="p-6 rounded-2xl glass-panel border border-white/10 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-white flex items-center gap-2">
                          <Layers className="w-4 h-4 text-emerald-400" />
                          Project Scope & Tech Stack
                        </h4>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                          {resume.projectsAnalysis.relevanceRating || 'High'} Relevance
                        </span>
                      </div>
                      <p className="text-xs text-zinc-300 bg-[#111113]/75 p-3 rounded-xl border border-white/10">
                        {resume.projectsAnalysis.techStackVisibility || 'Tech stack clearly represented.'}
                      </p>
                      {resume.projectsAnalysis.suggestions && resume.projectsAnalysis.suggestions.length > 0 && (
                        <div className="pt-1">
                          <span className="text-[11px] font-semibold text-emerald-300 block mb-1">Project Enhancements:</span>
                          <ul className="space-y-1">
                            {resume.projectsAnalysis.suggestions.map((sug, i) => (
                              <li key={i} className="text-xs text-zinc-400 flex items-start gap-2">
                                <span className="text-emerald-400">→</span>
                                <span>{sug}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Writing Quality & Action Verbs */}
              {resume.writingAnalysis && (
                <div className="p-6 rounded-2xl glass-panel border border-white/10 space-y-4">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-emerald-400" />
                    Writing Quality & Action Verb Assessment
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-3.5 rounded-xl bg-[#111113]/75 border border-white/10">
                      <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Grammar & Tone</span>
                      <p className="text-xs font-semibold text-zinc-200 mt-1">{resume.writingAnalysis.grammarClarity || 'Clear and professional'}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#111113]/75 border border-white/10">
                      <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Action Verb Quality</span>
                      <p className="text-xs font-semibold text-zinc-200 mt-1">{resume.writingAnalysis.actionVerbQuality || 'Strong active engineering verbs'}</p>
                    </div>
                  </div>
                  {resume.writingAnalysis.vaguePhrases && resume.writingAnalysis.vaguePhrases.length > 0 && (
                    <div className="text-xs text-zinc-400 flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-amber-400 font-semibold">Phrases to replace with decisive impact verbs:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {resume.writingAnalysis.vaguePhrases.map((phrase, i) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 text-[11px] font-mono">
                            "{phrase}"
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Bullet-Point & Impact Improvements */}
              {resume.bulletImprovements && resume.bulletImprovements.length > 0 && (
                <div className="p-6 rounded-2xl glass-panel border border-emerald-500/20 space-y-4">
                  <div>
                    <h4 className="text-sm font-bold text-emerald-300 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      Bullet-Point Impact Optimization
                    </h4>
                    <p className="text-xs text-zinc-400">
                      We identified passive or unquantified project statements in your resume and formulated suggested rewrites preserving your authentic facts:
                    </p>
                  </div>

                  <div className="space-y-3">
                    {resume.bulletImprovements.map((imp, i) => (
                      <div key={i} className="p-4 rounded-xl bg-zinc-950/80 border border-white/10 space-y-2 text-xs">
                        <div className="flex items-start gap-2">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 uppercase">
                            Original
                          </span>
                          <p className="text-zinc-300 italic">"{imp.originalText}"</p>
                        </div>
                        <p className="text-[11px] text-amber-400 pl-2">
                          <strong>Weakness:</strong> {imp.weakness}
                        </p>
                        <div className="flex items-start gap-2 pt-1">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase">
                            Suggested
                          </span>
                          <p className="text-emerald-300 font-medium">"{imp.suggestedRewrite}"</p>
                        </div>
                        <p className="text-[10px] text-zinc-500 pl-2">
                          <strong>Rationale:</strong> {imp.reason}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Parsed Overview Metadata Card */}
              {resume.parsedData && (
                <div className="p-6 rounded-2xl glass-panel border border-white/10 space-y-3">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <FileCheck2 className="w-4 h-4 text-emerald-400" />
                    Parsed Document Metadata
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
                    <div className="p-3 rounded-xl bg-[#111113]/75 border border-white/10">
                      <span className="text-[10px] text-zinc-500 font-bold uppercase">Candidate Name</span>
                      <p className="text-xs font-bold text-zinc-200 mt-0.5">{resume.parsedData.candidateName || 'N/A'}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#111113]/75 border border-white/10">
                      <span className="text-[10px] text-zinc-500 font-bold uppercase">Word Count</span>
                      <p className="text-xs font-bold text-zinc-200 mt-0.5">{resume.wordCount || resume.parsedData.wordCount || 'N/A'} words</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#111113]/75 border border-white/10">
                      <span className="text-[10px] text-zinc-500 font-bold uppercase">Page Count</span>
                      <p className="text-xs font-bold text-zinc-200 mt-0.5">{resume.pageCount || resume.parsedData.pageCount || 1} page(s)</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#111113]/75 border border-white/10">
                      <span className="text-[10px] text-zinc-500 font-bold uppercase">Quantified Metrics</span>
                      <p className="text-xs font-bold text-zinc-200 mt-0.5">{resume.parsedData.metricCount || 0} found</p>
                    </div>
                  </div>

                  {/* Links */}
                  {resume.parsedData.links && resume.parsedData.links.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <span className="text-xs text-zinc-400">Professional Links:</span>
                      {resume.parsedData.links.map((lnk, idx) => (
                        <a
                          key={idx}
                          href={lnk.url}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-slate-700 text-xs font-semibold text-emerald-300 border border-white/15 flex items-center gap-1.5 transition-colors"
                        >
                          <span>{lnk.label}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* Empty State */
            <div className="p-16 text-center glass-panel rounded-2xl border border-white/10 space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-[#111113] border border-white/10 flex items-center justify-center mx-auto text-zinc-600">
                <FileText className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-zinc-300">No Resume Analyzed Yet</h3>
              <p className="text-xs text-zinc-500 max-w-md mx-auto">
                Upload your engineering PDF resume above to receive a comprehensive ATS compatibility breakdown, keyword suggestions, and bullet-point optimizations.
              </p>
            </div>
          )}

          {/* History Drawer / Modal */}
          {showHistoryModal && (
            <div className="fixed inset-0 bg-[#09090B]/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn">
              <div className="bg-[#111113] border border-white/10 rounded-2xl p-6 max-w-2xl w-full max-h-[85vh] flex flex-col space-y-4 shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <History className="w-5 h-5 text-emerald-400" />
                    <h3 className="text-sm font-bold text-white">Your Resume Analysis History</h3>
                  </div>
                  <button
                    onClick={() => setShowHistoryModal(false)}
                    className="p-1 rounded-lg text-zinc-400 hover:text-white"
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
                          <div className="w-10 h-10 rounded-xl bg-[#111113] border border-white/10 flex items-center justify-center font-bold text-emerald-300 text-sm flex-shrink-0">
                            {item.atsScore}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">{item.originalName}</p>
                            <div className="flex items-center gap-3 text-[11px] text-zinc-400 mt-0.5">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {new Date(item.analyzedAt || item.createdAt || '').toLocaleDateString()}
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
                            onClick={(e) => item._id && handleDeleteHistoryItem(item._id, e)}
                            className="p-2 rounded-lg bg-zinc-800/80 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 transition-colors"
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

          <NextStepBanner
            description="Resume analyzed? Now compare your skills against your target job role."
            primaryLabel="Next: Run Skill-Gap Engine"
            primaryTo="/skills"
          />
        </main>
      </div>
    </div>
  );
};

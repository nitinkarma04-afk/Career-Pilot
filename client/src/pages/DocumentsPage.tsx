import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import {
  Upload,
  FileText,
  Trash2,
  Eye,
  X,
  AlertCircle,
  CheckCircle2,
  FileCode,
  Layers,
  RefreshCw,
  FolderOpen,
  Copy,
  Check,
  SplitSquareVertical,
  Zap,
  Brain,
  Bot
} from 'lucide-react';
import api from '../services/api';
import { DocumentItem, DocumentChunkItem } from '../types';

export const DocumentsPage: React.FC = () => {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgressStage, setUploadProgressStage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Viewing document modal
  const [selectedDoc, setSelectedDoc] = useState<DocumentItem | null>(null);
  const [activeTab, setActiveTab] = useState<'text' | 'chunks'>('text');
  const [chunks, setChunks] = useState<DocumentChunkItem[]>([]);
  const [loadingChunks, setLoadingChunks] = useState(false);
  const [copied, setCopied] = useState(false);
  const [embeddingInProgress, setEmbeddingInProgress] = useState<string | null>(null);
  const [indexingInProgress, setIndexingInProgress] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/documents');
      if (res.data.success) {
        setDocuments(res.data.documents || []);
      }
    } catch (err: any) {
      console.warn('Failed to fetch documents:', err?.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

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
    if (droppedFile) {
      uploadFile(droppedFile);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      uploadFile(selectedFile);
    }
  };

  const uploadFile = async (fileToUpload: File) => {
    setErrorMessage(null);
    setSuccessMessage(null);

    const ext = fileToUpload.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'docx', 'txt'].includes(ext || '')) {
      setErrorMessage(`Unsupported format ".${ext}". Please upload a PDF (.pdf), Word (.docx), or plain text (.txt) document.`);
      return;
    }

    if (fileToUpload.size > 10 * 1024 * 1024) {
      setErrorMessage('File size exceeds the 10MB limit. Please upload a smaller document.');
      return;
    }

    if (fileToUpload.size === 0) {
      setErrorMessage('Selected file is empty (0 bytes). Please upload a valid document.');
      return;
    }

    setUploading(true);
    setUploadProgressStage('Uploading and extracting document...');

    const formData = new FormData();
    formData.append('document', fileToUpload);

    try {
      const res = await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data.success && res.data.document) {
        const doc = res.data.document;
        setSuccessMessage(`"${fileToUpload.name}" processed successfully! (${doc.wordCount} words, ${doc.chunkCount || 0} chunks generated)`);
        fetchDocuments();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to upload and process document. Please try again.';
      setErrorMessage(msg);
    } finally {
      setUploading(false);
      setUploadProgressStage(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (docId: string, docName: string) => {
    if (!window.confirm(`Are you sure you want to delete "${docName}" and all associated chunks?`)) return;

    try {
      await api.delete(`/documents/${docId}`);
      setDocuments(prev => prev.filter(d => d._id !== docId));
      if (selectedDoc?._id === docId) {
        setSelectedDoc(null);
      }
    } catch (err: any) {
      setErrorMessage('Failed to delete document.');
    }
  };

  const handleViewDetails = async (docId: string) => {
    setActiveTab('text');
    setChunks([]);
    try {
      const res = await api.get(`/documents/${docId}`);
      if (res.data.success && res.data.document) {
        setSelectedDoc(res.data.document);
      }
    } catch (err: any) {
      setErrorMessage('Failed to fetch document details.');
    }
  };

  const handleTabChange = async (tab: 'text' | 'chunks') => {
    setActiveTab(tab);
    if (tab === 'chunks' && selectedDoc && chunks.length === 0) {
      setLoadingChunks(true);
      try {
        const res = await api.get(`/documents/${selectedDoc._id}/chunks`);
        if (res.data.success) {
          setChunks(res.data.chunks || []);
        }
      } catch (err) {
        console.warn('Failed to load chunks:', err);
      } finally {
        setLoadingChunks(false);
      }
    }
  };

  const handleCopyText = (content: string) => {
    if (!content) return;
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleEmbedDocument = async (docId: string, docName: string) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setEmbeddingInProgress(docId);
    try {
      const res = await api.post(`/documents/${docId}/embed`);
      if (res.data.success) {
        const s = res.data;
        setSuccessMessage(
          `"${docName}" embedding complete: ${s.succeeded}/${s.totalChunks} chunks embedded${s.isMock ? ' (mock mode)' : ''}.`
        );
        fetchDocuments();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Embedding generation failed. Please try again.';
      setErrorMessage(msg);
    } finally {
      setEmbeddingInProgress(null);
    }
  };

  const handleRetryEmbeddings = async (docId: string, docName: string) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setEmbeddingInProgress(docId);
    try {
      const res = await api.post(`/documents/${docId}/embed/retry`);
      if (res.data.success) {
        setSuccessMessage(`"${docName}" retry complete: ${res.data.succeeded || 0} chunks re-embedded.`);
        fetchDocuments();
      }
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Retry failed.');
    } finally {
      setEmbeddingInProgress(null);
    }
  };

  const handleIndexDocument = async (docId: string, docName: string) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIndexingInProgress(docId);
    try {
      const res = await api.post(`/documents/${docId}/index`);
      if (res.data.success) {
        const s = res.data;
        setSuccessMessage(
          `"${docName}" indexed to Qdrant successfully: ${s.succeeded}/${s.eligibleChunks} vectors stored in "${s.collectionName}".`
        );
        fetchDocuments();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Qdrant indexing failed. Please ensure chunks have real embeddings.';
      setErrorMessage(msg);
    } finally {
      setIndexingInProgress(null);
    }
  };

  const handleRetryIndexing = async (docId: string, docName: string) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIndexingInProgress(docId);
    try {
      const res = await api.post(`/documents/${docId}/index/retry`);
      if (res.data.success) {
        setSuccessMessage(`"${docName}" Qdrant indexing retry complete: ${res.data.succeeded || 0} vectors indexed.`);
        fetchDocuments();
      }
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Indexing retry failed.');
    } finally {
      setIndexingInProgress(null);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const getFormatBadge = (fileType: string) => {
    switch (fileType?.toLowerCase()) {
      case 'pdf':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      case 'docx':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'txt':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      default:
        return 'bg-slate-500/10 text-zinc-400 border-slate-500/20';
    }
  };

  const getFormatIcon = (fileType: string) => {
    switch (fileType?.toLowerCase()) {
      case 'pdf':
        return <FileText className="w-5 h-5 text-rose-400" />;
      case 'docx':
        return <FileCode className="w-5 h-5 text-emerald-400" />;
      case 'txt':
        return <FileText className="w-5 h-5 text-amber-400" />;
      default:
        return <FileText className="w-5 h-5 text-zinc-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'uploaded':
        return (
          <span className="text-[10px] text-zinc-300 font-semibold flex items-center gap-1 bg-slate-500/10 px-2 py-0.5 rounded border border-slate-500/20">
            <Upload className="w-3 h-3" /> Uploaded
          </span>
        );
      case 'processing':
        return (
          <span className="text-[10px] text-teal-400 font-semibold flex items-center gap-1 bg-teal-500/10 px-2 py-0.5 rounded border border-teal-500/20">
            <RefreshCw className="w-3 h-3 animate-spin" /> Processing
          </span>
        );
      case 'extracted':
        return (
          <span className="text-[10px] text-amber-400 font-semibold flex items-center gap-1 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
            <FileText className="w-3 h-3" /> Extracted
          </span>
        );
      case 'chunked':
        return (
          <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" /> Chunked
          </span>
        );
      case 'embedded':
        return (
          <span className="text-[10px] text-teal-300 font-semibold flex items-center gap-1 bg-teal-500/10 px-2 py-0.5 rounded border border-teal-500/25">
            <Brain className="w-3 h-3" /> Embedded
          </span>
        );
      case 'indexed':
        return (
          <span className="text-[10px] text-emerald-300 font-semibold flex items-center gap-1 bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-500/30">
            <Layers className="w-3 h-3" /> Indexed
          </span>
        );
      case 'failed':
        return (
          <span className="text-[10px] text-rose-400 font-semibold flex items-center gap-1 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
            <AlertCircle className="w-3 h-3" /> Failed
          </span>
        );
      default:
        return (
          <span className="text-[10px] text-zinc-400 font-semibold flex items-center gap-1 bg-slate-500/10 px-2 py-0.5 rounded border border-slate-500/20">
            {status || 'Unknown'}
          </span>
        );
    }
  };

  return (
    <div className="flex h-screen bg-[#09090B] text-zinc-100 overflow-hidden font-sans">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <Navbar />

        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Emerald Role Clarity Header */}
          <div className="p-4 rounded-2xl bg-[#111113]/90 border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300">
                Curated Study Hub
              </span>
              <span className="text-xs text-zinc-300">
                Revise core CS fundamentals: DSA, DBMS, OS, CN, and System Design.
              </span>
            </div>
          </div>

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <FolderOpen className="w-5 h-5" />
                </span>
                <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">
                  Knowledge Base & Document Chunks
                </h2>
              </div>
              <p className="text-xs md:text-sm text-zinc-400">
                Upload academic syllabus, technical notes, or project specs. Text is extracted, normalized, and split into overlapping chunks for RAG semantic search.
              </p>
            </div>
            <Link
              to="/documents/assistant"
              className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-500 hover:to-teal-400 text-white font-semibold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all flex-shrink-0 self-start sm:self-auto"
            >
              <Bot className="w-4 h-4" />
              <span>Ask Document Assistant &rarr;</span>
            </Link>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-start justify-between gap-3 text-xs animate-fadeIn">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Error: </span>
                  <span>{errorMessage}</span>
                </div>
              </div>
              <button onClick={() => setErrorMessage(null)} className="text-rose-400 hover:text-rose-200">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Success Message */}
          {successMessage && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-start justify-between gap-3 text-xs animate-fadeIn">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>{successMessage}</span>
              </div>
              <button onClick={() => setSuccessMessage(null)} className="text-emerald-400 hover:text-emerald-200">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Drag & Drop Upload Zone */}
          <div className="p-6 rounded-2xl glass-panel border border-white/10 space-y-4">
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !uploading && fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-emerald-400 bg-emerald-500/10'
                  : 'border-white/15 hover:border-emerald-500/50 bg-[#111113]/50'
              } ${uploading ? 'opacity-60 pointer-events-none' : ''}`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                onChange={handleFileChange}
                className="hidden"
                id="doc-file-input"
              />

              <div className="flex flex-col items-center justify-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                  {uploading ? (
                    <RefreshCw className="w-6 h-6 text-emerald-400 animate-spin" />
                  ) : (
                    <Upload className="w-6 h-6 text-emerald-400" />
                  )}
                </div>

                {uploading ? (
                  <div>
                    <p className="text-xs font-bold text-emerald-300">{uploadProgressStage}</p>
                    <p className="text-[11px] text-zinc-500 mt-1">Please wait while extraction and chunking complete...</p>
                  </div>
                ) : (
                  <div>
                    <p className="text-xs font-semibold text-zinc-200">
                      Drag and drop your document here, or <span className="text-emerald-400 underline">browse files</span>
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-1">
                      Supported formats: <strong>PDF (.pdf)</strong>, <strong>Word (.docx)</strong>, <strong>Plain Text (.txt)</strong> • Max size 10MB
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Documents Grid / Table */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" />
                Knowledge Base Library ({documents.length})
              </h3>
              <button
                onClick={fetchDocuments}
                disabled={loading}
                className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {loading && documents.length === 0 ? (
              <div className="p-12 text-center text-xs text-zinc-500">Loading documents...</div>
            ) : documents.length === 0 ? (
              <div className="p-12 text-center glass-panel rounded-2xl border border-white/10 space-y-2">
                <FileText className="w-8 h-8 text-zinc-600 mx-auto" />
                <p className="text-xs font-semibold text-zinc-400">No documents uploaded yet</p>
                <p className="text-[11px] text-zinc-600 max-w-sm mx-auto">
                  Upload your syllabus, career reference guides, or project specifications above to extract and chunk content.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {documents.map((doc) => (
                  <div
                    key={doc._id}
                    className="p-4 rounded-xl glass-panel border border-white/10 hover:border-white/15 transition-all space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#111113] border border-white/10 flex items-center justify-center flex-shrink-0">
                          {getFormatIcon(doc.fileType)}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-white truncate" title={doc.originalFileName}>
                            {doc.originalFileName}
                          </h4>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${getFormatBadge(doc.fileType)}`}>
                              {doc.fileType}
                            </span>
                            <span className="text-[11px] text-zinc-400">{formatFileSize(doc.fileSize)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {['chunked', 'failed', 'embedded'].includes(doc.processingStatus) && (
                          <button
                            onClick={() => handleEmbedDocument(doc._id, doc.originalFileName)}
                            disabled={embeddingInProgress === doc._id || indexingInProgress === doc._id}
                            className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 text-xs px-2.5 ${
                              embeddingInProgress === doc._id
                                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                                : doc.processingStatus === 'embedded'
                                ? 'bg-[#111113] hover:bg-zinc-800 text-cyan-400 hover:text-cyan-300'
                                : 'bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/20'
                            }`}
                            title={doc.processingStatus === 'embedded' ? 'Re-generate Embeddings' : 'Generate Vector Embeddings'}
                          >
                            <Brain className={`w-3.5 h-3.5 ${embeddingInProgress === doc._id ? 'animate-spin' : ''}`} />
                            <span className="hidden sm:inline">
                              {embeddingInProgress === doc._id
                                ? 'Embedding...'
                                : doc.processingStatus === 'embedded'
                                ? 'Re-embed'
                                : 'Embed'}
                            </span>
                          </button>
                        )}
                        {((['embedded', 'indexed'].includes(doc.processingStatus)) || (doc.processingStatus === 'failed' && !!doc.indexingError)) && (
                          <button
                            onClick={() => doc.indexingError ? handleRetryIndexing(doc._id, doc.originalFileName) : handleIndexDocument(doc._id, doc.originalFileName)}
                            disabled={indexingInProgress === doc._id || embeddingInProgress === doc._id}
                            className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 text-xs px-2.5 ${
                              indexingInProgress === doc._id
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                                : doc.indexingError
                                ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20'
                                : doc.processingStatus === 'indexed'
                                ? 'bg-[#111113] hover:bg-zinc-800 text-emerald-400 hover:text-emerald-300'
                                : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/25'
                            }`}
                            title={doc.indexingError ? 'Retry Failed Qdrant Indexing' : doc.processingStatus === 'indexed' ? 'Re-index into Qdrant' : 'Index vectors into Qdrant'}
                          >
                            <Layers className={`w-3.5 h-3.5 ${indexingInProgress === doc._id ? 'animate-spin' : ''}`} />
                            <span className="hidden sm:inline">
                              {indexingInProgress === doc._id
                                ? 'Indexing...'
                                : doc.indexingError
                                ? 'Retry Index'
                                : doc.processingStatus === 'indexed'
                                ? 'Re-index'
                                : 'Index'}
                            </span>
                          </button>
                        )}
                        <button
                          onClick={() => handleViewDetails(doc._id)}
                          className="p-1.5 rounded-lg bg-[#111113] hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
                          title="Inspect Extracted Text & Chunks"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(doc._id, doc.originalFileName)}
                          className="p-1.5 rounded-lg bg-[#111113] hover:bg-zinc-800 text-zinc-400 hover:text-rose-400 transition-colors"
                          title="Delete Document"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {doc.indexingError && (
                      <div className="pt-1.5 text-[11px] text-rose-400 flex items-center gap-1.5 bg-rose-500/5 px-2.5 py-1 rounded-lg border border-rose-500/10">
                        <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                        <span className="truncate">{doc.indexingError}</span>
                      </div>
                    )}

                    {/* Stats Pill Row */}
                    <div className="pt-2 border-t border-white/10/60 flex flex-wrap items-center justify-between text-[11px] text-zinc-400">
                      <div className="flex items-center gap-2">
                        <span><strong>{doc.wordCount || 0}</strong> words</span>
                        <span>• <strong>{doc.chunkCount ?? 0}</strong> chunks</span>
                        {doc.embeddedChunkCount !== undefined && doc.embeddedChunkCount > 0 && (
                          <span className="text-teal-400">• <strong>{doc.embeddedChunkCount}</strong> emb</span>
                        )}
                        {doc.indexedChunkCount !== undefined && doc.indexedChunkCount > 0 && (
                          <span className="text-emerald-400">• <strong>{doc.indexedChunkCount}</strong> idx</span>
                        )}
                        {doc.pageCount && <span>• <strong>{doc.pageCount}</strong> page(s)</span>}
                      </div>
                      <div>
                        {getStatusBadge(doc.processingStatus)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* View Document Extracted Text & Chunks Modal */}
          {selectedDoc && (
            <div className="fixed inset-0 bg-[#09090B]/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn">
              <div className="bg-[#111113] border border-white/10 rounded-2xl p-6 max-w-3xl w-full max-h-[88vh] flex flex-col space-y-4 shadow-2xl">
                {/* Modal Header */}
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {getFormatIcon(selectedDoc.fileType)}
                    <div>
                      <h3 className="text-sm font-bold text-white truncate">{selectedDoc.originalFileName}</h3>
                      <p className="text-[11px] text-zinc-400">
                        {selectedDoc.fileType.toUpperCase()} • {formatFileSize(selectedDoc.fileSize)} • {selectedDoc.wordCount} words • {selectedDoc.chunkCount ?? 0} chunks
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedDoc(null)}
                    className="p-1.5 rounded-lg bg-zinc-800 hover:bg-slate-700 text-zinc-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Tabs: Full Extracted Text vs Chunks View */}
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleTabChange('text')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                        activeTab === 'text'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Extracted Text
                    </button>
                    <button
                      onClick={() => handleTabChange('chunks')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                        activeTab === 'chunks'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                      }`}
                    >
                      <SplitSquareVertical className="w-3.5 h-3.5" />
                      Chunks ({selectedDoc.chunkCount ?? chunks.length})
                    </button>
                  </div>

                  {activeTab === 'text' && (
                    <button
                      onClick={() => handleCopyText(selectedDoc.extractedText || '')}
                      className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-slate-700 text-[11px] text-zinc-300 flex items-center gap-1.5 transition-colors"
                      title="Copy full text"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy Text'}</span>
                    </button>
                  )}
                </div>

                {/* Tab Content */}
                {activeTab === 'text' ? (
                  <div className="flex-1 overflow-y-auto p-4 rounded-xl bg-[#09090B] border border-white/10 text-xs font-mono text-zinc-300 leading-relaxed whitespace-pre-wrap select-text">
                    {selectedDoc.extractedText || 'No extracted text available.'}
                  </div>
                ) : (
                  <div className="flex-1 overflow-y-auto space-y-3 p-1">
                    {loadingChunks ? (
                      <div className="p-8 text-center text-xs text-zinc-500 flex items-center justify-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
                        Loading chunks from database...
                      </div>
                    ) : chunks.length === 0 ? (
                      <div className="p-8 text-center text-xs text-zinc-500 glass-panel rounded-xl border border-white/10">
                        No chunks generated for this document yet.
                      </div>
                    ) : (
                      chunks.map((chk) => (
                        <div
                          key={chk._id}
                          className="p-3.5 rounded-xl bg-[#09090B] border border-white/10 space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between text-[11px] text-zinc-400 pb-1.5 border-b border-zinc-950">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-emerald-400">Chunk #{chk.chunkIndex + 1}</span>
                              {chk.embeddingStatus === 'embedded' && (
                                <span className="text-[10px] bg-teal-500/10 text-teal-300 px-1.5 py-0.5 rounded border border-teal-500/25 font-medium">
                                  Vector ({chk.embeddingDimensions || 768}d)
                                </span>
                              )}
                              {chk.indexingStatus === 'indexed' && (
                                <span className="text-[10px] bg-emerald-500/10 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-500/25 font-medium flex items-center gap-0.5">
                                  <Layers className="w-2.5 h-2.5" /> Qdrant
                                </span>
                              )}
                              {chk.indexingStatus === 'failed' && (
                                <span className="text-[10px] bg-rose-500/10 text-rose-400 px-1.5 py-0.5 rounded border border-rose-500/20 font-medium">
                                  Index Failed
                                </span>
                              )}
                              {chk.embeddingStatus === 'failed' && (
                                <span className="text-[10px] bg-rose-500/10 text-rose-400 px-1.5 py-0.5 rounded border border-rose-500/20 font-medium">
                                  Embedding Failed
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3">
                              <span>{chk.characterCount} chars</span>
                              <span>{chk.wordCount} words</span>
                              <button
                                onClick={() => handleCopyText(chk.chunkText)}
                                className="text-zinc-400 hover:text-white"
                                title="Copy chunk"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                          <p className="font-mono text-zinc-300 text-[11px] leading-relaxed whitespace-pre-wrap select-text">
                            {chk.chunkText}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* Modal Footer */}
                <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs text-zinc-400">
                  <span>Status: <strong>{selectedDoc.processingStatus}</strong></span>
                  <button
                    onClick={() => setSelectedDoc(null)}
                    className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default DocumentsPage;

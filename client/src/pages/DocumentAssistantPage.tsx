import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import {
  Bot,
  Send,
  Sparkles,
  User,
  Plus,
  Trash2,
  FileText,
  Layers,
  BookOpen,
  AlertCircle,
  Clock,
  CheckCircle2,
  ChevronDown,
  X,
  ExternalLink,
  Info,
  MessageSquare
} from 'lucide-react';
import api from '../services/api';
import {
  RAGConversationItem,
  RAGMessageItem,
  RAGCitation,
  DocumentItem
} from '../types';

export const DocumentAssistantPage: React.FC = () => {
  const [conversations, setConversations] = useState<RAGConversationItem[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<RAGMessageItem[]>([]);
  const [availableDocs, setAvailableDocs] = useState<DocumentItem[]>([]);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [inputQuery, setInputQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [inspectCitation, setInspectCitation] = useState<RAGCitation | null>(null);
  const [docFilterOpen, setDocFilterOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const docFilterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (docFilterRef.current && !docFilterRef.current.contains(e.target as Node)) {
        setDocFilterOpen(false);
      }
    };
    if (docFilterOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [docFilterOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const fetchInitialData = async () => {
    setLoadingConversations(true);
    try {
      const [convRes, docsRes] = await Promise.all([
        api.get('/rag/conversations'),
        api.get('/documents')
      ]);

      if (convRes.data.success) {
        setConversations(convRes.data.conversations || []);
        if (convRes.data.conversations.length > 0) {
          loadConversation(convRes.data.conversations[0]._id);
        }
      }

      if (docsRes.data.success) {
        setAvailableDocs(docsRes.data.documents || []);
      }
    } catch (err: any) {
      console.error('Failed to load RAG initial data:', err);
      setErrorMessage('Could not load conversations or document library.');
    } finally {
      setLoadingConversations(false);
    }
  };

  const loadConversation = async (convId: string) => {
    setActiveConvId(convId);
    setErrorMessage(null);
    setLoadingMessages(true);
    try {
      const res = await api.get(`/rag/conversations/${convId}`);
      if (res.data.success) {
        setMessages(res.data.messages || []);
        const docIds = (res.data.conversation?.selectedDocumentIds || []).map((d: any) =>
          typeof d === 'string' ? d : d._id
        );
        setSelectedDocIds(docIds);
      }
    } catch (err: any) {
      console.error('Failed to load conversation:', err);
      setErrorMessage('Failed to load conversation history.');
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleNewConversation = () => {
    setActiveConvId(null);
    setMessages([]);
    setSelectedDocIds([]);
    setInputQuery('');
    setErrorMessage(null);
  };

  const handleDeleteConversation = async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this conversation history?')) return;

    try {
      const res = await api.delete(`/rag/conversations/${convId}`);
      if (res.data.success) {
        setConversations((prev) => prev.filter((c) => c._id !== convId));
        if (activeConvId === convId) {
          handleNewConversation();
        }
      }
    } catch (err: any) {
      console.error('Failed to delete conversation:', err);
      setErrorMessage('Failed to delete conversation.');
    }
  };

  const handleSend = async (overrideText?: string) => {
    const question = (overrideText || inputQuery).trim();
    if (!question || loading) return;

    setErrorMessage(null);
    setInputQuery('');
    setLoading(true);

    // Optimistically append user message
    const tempUserMsg: RAGMessageItem = {
      _id: `temp-${Date.now()}`,
      conversationId: activeConvId || '',
      userId: '',
      role: 'user',
      content: question,
      createdAt: new Date().toISOString()
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const payload: any = {
        question,
        conversationId: activeConvId || undefined,
        documentIds: selectedDocIds.length > 0 ? selectedDocIds : undefined
      };

      const res = await api.post('/rag/query', payload);

      if (res.data.success) {
        const assistantMsg: RAGMessageItem = {
          _id: res.data.messageId,
          conversationId: res.data.conversationId,
          userId: '',
          role: 'assistant',
          content: res.data.answer,
          citations: res.data.citations || [],
          retrievalMetadata: res.data.retrievalMetadata,
          createdAt: new Date().toISOString()
        };

        // If newly created conversation, set active and refresh conversation list
        if (!activeConvId) {
          setActiveConvId(res.data.conversationId);
          const newConv: RAGConversationItem = {
            _id: res.data.conversationId,
            userId: '',
            title: question.slice(0, 50),
            selectedDocumentIds: selectedDocIds,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
          setConversations((prev) => [newConv, ...prev]);
        }

        setMessages((prev) => [...prev, assistantMsg]);
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to generate answer. Please try again.';
      setErrorMessage(msg);
      // Remove optimistic message on failure
      setMessages((prev) => prev.filter((m) => m._id !== tempUserMsg._id));
      setInputQuery(question);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const toggleDocSelection = (docId: string) => {
    const doc = availableDocs.find((d) => d._id === docId);
    if (doc && doc.processingStatus !== 'indexed') {
      return; // Only indexed documents are eligible for semantic retrieval
    }
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const promptSuggestions = [
    'What are the core operating systems concepts in my uploaded notes?',
    'Summarize the database normalization rules and indexing strategies.',
    'What data structures are covered in the syllabus for search and sorting?',
    'Explain the key architecture components mentioned in my document.'
  ];

  return (
    <div className="flex h-screen bg-[#09090B] text-zinc-100 overflow-hidden font-sans">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar
          title="Document Assistant (RAG)"
          subtitle="Semantic retrieval and question answering grounded in your verified Knowledge Base"
        />

        <div className="flex-1 flex min-h-0">
          {/* Left Panel: Conversation History */}
          <aside className="w-64 bg-[#0b0f19] border-r border-white/10 flex flex-col flex-shrink-0 hidden md:flex">
            <div className="p-3 border-b border-white/10">
              <button
                onClick={handleNewConversation}
                className="w-full py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md shadow-emerald-500/20"
              >
                <Plus className="w-4 h-4" />
                <span>New Conversation</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {loadingConversations ? (
                <div className="p-4 text-center text-xs text-zinc-500">Loading chats...</div>
              ) : conversations.length === 0 ? (
                <div className="p-6 text-center text-xs text-zinc-500 space-y-1">
                  <p>No queries yet.</p>
                  <p className="text-[11px] text-zinc-600">Ask a question to start.</p>
                </div>
              ) : (
                conversations.map((conv) => {
                  const isActive = conv._id === activeConvId;
                  return (
                    <div
                      key={conv._id}
                      onClick={() => loadConversation(conv._id)}
                      className={`group p-2.5 rounded-xl cursor-pointer transition-all flex items-center justify-between text-xs ${
                        isActive
                          ? 'bg-[#111113] border border-white/10 text-white font-medium shadow-sm'
                          : 'text-zinc-400 hover:bg-[#111113]/50 hover:text-zinc-200'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate">{conv.title}</p>
                        <span className="text-[10px] text-zinc-500 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          {new Date(conv.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                      <button
                        onClick={(e) => handleDeleteConversation(conv._id, e)}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-rose-400 transition-opacity"
                        title="Delete chat"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-3 border-t border-white/10 bg-[#09090B]/40 text-[11px] text-zinc-500 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                Qdrant 768d
              </span>
              <Link to="/documents" className="text-emerald-400 hover:text-emerald-300 transition-colors">
                Library &rarr;
              </Link>
            </div>
          </aside>

          {/* Main Chat Area */}
          <main className="flex-1 flex flex-col min-w-0 bg-[#09090B]">
            {/* Emerald Role Clarity Header */}
            <div className="px-4 py-2.5 border-b border-white/10 bg-emerald-500/[0.04] flex items-center gap-2.5 flex-wrap flex-shrink-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300">
                Chat With Your PDFs
              </span>
              <span className="text-xs text-zinc-300">
                Upload college notes, job descriptions, or resumes to get instant summaries and Q&amp;A.
              </span>
            </div>

            {/* Top Filter Bar: Document Scoping */}
            <div className="p-3 border-b border-white/10 bg-[#0b0f19] flex items-center justify-between gap-3 flex-shrink-0">
              <div className="flex items-center gap-2">
                {/* Mobile Conversation Sidebar Toggle */}
                <button
                  onClick={() => setMobileSidebarOpen(true)}
                  className="md:hidden px-2.5 py-1.5 rounded-xl bg-[#111113] border border-white/10 hover:border-white/15 text-xs text-zinc-200 flex items-center gap-1.5 transition-colors"
                  title="View conversation history"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden sm:inline">Chats</span>
                  {conversations.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-zinc-800 text-[10px] text-zinc-400 font-semibold">
                      {conversations.length}
                    </span>
                  )}
                </button>

                {/* Document Scoping Dropdown */}
                <div ref={docFilterRef} className="relative">
                  <button
                    onClick={() => setDocFilterOpen(!docFilterOpen)}
                    className="px-3 py-1.5 rounded-xl bg-[#111113] border border-white/10 hover:border-white/15 text-xs text-zinc-200 flex items-center gap-2 transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                    <span>
                      {selectedDocIds.length === 0
                        ? 'Search: All Documents'
                        : `Search: ${selectedDocIds.length} Selected Document(s)`}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                  </button>

                  {docFilterOpen && (
                    <div className="absolute top-full left-0 mt-2 w-80 bg-[#111113] border border-white/10 rounded-xl shadow-2xl p-2 z-40 max-h-64 overflow-y-auto space-y-1">
                      <div className="flex items-center justify-between px-2 py-1 text-[11px] font-bold text-zinc-400 border-b border-white/10">
                        <span>Scope by Document</span>
                        {selectedDocIds.length > 0 && (
                          <button
                            onClick={() => setSelectedDocIds([])}
                            className="text-emerald-400 hover:text-emerald-300"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      {availableDocs.length === 0 ? (
                        <div className="p-3 text-center text-xs text-zinc-500">
                          No documents found. <Link to="/documents" className="text-emerald-400 underline">Upload</Link>
                        </div>
                      ) : (
                        availableDocs.map((doc) => {
                          const isSelected = selectedDocIds.includes(doc._id);
                          const isIndexed = doc.processingStatus === 'indexed';
                          return (
                            <div
                              key={doc._id}
                              onClick={() => isIndexed && toggleDocSelection(doc._id)}
                              title={
                                isIndexed
                                  ? `Target: ${doc.originalFileName}`
                                  : `Indexing required before searching (${doc.processingStatus})`
                              }
                              className={`flex items-center gap-2 p-2 rounded-lg text-xs transition-colors ${
                                isIndexed
                                  ? 'hover:bg-zinc-800 cursor-pointer'
                                  : 'opacity-40 cursor-not-allowed bg-[#09090B]/40'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                disabled={!isIndexed}
                                onChange={() => {}}
                                className="rounded border-white/15 text-emerald-500 focus:ring-0 disabled:opacity-50"
                              />
                              <span className="truncate flex-1 text-zinc-300">{doc.originalFileName}</span>
                              <div className="flex items-center gap-1.5 flex-shrink-0">
                                <span className="text-[10px] text-zinc-500 uppercase">{doc.fileType}</span>
                                {isIndexed ? (
                                  <span className="text-[9px] text-emerald-300 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/25 font-medium">
                                    Indexed
                                  </span>
                                ) : (
                                  <span
                                    className="text-[9px] text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 font-medium"
                                    title="Run Index in Knowledge Base first"
                                  >
                                    Needs Index
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-zinc-400 hidden sm:inline">
                  Indexed vectors: <strong>{availableDocs.reduce((acc, d) => acc + (d.indexedChunkCount || 0), 0)}</strong>
                </span>
                <Link
                  to="/documents"
                  className="text-xs text-emerald-400 hover:text-emerald-300 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 font-medium"
                >
                  Manage Docs
                </Link>
              </div>
            </div>

            {/* Error Banner */}
            {errorMessage && (
              <div className="m-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
                  <span>{errorMessage}</span>
                </div>
                <button onClick={() => setErrorMessage(null)} className="p-1 hover:text-white">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Chat Messages Feed */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
              {loadingMessages ? (
                <div className="max-w-4xl mx-auto space-y-6 py-4 animate-pulse">
                  {/* Assistant response skeleton */}
                  <div className="flex gap-3 justify-start">
                    <div className="w-8 h-8 rounded-xl bg-zinc-800 flex items-center justify-center text-zinc-600 flex-shrink-0">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div className="space-y-3 max-w-[80%] w-full">
                      <div className="p-4 rounded-2xl bg-[#111113] border border-white/10 space-y-2.5">
                        <div className="h-3 bg-zinc-800 rounded w-3/4" />
                        <div className="h-3 bg-zinc-800 rounded w-full" />
                        <div className="h-3 bg-zinc-800 rounded w-2/3" />
                        <div className="pt-3 flex gap-2">
                          <div className="h-5 bg-zinc-800 rounded-lg w-24" />
                          <div className="h-5 bg-zinc-800 rounded-lg w-28" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* User message skeleton */}
                  <div className="flex gap-3 justify-end">
                    <div className="space-y-2 max-w-[65%] w-full">
                      <div className="p-3.5 rounded-2xl bg-zinc-800/80 rounded-tr-none ml-auto">
                        <div className="h-3 bg-slate-700 rounded w-48" />
                      </div>
                    </div>
                    <div className="w-8 h-8 rounded-xl bg-zinc-800 flex items-center justify-center text-zinc-600 flex-shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                  </div>

                  {/* Assistant second response skeleton */}
                  <div className="flex gap-3 justify-start">
                    <div className="w-8 h-8 rounded-xl bg-zinc-800 flex items-center justify-center text-zinc-600 flex-shrink-0">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div className="space-y-3 max-w-[80%] w-full">
                      <div className="p-4 rounded-2xl bg-[#111113] border border-white/10 space-y-2.5">
                        <div className="h-3 bg-zinc-800 rounded w-5/6" />
                        <div className="h-3 bg-zinc-800 rounded w-4/5" />
                      </div>
                    </div>
                  </div>
                </div>
              ) : messages.length === 0 && !loading ? (
                <div className="max-w-xl mx-auto my-12 text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white mx-auto shadow-lg shadow-emerald-500/20">
                    <Bot className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Ask Anything About Your Documents</h3>
                    <p className="text-xs text-zinc-400 mt-1">
                      Our semantic RAG engine searches Qdrant vectors and verifies facts directly against your uploaded academic notes, syllabus, or specifications.
                    </p>
                  </div>

                  <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
                    {promptSuggestions.map((prompt, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSend(prompt)}
                        className="p-3 rounded-xl glass-panel border border-white/10 hover:border-emerald-500/40 text-xs text-zinc-300 hover:text-white transition-all text-left group"
                      >
                        <p className="line-clamp-2">{prompt}</p>
                        <span className="text-[10px] text-emerald-400 mt-1 block opacity-0 group-hover:opacity-100 transition-opacity">
                          Ask this &rarr;
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isAssistant = msg.role === 'assistant';
                  return (
                    <div
                      key={msg._id || idx}
                      className={`flex gap-3 max-w-4xl mx-auto ${isAssistant ? 'justify-start' : 'justify-end'}`}
                    >
                      {isAssistant && (
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-zinc-950 flex-shrink-0 shadow-[0_0_16px_-4px_rgba(16,185,129,0.5)]">
                          <Bot className="w-4 h-4" />
                        </div>
                      )}

                      <div className={`space-y-3 max-w-[85%] ${isAssistant ? 'w-full' : ''}`}>
                        <div
                          className={`p-4 rounded-2xl text-xs leading-relaxed ${
                            isAssistant
                              ? 'bg-[#111113] border border-white/10/90 text-zinc-200'
                              : 'bg-emerald-500 text-white font-medium shadow-md ml-auto'
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{msg.content}</p>

                          {/* Citations List */}
                          {isAssistant && msg.citations && msg.citations.length > 0 && (
                            <div className="mt-4 pt-3 border-t border-white/10 space-y-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                Verified Sources ({msg.citations.length})
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {msg.citations.map((cite, cIdx) => (
                                  <button
                                    key={cIdx}
                                    onClick={() => setInspectCitation(cite)}
                                    className="px-2 py-1 rounded-lg bg-[#09090B] border border-white/10 hover:border-emerald-500/50 text-[11px] text-emerald-300 flex items-center gap-1.5 transition-colors"
                                    title="Click to view source excerpt"
                                  >
                                    <FileText className="w-3 h-3 text-emerald-400" />
                                    <span className="font-semibold">[{cite.sourceId}]</span>
                                    <span className="max-w-[140px] truncate">{cite.fileName}</span>
                                    {cite.pageNumber && (
                                      <span className="text-[10px] text-zinc-500">p.{cite.pageNumber}</span>
                                    )}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Observability Metrics Pill */}
                          {isAssistant && msg.retrievalMetadata && (
                            <div className="mt-2 text-[10px] text-zinc-500 flex items-center gap-2">
                              <span>
                                Qdrant: {msg.retrievalMetadata.qdrantSearchMs ?? 0}ms
                              </span>
                              <span>•</span>
                              <span>
                                Chunks: {msg.retrievalMetadata.validChunkCount ?? 0}
                              </span>
                              <span>•</span>
                              <span>
                                Total: {msg.retrievalMetadata.totalMs ?? 0}ms
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {!isAssistant && (
                        <div className="w-8 h-8 rounded-xl bg-zinc-800 flex items-center justify-center text-zinc-300 font-bold text-xs flex-shrink-0">
                          <User className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {/* Live Loading Pulse */}
              {loading && (
                <div className="flex gap-3 max-w-4xl mx-auto">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-zinc-950 flex-shrink-0 animate-pulse">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="p-4 rounded-2xl bg-[#111113] border border-white/10 text-xs text-zinc-400 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-400 animate-spin" />
                    <span>Searching Qdrant vectors and grounding answer through Gemini...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar */}
            <div className="p-4 border-t border-white/10 bg-[#0b0f19] flex-shrink-0">
              <div className="max-w-4xl mx-auto relative flex items-end gap-2 bg-[#111113] border border-white/10 rounded-2xl p-2 focus-within:border-emerald-500/50 transition-all shadow-lg">
                <textarea
                  value={inputQuery}
                  onChange={(e) => setInputQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask a question about your documents... (Press Enter to send, Shift+Enter for newline)"
                  rows={2}
                  maxLength={1000}
                  disabled={loading}
                  className="flex-1 bg-transparent border-0 resize-none text-xs text-white placeholder:text-zinc-500 focus:ring-0 p-2 leading-relaxed"
                />

                <div className="flex items-center gap-2 pb-1 pr-1">
                  <span className="text-[10px] text-zinc-500">
                    {inputQuery.length}/1000
                  </span>
                  <button
                    onClick={() => handleSend()}
                    disabled={!inputQuery.trim() || loading}
                    className="p-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 text-white disabled:text-zinc-500 transition-all"
                    title="Send query"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </main>
        </div>

        {/* Citation Inspector Modal */}
        {inspectCitation && (
          <div className="fixed inset-0 bg-[#09090B]/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn">
            <div className="bg-[#111113] border border-white/10 rounded-2xl p-6 max-w-xl w-full flex flex-col space-y-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-400" />
                  <div>
                    <h4 className="text-sm font-bold text-white">
                      Source [{inspectCitation.sourceId}]
                    </h4>
                    <p className="text-[11px] text-zinc-400">
                      {inspectCitation.fileName} • Chunk #{inspectCitation.chunkIndex + 1}
                      {inspectCitation.pageNumber ? ` • Page ${inspectCitation.pageNumber}` : ''}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setInspectCitation(null)}
                  className="p-1 rounded-lg bg-zinc-800 hover:bg-slate-700 text-zinc-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Verified Chunk Content from MongoDB:
                </span>
                <div className="p-3.5 rounded-xl bg-[#09090B] border border-white/10 text-xs font-mono text-zinc-300 whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto select-text">
                  {inspectCitation.excerpt}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                <Link
                  to="/documents"
                  className="text-emerald-400 hover:text-emerald-300 flex items-center gap-1 text-[11px]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open in Knowledge Base
                </Link>
                <button
                  onClick={() => setInspectCitation(null)}
                  className="px-4 py-1.5 rounded-xl bg-zinc-800 hover:bg-slate-700 font-semibold text-white"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Mobile Conversation History Slide-Over Drawer */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 md:hidden bg-[#09090B]/80 backdrop-blur-md flex animate-fadeIn">
            <div className="w-72 max-w-[85%] bg-[#0b0f19] border-r border-white/10 flex flex-col h-full shadow-2xl">
              <div className="p-3 border-b border-white/10 flex items-center justify-between">
                <h3 className="text-xs font-bold text-white flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-emerald-400" />
                  Past Conversations
                </h3>
                <button
                  onClick={() => setMobileSidebarOpen(false)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 border-b border-white/10">
                <button
                  onClick={() => {
                    handleNewConversation();
                    setMobileSidebarOpen(false);
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md shadow-emerald-500/20"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Conversation</span>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {loadingConversations ? (
                  <div className="p-4 text-center text-xs text-zinc-500">Loading chats...</div>
                ) : conversations.length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-500 space-y-1">
                    <p>No queries yet.</p>
                    <p className="text-[11px] text-zinc-600">Ask a question to start.</p>
                  </div>
                ) : (
                  conversations.map((conv) => {
                    const isActive = conv._id === activeConvId;
                    return (
                      <div
                        key={conv._id}
                        onClick={() => {
                          loadConversation(conv._id);
                          setMobileSidebarOpen(false);
                        }}
                        className={`group p-2.5 rounded-xl cursor-pointer transition-all flex items-center justify-between text-xs ${
                          isActive
                            ? 'bg-[#111113] border border-white/10 text-white font-medium shadow-sm'
                            : 'text-zinc-400 hover:bg-[#111113]/50 hover:text-zinc-200'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <p className="truncate">{conv.title}</p>
                          <span className="text-[10px] text-zinc-500 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3" />
                            {new Date(conv.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                          </span>
                        </div>
                        <button
                          onClick={(e) => handleDeleteConversation(conv._id, e)}
                          className="p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-rose-400 transition-colors"
                          title="Delete chat"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="p-3 border-t border-white/10 bg-[#09090B]/40 text-[11px] text-zinc-500 flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-emerald-400" />
                  Qdrant 768d
                </span>
                <Link
                  to="/documents"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  Library &rarr;
                </Link>
              </div>
            </div>
            {/* Click backdrop to close */}
            <div className="flex-1" onClick={() => setMobileSidebarOpen(false)} />
          </div>
        )}
      </div>
    </div>
  );
};

export default DocumentAssistantPage;

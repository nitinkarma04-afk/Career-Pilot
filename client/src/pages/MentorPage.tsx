import React, { useState, useEffect, useRef } from 'react';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { Bot, Send, Sparkles, User, RefreshCw } from 'lucide-react';
import api from '../services/api';
import { ChatMessage } from '../types';

export const MentorPage: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchMessages();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchMessages = async () => {
    try {
      const res = await api.get('/mentor/chat');
      if (res.data.success) {
        setMessages(res.data.messages);
      }
    } catch (err) {
      console.error('Failed to load mentor chat:', err);
    }
  };

  const handleSend = async (textToSend?: string) => {
    const query = textToSend || input;
    if (!query.trim() || sending) return;

    setInput('');
    setSending(true);

    // Optimistic user message addition
    const tempUserMsg: ChatMessage = { role: 'user', content: query };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const res = await api.post('/mentor/chat', { message: query });
      if (res.data.success) {
        setMessages((prev) => [...prev.filter((m) => m !== tempUserMsg), res.data.userMessage, res.data.replyMessage]);
      }
    } catch (err) {
      console.error('Failed to send message to mentor:', err);
    } finally {
      setSending(false);
    }
  };

  const promptSuggestions = [
    "What should I learn next based on my profile?",
    "Why is SQL important for my target SDE role?",
    "What are my biggest technical skill gaps?",
    "How should I prepare for an SDE coding interview?"
  ];

  return (
    <div className="min-h-screen bg-slate-950 flex text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 h-screen">
        <Navbar title="AI Career Mentor" subtitle="Personalized career advisor with real-time access to your complete CareerPilot context" />

        <main className="flex-1 p-6 flex flex-col min-h-0 max-w-4xl mx-auto w-full">
          {/* Active Context Banner */}
          <div className="p-3 rounded-xl bg-brand-500/10 border border-brand-500/20 text-brand-300 text-xs font-medium flex items-center justify-between mb-4 flex-shrink-0">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand-400" />
              <span>Context Active: Student Profile, Resume Score, Skill Gaps, DSA Performance, Roadmap</span>
            </div>
          </div>

          {/* Chat Messages Container */}
          <div className="flex-1 overflow-y-auto p-4 rounded-2xl glass-panel space-y-4 mb-4">
            {messages.map((msg, idx) => {
              const isAssistant = msg.role === 'assistant';
              return (
                <div key={idx} className={`flex gap-3 ${isAssistant ? 'justify-start' : 'justify-end'}`}>
                  {isAssistant && (
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-600 to-sky-500 flex items-center justify-center text-white flex-shrink-0 shadow">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div className={`max-w-[80%] p-4 rounded-2xl text-xs leading-relaxed ${
                    isAssistant
                      ? 'bg-slate-900/90 border border-slate-800 text-slate-200'
                      : 'bg-brand-600 text-white font-medium shadow-md'
                  }`}>
                    <p>{msg.content}</p>
                  </div>

                  {!isAssistant && (
                    <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center text-slate-300 font-bold text-xs flex-shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestions */}
          <div className="flex items-center gap-2 overflow-x-auto pb-3 scrollbar-none flex-shrink-0">
            {promptSuggestions.map((sug, i) => (
              <button
                key={i}
                onClick={() => handleSend(sug)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-semibold text-slate-400 hover:text-brand-300 hover:border-brand-500/30 whitespace-nowrap transition-colors"
              >
                {sug}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex items-center gap-3 flex-shrink-0">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask your AI Career Mentor anything about your path..."
              className="flex-1 px-4 py-3 rounded-xl bg-slate-900 border border-slate-700/80 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-400"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="gradient-button px-5 py-3 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-brand-500/20 disabled:opacity-50"
            >
              {sending ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <><Send className="w-4 h-4" /> Send</>
              )}
            </button>
          </form>
        </main>
      </div>
    </div>
  );
};

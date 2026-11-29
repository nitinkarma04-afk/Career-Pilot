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
    <div className="min-h-screen bg-[#09090B] flex text-zinc-100">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 h-screen">
        <Navbar title="AI Career Mentor" subtitle="Personalized career advisor with real-time access to your complete CareerPilot context" />

        <main className="flex-1 p-6 flex flex-col min-h-0 max-w-4xl mx-auto w-full">
          {/* Emerald Role Clarity Header */}
          <div className="p-4 rounded-2xl bg-[#111113]/90 border border-emerald-500/25 mb-4 flex-shrink-0 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300">
                  <Sparkles className="w-3 h-3 text-emerald-400" />
                  24/7 Placement Coach
                </span>
                <span className="text-xs text-zinc-300">
                  Ask coding doubts, get roadmap guidance, or prep for HR &amp; technical interviews.
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                'Explain System Design basics',
                'How do I improve my Backend resume?',
                'Give me a 7-day TCS NQT revision plan',
              ].map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => setInput(starter)}
                  className="px-3 py-1 rounded-lg bg-zinc-950/80 border border-white/10 hover:border-emerald-500/40 text-[11px] text-zinc-300 hover:text-emerald-300 transition-colors cursor-pointer"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Messages Container */}
          <div className="flex-1 overflow-y-auto p-4 rounded-2xl glass-panel space-y-4 mb-4">
            {messages.map((msg, idx) => {
              const isAssistant = msg.role === 'assistant';
              return (
                <div key={idx} className={`flex gap-3 ${isAssistant ? 'justify-start' : 'justify-end'}`}>
                  {isAssistant && (
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-zinc-950 flex-shrink-0 shadow-[0_0_16px_-4px_rgba(16,185,129,0.5)]">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div className={`max-w-[80%] p-4 rounded-2xl text-xs leading-relaxed ${
                    isAssistant
                      ? 'bg-[#111113]/90 border border-white/10 text-zinc-200'
                      : 'bg-emerald-500 text-white font-medium shadow-md'
                  }`}>
                    <p>{msg.content}</p>
                  </div>

                  {!isAssistant && (
                    <div className="w-8 h-8 rounded-xl bg-zinc-800 flex items-center justify-center text-zinc-300 font-bold text-xs flex-shrink-0">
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
                className="px-3 py-1.5 rounded-lg bg-[#111113] border border-white/10 text-[11px] font-semibold text-zinc-400 hover:text-emerald-300 hover:border-emerald-500/30 whitespace-nowrap transition-colors"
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
              className="flex-1 px-4 py-3 rounded-xl bg-[#111113] border border-white/15 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/60"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="gradient-button px-5 py-3 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 disabled:opacity-50"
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

import React, { useState } from 'react';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { MessageSquare, Sparkles, Send, CheckCircle2, Trophy, ArrowRight, RefreshCw } from 'lucide-react';
import { Badge } from '../components/Badge';
import api from '../services/api';
import { InterviewSession, InterviewQuestion } from '../types';

export const InterviewPage: React.FC = () => {
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [type, setType] = useState<'Technical' | 'Behavioral'>('Technical');
  const [difficulty, setDifficulty] = useState<'Entry' | 'Mid' | 'Senior'>('Entry');
  const [answers, setAnswers] = useState<{ [qId: string]: string }>({});
  const [loading, setLoading] = useState(false);
  const [evaluating, setEvaluating] = useState(false);

  const handleStartInterview = async () => {
    setLoading(true);
    try {
      const res = await api.post('/interview/start', { type, difficulty });
      if (res.data.success) {
        setSession(res.data.session);
        setAnswers({});
      }
    } catch (err) {
      console.error('Failed to start interview session:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswerChange = (qId: string, text: string) => {
    setAnswers({ ...answers, [qId]: text });
  };

  const handleSubmitInterview = async () => {
    if (!session) return;
    setEvaluating(true);

    const answersList = Object.keys(answers).map(qId => ({
      questionId: qId,
      studentAnswer: answers[qId]
    }));

    try {
      const res = await api.post('/interview/submit', {
        sessionId: session._id,
        answers: answersList
      });
      if (res.data.success) {
        setSession(res.data.session);
      }
    } catch (err) {
      console.error('Failed to submit interview:', err);
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar title="AI Mock Interview" subtitle="Role-specific interview simulator with AI technical & communication evaluation" />

        <main className="p-6 max-w-5xl mx-auto w-full space-y-6">
          {!session ? (
            /* Setup Screen */
            <div className="p-8 rounded-2xl glass-panel space-y-6 max-w-2xl mx-auto">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mx-auto">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-bold text-white">Start AI Mock Interview</h2>
                <p className="text-xs text-slate-400">Configure parameters to generate role-tailored technical questions.</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Interview Type</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setType('Technical')}
                      className={`p-3 rounded-xl border text-xs font-semibold text-center transition-all ${
                        type === 'Technical'
                          ? 'bg-brand-600/20 border-brand-500 text-brand-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      Technical Interview
                    </button>
                    <button
                      type="button"
                      onClick={() => setType('Behavioral')}
                      className={`p-3 rounded-xl border text-xs font-semibold text-center transition-all ${
                        type === 'Behavioral'
                          ? 'bg-brand-600/20 border-brand-500 text-brand-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      Behavioral Interview
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Difficulty Level</label>
                  <div className="grid grid-cols-3 gap-3">
                    {(['Entry', 'Mid', 'Senior'] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDifficulty(d)}
                        className={`p-3 rounded-xl border text-xs font-semibold text-center transition-all ${
                          difficulty === d
                            ? 'bg-brand-600/20 border-brand-500 text-brand-300'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        {d} Level
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleStartInterview}
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl gradient-button text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-brand-500/20"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <><Sparkles className="w-4 h-4" /> Generate Interview Questions</>
                  )}
                </button>
              </div>
            </div>
          ) : session.status === 'completed' ? (
            /* Evaluation Results Screen */
            <div className="space-y-6">
              <div className="p-8 rounded-2xl bg-gradient-to-r from-slate-900 via-brand-950/40 to-slate-900 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-brand-500/10 border border-brand-500/30 flex items-center justify-center">
                    <Trophy className="w-8 h-8 text-amber-400" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-white">Interview Evaluated</h2>
                    <p className="text-xs text-slate-400 mt-1">Role: {session.targetRole} | {session.type}</p>
                  </div>
                </div>

                <div className="flex items-center gap-6 text-center">
                  <div>
                    <span className="text-2xl font-extrabold text-brand-300">{session.technicalScore}</span>
                    <span className="block text-[10px] text-slate-400 font-semibold uppercase">Technical</span>
                  </div>
                  <div className="w-px h-8 bg-slate-800" />
                  <div>
                    <span className="text-2xl font-extrabold text-sky-300">{session.communicationScore}</span>
                    <span className="block text-[10px] text-slate-400 font-semibold uppercase">Communication</span>
                  </div>
                  <div className="w-px h-8 bg-slate-800" />
                  <div>
                    <span className="text-2xl font-extrabold text-emerald-400">{session.overallScore}</span>
                    <span className="block text-[10px] text-slate-400 font-semibold uppercase">Overall</span>
                  </div>
                </div>
              </div>

              {/* Strengths & Improvements Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 rounded-2xl glass-panel space-y-3">
                  <h4 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> Demonstrated Strengths
                  </h4>
                  <ul className="space-y-2">
                    {session.strengths.map((str, idx) => (
                      <li key={idx} className="text-xs text-slate-300 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                        {str}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-6 rounded-2xl glass-panel space-y-3">
                  <h4 className="text-sm font-bold text-amber-400 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" /> Key Areas for Improvement
                  </h4>
                  <ul className="space-y-2">
                    {session.improvementSuggestions.map((imp, idx) => (
                      <li key={idx} className="text-xs text-slate-300 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                        {imp}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <button
                  onClick={() => setSession(null)}
                  className="gradient-button px-6 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" /> Start Another Mock Session
                </button>
              </div>
            </div>
          ) : (
            /* Active Q&A Flow */
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">Session Questions ({session.questions.length})</h3>
                <Badge variant="in_progress">{session.type} - {session.difficulty}</Badge>
              </div>

              <div className="space-y-6">
                {session.questions.map((q, idx) => (
                  <div key={q.questionId} className="p-6 rounded-2xl glass-panel space-y-4">
                    <div className="flex items-start gap-3">
                      <span className="w-7 h-7 rounded-lg bg-brand-500/10 border border-brand-500/20 text-brand-300 text-xs font-bold flex items-center justify-center flex-shrink-0">
                        Q{idx + 1}
                      </span>
                      <div>
                        <h4 className="text-sm font-bold text-white">{q.question}</h4>
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {q.expectedConcepts?.map((c, cIdx) => (
                            <span key={cIdx} className="px-2 py-0.5 rounded bg-slate-900 text-[10px] text-slate-400 border border-slate-800 font-medium">
                              Concept: {c}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <textarea
                      rows={4}
                      value={answers[q.questionId] || ''}
                      onChange={(e) => handleAnswerChange(q.questionId, e.target.value)}
                      placeholder="Type your response here..."
                      className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-brand-400"
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-4">
                <button
                  onClick={handleSubmitInterview}
                  disabled={evaluating}
                  className="gradient-button px-8 py-3 rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-brand-500/20"
                >
                  {evaluating ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <><Send className="w-4 h-4" /> Submit Answers for AI Evaluation</>
                  )}
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

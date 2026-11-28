import React, { useState, useEffect } from 'react';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { Map, CheckCircle2, Clock, Sparkles, RefreshCw } from 'lucide-react';
import { Badge } from '../components/Badge';
import api from '../services/api';
import { Roadmap, RoadmapTask } from '../types';

export const RoadmapPage: React.FC = () => {
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);

  useEffect(() => {
    fetchRoadmap();
  }, []);

  const fetchRoadmap = async () => {
    try {
      const res = await api.get('/roadmap');
      if (res.data.success) {
        setRoadmap(res.data.roadmap);
      }
    } catch (err) {
      console.error('Failed to fetch roadmap:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTask = async (task: RoadmapTask) => {
    setUpdatingTask(task.taskId);
    const newStatus = task.status === 'completed' ? 'pending' : 'completed';
    try {
      const res = await api.put('/roadmap/task', {
        taskId: task.taskId,
        status: newStatus
      });
      if (res.data.success) {
        setRoadmap(res.data.roadmap);
      }
    } catch (err) {
      console.error('Task update failed:', err);
    } finally {
      setUpdatingTask(null);
    }
  };

  const handleRegenerate = async () => {
    setLoading(true);
    try {
      const res = await api.post('/roadmap/generate');
      if (res.data.success) {
        setRoadmap(res.data.roadmap);
      }
    } catch (err) {
      console.error('Regeneration failed:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar title="Personalized Roadmap" subtitle="Adaptive week-by-week learning plan tailored to your skill gaps and DSA performance" />

        <main className="p-6 max-w-5xl mx-auto w-full space-y-6">
          {roadmap && (
            <>
              {/* Header Progress Card */}
              <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold mb-2">
                    <Map className="w-3.5 h-3.5" /> Target: {roadmap.targetRole}
                  </div>
                  <h2 className="text-xl font-bold text-white">Roadmap Completion: {roadmap.overallProgress}%</h2>
                  <div className="w-64 h-2 rounded-full bg-slate-800 overflow-hidden mt-3">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-500 via-sky-400 to-emerald-400 transition-all duration-500"
                      style={{ width: `${roadmap.overallProgress}%` }}
                    />
                  </div>
                </div>

                <button
                  onClick={handleRegenerate}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white flex items-center gap-2"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Regenerate Roadmap
                </button>
              </div>

              {/* Weeks List */}
              <div className="space-y-6">
                {roadmap.weeks.map((week) => (
                  <div key={week.weekNumber} className="p-6 rounded-2xl glass-panel space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <h3 className="text-base font-bold text-white">{week.title}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">{week.description}</p>
                      </div>
                      <Badge variant={week.status}>{week.status.replace('_', ' ')}</Badge>
                    </div>

                    <div className="space-y-3">
                      {week.tasks.map((task) => (
                        <div
                          key={task.taskId}
                          className={`p-4 rounded-xl border transition-all flex items-start justify-between gap-4 ${
                            task.status === 'completed'
                              ? 'bg-slate-900/30 border-slate-800/60 opacity-80'
                              : 'bg-slate-900/80 border-slate-700/80 hover:border-brand-500/40'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <button
                              onClick={() => handleToggleTask(task)}
                              disabled={updatingTask === task.taskId}
                              className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                                task.status === 'completed'
                                  ? 'bg-emerald-500 border-emerald-500 text-white'
                                  : 'border-slate-600 hover:border-brand-400 bg-slate-950'
                              }`}
                            >
                              {task.status === 'completed' && <CheckCircle2 className="w-4 h-4" />}
                            </button>

                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className={`text-sm font-bold ${task.status === 'completed' ? 'line-through text-slate-400' : 'text-slate-100'}`}>
                                  {task.title}
                                </h4>
                                <Badge variant={task.priority}>{task.priority}</Badge>
                                <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-slate-400 font-medium">
                                  {task.category}
                                </span>
                              </div>
                              <p className="text-xs text-slate-400 mt-1">{task.description}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 text-xs text-slate-400 flex-shrink-0">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{task.estimatedTime}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

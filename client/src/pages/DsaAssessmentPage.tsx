import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { NextStepBanner, StagePill } from '../components/common/NextStepBanner';
import { 
  CheckCircle2, 
  Circle, 
  Clock, 
  Play, 
  ArrowLeft, 
  ArrowRight, 
  FileText, 
  AlertTriangle,
  RotateCcw,
  Sparkles
} from 'lucide-react';

export const DsaAssessmentPage: React.FC = () => {
  const [viewMode, setViewMode] = useState<'quiz' | 'results'>('quiz');
  const [activeProblemIdx, setActiveProblemIdx] = useState(2); // 3rd problem: Level Order Traversal
  const [selectedLanguage, setSelectedLanguage] = useState('JavaScript');
  const navigate = useNavigate();

  const codeSnippet = `function levelOrder(root) {
  if (!root) return [];
  const result = [];
  const queue = [root];
  
  while (queue.length > 0) {
    const size = queue.length;
    const level = [];
    
    for (let i = 0; i < size; i++) {
      const node = queue.shift();
      level.push(node.val);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
    
    result.push(level);
  }
  
  return result;
};`;

  const problemsList = [
    { id: 1, title: 'Maximum Depth of Binary Tree', status: 'completed' },
    { id: 2, title: 'Invert Binary Tree', status: 'completed' },
    { id: 3, title: 'Level Order Traversal', status: 'active' },
    { id: 4, title: 'Validate Binary Search Tree', status: 'pending' },
    { id: 5, title: 'Lowest Common Ancestor', status: 'pending' },
  ];

  const topicPerformance = [
    { topic: 'Trees (This Assessment)', score: '72%', count: '11/15', color: 'bg-emerald-500' },
    { topic: 'Arrays', score: '85%', count: '17/20', color: 'bg-emerald-500' },
    { topic: 'Linked List', score: '60%', count: '9/15', color: 'bg-amber-500' },
    { topic: 'Stacks', score: '68%', count: '13/19', color: 'bg-emerald-500' },
    { topic: 'Dynamic Programming', score: '28%', count: '7/25', color: 'bg-rose-500' },
  ];

  return (
    <div className="min-h-screen bg-[#09090B] flex text-zinc-100 font-sans selection:bg-emerald-500 selection:text-white">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar />

        <main className="p-6 space-y-6 max-w-[1400px] w-full mx-auto">
          <StagePill step={4} label="Practice & Interview Readiness" />
          {viewMode === 'quiz' ? (
            /* ========================================================================= */
            /* MODE 1: ASSESSMENT QUIZ VIEW (Take Assessment)                            */
            /* ========================================================================= */
            <div className="space-y-4">
              {/* Quiz Header Bar */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-[#111113]/90 border border-white/10">
                <div className="flex items-center gap-3">
                  <h1 className="text-lg font-bold text-white">Assessment: Trees</h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-semibold">
                    DSAAssessmentPage (Take Assessment)
                  </span>
                </div>

                {/* Progress Stepper */}
                <div className="flex items-center gap-2 text-xs">
                  <span className="flex items-center gap-1 text-zinc-400 font-semibold">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold flex items-center justify-center">1</span> Info
                  </span>
                  <span className="text-zinc-600">›</span>
                  <span className="flex items-center gap-1 text-white font-bold px-2.5 py-1 rounded-full bg-emerald-500">
                    <span className="w-5 h-5 rounded-full bg-white/20 text-white text-[10px] font-bold flex items-center justify-center">2</span> Problems (3/15)
                  </span>
                  <span className="text-zinc-600">›</span>
                  <span className="flex items-center gap-1 text-zinc-500 font-medium">
                    <span className="w-5 h-5 rounded-full bg-zinc-800 text-zinc-400 text-[10px] font-bold flex items-center justify-center">3</span> Submit
                  </span>
                </div>

                {/* Timer & Finish Button */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#09090B] border border-white/10 text-xs font-mono font-bold text-amber-400">
                    <Clock className="w-3.5 h-3.5" /> Time Left <span className="text-white ml-1">00:42:15</span>
                  </div>
                  <button
                    onClick={() => setViewMode('results')}
                    className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 text-xs font-semibold transition-all shadow-[0_4px_16px_-4px_rgba(16,185,129,0.5)] hover:brightness-110"
                  >
                    Finish
                  </button>
                </div>
              </div>

              {/* Main Split Layout: Left Problem List + Problem Spec | Right Code Editor */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Left 6 Columns: Problem List Sidebar + Problem Description */}
                <div className="lg:col-span-6 flex gap-4">
                  {/* Question Sidebar (1..5) */}
                  <div className="w-44 p-3 rounded-2xl bg-[#111113]/90 border border-white/10 space-y-2 flex-shrink-0">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block px-1">Problem List</span>
                    {problemsList.map((prob, idx) => (
                      <button
                        key={prob.id}
                        onClick={() => setActiveProblemIdx(idx)}
                        className={`w-full text-left p-2 rounded-xl text-xs font-semibold transition-all flex items-center justify-between gap-1.5 ${
                          activeProblemIdx === idx
                            ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 shadow-[0_0_16px_-6px_rgba(16,185,129,0.4)]'
                            : prob.status === 'completed'
                            ? 'bg-[#09090B] text-zinc-300 border border-emerald-500/30'
                            : 'bg-[#09090B] text-zinc-400 hover:text-zinc-200 border border-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 overflow-hidden">
                          <span className="text-[10px] font-bold">{prob.id}</span>
                          <span className="truncate text-[11px]">{prob.title}</span>
                        </div>
                        {prob.status === 'completed' && <CheckCircle2 className="w-3 h-3 text-emerald-400 flex-shrink-0" />}
                        {prob.status === 'pending' && <Circle className="w-3 h-3 text-zinc-600 flex-shrink-0" />}
                      </button>
                    ))}
                  </div>

                  {/* Problem Specification Window */}
                  <div className="flex-1 p-4 rounded-2xl bg-[#111113]/90 border border-white/10 flex flex-col justify-between overflow-y-auto max-h-[560px]">
                    <div>
                      {/* Title & Badges */}
                      <div className="flex items-center justify-between pb-3 border-b border-white/10">
                        <h2 className="text-sm font-bold text-white">Level Order Traversal</h2>
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 border border-amber-500/20 text-amber-400">Medium</span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 border border-emerald-500/25 text-emerald-300">Trees</span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-800 text-zinc-300">Points: 10</span>
                        </div>
                      </div>

                      {/* Description Text */}
                      <p className="text-xs text-zinc-300 mt-3 leading-relaxed">
                        Given the root of a binary tree, return the level order traversal of its nodes' values. (i.e., from left to right, level by level).
                      </p>

                      {/* Binary Tree Visual Diagram */}
                      <div className="my-4 p-4 rounded-xl bg-[#09090B] border border-white/10 flex flex-col items-center justify-center">
                        <span className="text-[10px] font-semibold text-zinc-400 mb-2">Example 1:</span>
                        <svg width="140" height="90" viewBox="0 0 140 90" className="overflow-visible">
                          {/* Tree Edge Lines */}
                          <line x1="70" y1="20" x2="35" y2="50" stroke="#475569" strokeWidth="2" />
                          <line x1="70" y1="20" x2="105" y2="50" stroke="#475569" strokeWidth="2" />
                          <line x1="105" y1="50" x2="85" y2="78" stroke="#475569" strokeWidth="2" />
                          <line x1="105" y1="50" x2="125" y2="78" stroke="#475569" strokeWidth="2" />

                          {/* Tree Nodes */}
                          {/* Root Node 3 */}
                          <circle cx="70" cy="20" r="12" fill="#1e293b" stroke="#8b5cf6" strokeWidth="2" />
                          <text x="70" y="24" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">3</text>

                          {/* Node 9 */}
                          <circle cx="35" cy="50" r="10" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
                          <text x="35" y="53" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">9</text>

                          {/* Node 20 */}
                          <circle cx="105" cy="50" r="10" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
                          <text x="105" y="53" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">20</text>

                          {/* Node 15 */}
                          <circle cx="85" cy="78" r="8" fill="#1e293b" stroke="#a855f7" strokeWidth="1.5" />
                          <text x="85" y="81" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="bold">15</text>

                          {/* Node 7 */}
                          <circle cx="125" cy="78" r="8" fill="#1e293b" stroke="#a855f7" strokeWidth="1.5" />
                          <text x="125" y="81" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="bold">7</text>
                        </svg>
                      </div>

                      {/* Sample Input / Output */}
                      <div className="p-3 rounded-xl bg-[#09090B] border border-white/10 font-mono text-[11px] text-zinc-300 space-y-1">
                        <p><span className="text-emerald-400 font-bold">Input:</span> root = [3,9,20,null,null,15,7]</p>
                        <p><span className="text-emerald-400 font-bold">Output:</span> [[3],[9,20],[15,7]]</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right 6 Columns: Interactive Code Sandbox Editor */}
                <div className="lg:col-span-6 p-4 rounded-2xl bg-[#111113]/90 border border-white/10 flex flex-col justify-between">
                  <div>
                    {/* Header: Language Select */}
                    <div className="flex items-center justify-between pb-3 border-b border-white/10">
                      <select
                        value={selectedLanguage}
                        onChange={(e) => setSelectedLanguage(e.target.value)}
                        className="px-3 py-1.5 rounded-xl bg-[#09090B] border border-white/10 text-xs font-semibold text-white focus:outline-none"
                      >
                        <option>JavaScript</option>
                        <option>Python</option>
                        <option>Java</option>
                        <option>C++</option>
                      </select>
                      <span className="text-[10px] text-zinc-500 font-mono">Autosaved</span>
                    </div>

                    {/* Syntax Code Editor Box */}
                    <div className="mt-3 p-4 rounded-xl bg-zinc-950/90 border border-white/10 font-mono text-xs text-zinc-200 overflow-x-auto leading-relaxed max-h-[420px]">
                      <pre className="text-emerald-300">
                        {codeSnippet.split('\n').map((line, idx) => (
                          <div key={idx} className="table-row">
                            <span className="table-cell text-zinc-600 select-none pr-4 text-right">{idx + 1}</span>
                            <span className="table-cell">{line}</span>
                          </div>
                        ))}
                      </pre>
                    </div>
                  </div>

                  {/* Action Bar */}
                  <div className="flex items-center justify-between pt-4 border-t border-white/10 mt-4">
                    <button
                      onClick={() => setActiveProblemIdx(Math.max(0, activeProblemIdx - 1))}
                      className="px-4 py-2 rounded-xl bg-[#09090B] border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white transition-colors"
                    >
                      ‹ Previous
                    </button>

                    <div className="flex items-center gap-2">
                      <button className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors">
                        Run Code
                      </button>
                      <button
                        onClick={() => setViewMode('results')}
                        className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 font-semibold text-xs shadow-[0_4px_16px_-4px_rgba(16,185,129,0.5)] hover:brightness-110 transition-all"
                      >
                        Submit Answer
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* ========================================================================= */
            /* MODE 2: ASSESSMENT RESULTS VIEW                                           */
            /* ========================================================================= */
            <div className="space-y-5">
              {/* Top Results Header Bar */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-[#111113]/90 border border-white/10">
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-lg font-bold text-white">Assessment Results: Trees</h1>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-semibold">
                      DSAAssessmentPage (Results)
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-0.5">Completed on 18 May 2024, 10:45 AM</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setViewMode('quiz')}
                    className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-slate-700 text-xs font-semibold text-white flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Retake
                  </button>
                  <button className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 font-semibold text-xs flex items-center gap-1.5 shadow-[0_4px_16px_-4px_rgba(16,185,129,0.5)] hover:brightness-110 transition-all">
                    <FileText className="w-3.5 h-3.5" /> Review Solutions
                  </button>
                </div>
              </div>

              {/* Main Grid: Left Score & Breakdown | Right Weak Areas & Recommendations */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left 8 Columns */}
                <div className="lg:col-span-8 space-y-5">
                  {/* Gauge & Metrics Grid Card */}
                  <div className="p-5 rounded-2xl bg-[#111113]/90 border border-white/10">
                    <div className="flex flex-col sm:flex-row items-center gap-6 pb-5 border-b border-white/10">
                      {/* Score Gauge Circle */}
                      <div className="relative w-32 h-32 flex-shrink-0 flex items-center justify-center">
                        <svg className="w-32 h-32 -rotate-90 transform" viewBox="0 0 100 100">
                          <circle cx="50" cy="50" r="40" stroke="#1e293b" strokeWidth="8" fill="transparent" />
                          <circle cx="50" cy="50" r="40" stroke="#10b981" strokeWidth="8" fill="transparent" strokeDasharray={2 * Math.PI * 40} strokeDashoffset={2 * Math.PI * 40 * (1 - 0.72)} strokeLinecap="round" />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                          <span className="text-3xl font-extrabold text-white leading-none">72%</span>
                          <span className="text-[10px] font-bold text-zinc-400 mt-1">Your Score</span>
                        </div>
                      </div>

                      <div className="text-center sm:text-left">
                        <p className="text-sm font-bold text-emerald-400 flex items-center justify-center sm:justify-start gap-1">
                          Good Job! Keep Practicing 🚀
                        </p>
                        <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                          You scored 11 out of 15 correct in Trees topics. Review Dynamic Programming to further elevate your readiness score.
                        </p>
                      </div>
                    </div>

                    {/* Metrics Stats Grid */}
                    <div className="grid grid-cols-3 sm:grid-cols-7 gap-2 pt-4 text-center">
                      <div className="p-2 rounded-xl bg-[#09090B] border border-white/10">
                        <span className="block text-[10px] text-zinc-400 font-semibold">Total Questions</span>
                        <span className="text-sm font-bold text-white">15</span>
                      </div>
                      <div className="p-2 rounded-xl bg-[#09090B] border border-white/10">
                        <span className="block text-[10px] text-zinc-400 font-semibold">Attempted</span>
                        <span className="text-sm font-bold text-white">15</span>
                      </div>
                      <div className="p-2 rounded-xl bg-[#09090B] border border-white/10">
                        <span className="block text-[10px] text-zinc-400 font-semibold">Correct</span>
                        <span className="text-sm font-bold text-emerald-400">11</span>
                      </div>
                      <div className="p-2 rounded-xl bg-[#09090B] border border-white/10">
                        <span className="block text-[10px] text-zinc-400 font-semibold">Incorrect</span>
                        <span className="text-sm font-bold text-rose-400">4</span>
                      </div>
                      <div className="p-2 rounded-xl bg-[#09090B] border border-white/10">
                        <span className="block text-[10px] text-zinc-400 font-semibold">Skipped</span>
                        <span className="text-sm font-bold text-zinc-400">0</span>
                      </div>
                      <div className="p-2 rounded-xl bg-[#09090B] border border-white/10">
                        <span className="block text-[10px] text-zinc-400 font-semibold">Total Time</span>
                        <span className="text-sm font-bold text-white">27m 45s</span>
                      </div>
                      <div className="p-2 rounded-xl bg-[#09090B] border border-white/10">
                        <span className="block text-[10px] text-zinc-400 font-semibold">Accuracy</span>
                        <span className="text-sm font-bold text-emerald-400">73%</span>
                      </div>
                    </div>
                  </div>

                  {/* Performance by Topic Bars */}
                  <div className="p-5 rounded-2xl bg-[#111113]/90 border border-white/10">
                    <h3 className="text-sm font-bold text-white mb-4">Performance by Topic</h3>

                    <div className="space-y-3.5">
                      {topicPerformance.map((item) => (
                        <div key={item.topic}>
                          <div className="flex items-center justify-between text-xs font-semibold text-zinc-200 mb-1">
                            <span>{item.topic}</span>
                            <div className="flex items-center gap-2">
                              <span>{item.score}</span>
                              <span className="text-[10px] text-zinc-400 font-normal">({item.count})</span>
                            </div>
                          </div>
                          <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
                            <div className={`${item.color} h-full rounded-full`} style={{ width: item.score }}></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right 4 Columns: Weak Areas & Recommendations */}
                <div className="lg:col-span-4 space-y-5">
                  {/* Weak Areas Card */}
                  <div className="p-5 rounded-2xl bg-[#111113]/90 border border-white/10">
                    <h3 className="text-sm font-bold text-white mb-3">Weak Areas</h3>

                    <div className="space-y-3">
                      <div className="p-3 rounded-xl bg-[#09090B] border border-white/10">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-rose-400">Dynamic Programming</span>
                          <span className="text-xs font-bold text-rose-400">28%</span>
                        </div>
                        <p className="text-[10px] text-zinc-400 mt-1">Focus more on DP problems</p>
                      </div>

                      <div className="p-3 rounded-xl bg-[#09090B] border border-white/10">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-rose-400">Graphs</span>
                          <span className="text-xs font-bold text-rose-400">32%</span>
                        </div>
                        <p className="text-[10px] text-zinc-400 mt-1">Practice graph traversals</p>
                      </div>

                      <div className="p-3 rounded-xl bg-[#09090B] border border-white/10">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-amber-400">Trees - Advanced</span>
                          <span className="text-xs font-bold text-amber-400">43%</span>
                        </div>
                        <p className="text-[10px] text-zinc-400 mt-1">Try more tree based problems</p>
                      </div>
                    </div>
                  </div>

                  {/* Recommendations Card */}
                  <div className="p-5 rounded-2xl bg-[#111113]/90 border border-white/10">
                    <h3 className="text-sm font-bold text-white mb-3">Recommendations</h3>

                    <ul className="space-y-2 text-xs text-zinc-300">
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-400 font-bold">•</span>
                        <span>Solve 5 more DP problems this week</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-400 font-bold">•</span>
                        <span>Revise Graphs (BFS, DFS, Topo Sort)</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-400 font-bold">•</span>
                        <span>Take another Trees assessment</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          <NextStepBanner
            description="Feeling confident? Simulate a real technical interview with AI feedback."
            primaryLabel="Launch AI Mock Interview"
            primaryTo="/interview"
          />
        </main>
      </div>
    </div>
  );
};

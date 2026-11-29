import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { NextStepBanner, StagePill } from '../components/common/NextStepBanner';
import { 
  Search, 
  CheckCircle2, 
  Circle, 
  Bookmark, 
  Play, 
  LayoutList, 
  LayoutGrid, 
  Target, 
  Shuffle, 
  Award,
  ChevronLeft,
  ChevronRight,
  ArrowRight
} from 'lucide-react';

export const DsaPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('All Topics');
  const [selectedDifficulty, setSelectedDifficulty] = useState('All Difficulties');
  const [selectedStatus, setSelectedStatus] = useState('All Status');
  const [bookmarkedIds, setBookmarkedIds] = useState<number[]>([1, 2]);

  const toggleBookmark = (id: number) => {
    if (bookmarkedIds.includes(id)) {
      setBookmarkedIds(bookmarkedIds.filter(bId => bId !== id));
    } else {
      setBookmarkedIds([...bookmarkedIds, id]);
    }
  };

  // 8 Topic progress cards matching exact image data
  const topicProgress = [
    { title: 'Arrays', iconBg: 'bg-emerald-500/15 text-emerald-400', progress: '85%', tag: 'Strong', underlineColor: 'bg-emerald-500' },
    { title: 'Strings', iconBg: 'bg-amber-500/15 text-amber-400', progress: '78%', tag: 'Good', underlineColor: 'bg-emerald-500' },
    { title: 'Linked List', iconBg: 'bg-teal-500/15 text-teal-400', progress: '60%', tag: 'Average', underlineColor: 'bg-amber-500' },
    { title: 'Stacks', iconBg: 'bg-emerald-500/15 text-emerald-400', progress: '68%', tag: 'Good', underlineColor: 'bg-emerald-500' },
    { title: 'Queues', iconBg: 'bg-amber-500/15 text-amber-400', progress: '55%', tag: 'Average', underlineColor: 'bg-amber-500' },
    { title: 'Trees', iconBg: 'bg-teal-500/15 text-teal-400', progress: '49%', tag: 'Weak', underlineColor: 'bg-rose-500' },
    { title: 'Graphs', iconBg: 'bg-emerald-500/15 text-emerald-400', progress: '32%', tag: 'Weak', underlineColor: 'bg-rose-500' },
    { title: 'DP', iconBg: 'bg-emerald-500/15 text-emerald-400', progress: '28%', tag: 'Weak', underlineColor: 'bg-rose-500' },
  ];

  // Practice problems matching image table exactly
  const problems = [
    {
      id: 1,
      title: 'Two Sum',
      desc: 'Given an array of integers, return indices of the two numbers such that they add up to a target.',
      topic: 'Arrays',
      difficulty: 'Easy',
      acceptance: '54.6%',
      status: 'Solved',
      timeAgo: '2 days ago',
      actionText: 'Review',
      actionClass: 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25'
    },
    {
      id: 2,
      title: 'Longest Substring Without Repeating Characters',
      desc: 'Find the length of the longest substring without repeating characters.',
      topic: 'Strings',
      difficulty: 'Medium',
      acceptance: '46.8%',
      status: 'Attempted',
      timeAgo: '1 day ago',
      actionText: 'Continue',
      actionClass: 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25'
    },
    {
      id: 3,
      title: 'Binary Tree Level Order Traversal',
      desc: 'Return the level order traversal of a binary tree.',
      topic: 'Trees',
      difficulty: 'Medium',
      acceptance: '67.3%',
      status: 'Not Attempted',
      timeAgo: '',
      actionText: 'Solve',
      actionClass: 'bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 font-semibold hover:brightness-110'
    },
    {
      id: 4,
      title: 'Coin Change',
      desc: 'You are given coins of different denominations and a total amount.',
      topic: 'Dynamic Programming',
      difficulty: 'Hard',
      acceptance: '42.1%',
      status: 'Not Attempted',
      timeAgo: '',
      actionText: 'Solve',
      actionClass: 'bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 font-semibold hover:brightness-110'
    }
  ];

  return (
    <div className="min-h-screen bg-[#09090B] flex text-zinc-100 font-sans selection:bg-emerald-500 selection:text-white">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar />

        <main className="p-6 space-y-6 max-w-[1400px] w-full mx-auto">
          <StagePill step={4} label="Practice & Interview Readiness" />
          {/* Header Banner */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                DSA Practice
              </h1>
              <p className="text-xs text-zinc-400 mt-1">
                Practice coding problems by topic, track your progress and improve your skills.
              </p>
            </div>

            <Link
              to="/dsa/assessment"
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/30 transition-all"
            >
              <Award className="w-4 h-4" /> Start Assessment
            </Link>
          </div>

          {/* Topic Progress Cards Row */}
          <div>
            <h3 className="text-xs font-bold text-zinc-300 mb-3">Topic Progress</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {topicProgress.map((tp) => (
                <div key={tp.title} className="p-3.5 rounded-2xl bg-[#111113]/90 border border-white/10 flex flex-col justify-between relative overflow-hidden group hover:border-white/15 transition-all">
                  <div className="flex items-center gap-2">
                    <div className={`w-6 h-6 rounded-lg ${tp.iconBg} font-bold text-[10px] flex items-center justify-center`}>
                      {tp.title.substring(0, 2).toUpperCase()}
                    </div>
                    <span className="text-xs font-semibold text-zinc-300 truncate">{tp.title}</span>
                  </div>

                  <div className="mt-3">
                    <div className="text-lg font-extrabold text-white">{tp.progress}</div>
                    <div className="text-[10px] font-medium text-zinc-400">{tp.tag}</div>
                  </div>

                  {/* Bottom Color Indicator Bar */}
                  <div className={`absolute bottom-0 left-0 right-0 h-1 ${tp.underlineColor}`} />
                </div>
              ))}
            </div>
          </div>

          {/* Main Grid: Practice Problems Table (Left 8 Cols) | Progress & Quick Actions (Right 4 Cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left 8 Columns: Practice Problems */}
            <div className="lg:col-span-8 p-5 rounded-2xl bg-[#111113]/90 border border-white/10 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-white mb-4">Practice Problems</h3>

                {/* Filters & Search Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search problems..."
                      className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#09090B] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <select
                      value={selectedTopic}
                      onChange={(e) => setSelectedTopic(e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-[#09090B] border border-white/10 text-xs text-zinc-300 focus:outline-none"
                    >
                      <option>All Topics</option>
                      <option>Arrays</option>
                      <option>Strings</option>
                      <option>Trees</option>
                      <option>Dynamic Programming</option>
                    </select>

                    <select
                      value={selectedDifficulty}
                      onChange={(e) => setSelectedDifficulty(e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-[#09090B] border border-white/10 text-xs text-zinc-300 focus:outline-none"
                    >
                      <option>All Difficulties</option>
                      <option>Easy</option>
                      <option>Medium</option>
                      <option>Hard</option>
                    </select>

                    <select
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-[#09090B] border border-white/10 text-xs text-zinc-300 focus:outline-none"
                    >
                      <option>All Status</option>
                      <option>Solved</option>
                      <option>Attempted</option>
                      <option>Not Attempted</option>
                    </select>

                    <span className="text-zinc-600 text-xs">Sort by:</span>
                    <select className="px-2.5 py-1.5 rounded-xl bg-[#09090B] border border-white/10 text-xs text-zinc-300 focus:outline-none">
                      <option>Newest</option>
                      <option>Difficulty</option>
                      <option>Acceptance</option>
                    </select>

                    <div className="flex items-center gap-1 pl-2 border-l border-white/10 text-zinc-400">
                      <button className="p-1 rounded bg-zinc-800 text-white"><LayoutList className="w-3.5 h-3.5" /></button>
                      <button className="p-1 rounded hover:bg-zinc-800"><LayoutGrid className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                </div>

                {/* Table Header */}
                <div className="grid grid-cols-12 text-[11px] font-semibold text-zinc-400 pb-2 border-b border-white/10 px-2">
                  <span className="col-span-5">Problem</span>
                  <span className="col-span-2">Topic</span>
                  <span className="col-span-1 text-center">Difficulty</span>
                  <span className="col-span-1 text-center">Acceptance</span>
                  <span className="col-span-1 text-center">Status</span>
                  <span className="col-span-2 text-right">Action</span>
                </div>

                {/* Table Rows */}
                <div className="divide-y divide-white/10/40">
                  {problems.map((prob) => (
                    <div key={prob.id} className="grid grid-cols-12 items-center py-3.5 text-xs px-2 hover:bg-zinc-950/60 transition-colors">
                      {/* Title & Desc */}
                      <div className="col-span-5 pr-2">
                        <div className="font-bold text-zinc-100 flex items-center gap-2">
                          <span className={`w-5 h-5 rounded-md text-[10px] font-bold flex items-center justify-center ${
                            prob.difficulty === 'Easy' ? 'bg-emerald-500/20 text-emerald-400' :
                            prob.difficulty === 'Medium' ? 'bg-amber-500/20 text-amber-400' : 'bg-rose-500/20 text-rose-400'
                          }`}>
                            {prob.id}
                          </span>
                          <span>{prob.title}</span>
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-1">{prob.desc}</p>
                      </div>

                      {/* Topic */}
                      <div className="col-span-2 text-zinc-300 font-medium">
                        {prob.topic}
                      </div>

                      {/* Difficulty Badge */}
                      <div className="col-span-1 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          prob.difficulty === 'Easy' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                          prob.difficulty === 'Medium' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                          'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}>
                          {prob.difficulty}
                        </span>
                      </div>

                      {/* Acceptance */}
                      <div className="col-span-1 text-center text-zinc-300 font-medium">
                        {prob.acceptance}
                      </div>

                      {/* Status */}
                      <div className="col-span-1 text-center">
                        {prob.status === 'Solved' ? (
                          <div className="inline-flex items-center gap-1 text-[10px] text-emerald-400">
                            <span className="text-[9px] text-zinc-400">{prob.timeAgo}</span>
                            <CheckCircle2 className="w-3.5 h-3.5 fill-emerald-500/20" />
                          </div>
                        ) : prob.status === 'Attempted' ? (
                          <div className="inline-flex items-center gap-1 text-[10px] text-amber-400">
                            <span className="text-[9px] text-zinc-400">{prob.timeAgo}</span>
                            <Circle className="w-3.5 h-3.5 fill-amber-500/20" />
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1 text-[10px] text-zinc-500">
                            <span>Not Attempted</span>
                            <Circle className="w-3.5 h-3.5 text-zinc-600" />
                          </div>
                        )}
                      </div>

                      {/* Action Button & Bookmark */}
                      <div className="col-span-2 flex items-center justify-end gap-2">
                        <Link
                          to="/dsa/assessment"
                          className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all ${prob.actionClass}`}
                        >
                          {prob.actionText}
                        </Link>
                        <button
                          onClick={() => toggleBookmark(prob.id)}
                          className="text-zinc-500 hover:text-amber-400 p-1"
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${bookmarkedIds.includes(prob.id) ? 'fill-amber-400 text-amber-400' : ''}`} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pagination Bar */}
              <div className="flex items-center justify-between pt-4 border-t border-white/10 text-xs text-zinc-400">
                <span>Showing 1 to 4 of 120 problems</span>
                <div className="flex items-center gap-1">
                  <button className="px-2.5 py-1 rounded-lg bg-emerald-500 text-white font-bold">1</button>
                  <button className="px-2.5 py-1 rounded-lg bg-[#09090B] border border-white/10 text-zinc-400 hover:text-white">2</button>
                  <button className="px-2.5 py-1 rounded-lg bg-[#09090B] border border-white/10 text-zinc-400 hover:text-white">3</button>
                  <span className="px-1 text-zinc-600">...</span>
                  <button className="px-2.5 py-1 rounded-lg bg-[#09090B] border border-white/10 text-zinc-400 hover:text-white">30</button>
                  <button className="p-1 rounded-lg bg-[#09090B] border border-white/10 text-zinc-400 hover:text-white ml-1"><ChevronLeft className="w-3.5 h-3.5" /></button>
                  <button className="p-1 rounded-lg bg-[#09090B] border border-white/10 text-zinc-400 hover:text-white"><ChevronRight className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </div>

            {/* Right 4 Columns: Overall DSA Progress & Weak Topics */}
            <div className="lg:col-span-4 space-y-5">
              {/* Card 1: Overall DSA Progress */}
              <div className="p-5 rounded-2xl bg-[#111113]/90 border border-white/10">
                <h3 className="text-sm font-bold text-white mb-3">Overall DSA Progress</h3>

                <div className="flex items-center gap-4 py-2">
                  {/* Gauge Circle */}
                  <div className="relative w-24 h-24 flex-shrink-0 flex items-center justify-center">
                    <svg className="w-24 h-24 -rotate-90 transform" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="38" stroke="#1e293b" strokeWidth="7" fill="transparent" />
                      <circle cx="50" cy="50" r="38" stroke="#10b981" strokeWidth="7" fill="transparent" strokeDasharray={2 * Math.PI * 38} strokeDashoffset={2 * Math.PI * 38 * (1 - 0.54)} strokeLinecap="round" />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-xl font-extrabold text-white leading-none">54%</span>
                      <span className="text-[9px] font-semibold text-emerald-400 mt-0.5">Overall Score</span>
                    </div>
                  </div>

                  {/* Legend List */}
                  <div className="flex-1 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-zinc-300">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Solved
                      </span>
                      <span className="font-bold text-zinc-200">56 <span className="text-[10px] text-zinc-400">(32%)</span></span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-zinc-300">
                        <span className="w-2 h-2 rounded-full bg-amber-500"></span> Attempted
                      </span>
                      <span className="font-bold text-zinc-200">58 <span className="text-[10px] text-zinc-400">(33%)</span></span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-zinc-300">
                        <span className="w-2 h-2 rounded-full bg-rose-500"></span> Not Attempted
                      </span>
                      <span className="font-bold text-zinc-200">66 <span className="text-[10px] text-zinc-400">(35%)</span></span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2: Weak Topics (Focus Here) */}
              <div className="p-5 rounded-2xl bg-[#111113]/90 border border-white/10">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-white">Weak Topics <span className="text-[10px] text-rose-400 font-normal">(Focus Here)</span></h3>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-zinc-300 font-medium">
                      <span className="w-2 h-2 rounded-full bg-rose-500"></span> Dynamic Programming
                    </span>
                    <span className="font-bold text-rose-400">28%</span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-zinc-300 font-medium">
                      <span className="w-2 h-2 rounded-full bg-rose-500"></span> Graphs
                    </span>
                    <span className="font-bold text-rose-400">32%</span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-zinc-300 font-medium">
                      <span className="w-2 h-2 rounded-full bg-amber-500"></span> Trees
                    </span>
                    <span className="font-bold text-amber-400">49%</span>
                  </div>
                </div>
              </div>

              {/* Card 3: Quick Actions */}
              <div className="p-5 rounded-2xl bg-[#111113]/90 border border-white/10">
                <h3 className="text-sm font-bold text-white mb-3">Quick Actions</h3>

                <div className="space-y-2.5">
                  <Link
                    to="/dsa/assessment"
                    className="p-3 rounded-xl bg-zinc-950/90 border border-white/10 flex items-center gap-3 group hover:border-emerald-500/40 transition-all"
                  >
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center font-bold">
                      <Target className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-zinc-200 group-hover:text-emerald-300">Take Full Assessment</h4>
                      <p className="text-[10px] text-zinc-400">Evaluate your overall DSA skills</p>
                    </div>
                  </Link>

                  <Link
                    to="/dsa/assessment"
                    className="p-3 rounded-xl bg-zinc-950/90 border border-white/10 flex items-center gap-3 group hover:border-emerald-500/40 transition-all"
                  >
                    <div className="w-8 h-8 rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-400 flex items-center justify-center font-bold">
                      <Shuffle className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-zinc-200 group-hover:text-emerald-300">Random Practice</h4>
                      <p className="text-[10px] text-zinc-400">Solve random problems</p>
                    </div>
                  </Link>

                  <Link
                    to="/dsa/assessment"
                    className="p-3 rounded-xl bg-[#09090B] border border-white/10 flex items-center gap-3 group hover:border-emerald-500 transition-all"
                  >
                    <div className="w-8 h-8 rounded-lg bg-amber-600/20 text-amber-400 flex items-center justify-center font-bold">
                      <Bookmark className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-zinc-200 group-hover:text-emerald-300">Bookmark</h4>
                      <p className="text-[10px] text-zinc-400">View your bookmarked problems</p>
                    </div>
                  </Link>
                </div>
              </div>
            </div>
          </div>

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

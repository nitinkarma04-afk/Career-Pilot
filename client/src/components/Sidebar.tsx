import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  User, 
  FileText, 
  Target, 
  Map, 
  GraduationCap,
  Code2, 
  Award,
  MessageSquare, 
  Bot, 
  BarChart3,
  Settings,
  Hexagon,
  Flame,
  FolderOpen,
  BookOpen
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Sidebar: React.FC = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Profile', path: '/profile', icon: User },
    { label: 'Resume Analyzer', path: '/resume', icon: FileText },
    { label: 'Skill Gap', path: '/skills', icon: Target },
    { label: 'Roadmap', path: '/roadmap', icon: Map },
    { label: 'Courses', path: '/courses', icon: GraduationCap },
    { label: 'DSA Practice', path: '/dsa', icon: Code2 },
    { label: 'Assessments', path: '/dsa/assessment', icon: Award },
    { label: 'Mock Interview', path: '/interview', icon: MessageSquare },
    { label: 'AI Mentor', path: '/mentor', icon: Bot },
    { label: 'Knowledge Base', path: '/documents', icon: FolderOpen },
    { label: 'Doc Assistant', path: '/documents/assistant', icon: BookOpen },
    { label: 'Progress', path: '/progress', icon: BarChart3 },
    { label: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <aside className="w-60 bg-[#0b0f19] border-r border-slate-800/80 flex flex-col justify-between h-screen sticky top-0 z-30 select-none">
      <div>
        {/* Brand Header */}
        <div className="p-5 flex items-center gap-3 border-b border-slate-800/50">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-brand-500/20 flex-shrink-0">
            <Hexagon className="w-5 h-5 text-white fill-white/20" />
          </div>
          <div>
            <h1 className="font-bold text-base text-white tracking-tight leading-tight">
              CareerPilot AI
            </h1>
            <p className="text-[10px] text-slate-400 leading-tight">From Confusion to Career Readiness</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="px-3 mt-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.label}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/30'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                  }`
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom Learning Streak Card */}
      <div className="p-4">
        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              Learning Streak <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
            </span>
          </div>

          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold text-white">12</span>
            <span className="text-xs font-semibold text-slate-400">days</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">Keep it up!</p>

          {/* Sparkline Line Chart SVG */}
          <div className="mt-3 h-8 w-full">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 100 30">
              <path
                d="M 0,25 Q 15,10 30,20 T 60,12 T 80,18 T 100,5"
                fill="none"
                stroke="#8b5cf6"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {/* Sparkline Points */}
              <circle cx="0" cy="25" r="2.5" fill="#8b5cf6" />
              <circle cx="20" cy="15" r="2.5" fill="#8b5cf6" />
              <circle cx="40" cy="22" r="2.5" fill="#8b5cf6" />
              <circle cx="60" cy="12" r="2.5" fill="#8b5cf6" />
              <circle cx="80" cy="18" r="2.5" fill="#8b5cf6" />
              <circle cx="100" cy="5" r="3.5" fill="#c084fc" stroke="#6d28d9" strokeWidth="1.5" />
            </svg>
          </div>
        </div>
      </div>
    </aside>
  );
};

import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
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
  FolderOpen,
  BookOpen,
  LogOut,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './common/BrandLogo';

interface NavSection {
  title: string;
  items: {
    label: string;
    path: string;
    icon: LucideIcon;
  }[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'OVERVIEW',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { label: 'Profile', path: '/profile', icon: User },
      { label: 'Progress', path: '/progress', icon: BarChart3 },
    ],
  },
  {
    title: 'CAREER ENGINE',
    items: [
      { label: 'Resume Analyzer', path: '/resume', icon: FileText },
      { label: 'Skill Gap', path: '/skills', icon: Target },
      { label: 'Roadmap', path: '/roadmap', icon: Map },
      { label: 'Courses', path: '/courses', icon: GraduationCap },
    ],
  },
  {
    title: 'PRACTICE & AI',
    items: [
      { label: 'DSA Practice', path: '/dsa', icon: Code2 },
      { label: 'Assessments', path: '/dsa/assessment', icon: Award },
      { label: 'Mock Interview', path: '/interview', icon: MessageSquare },
      { label: 'AI Mentor', path: '/mentor', icon: Bot },
      { label: 'Knowledge Base', path: '/documents', icon: FolderOpen },
      { label: 'Doc Assistant', path: '/documents/assistant', icon: BookOpen },
    ],
  },
  {
    title: 'ACCOUNT',
    items: [{ label: 'Settings', path: '/settings', icon: Settings }],
  },
];

let savedSidebarScrollTop = 0;

export const Sidebar: React.FC = () => {
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem('cp_sidebar_open') !== 'false';
    } catch {
      return true;
    }
  });
  const navRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (navRef.current && savedSidebarScrollTop > 0) {
      navRef.current.scrollTop = savedSidebarScrollTop;
    }
  }, []);

  useEffect(() => {
    const handleToggle = () => {
      if (window.innerWidth >= 1024) {
        setDesktopOpen((prev) => {
          const next = !prev;
          try {
            localStorage.setItem('cp_sidebar_open', String(next));
          } catch {
            // ignore
          }
          window.dispatchEvent(new CustomEvent('cp-sidebar-state', { detail: { open: next } }));
          return next;
        });
      } else {
        setMobileOpen((prev) => !prev);
      }
    };
    window.addEventListener('cp-toggle-sidebar', handleToggle);
    return () => window.removeEventListener('cp-toggle-sidebar', handleToggle);
  }, []);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const displayName = user?.name || 'Nitin Sharma';
  const displayRole = profile?.targetRole || 'Software Development Engineer';
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full bg-[#09090B]/95 backdrop-blur-xl border-r border-white/[0.08] relative overflow-hidden">
      {/* Subtle Emerald Ambient Glow behind Logo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -left-10 w-52 h-44 rounded-full bg-emerald-500/[0.12] blur-[70px]"
      />

      {/* Top: Brand + Categorized Nav */}
      <div className="flex-1 min-h-0 flex flex-col relative z-10">
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.08] flex-shrink-0">
          <BrandLogo to="/dashboard" />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav
          ref={navRef}
          onScroll={(e) => {
            savedSidebarScrollTop = e.currentTarget.scrollTop;
          }}
          className="flex-1 overflow-y-auto overscroll-contain px-3 py-3 space-y-3"
        >
          {NAV_SECTIONS.map((section, sectionIdx) => (
            <div
              key={section.title}
              className={
                sectionIdx > 0 ? 'border-t border-white/[0.06] pt-1' : ''
              }
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-300/90 px-2.5 pt-3 pb-1.5 flex items-center gap-2">
                <span className="w-1 h-3 rounded-full bg-emerald-500/70 flex-shrink-0" />
                <span>{section.title}</span>
              </p>

              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={
                        item.path === '/dsa' ||
                        item.path === '/documents' ||
                        item.path === '/resume'
                      }
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `group flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                          isActive
                            ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 shadow-[0_0_20px_-8px_rgba(16,185,129,0.45)]'
                            : 'border border-transparent text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all duration-200 ${
                                isActive
                                  ? 'bg-gradient-to-b from-emerald-400/25 to-emerald-600/15 border border-emerald-400/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_4px_14px_rgba(16,185,129,0.3)] text-emerald-300 scale-105'
                                  : 'bg-gradient-to-b from-zinc-800/90 to-zinc-950 border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_3px_8px_rgba(0,0,0,0.6)] text-zinc-300 group-hover:from-emerald-400/20 group-hover:to-emerald-600/10 group-hover:border-emerald-400/40 group-hover:text-emerald-300 group-hover:scale-105'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" strokeWidth={2.2} />
                            </span>
                            <span className="truncate">{item.label}</span>
                          </span>
                          {isActive && (
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)] flex-shrink-0" />
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Pinned Bottom User & Logout Bar */}
      <div className="p-3 border-t border-white/[0.08] bg-zinc-950/70 relative z-10 flex-shrink-0">
        <div className="p-2.5 rounded-xl bg-[#111113]/90 border border-white/[0.08] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-bold text-xs flex items-center justify-center flex-shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-zinc-100 truncate">
                {displayName}
              </p>
              <p className="text-[10px] text-zinc-400 truncate">{displayRole}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            aria-label="Sign Out"
            className="p-2 rounded-lg text-zinc-400 hover:bg-red-500/10 hover:text-red-400 transition-colors cursor-pointer flex-shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar (Collapsible via Navbar Hamburger) */}
      <aside
        className={`sidebar-obsidian hidden lg:flex h-screen sticky top-0 z-30 select-none flex-col flex-shrink-0 transition-all duration-300 ease-in-out overflow-hidden ${
          desktopOpen
            ? 'w-64 opacity-100'
            : 'w-0 opacity-0 pointer-events-none border-none'
        }`}
      >
        <div className="w-64 h-full flex flex-col">{sidebarContent}</div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="sidebar-obsidian relative w-72 max-w-[84vw] h-full z-10 flex flex-col">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};

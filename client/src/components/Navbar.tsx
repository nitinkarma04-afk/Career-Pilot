import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Bell,
  Sparkles,
  ChevronDown,
  User,
  Settings,
  LogOut,
  PanelLeftClose,
} from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  title?: string;
  subtitle?: string;
}

const QUICK_JUMP_PILLS = [
  {
    label: 'Dashboard',
    path: '/dashboard',
    matches: ['/dashboard', '/progress'],
  },
  {
    label: 'Resume & Skills',
    path: '/resume',
    matches: ['/resume', '/skills'],
  },
  {
    label: 'Roadmap & Courses',
    path: '/roadmap',
    matches: ['/roadmap', '/courses'],
  },
  {
    label: 'DSA & Interview',
    path: '/dsa',
    matches: ['/dsa', '/interview'],
  },
  {
    label: 'AI Tools',
    path: '/mentor',
    matches: ['/mentor', '/documents'],
  },
];

export const Navbar: React.FC<NavbarProps> = ({ title, subtitle }) => {
  const { user, profile, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem('cp_sidebar_open') !== 'false';
    } catch {
      return true;
    }
  });
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onSidebarState = (e: Event) => {
      const detail = (e as CustomEvent<{ open: boolean }>).detail;
      if (detail && typeof detail.open === 'boolean') {
        setIsSidebarOpen(detail.open);
      }
    };
    window.addEventListener('cp-sidebar-state', onSidebarState);
    return () => window.removeEventListener('cp-sidebar-state', onSidebarState);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleToggleSidebar = () => {
    window.dispatchEvent(new CustomEvent('cp-toggle-sidebar'));
  };

  const handleSignOut = () => {
    setMenuOpen(false);
    logout();
    navigate('/login');
  };

  const displayName = user?.name || 'Nitin Sharma';
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 shrink-0 w-full max-w-full h-16 bg-[#09090B]/85 backdrop-blur-xl border-b border-white/[0.08] px-4 lg:px-6 flex items-center justify-between gap-3 shadow-[0_8px_30px_rgba(0,0,0,0.55)] after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-gradient-to-r after:from-transparent after:via-emerald-500/25 after:to-transparent">
      {/* Left: Mobile Drawer Toggle + Quick-Jump Category Pills */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={handleToggleSidebar}
          className="text-zinc-400 hover:text-emerald-300 p-2 rounded-lg border border-white/10 bg-white/[0.03] hover:border-emerald-500/40 transition-colors shrink-0"
          title={isSidebarOpen ? 'Collapse Sidebar (Full Width)' : 'Expand Sidebar'}
          aria-label={isSidebarOpen ? 'Collapse Sidebar' : 'Expand Sidebar'}
        >
          {isSidebarOpen ? (
            <PanelLeftClose className="w-4 h-4 hidden lg:block" />
          ) : (
            <Menu className="w-4 h-4 hidden lg:block" />
          )}
          <Menu className="w-4 h-4 lg:hidden" />
        </button>

        {/* Desktop Quick-Jump Pills */}
        <div className="hidden xl:flex items-center gap-1 bg-white/[0.03] border border-white/[0.08] rounded-full p-1 min-w-0">
          {QUICK_JUMP_PILLS.map((pill) => {
            const isActive = pill.matches.some((m) =>
              location.pathname.startsWith(m)
            );
            return (
              <NavLink
                key={pill.path}
                to={pill.path}
                className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-300'
                    : 'border border-transparent text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                }`}
              >
                {pill.label}
              </NavLink>
            );
          })}
        </div>

        {/* Optional Page Title (shown below xl when provided) */}
        {title && (
          <div className="xl:hidden min-w-0">
            <h2 className="text-xs font-semibold text-zinc-100 truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[10px] text-zinc-400 truncate hidden sm:block">
                {subtitle}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Right: Notification + Ask AI Mentor CTA + User Profile Dropdown */}
      <div className="flex items-center gap-2 shrink-0">
        <Link
          to="/progress"
          className="p-2 rounded-xl bg-white/[0.03] border border-white/10 text-zinc-300 hover:text-emerald-400 hover:border-emerald-500/40 transition-colors"
          title="Placement Progress"
          aria-label="Notifications & Progress"
        >
          <Bell className="w-4 h-4" />
        </Link>

        {/* Glowing Emerald Ask AI Mentor CTA */}
        <Link
          to="/mentor"
          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 font-semibold text-xs inline-flex items-center gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_4px_18px_-4px_rgba(16,185,129,0.55)] hover:brightness-110 transition-all"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Ask AI Mentor</span>
          <span className="sm:hidden">Mentor</span>
        </Link>

        {/* User Profile Pill Dropdown */}
        <div ref={dropdownRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl bg-white/[0.03] border border-white/10 hover:border-emerald-500/40 transition-all cursor-pointer"
          >
            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-[11px] font-bold text-emerald-300">
              {initials}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-zinc-100 leading-tight max-w-[110px] truncate">
                {displayName}
              </p>
              <p className="text-[10px] text-zinc-400 leading-tight max-w-[110px] truncate">
                {profile?.targetRole || 'SDE Aspirant'}
              </p>
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-200 ${
                menuOpen ? 'rotate-180 text-emerald-400' : ''
              }`}
            />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-full mt-2 w-48 p-1.5 rounded-xl bg-[#111113]/95 backdrop-blur-xl border border-white/10 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.9)] z-50">
              <Link
                to="/profile"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-zinc-300 hover:text-zinc-50 hover:bg-white/[0.05] transition-colors"
              >
                <User className="w-3.5 h-3.5 text-emerald-400" />
                View Profile
              </Link>
              <Link
                to="/settings"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-zinc-300 hover:text-zinc-50 hover:bg-white/[0.05] transition-colors"
              >
                <Settings className="w-3.5 h-3.5 text-emerald-400" />
                Settings
              </Link>
              <div className="my-1 h-px bg-white/10" />
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-zinc-300 hover:bg-red-500/10 hover:text-red-400 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

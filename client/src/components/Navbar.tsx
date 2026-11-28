import React from 'react';
import { Menu, Bell, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  title?: string;
  subtitle?: string;
}

export const Navbar: React.FC<NavbarProps> = ({ title, subtitle }) => {
  const { user, profile } = useAuth();

  return (
    <header className="h-16 bg-[#0b0f19] border-b border-slate-800/80 px-6 flex items-center justify-between sticky top-0 z-20">
      {/* Left Menu Toggle & Optional Page Title */}
      <div className="flex items-center gap-3">
        <button className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors">
          <Menu className="w-5 h-5" />
        </button>

        {title && (
          <div className="hidden md:block border-l border-slate-800/80 pl-3">
            <h2 className="text-xs font-bold text-slate-200">{title}</h2>
            {subtitle && <p className="text-[10px] text-slate-400">{subtitle}</p>}
          </div>
        )}
      </div>

      {/* Right Top Actions & User Avatar */}
      <div className="flex items-center gap-4">
        {/* Notification Bell */}
        <button 
          className="p-2 rounded-full bg-slate-900 border border-slate-800 text-slate-300 hover:text-white transition-colors"
          title="Notifications"
          aria-label="Notifications"
        >
          <Bell className="w-4 h-4" />
        </button>

        {/* User Info Avatar */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-slate-700 overflow-hidden border border-slate-600 flex items-center justify-center text-xs font-bold text-white shadow">
            {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-xs font-bold text-white leading-tight">{user?.name || 'User'}</p>
            <p className="text-[10px] text-slate-400 leading-tight">{profile?.targetRole || 'Aspirant'}</p>
          </div>
        </div>

        {/* Ask AI Mentor CTA Button */}
        <Link
          to="/mentor"
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 text-white font-semibold text-xs flex items-center gap-1.5 shadow-lg shadow-brand-600/30 hover:opacity-90 transition-opacity"
        >
          <Sparkles className="w-3.5 h-3.5" /> Ask AI Mentor
        </Link>
      </div>
    </header>
  );
};

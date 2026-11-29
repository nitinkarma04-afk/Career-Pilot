import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, LogOut, ShieldCheck, Sliders, User } from 'lucide-react';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

interface WorkspacePrefs {
  emailReminders: boolean;
  compactSidebar: boolean;
  reducedMotion: boolean;
}

const PREFS_STORAGE_KEY = 'cp_workspace_prefs';

export const SettingsPage: React.FC = () => {
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();

  const [prefs, setPrefs] = useState<WorkspacePrefs>(() => {
    try {
      const saved = localStorage.getItem(PREFS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore malformed localStorage
    }
    return {
      emailReminders: true,
      compactSidebar: false,
      reducedMotion: false,
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs]);

  const togglePref = (key: keyof WorkspacePrefs) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSignOut = () => {
    logout();
    navigate('/login');
  };

  return (
    <div
      className="landing-page min-h-screen bg-[#09090B] flex text-zinc-100 relative"
      style={{
        backgroundImage:
          'radial-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-[680px] h-72 bg-emerald-500/[0.10] blur-[140px] rounded-full z-0"
      />

      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <Navbar
          title="Settings"
          subtitle="Manage account, workspace preferences, and session security"
        />

        <main className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto w-full space-y-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-50">
              Account &amp; Workspace Settings
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              Review your profile summary, customize preferences, or manage your session.
            </p>
          </div>

          {/* Account Summary Card */}
          <div className="emerald-rim-card p-6 rounded-2xl bg-[#111113]/90 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-hidden">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 flex items-center justify-center flex-shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-zinc-50">
                  {user?.name || 'Nitin Sharma'}
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {user?.email || 'student@example.com'}
                </p>
                <span className="mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-medium text-emerald-300">
                  Target Role: {profile?.targetRole || 'Software Development Engineer'}
                </span>
              </div>
            </div>

            <Link
              to="/profile"
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 font-semibold text-xs inline-flex items-center justify-center gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] hover:brightness-110 transition-all flex-shrink-0"
            >
              Edit Full Profile <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Workspace Preferences */}
          <div className="emerald-rim-card p-6 rounded-2xl bg-[#111113]/90 border border-white/10 space-y-5 overflow-hidden">
            <div className="flex items-center gap-2 border-b border-white/10 pb-3">
              <Sliders className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-zinc-50">
                Workspace Preferences
              </h2>
            </div>

            <div className="space-y-4">
              {[
                {
                  key: 'emailReminders' as const,
                  title: 'Email Roadmap Reminders',
                  desc: 'Receive weekly nudges for pending roadmap tasks and mock interviews.',
                },
                {
                  key: 'compactSidebar' as const,
                  title: 'Compact Sidebar Mode',
                  desc: 'Prefer denser spacing across navigation groups.',
                },
                {
                  key: 'reducedMotion' as const,
                  title: 'Reduced Motion',
                  desc: 'Minimize ambient animations across the CareerPilot workspace.',
                },
              ].map((item) => {
                const enabled = prefs[item.key];
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-zinc-950/70 border border-white/[0.08]"
                  >
                    <div>
                      <p className="text-xs font-semibold text-zinc-100">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        {item.desc}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() => togglePref(item.key)}
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer flex-shrink-0 ${
                        enabled ? 'bg-emerald-500' : 'bg-zinc-700'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-zinc-950 transition-transform ${
                          enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Session & Security Card */}
          <div className="emerald-rim-card p-6 rounded-2xl bg-[#111113]/90 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-hidden">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 flex items-center justify-center flex-shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-zinc-50">
                  Session &amp; Security
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Sign out of your active CareerPilot AI session on this device.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 hover:bg-red-500/20 text-red-400 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer flex-shrink-0"
            >
              <LogOut className="w-4 h-4" />
              Sign Out of CareerPilot AI
            </button>
          </div>
        </main>
      </div>
    </div>
  );
};

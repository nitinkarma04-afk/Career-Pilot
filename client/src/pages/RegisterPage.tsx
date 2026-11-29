import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  User,
  Mail,
  Lock,
  AlertCircle,
  Eye,
  EyeOff,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthStage } from '../components/auth/AuthStage';

export const RegisterPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<{ [key: string]: string }>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const validate = () => {
    const errors: { [key: string]: string } = {};
    if (!name.trim() || name.trim().length < 2) {
      errors.name = 'Full name must be at least 2 characters.';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim() || !emailRegex.test(email)) {
      errors.email = 'Please provide a valid email address.';
    }
    if (!password || password.length < 6) {
      errors.password = 'Password must be at least 6 characters long.';
    }
    if (password !== passwordConfirm) {
      errors.passwordConfirm = 'Passwords do not match.';
    }
    if (!termsAccepted) {
      errors.terms =
        'You must accept the Terms of Service & Privacy Policy to continue.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validate()) {
      return;
    }

    setLoading(true);

    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        passwordConfirm,
        termsAccepted,
      });
      // Navigate to onboarding wizard directly upon successful account creation
      navigate('/onboarding');
    } catch (err: any) {
      const serverMsg =
        err.response?.data?.message || err.response?.data?.error;
      setError(
        serverMsg ||
          'Registration failed. Please check your information and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthStage activeTab="register">
      <div className="space-y-4">
        {/* Compact Header */}
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-semibold text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Step 1 of 3 • Account Setup
          </span>
          <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-50">
            Create your account
          </h1>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          {/* Full Name */}
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">
              Full Name <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name)
                    setFieldErrors({ ...fieldErrors, name: '' });
                }}
                placeholder="e.g. Nitin Sharma"
                className={`w-full pl-10 pr-4 py-2.5 rounded-xl bg-zinc-950/80 border ${
                  fieldErrors.name ? 'border-rose-500/80' : 'border-white/10'
                } text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all`}
              />
            </div>
            {fieldErrors.name && (
              <p className="text-[11px] text-rose-400 mt-1">
                {fieldErrors.name}
              </p>
            )}
          </div>

          {/* Email Address */}
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">
              Email Address <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email)
                    setFieldErrors({ ...fieldErrors, email: '' });
                }}
                placeholder="name@university.edu or you@example.com"
                className={`w-full pl-10 pr-4 py-2.5 rounded-xl bg-zinc-950/80 border ${
                  fieldErrors.email ? 'border-rose-500/80' : 'border-white/10'
                } text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all`}
              />
            </div>
            {fieldErrors.email && (
              <p className="text-[11px] text-rose-400 mt-1">
                {fieldErrors.email}
              </p>
            )}
          </div>

          {/* Password & Confirm Password (2-col on sm+) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">
                Password <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password)
                      setFieldErrors({ ...fieldErrors, password: '' });
                  }}
                  placeholder="Min 6 chars"
                  className={`w-full pl-9 pr-9 py-2.5 rounded-xl bg-zinc-950/80 border ${
                    fieldErrors.password
                      ? 'border-rose-500/80'
                      : 'border-white/10'
                  } text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-2.5 text-zinc-500 hover:text-zinc-200 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-[11px] text-rose-400 mt-1">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">
                Confirm <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={passwordConfirm}
                  onChange={(e) => {
                    setPasswordConfirm(e.target.value);
                    if (fieldErrors.passwordConfirm)
                      setFieldErrors({ ...fieldErrors, passwordConfirm: '' });
                  }}
                  placeholder="Re-enter"
                  className={`w-full pl-9 pr-9 py-2.5 rounded-xl bg-zinc-950/80 border ${
                    fieldErrors.passwordConfirm
                      ? 'border-rose-500/80'
                      : 'border-white/10'
                  } text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-2.5 top-2.5 text-zinc-500 hover:text-zinc-200 transition-colors"
                  aria-label={
                    showConfirmPassword ? 'Hide password' : 'Show password'
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {fieldErrors.passwordConfirm && (
                <p className="text-[11px] text-rose-400 mt-1">
                  {fieldErrors.passwordConfirm}
                </p>
              )}
              {password &&
                passwordConfirm &&
                password === passwordConfirm && (
                  <p className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Match
                  </p>
                )}
            </div>
          </div>

          {/* Terms Checkbox */}
          <div className="pt-1">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => {
                  setTermsAccepted(e.target.checked);
                  if (fieldErrors.terms)
                    setFieldErrors({ ...fieldErrors, terms: '' });
                }}
                className="mt-0.5 rounded border-white/20 bg-zinc-950 accent-emerald-500 focus:ring-emerald-500/40"
              />
              <span className="text-xs text-zinc-300 leading-relaxed">
                I agree to the{' '}
                <span className="text-emerald-400 hover:underline">
                  Terms of Service
                </span>{' '}
                and{' '}
                <span className="text-emerald-400 hover:underline">
                  Privacy Policy
                </span>
                .
              </span>
            </label>
            {fieldErrors.terms && (
              <p className="text-[11px] text-rose-400 mt-1">
                {fieldErrors.terms}
              </p>
            )}
          </div>

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 mt-2 cursor-pointer disabled:opacity-60 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_24px_-6px_rgba(16,185,129,0.6)] hover:brightness-110 transition-all"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                Create Account &amp; Continue <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </AuthStage>
  );
};

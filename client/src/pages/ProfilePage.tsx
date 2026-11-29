import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  GraduationCap,
  Target,
  Code2,
  Globe,
  Github,
  Linkedin,
  Award,
  ArrowRight,
  Sparkles,
  FileText,
  Briefcase,
} from 'lucide-react';
import { Skill } from '../types';

const GLASS_CARD =
  "relative rounded-2xl bg-[#111113]/90 backdrop-blur-xl border border-white/[0.09] p-5 sm:p-6 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.85)] overflow-hidden transition-all duration-200 hover:border-emerald-500/25 before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-emerald-400/45 before:to-transparent";

const INPUT_CLASS =
  'w-full rounded-xl bg-zinc-950/85 border border-white/10 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all';

const SQUIRCLE_ICON =
  'w-9 h-9 rounded-xl bg-gradient-to-b from-emerald-400/20 to-zinc-950 border border-emerald-400/30 text-emerald-300 flex items-center justify-center flex-shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]';

export const ProfilePage: React.FC = () => {
  const { user, profile, refreshProfile } = useAuth();

  // Basic Profile Info
  const [targetRole, setTargetRole] = useState<string>('');
  const [primaryGoal, setPrimaryGoal] = useState<string>('');
  const [experienceLevel, setExperienceLevel] = useState<string>('');
  const [bio, setBio] = useState<string>('');

  // Education Details
  const [educationStatus, setEducationStatus] = useState<string>('');
  const [qualification, setQualification] = useState<string>('');
  const [degree, setDegree] = useState<string>('');
  const [institution, setInstitution] = useState<string>('');
  const [currentYear, setCurrentYear] = useState<string>('');
  const [graduationYear, setGraduationYear] = useState<string>('');
  const [grade, setGrade] = useState<string>('');

  // Skills
  const [skills, setSkills] = useState<Skill[]>([]);
  const [newSkillName, setNewSkillName] = useState<string>('');
  const [newSkillLevel, setNewSkillLevel] = useState<number>(70);

  // Professional Links
  const [github, setGithub] = useState<string>('');
  const [linkedin, setLinkedin] = useState<string>('');
  const [portfolio, setPortfolio] = useState<string>('');
  const [leetcode, setLeetcode] = useState<string>('');

  const [saving, setSaving] = useState<boolean>(false);
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Load profile data into form state
  useEffect(() => {
    if (profile) {
      setTargetRole(profile.targetRole || '');
      setPrimaryGoal(profile.careerGoals?.primaryGoal || '');
      setExperienceLevel(profile.experienceLevel || profile.experience || '');
      setBio(profile.bio || '');

      const eduObj =
        typeof profile.education === 'object' && profile.education !== null
          ? profile.education
          : undefined;
      const eduStr = typeof profile.education === 'string' ? profile.education : '';

      setEducationStatus(profile.educationStatus || '');
      setQualification(profile.qualification || eduObj?.qualification || eduStr || '');
      setDegree(profile.degree || eduObj?.degree || eduStr || '');
      setInstitution(profile.institution || profile.college || eduObj?.institution || '');
      setCurrentYear(profile.currentYear || eduObj?.currentYear || '');
      setGraduationYear(profile.graduationYear || eduObj?.graduationYear || '');
      setGrade(profile.grade || eduObj?.grade || '');

      if (profile.skills && Array.isArray(profile.skills)) {
        setSkills(profile.skills);
      } else {
        setSkills([]);
      }

      if (profile.professionalLinks) {
        setGithub(profile.professionalLinks.github || '');
        setLinkedin(profile.professionalLinks.linkedin || '');
        setPortfolio(profile.professionalLinks.portfolio || '');
        setLeetcode(profile.professionalLinks.leetcode || '');
      }
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const existingEducation =
        typeof profile?.education === 'object' && profile?.education !== null
          ? profile.education
          : {};

      await api.put('/profile', {
        targetRole,
        careerGoals: {
          primaryGoal,
        },
        experienceLevel,
        experience: experienceLevel,
        bio,
        educationStatus,
        qualification,
        education: {
          ...existingEducation,
          qualification,
          degree,
          institution,
          currentYear,
          graduationYear,
          grade,
        },
        degree,
        institution,
        college: institution,
        currentYear,
        graduationYear,
        grade,
        skills,
        professionalLinks: {
          github,
          linkedin,
          portfolio,
          leetcode,
        },
      });
      await refreshProfile();
      setSuccessMsg('Profile updated successfully! All recommendations have been refreshed.');
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err: any) {
      setErrorMsg(
        err.response?.data?.message || 'Failed to update profile. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const addSkill = () => {
    if (!newSkillName.trim()) return;
    const trimmed = newSkillName.trim();
    if (!skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      setSkills([
        ...skills,
        {
          name: trimmed,
          proficiencyLevel: Number(newSkillLevel),
          proficiency:
            newSkillLevel >= 80
              ? 'Advanced'
              : newSkillLevel >= 50
                ? 'Intermediate'
                : 'Beginner',
        },
      ]);
    }
    setNewSkillName('');
    setNewSkillLevel(70);
  };

  const removeSkill = (index: number) => {
    setSkills(skills.filter((_, i) => i !== index));
  };

  const completionPercent = profile?.profileCompletion || 60;

  const userInitials = (user?.name || 'CP')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <div
      className="min-h-screen bg-[#09090B] flex text-zinc-100 font-sans selection:bg-emerald-500 selection:text-zinc-950 relative"
      style={{
        backgroundImage:
          'radial-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <Navbar />

        <main className="relative p-4 sm:p-6 lg:p-8 max-w-[1360px] mx-auto w-full space-y-5">
          {/* Subtle Emerald Ambient Glow Behind Banner */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 left-1/4 w-[480px] h-[200px] bg-emerald-500/[0.08] blur-[100px] rounded-full"
          />

          {/* A. Top Identity & Completion Hero Banner */}
          <div className={`${GLASS_CARD} flex flex-col lg:flex-row lg:items-center justify-between gap-5`}>
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500/25 to-emerald-950/70 border border-emerald-400/40 text-emerald-300 font-bold text-lg flex items-center justify-center flex-shrink-0 shadow-[0_8px_24px_-6px_rgba(16,185,129,0.35)]">
                {userInitials || 'CP'}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="font-['Plus_Jakarta_Sans',sans-serif] text-xl sm:text-2xl font-bold tracking-tight text-zinc-50 truncate">
                    {user?.name || 'User Profile'}
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-semibold">
                    {user?.role === 'admin' ? 'Administrator' : 'Student Account'}
                  </span>
                </div>
                <p className="text-sm text-zinc-400 mt-0.5 truncate">{user?.email}</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4 lg:gap-6">
              {/* Profile Completion Bar */}
              <div className="min-w-[200px]">
                <div className="flex items-center justify-between gap-3 text-xs font-medium text-zinc-400 mb-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-emerald-400" />
                    Profile Completion
                  </span>
                  <span className="tabular-nums font-bold text-emerald-400">
                    {completionPercent}%
                  </span>
                </div>
                <div className="w-full sm:w-52 bg-zinc-800/90 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500"
                    style={{ width: `${completionPercent}%` }}
                  />
                </div>
              </div>

              <button
                type="submit"
                form="profile-form"
                disabled={saving}
                className="bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 font-semibold rounded-xl px-4 py-2.5 text-sm shadow-[0_0_24px_-6px_rgba(16,185,129,0.5)] hover:brightness-110 transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 flex-shrink-0"
              >
                {saving ? (
                  <div className="w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Save className="w-4 h-4" /> Save Changes
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Feedback messages */}
          {successMsg && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* B. Main 2-Column Bento Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-5 items-start">
            {/* Left Form Column (8 Cols) */}
            <form
              id="profile-form"
              onSubmit={handleSave}
              className="lg:col-span-8 space-y-5"
            >
              {/* Card 1 — Career Goals & Role */}
              <div className={`${GLASS_CARD} space-y-5`}>
                <div className="flex items-start gap-3 border-b border-white/[0.08] pb-4">
                  <div className={SQUIRCLE_ICON}>
                    <Target className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold tracking-tight text-zinc-50">
                      Career Goals & Role
                    </h2>
                    <p className="text-xs font-medium text-zinc-400 mt-0.5">
                      Define your target placement track and positioning statement.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Target Job Role
                    </label>
                    <input
                      type="text"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      placeholder="e.g. Software Development Engineer, Frontend Developer"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Primary Career Goal
                    </label>
                    <input
                      type="text"
                      value={primaryGoal}
                      onChange={(e) => setPrimaryGoal(e.target.value)}
                      placeholder="e.g. Prepare for campus placements, Switch to SDE"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Experience Level
                    </label>
                    <input
                      type="text"
                      value={experienceLevel}
                      onChange={(e) => setExperienceLevel(e.target.value)}
                      placeholder="e.g. Fresher / entry-level, 1–2 years"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Profile Bio / Summary
                    </label>
                    <input
                      type="text"
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Brief professional headline"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>

              {/* Card 2 — Academic & Education Background */}
              <div className={`${GLASS_CARD} space-y-5`}>
                <div className="flex items-start gap-3 border-b border-white/[0.08] pb-4">
                  <div className={SQUIRCLE_ICON}>
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold tracking-tight text-zinc-50">
                      Academic & Education Background
                    </h2>
                    <p className="text-xs font-medium text-zinc-400 mt-0.5">
                      Your degree, branch, and graduation timeline for eligibility matching.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Education Status
                    </label>
                    <input
                      type="text"
                      value={educationStatus}
                      onChange={(e) => setEducationStatus(e.target.value)}
                      placeholder="e.g. Undergraduate student, Graduate"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Qualification
                    </label>
                    <input
                      type="text"
                      value={qualification}
                      onChange={(e) => setQualification(e.target.value)}
                      placeholder="e.g. B.Tech / B.E., BCA, MCA"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Branch / Specialization
                    </label>
                    <input
                      type="text"
                      value={degree}
                      onChange={(e) => setDegree(e.target.value)}
                      placeholder="e.g. Computer Science, Information Technology"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      College / University
                    </label>
                    <input
                      type="text"
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      placeholder="e.g. Delhi Technological University"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Current Year / Semester
                    </label>
                    <input
                      type="text"
                      value={currentYear}
                      onChange={(e) => setCurrentYear(e.target.value)}
                      placeholder="e.g. 3rd Year (Semester 6)"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Graduation Year
                    </label>
                    <input
                      type="text"
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(e.target.value)}
                      placeholder="e.g. 2026"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>

              {/* Card 3 — Technical Skills & Proficiency */}
              <div className={`${GLASS_CARD} space-y-5`}>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                  <div className="flex items-start gap-3">
                    <div className={SQUIRCLE_ICON}>
                      <Code2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold tracking-tight text-zinc-50">
                        Technical Skills & Proficiency
                      </h2>
                      <p className="text-xs font-medium text-zinc-400 mt-0.5">
                        Self-reported and AI-analyzed stack ({skills.length} total).
                      </p>
                    </div>
                  </div>
                  <span className="tabular-nums px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-bold text-emerald-300">
                    {skills.length} Skills
                  </span>
                </div>

                {skills.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {skills.map((skill, idx) => (
                      <span
                        key={`${skill.name}-${idx}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-xs font-medium text-emerald-300"
                      >
                        {skill.name}
                        <span className="tabular-nums text-[10px] text-emerald-400/80">
                          {skill.proficiencyLevel || 60}%
                        </span>
                      </span>
                    ))}
                  </div>
                )}

                {skills.length === 0 ? (
                  <p className="text-xs font-medium text-zinc-500 italic py-2">
                    No skills registered yet. Add skills below.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {skills.map((skill, index) => {
                      const level = skill.proficiencyLevel || 60;
                      const barClass =
                        level >= 75
                          ? 'bg-gradient-to-r from-emerald-400 to-teal-300 shadow-[0_0_10px_rgba(16,185,129,0.35)]'
                          : level >= 65
                            ? 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                            : 'bg-gradient-to-r from-teal-600 to-emerald-500/80';

                      return (
                        <div
                          key={index}
                          className="p-3.5 rounded-xl bg-zinc-950/75 border border-white/[0.08] flex items-center justify-between gap-3"
                        >
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-zinc-100 truncate">
                                {skill.name}
                              </span>
                              <span className="text-zinc-200 tabular-nums font-medium">
                                {level}%
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-zinc-800/90 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-700 ease-out ${barClass}`}
                                style={{ width: `${Math.min(100, Math.max(4, level))}%` }}
                              />
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeSkill(index)}
                            className="p-1.5 text-zinc-500 hover:text-rose-400 transition-colors cursor-pointer"
                            title="Remove skill"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Add New Skill */}
                <div className="p-4 rounded-xl bg-zinc-950/85 border border-white/10 flex flex-col sm:flex-row items-center gap-3">
                  <input
                    type="text"
                    placeholder="New skill name (e.g. Docker, TypeScript, SQL)"
                    value={newSkillName}
                    onChange={(e) => setNewSkillName(e.target.value)}
                    className={INPUT_CLASS}
                  />
                  <div className="flex items-center gap-2.5 w-full sm:w-auto flex-shrink-0">
                    <span className="tabular-nums text-xs text-emerald-400 font-bold w-9 text-right">
                      {newSkillLevel}%
                    </span>
                    <input
                      type="range"
                      min="10"
                      max="100"
                      value={newSkillLevel}
                      onChange={(e) => setNewSkillLevel(Number(e.target.value))}
                      className="w-28 accent-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={addSkill}
                      className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Skill
                    </button>
                  </div>
                </div>
              </div>

              {/* Card 4 — Professional Coding Profiles */}
              <div className={`${GLASS_CARD} space-y-5`}>
                <div className="flex items-start gap-3 border-b border-white/[0.08] pb-4">
                  <div className={SQUIRCLE_ICON}>
                    <Globe className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold tracking-tight text-zinc-50">
                      Professional Coding Profiles
                    </h2>
                    <p className="text-xs font-medium text-zinc-400 mt-0.5">
                      Connect your GitHub, LinkedIn, portfolio, and LeetCode profiles.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="relative">
                    <Github className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3.5" />
                    <input
                      type="url"
                      value={github}
                      onChange={(e) => setGithub(e.target.value)}
                      placeholder="https://github.com/username"
                      className={`${INPUT_CLASS} pl-10`}
                    />
                  </div>

                  <div className="relative">
                    <Linkedin className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3.5" />
                    <input
                      type="url"
                      value={linkedin}
                      onChange={(e) => setLinkedin(e.target.value)}
                      placeholder="https://linkedin.com/in/username"
                      className={`${INPUT_CLASS} pl-10`}
                    />
                  </div>

                  <div className="relative">
                    <Globe className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3.5" />
                    <input
                      type="url"
                      value={portfolio}
                      onChange={(e) => setPortfolio(e.target.value)}
                      placeholder="https://yourportfolio.dev"
                      className={`${INPUT_CLASS} pl-10`}
                    />
                  </div>

                  <div className="relative">
                    <Code2 className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3.5" />
                    <input
                      type="url"
                      value={leetcode}
                      onChange={(e) => setLeetcode(e.target.value)}
                      placeholder="https://leetcode.com/username"
                      className={`${INPUT_CLASS} pl-10`}
                    />
                  </div>
                </div>
              </div>

              {/* Bottom Save CTA */}
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 font-semibold rounded-xl px-6 py-3 text-sm shadow-[0_0_24px_-6px_rgba(16,185,129,0.5)] hover:brightness-110 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {saving ? (
                    <div className="w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Save className="w-4 h-4" /> Save Profile Changes
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Right Sticky Snapshot Rail (4 Cols) */}
            <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-5">
              {/* Live Career Snapshot Card */}
              <div className={`${GLASS_CARD} space-y-4`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold tracking-tight text-zinc-50">
                    Live Career Snapshot
                  </h2>
                  <span className="tabular-nums px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-300">
                    {completionPercent}% Complete
                  </span>
                </div>

                {/* Target Job Role Highlight Box */}
                <div className="p-3.5 rounded-xl bg-emerald-500/[0.08] border border-emerald-500/30 space-y-1">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-emerald-400">
                    Target Job Role
                  </span>
                  <p className="text-sm font-bold text-zinc-50 truncate">
                    {targetRole || 'Not specified yet'}
                  </p>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-3 py-2 border-b border-white/[0.06]">
                    <span className="font-medium text-zinc-400">Experience Level</span>
                    <span className="font-semibold text-zinc-200 text-right truncate max-w-[180px]">
                      {experienceLevel || 'Fresher / Student'}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-3 py-2 border-b border-white/[0.06]">
                    <span className="font-medium text-zinc-400">Branch / College</span>
                    <span className="font-semibold text-zinc-200 text-right max-w-[200px]">
                      {[degree, institution].filter(Boolean).join(' • ') ||
                        'Add academic details'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="font-medium text-zinc-400">Tracked Skills</span>
                    <span className="tabular-nums font-bold text-emerald-400">
                      {skills.length} skills
                    </span>
                  </div>
                </div>
              </div>

              {/* Next Action Card */}
              <div className={`${GLASS_CARD} space-y-4`}>
                <div className="flex items-start gap-3">
                  <div className={SQUIRCLE_ICON}>
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold tracking-tight text-zinc-50">
                      Next Recommended Steps
                    </h2>
                    <p className="text-xs font-medium text-zinc-400 mt-1 leading-relaxed">
                      Keep your target role and skills updated so Skill Gap and AI Roadmaps stay accurate.
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 pt-1">
                  <Link
                    to="/resume"
                    className="w-full p-3 rounded-xl bg-zinc-950/80 border border-white/10 hover:border-emerald-500/40 hover:bg-emerald-500/[0.05] text-xs font-semibold text-zinc-100 hover:text-emerald-300 flex items-center justify-between gap-2 transition-all group"
                  >
                    <span className="inline-flex items-center gap-2">
                      <FileText className="w-4 h-4 text-emerald-400" />
                      Open Resume Analyzer
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all" />
                  </Link>

                  <Link
                    to="/skills"
                    className="w-full p-3 rounded-xl bg-zinc-950/80 border border-white/10 hover:border-emerald-500/40 hover:bg-emerald-500/[0.05] text-xs font-semibold text-zinc-100 hover:text-emerald-300 flex items-center justify-between gap-2 transition-all group"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-emerald-400" />
                      Run Skill Gap Engine
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all" />
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </main>
      </div>
    </div>
  );
};

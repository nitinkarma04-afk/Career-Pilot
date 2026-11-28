import React, { useState, useEffect } from 'react';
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
  Sparkles,
  Award
} from 'lucide-react';
import { SkillBar } from '../components/SkillBar';
import { Skill } from '../types';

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
          primaryGoal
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
          grade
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
          leetcode
        }
      });
      await refreshProfile();
      setSuccessMsg('Profile updated successfully! All recommendations have been refreshed.');
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to update profile. Please try again.');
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
          proficiency: newSkillLevel >= 80 ? 'Advanced' : newSkillLevel >= 50 ? 'Intermediate' : 'Beginner'
        }
      ]);
    }
    setNewSkillName('');
    setNewSkillLevel(70);
  };

  const removeSkill = (index: number) => {
    setSkills(skills.filter((_, i) => i !== index));
  };

  const completionPercent = profile?.profileCompletion || 60;

  return (
    <div className="min-h-screen bg-slate-950 flex text-slate-100 selection:bg-brand-500 selection:text-white">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar />

        <main className="p-6 max-w-5xl mx-auto w-full space-y-6">
          {/* Header Banner & Profile Completion */}
          <div className="p-6 rounded-2xl glass-panel border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-bold text-white">{user?.name || 'User Profile'}</h1>
                <span className="px-2.5 py-0.5 rounded-full bg-brand-500/20 border border-brand-500/40 text-brand-300 text-[11px] font-semibold">
                  {user?.role === 'admin' ? 'Administrator' : 'Student Account'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">{user?.email}</p>
            </div>

            {/* Profile Completion Bar */}
            <div className="sm:text-right">
              <div className="flex items-center sm:justify-end gap-2 text-xs font-semibold text-slate-300 mb-1">
                <Award className="w-4 h-4 text-brand-400" />
                <span>Profile Completion</span>
                <span className="text-brand-400 font-bold">{completionPercent}%</span>
              </div>
              <div className="w-48 bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-brand-500 to-emerald-400 h-full rounded-full transition-all duration-500"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Feedback messages */}
          {successMsg && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-6">
            {/* Career Goals & Role */}
            <div className="p-6 rounded-2xl glass-panel space-y-4 border border-slate-800">
              <h3 className="text-sm font-bold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
                <Target className="w-4 h-4 text-brand-400" /> Career Goals & Role
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Target Job Role</label>
                  <input
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g. Software Development Engineer, Frontend Developer"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-brand-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Primary Career Goal</label>
                  <input
                    type="text"
                    value={primaryGoal}
                    onChange={(e) => setPrimaryGoal(e.target.value)}
                    placeholder="e.g. Prepare for campus placements, Switch to SDE"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-brand-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Experience Level</label>
                  <input
                    type="text"
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                    placeholder="e.g. Fresher / entry-level, 1–2 years"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-brand-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Profile Bio / Summary</label>
                  <input
                    type="text"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Brief professional headline"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-brand-400"
                  />
                </div>
              </div>
            </div>

            {/* Academic & Education Background */}
            <div className="p-6 rounded-2xl glass-panel space-y-4 border border-slate-800">
              <h3 className="text-sm font-bold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-brand-400" /> Academic & Education Background
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Education Status</label>
                  <input
                    type="text"
                    value={educationStatus}
                    onChange={(e) => setEducationStatus(e.target.value)}
                    placeholder="e.g. Undergraduate student, Graduate"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-brand-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Qualification</label>
                  <input
                    type="text"
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    placeholder="e.g. B.Tech / B.E., BCA, MCA"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-brand-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Branch / Specialization</label>
                  <input
                    type="text"
                    value={degree}
                    onChange={(e) => setDegree(e.target.value)}
                    placeholder="e.g. Computer Science, Information Technology"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-brand-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">College / University</label>
                  <input
                    type="text"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="e.g. Delhi Technological University"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-brand-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Current Year / Semester</label>
                  <input
                    type="text"
                    value={currentYear}
                    onChange={(e) => setCurrentYear(e.target.value)}
                    placeholder="e.g. 3rd Year (Semester 6)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-brand-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Graduation Year</label>
                  <input
                    type="text"
                    value={graduationYear}
                    onChange={(e) => setGraduationYear(e.target.value)}
                    placeholder="e.g. 2026"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-brand-400"
                  />
                </div>
              </div>
            </div>

            {/* Skills & Proficiency */}
            <div className="p-6 rounded-2xl glass-panel space-y-4 border border-slate-800">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-brand-400" /> Technical Skills ({skills.length})
                </h3>
                <span className="text-[11px] text-slate-400">Self-reported and analyzed</span>
              </div>

              {skills.length === 0 ? (
                <p className="text-xs text-slate-500 italic py-2">No skills registered yet. Add skills below.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {skills.map((skill, index) => (
                    <div
                      key={index}
                      className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div className="flex-1">
                        <SkillBar name={skill.name} proficiencyLevel={skill.proficiencyLevel || 60} />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeSkill(index)}
                        className="p-1.5 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                        title="Remove skill"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Add New Skill */}
              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row items-center gap-3">
                <input
                  type="text"
                  placeholder="New skill name (e.g. Docker, TypeScript, SQL)"
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  className="flex-1 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-brand-400"
                />
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <span className="text-xs text-slate-400 font-semibold">{newSkillLevel}%</span>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={newSkillLevel}
                    onChange={(e) => setNewSkillLevel(Number(e.target.value))}
                    className="w-28 accent-brand-500"
                  />
                  <button
                    type="button"
                    onClick={addSkill}
                    className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Skill
                  </button>
                </div>
              </div>
            </div>

            {/* Professional Profiles */}
            <div className="p-6 rounded-2xl glass-panel space-y-4 border border-slate-800">
              <h3 className="text-sm font-bold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
                <Globe className="w-4 h-4 text-brand-400" /> Professional Coding Profiles
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="relative">
                  <Github className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="url"
                    value={github}
                    onChange={(e) => setGithub(e.target.value)}
                    placeholder="https://github.com/username"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-brand-400"
                  />
                </div>

                <div className="relative">
                  <Linkedin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="url"
                    value={linkedin}
                    onChange={(e) => setLinkedin(e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-brand-400"
                  />
                </div>

                <div className="relative">
                  <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="url"
                    value={portfolio}
                    onChange={(e) => setPortfolio(e.target.value)}
                    placeholder="https://yourportfolio.dev"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-brand-400"
                  />
                </div>

                <div className="relative">
                  <Code2 className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="url"
                    value={leetcode}
                    onChange={(e) => setLeetcode(e.target.value)}
                    placeholder="https://leetcode.com/username"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-brand-400"
                  />
                </div>
              </div>
            </div>

            {/* Save CTA */}
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="gradient-button px-8 py-3 rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-brand-500/20 cursor-pointer disabled:opacity-50"
              >
                {saving ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Save className="w-4 h-4" /> Save Profile Changes
                  </>
                )}
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
};

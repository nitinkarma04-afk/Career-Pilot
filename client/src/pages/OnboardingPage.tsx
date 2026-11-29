import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  GraduationCap,
  Target,
  Code2,
  FileCheck,
  Building,
  Briefcase,
  DollarSign,
  Globe,
  Github,
  Linkedin,
  AlertCircle,
  Plus,
  X,
  Save,
  Compass
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Skill } from '../types';
import { BrandLogo } from '../components/common/BrandLogo';

const EDUCATION_STATUS_OPTIONS = [
  'Undergraduate student',
  'Postgraduate student',
  'Recent graduate',
  'Experienced professional',
  'Diploma student',
  'School student',
  'Other'
];

const QUALIFICATION_OPTIONS = [
  'B.Tech / B.E.',
  'BCA',
  'B.Sc.',
  'MCA',
  'M.Tech / M.E.',
  'M.Sc.',
  'Diploma',
  'Other'
];

const PRIMARY_GOALS = [
  'Get my first software development job',
  'Find a software engineering internship',
  'Prepare for campus placements',
  'Switch to a better software engineering role',
  'Transition into a technology career',
  'Improve my DSA and coding interview performance',
  'Build expertise in a specialization',
  'Explore suitable technology career paths'
];

const PREDEFINED_ROLES = [
  // Software Engineering
  'Software Development Engineer',
  'Full-Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'React Developer',
  'Node.js Developer',
  'Java Developer',
  'Python Developer',
  'Mobile App Developer',
  // Data and AI
  'Data Analyst',
  'Data Scientist',
  'Machine Learning Engineer',
  'AI Engineer',
  'Generative AI Engineer',
  'Data Engineer',
  // Cloud & DevOps
  'DevOps Engineer',
  'Cloud Engineer',
  'QA Automation Engineer',
  'Cybersecurity Analyst',
  'Site Reliability Engineer',
  'Product Engineer'
];

const EXPERIENCE_LEVELS = [
  'Beginner',
  'Student with academic projects',
  'Fresher / entry-level',
  'Internship experience',
  '1–2 years',
  '3–5 years',
  '6+ years',
  'Career switcher'
];

const CATEGORIZED_SKILLS: { [category: string]: string[] } = {
  'Programming Languages': ['C', 'C++', 'Java', 'Python', 'JavaScript', 'TypeScript', 'C#', 'Go', 'Rust'],
  'Frontend': ['HTML', 'CSS', 'React', 'Next.js', 'Angular', 'Vue', 'Tailwind CSS'],
  'Backend': ['Node.js', 'Express.js', 'Spring Boot', 'Django', 'Flask', 'REST APIs', 'GraphQL'],
  'Databases': ['MongoDB', 'MySQL', 'PostgreSQL', 'SQL Server', 'Redis'],
  'AI & Data': ['Machine Learning', 'Deep Learning', 'Generative AI', 'LLM Integration', 'RAG', 'Data Analysis', 'Vector databases'],
  'Cloud & DevOps': ['Git & GitHub', 'Docker', 'AWS', 'Azure', 'Google Cloud', 'CI/CD', 'Linux', 'Kubernetes'],
  'CS Fundamentals': ['DSA', 'OOP', 'DBMS', 'Operating Systems', 'Computer Networks', 'System Design']
};

const EXPERIENCE_TYPES = [
  'Academic projects',
  'Personal projects',
  'Internships',
  'Full-time work experience',
  'Open-source contributions',
  'Certifications'
];

export const OnboardingPage: React.FC = () => {
  const { user, profile, updateUser, updateProfile } = useAuth();
  const navigate = useNavigate();

  // Wizard Step: 1 (Account - Info only), 2 (Education), 3 (Goals), 4 (Skills), 5 (Review)
  const [currentStep, setCurrentStep] = useState<number>(2);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  // Step 2 Form States: Education
  const [educationStatus, setEducationStatus] = useState<string>('Undergraduate student');
  const [qualification, setQualification] = useState<string>('B.Tech / B.E.');
  const [degree, setDegree] = useState<string>('Computer Science and Engineering');
  const [institution, setInstitution] = useState<string>('');
  const [currentYear, setCurrentYear] = useState<string>('3rd Year');
  const [startYear, setStartYear] = useState<string>('2022');
  const [graduationYear, setGraduationYear] = useState<string>('2026');
  const [grade, setGrade] = useState<string>('');
  const [gradeScale, setGradeScale] = useState<string>('CGPA (out of 10)');
  const [coursework, setCoursework] = useState<string>('Data Structures, DBMS, Operating Systems, Computer Networks');

  // Step 3 Form States: Career Goals & Target Job
  const [primaryGoal, setPrimaryGoal] = useState<string>('Get my first software development job');
  const [secondaryGoals, setSecondaryGoals] = useState<string[]>(['Prepare for campus placements']);
  const [targetRole, setTargetRole] = useState<string>('Software Development Engineer');
  const [customRoleInput, setCustomRoleInput] = useState<string>('');
  const [isCustomRole, setIsCustomRole] = useState<boolean>(false);
  const [workArrangement, setWorkArrangement] = useState<'onsite' | 'hybrid' | 'remote' | 'flexible'>('hybrid');
  const [employmentType, setEmploymentType] = useState<'internship' | 'full-time' | 'contract' | 'flexible'>('full-time');
  const [targetTimeline, setTargetTimeline] = useState<string>('Within 3 months');
  const [preferredLocations, setPreferredLocations] = useState<string>('Bangalore, Hyderabad, Remote');
  const [willingToRelocate, setWillingToRelocate] = useState<boolean>(true);
  const [minSalary, setMinSalary] = useState<string>('');
  const [expectedSalary, setExpectedSalary] = useState<string>('');

  // Step 4 Form States: Skills & Experience
  const [experienceLevel, setExperienceLevel] = useState<string>('Student with academic projects');
  const [selectedSkills, setSelectedSkills] = useState<Skill[]>([
    { name: 'JavaScript', category: 'Programming Languages', proficiency: 'Intermediate', proficiencyLevel: 75 },
    { name: 'React', category: 'Frontend', proficiency: 'Intermediate', proficiencyLevel: 70 },
    { name: 'Node.js', category: 'Backend', proficiency: 'Beginner', proficiencyLevel: 60 }
  ]);
  const [customSkillInput, setCustomSkillInput] = useState<string>('');
  const [experienceSummary, setExperienceSummary] = useState<string[]>(['Academic projects', 'Personal projects']);
  const [github, setGithub] = useState<string>('');
  const [linkedin, setLinkedin] = useState<string>('');
  const [portfolio, setPortfolio] = useState<string>('');
  const [leetcode, setLeetcode] = useState<string>('');

  // Fetch existing onboarding progress on mount
  useEffect(() => {
    const fetchOnboardingState = async () => {
      try {
        const res = await api.get('/onboarding');
        if (res.data.success) {
          const draft = res.data.profile;
          if (draft) {
            if (draft.educationStatus) setEducationStatus(draft.educationStatus);
            if (draft.qualification) setQualification(draft.qualification);
            if (draft.degree) setDegree(draft.degree);
            if (draft.institution || draft.college) setInstitution(draft.institution || draft.college);
            if (draft.currentYear) setCurrentYear(draft.currentYear);
            if (draft.startYear) setStartYear(draft.startYear);
            if (draft.graduationYear) setGraduationYear(draft.graduationYear);
            if (draft.grade) setGrade(draft.grade);
            if (draft.gradeScale) setGradeScale(draft.gradeScale);
            if (draft.coursework && draft.coursework.length > 0) {
              setCoursework(draft.coursework.join(', '));
            }

            if (draft.careerGoals?.primaryGoal) setPrimaryGoal(draft.careerGoals.primaryGoal);
            if (draft.careerGoals?.secondaryGoals) setSecondaryGoals(draft.careerGoals.secondaryGoals);

            if (draft.targetRole) {
              if (PREDEFINED_ROLES.includes(draft.targetRole)) {
                setTargetRole(draft.targetRole);
                setIsCustomRole(false);
              } else {
                setTargetRole('Other');
                setCustomRoleInput(draft.targetRole);
                setIsCustomRole(true);
              }
            }

            if (draft.employmentPreferences?.workArrangement) setWorkArrangement(draft.employmentPreferences.workArrangement);
            if (draft.employmentPreferences?.employmentType) setEmploymentType(draft.employmentPreferences.employmentType);
            if (draft.employmentPreferences?.targetTimeline) setTargetTimeline(draft.employmentPreferences.targetTimeline);
            if (draft.employmentPreferences?.preferredLocations?.length) {
              setPreferredLocations(draft.employmentPreferences.preferredLocations.join(', '));
            }
            if (draft.employmentPreferences?.willingToRelocate !== undefined) {
              setWillingToRelocate(draft.employmentPreferences.willingToRelocate);
            }

            if (draft.salaryPreferences?.minimum) setMinSalary(String(draft.salaryPreferences.minimum));
            if (draft.salaryPreferences?.expected) setExpectedSalary(String(draft.salaryPreferences.expected));

            if (draft.experienceLevel) setExperienceLevel(draft.experienceLevel);
            if (draft.skills && draft.skills.length > 0) setSelectedSkills(draft.skills);
            if (draft.experienceSummary && draft.experienceSummary.length > 0) {
              setExperienceSummary(draft.experienceSummary);
            }

            if (draft.professionalLinks?.github) setGithub(draft.professionalLinks.github);
            if (draft.professionalLinks?.linkedin) setLinkedin(draft.professionalLinks.linkedin);
            if (draft.professionalLinks?.portfolio) setPortfolio(draft.professionalLinks.portfolio);
            if (draft.professionalLinks?.leetcode) setLeetcode(draft.professionalLinks.leetcode);
          }

          // Resume saved step if >= 2
          const savedStep = res.data.onboardingStep;
          if (savedStep && savedStep >= 2 && savedStep <= 5) {
            setCurrentStep(savedStep);
          }
        }
      } catch (err) {
        console.error('Failed to load onboarding state:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchOnboardingState();
  }, []);

  // Construct draft payload
  const buildProfileDraft = () => {
    const finalRole = isCustomRole ? customRoleInput.trim() || 'Software Engineer' : targetRole;
    return {
      educationStatus,
      qualification,
      degree,
      institution,
      currentYear,
      startYear,
      graduationYear,
      grade,
      gradeScale,
      coursework: coursework ? coursework.split(',').map((s) => s.trim()).filter(Boolean) : [],
      careerGoals: {
        primaryGoal,
        secondaryGoals
      },
      targetRole: finalRole,
      isCustomTargetRole: isCustomRole,
      employmentPreferences: {
        workArrangement,
        preferredLocations: preferredLocations ? preferredLocations.split(',').map((s) => s.trim()).filter(Boolean) : [],
        employmentType,
        targetTimeline,
        willingToRelocate
      },
      salaryPreferences: {
        currency: 'INR',
        period: 'yearly',
        minimum: minSalary ? Number(minSalary) : undefined,
        expected: expectedSalary ? Number(expectedSalary) : undefined
      },
      experienceLevel,
      skills: selectedSkills,
      experienceSummary,
      professionalLinks: {
        github,
        linkedin,
        portfolio,
        leetcode
      }
    };
  };

  // Save partial progress
  const saveProgress = async (stepToSave: number) => {
    setSaving(true);
    setError('');
    try {
      const payload = {
        step: stepToSave,
        ...buildProfileDraft()
      };
      const res = await api.patch('/onboarding', payload);
      if (res.data.success) {
        if (res.data.profile) updateProfile(res.data.profile);
        updateUser({ onboardingStep: stepToSave, onboardingStatus: 'in_progress' });
      }
      return true;
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save progress. Please try again.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async () => {
    // Step validation before advancing
    if (currentStep === 2) {
      if (!educationStatus) {
        setError('Please select your current education status.');
        return;
      }
    } else if (currentStep === 3) {
      if (!primaryGoal) {
        setError('Please select your primary career goal.');
        return;
      }
      if (isCustomRole && !customRoleInput.trim()) {
        setError('Please specify your custom target role.');
        return;
      }
    } else if (currentStep === 4) {
      if (!experienceLevel) {
        setError('Please select your experience level.');
        return;
      }
      if (selectedSkills.length === 0) {
        setError('Please select at least 1 technical skill to proceed.');
        return;
      }
    }

    const nextStep = currentStep + 1;
    const ok = await saveProgress(nextStep);
    if (ok) {
      setCurrentStep(nextStep);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    if (currentStep > 2) {
      setCurrentStep(currentStep - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSaveAndExit = async () => {
    await saveProgress(currentStep);
    navigate('/dashboard');
  };

  const handleComplete = async () => {
    setSaving(true);
    setError('');
    try {
      await api.patch('/onboarding', {
        step: 4,
        ...buildProfileDraft()
      });
      const res = await api.post('/onboarding/complete');
      if (res.data.success) {
        if (res.data.profile) updateProfile(res.data.profile);
        updateUser({ onboardingStatus: 'completed' });
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to complete onboarding. Please review required fields.');
    } finally {
      setSaving(false);
    }
  };

  // Skill management helpers
  const toggleSkill = (skillName: string, category?: string) => {
    setSelectedSkills((prev) => {
      const exists = prev.find((s) => s.name.toLowerCase() === skillName.toLowerCase());
      if (exists) {
        return prev.filter((s) => s.name.toLowerCase() !== skillName.toLowerCase());
      } else {
        return [
          ...prev,
          {
            name: skillName,
            category: category || 'Other',
            proficiency: 'Intermediate',
            proficiencyLevel: 70
          }
        ];
      }
    });
  };

  const updateSkillProficiency = (skillName: string, proficiency: 'Beginner' | 'Intermediate' | 'Advanced') => {
    const numericLevel = proficiency === 'Beginner' ? 40 : proficiency === 'Intermediate' ? 70 : 90;
    setSelectedSkills((prev) =>
      prev.map((s) => (s.name.toLowerCase() === skillName.toLowerCase() ? { ...s, proficiency, proficiencyLevel: numericLevel } : s))
    );
  };

  const handleAddCustomSkill = () => {
    if (!customSkillInput.trim()) return;
    const trimmed = customSkillInput.trim();
    if (!selectedSkills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      setSelectedSkills([
        ...selectedSkills,
        {
          name: trimmed,
          category: 'Custom',
          proficiency: 'Intermediate',
          proficiencyLevel: 70
        }
      ]);
    }
    setCustomSkillInput('');
  };

  const toggleSecondaryGoal = (goal: string) => {
    setSecondaryGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]
    );
  };

  const toggleExperienceType = (item: string) => {
    setExperienceSummary((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090B] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-zinc-400 text-sm animate-pulse">Loading Career Setup...</p>
        </div>
      </div>
    );
  }

  const isStudent = educationStatus.toLowerCase().includes('student');

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all';

  return (
    <div
      className="min-h-screen bg-[#09090B] text-zinc-100 selection:bg-emerald-500 selection:text-zinc-950 py-8 px-4 sm:px-6 relative overflow-x-hidden"
      style={{
        backgroundImage:
          'radial-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      {/* Emerald Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 10%, rgba(16, 185, 129, 0.12) 0%, transparent 50%)',
        }}
      />

      <div className="max-w-3xl w-full mx-auto relative z-10">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10 mb-8">
          <BrandLogo to="/" subtitle="Personalized Career Setup Wizard" />

          <button
            onClick={handleSaveAndExit}
            disabled={saving}
            className="self-start sm:self-auto flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/15 hover:border-emerald-500/40 hover:bg-white/[0.08] text-xs text-zinc-200 transition-all cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5 text-emerald-400" />
            <span>Save & Complete Later</span>
          </button>
        </div>

        {/* Emerald Wizard Stepper Bar (Steps 1 to 5) */}
        <div className="mb-8">
          <div className="grid grid-cols-5 gap-2 sm:gap-3">
            {[
              { num: 1, label: 'Account', desc: 'Verified' },
              { num: 2, label: 'Education', desc: 'Academic' },
              { num: 3, label: 'Goals', desc: 'Target role' },
              { num: 4, label: 'Skills', desc: 'Tech stack' },
              { num: 5, label: 'Review', desc: 'Launch' }
            ].map((step) => {
              const isPast = step.num < currentStep;
              const isCurrent = step.num === currentStep;
              return (
                <div
                  key={step.num}
                  className={`relative p-2.5 sm:p-3 rounded-xl border transition-all text-left ${
                    isCurrent
                      ? 'bg-emerald-500/10 border-emerald-500/60 shadow-[0_0_20px_-6px_rgba(16,185,129,0.35)]'
                      : isPast
                      ? 'bg-[#111113]/90 border-emerald-500/30 text-zinc-300'
                      : 'bg-zinc-900/40 border-white/10 text-zinc-500'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                        isCurrent
                          ? 'bg-emerald-500 text-zinc-950 shadow-[0_0_12px_rgba(16,185,129,0.6)]'
                          : isPast
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                          : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {isPast ? <CheckCircle2 className="w-4 h-4" /> : step.num}
                    </span>
                    <span
                      className={`text-xs font-semibold truncate ${
                        isCurrent || isPast ? 'text-zinc-100' : 'text-zinc-500'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                  <p className="text-[10px] text-zinc-400 hidden sm:block truncate">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Wizard Main Panel */}
        <div className="emerald-rim-card p-6 sm:p-8 rounded-2xl bg-[#111113]/90 backdrop-blur-md shadow-2xl border border-white/10">
          {/* STEP 2: EDUCATION */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold tracking-tight text-zinc-50 flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-emerald-400" /> Educational Background
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Tell us about your academic foundation. This personalizes technical benchmarks and career roadmaps.
                </p>
              </div>

              {/* Current Education Status */}
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-2">
                  Current Education Status <span className="text-rose-400">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {EDUCATION_STATUS_OPTIONS.map((status) => (
                    <button
                      type="button"
                      key={status}
                      onClick={() => setEducationStatus(status)}
                      className={`p-3 rounded-xl border text-xs font-medium text-left transition-all ${
                        educationStatus === status
                          ? 'border-emerald-500/70 bg-emerald-500/10 text-emerald-300 shadow-[0_0_20px_-6px_rgba(16,185,129,0.3)]'
                          : 'bg-zinc-950/60 border-white/10 text-zinc-300 hover:border-emerald-500/30'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {/* Qualification & Degree */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Highest or Current Qualification
                  </label>
                  <select
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    className={inputClass}
                  >
                    {QUALIFICATION_OPTIONS.map((opt) => (
                      <option key={opt} value={opt} className="bg-zinc-950">
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Branch / Specialization
                  </label>
                  <input
                    type="text"
                    value={degree}
                    onChange={(e) => setDegree(e.target.value)}
                    placeholder="e.g. Computer Science, IT, Electronics"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Institution / College */}
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  College / University Name
                </label>
                <div className="relative">
                  <Building className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="e.g. Delhi Technological University, IIT Bombay, etc."
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                  />
                </div>
              </div>

              {/* Student Year & Graduation Years */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {isStudent && (
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Current Academic Year
                    </label>
                    <select
                      value={currentYear}
                      onChange={(e) => setCurrentYear(e.target.value)}
                      className={inputClass}
                    >
                      <option value="1st Year" className="bg-zinc-950">1st Year (Semester 1/2)</option>
                      <option value="2nd Year" className="bg-zinc-950">2nd Year (Semester 3/4)</option>
                      <option value="3rd Year" className="bg-zinc-950">3rd Year (Semester 5/6)</option>
                      <option value="4th Year" className="bg-zinc-950">4th Year (Semester 7/8)</option>
                      <option value="Final Year" className="bg-zinc-950">Final Year</option>
                      <option value="Graduated" className="bg-zinc-950">Already Graduated</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Start Year (Optional)
                  </label>
                  <select
                    value={startYear}
                    onChange={(e) => setStartYear(e.target.value)}
                    className={inputClass}
                  >
                    {[2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025].map((y) => (
                      <option key={y} value={String(y)} className="bg-zinc-950">
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Graduation Year (Expected or Completed)
                  </label>
                  <select
                    value={graduationYear}
                    onChange={(e) => setGraduationYear(e.target.value)}
                    className={inputClass}
                  >
                    {[2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029].map((y) => (
                      <option key={y} value={String(y)} className="bg-zinc-950">
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Optional CGPA / Percentage */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Grade Scale (Optional)
                  </label>
                  <select
                    value={gradeScale}
                    onChange={(e) => setGradeScale(e.target.value)}
                    className={inputClass}
                  >
                    <option value="CGPA (out of 10)" className="bg-zinc-950">CGPA (out of 10)</option>
                    <option value="Percentage (%)" className="bg-zinc-950">Percentage (%)</option>
                    <option value="GPA (out of 4)" className="bg-zinc-950">GPA (out of 4)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Grade Value (Optional)
                  </label>
                  <input
                    type="text"
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    placeholder="e.g. 8.4 or 85%"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Relevant Coursework */}
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Relevant Coursework (Optional, comma-separated)
                </label>
                <input
                  type="text"
                  value={coursework}
                  onChange={(e) => setCoursework(e.target.value)}
                  placeholder="e.g. DSA, Object Oriented Programming, DBMS, Computer Networks"
                  className={inputClass}
                />
              </div>
            </div>
          )}

          {/* STEP 3: CAREER GOALS & TARGET JOB */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold tracking-tight text-zinc-50 flex items-center gap-2">
                  <Target className="w-5 h-5 text-emerald-400" /> Career Goals &amp; Target Role
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Your target role dynamically configures the Resume Analyzer, Skill Gap Engine, and Mock Interviews.
                </p>
              </div>

              {/* Primary Goal */}
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-2">
                  Primary Career Goal <span className="text-rose-400">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PRIMARY_GOALS.map((goal) => (
                    <button
                      type="button"
                      key={goal}
                      onClick={() => setPrimaryGoal(goal)}
                      className={`p-3 rounded-xl border text-xs font-medium text-left transition-all ${
                        primaryGoal === goal
                          ? 'border-emerald-500/70 bg-emerald-500/10 text-emerald-300 shadow-[0_0_20px_-6px_rgba(16,185,129,0.3)]'
                          : 'bg-zinc-950/60 border-white/10 text-zinc-300 hover:border-emerald-500/30'
                      }`}
                    >
                      {goal}
                    </button>
                  ))}
                </div>
              </div>

              {/* Secondary Goals */}
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-2">
                  Secondary Goals (Optional, select all that apply)
                </label>
                <div className="flex flex-wrap gap-2">
                  {PRIMARY_GOALS.filter((g) => g !== primaryGoal).map((goal) => {
                    const isSelected = secondaryGoals.includes(goal);
                    return (
                      <button
                        type="button"
                        key={goal}
                        onClick={() => toggleSecondaryGoal(goal)}
                        className={`px-3 py-1.5 rounded-lg border text-xs transition-all ${
                          isSelected
                            ? 'border-emerald-500/70 bg-emerald-500/10 text-emerald-300 shadow-[0_0_16px_-6px_rgba(16,185,129,0.3)]'
                            : 'bg-zinc-950/60 border-white/10 text-zinc-400 hover:border-emerald-500/30'
                        }`}
                      >
                        {isSelected ? '✓ ' : '+ '}
                        {goal}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Target Job Role */}
              <div className="pt-2">
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Target Job Role <span className="text-rose-400">*</span>
                </label>
                <select
                  value={isCustomRole ? 'Other' : targetRole}
                  onChange={(e) => {
                    if (e.target.value === 'Other') {
                      setIsCustomRole(true);
                    } else {
                      setIsCustomRole(false);
                      setTargetRole(e.target.value);
                    }
                  }}
                  className={inputClass}
                >
                  {PREDEFINED_ROLES.map((role) => (
                    <option key={role} value={role} className="bg-zinc-950">
                      {role}
                    </option>
                  ))}
                  <option value="Other" className="bg-zinc-950">+ Custom Role (Enter below)</option>
                </select>

                {isCustomRole && (
                  <div className="mt-3">
                    <input
                      type="text"
                      value={customRoleInput}
                      onChange={(e) => setCustomRoleInput(e.target.value)}
                      placeholder="Enter your specific target role (e.g. Embedded Systems Engineer)"
                      className={inputClass}
                    />
                  </div>
                )}
              </div>

              {/* Target Employment Preferences */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Work Arrangement
                  </label>
                  <select
                    value={workArrangement}
                    onChange={(e: any) => setWorkArrangement(e.target.value)}
                    className={inputClass}
                  >
                    <option value="hybrid" className="bg-zinc-950">Hybrid</option>
                    <option value="remote" className="bg-zinc-950">Remote</option>
                    <option value="onsite" className="bg-zinc-950">Onsite</option>
                    <option value="flexible" className="bg-zinc-950">Flexible</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Employment Type
                  </label>
                  <select
                    value={employmentType}
                    onChange={(e: any) => setEmploymentType(e.target.value)}
                    className={inputClass}
                  >
                    <option value="full-time" className="bg-zinc-950">Full-Time Job</option>
                    <option value="internship" className="bg-zinc-950">Internship</option>
                    <option value="contract" className="bg-zinc-950">Contract</option>
                    <option value="flexible" className="bg-zinc-950">Flexible</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Target Timeline
                  </label>
                  <select
                    value={targetTimeline}
                    onChange={(e) => setTargetTimeline(e.target.value)}
                    className={inputClass}
                  >
                    <option value="Immediately" className="bg-zinc-950">Immediately</option>
                    <option value="Within 1 month" className="bg-zinc-950">Within 1 month</option>
                    <option value="Within 3 months" className="bg-zinc-950">Within 3 months</option>
                    <option value="Within 6 months" className="bg-zinc-950">Within 6 months</option>
                    <option value="Exploring opportunities" className="bg-zinc-950">Exploring opportunities</option>
                    <option value="No fixed timeline" className="bg-zinc-950">No fixed timeline</option>
                  </select>
                </div>
              </div>

              {/* Preferred Locations */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Preferred Locations (Optional)
                  </label>
                  <input
                    type="text"
                    value={preferredLocations}
                    onChange={(e) => setPreferredLocations(e.target.value)}
                    placeholder="e.g. Bangalore, Hyderabad, Remote"
                    className={inputClass}
                  />
                </div>

                <div className="flex items-center gap-2 sm:pt-6">
                  <input
                    type="checkbox"
                    id="relocate"
                    checked={willingToRelocate}
                    onChange={(e) => setWillingToRelocate(e.target.checked)}
                    className="rounded border-white/20 bg-zinc-950 accent-emerald-500"
                  />
                  <label htmlFor="relocate" className="text-xs text-zinc-300 cursor-pointer">
                    Willing to relocate for the right role
                  </label>
                </div>
              </div>

              {/* Optional Salary Preferences */}
              <div className="p-4 rounded-xl bg-zinc-950/60 border border-white/10 space-y-3">
                <p className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-400" /> Target Salary Preferences (Optional)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">Minimum Expected (LPA in ₹)</label>
                    <input
                      type="number"
                      value={minSalary}
                      onChange={(e) => setMinSalary(e.target.value)}
                      placeholder="e.g. 6"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">Target / Preferred (LPA in ₹)</label>
                    <input
                      type="number"
                      value={expectedSalary}
                      onChange={(e) => setExpectedSalary(e.target.value)}
                      placeholder="e.g. 12"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: SKILLS & EXPERIENCE */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold tracking-tight text-zinc-50 flex items-center gap-2">
                  <Code2 className="w-5 h-5 text-emerald-400" /> Technical Skills &amp; Experience
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Select the languages, frameworks, and tools you currently work with.
                </p>
              </div>

              {/* Experience Level */}
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-2">
                  Experience Level <span className="text-rose-400">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {EXPERIENCE_LEVELS.map((lvl) => (
                    <button
                      type="button"
                      key={lvl}
                      onClick={() => setExperienceLevel(lvl)}
                      className={`p-3 rounded-xl border text-xs font-medium text-left transition-all ${
                        experienceLevel === lvl
                          ? 'border-emerald-500/70 bg-emerald-500/10 text-emerald-300 shadow-[0_0_20px_-6px_rgba(16,185,129,0.3)]'
                          : 'bg-zinc-950/60 border-white/10 text-zinc-300 hover:border-emerald-500/30'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Selected Skills Chips with Proficiency Selection */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-zinc-300">
                    Your Selected Skills ({selectedSkills.length}) <span className="text-rose-400">*</span>
                  </label>
                  <span className="text-[11px] text-zinc-400">Click proficiency to adjust</span>
                </div>

                <div className="flex flex-wrap gap-2 p-3 rounded-xl bg-zinc-950/60 border border-white/10 min-h-[56px]">
                  {selectedSkills.length === 0 ? (
                    <p className="text-xs text-zinc-500 italic">No skills selected yet. Select from the categories below.</p>
                  ) : (
                    selectedSkills.map((skill) => (
                      <div
                        key={skill.name}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-200"
                      >
                        <span className="font-semibold">{skill.name}</span>
                        <select
                          value={skill.proficiency || 'Intermediate'}
                          onChange={(e: any) => updateSkillProficiency(skill.name, e.target.value)}
                          className="bg-zinc-950 text-[10px] text-emerald-300 px-1.5 py-0.5 rounded border border-white/15 focus:outline-none"
                        >
                          <option value="Beginner">Beg</option>
                          <option value="Intermediate">Mid</option>
                          <option value="Advanced">Adv</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => toggleSkill(skill.name)}
                          className="text-zinc-400 hover:text-rose-400 ml-1 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Categorized Skills Library */}
              <div className="space-y-4">
                <p className="text-xs font-medium text-zinc-300">Quick-Select Common Skills:</p>
                {Object.entries(CATEGORIZED_SKILLS).map(([cat, skills]) => (
                  <div key={cat} className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">{cat}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {skills.map((skill) => {
                        const isSelected = selectedSkills.some(
                          (s) => s.name.toLowerCase() === skill.toLowerCase()
                        );
                        return (
                          <button
                            type="button"
                            key={skill}
                            onClick={() => toggleSkill(skill, cat)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                              isSelected
                                ? 'border-emerald-500/70 bg-emerald-500/10 text-emerald-300 shadow-[0_0_16px_-6px_rgba(16,185,129,0.3)]'
                                : 'bg-zinc-950/60 border-white/10 text-zinc-300 hover:border-emerald-500/30'
                            }`}
                          >
                            {isSelected ? '✓ ' : '+ '}
                            {skill}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Custom Skill Input */}
              <div className="pt-2">
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">Add Custom Skill</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customSkillInput}
                    onChange={(e) => setCustomSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomSkill();
                      }
                    }}
                    placeholder="e.g. Solidity, Flutter, PyTorch"
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomSkill}
                    className="px-4 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              </div>

              {/* Experience Highlights / Projects */}
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-2">
                  Experience Highlights (Select all that apply)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {EXPERIENCE_TYPES.map((item) => {
                    const isSelected = experienceSummary.includes(item);
                    return (
                      <button
                        type="button"
                        key={item}
                        onClick={() => toggleExperienceType(item)}
                        className={`p-2.5 rounded-xl border text-xs text-left transition-all ${
                          isSelected
                            ? 'border-emerald-500/70 bg-emerald-500/10 text-emerald-300 shadow-[0_0_16px_-6px_rgba(16,185,129,0.3)]'
                            : 'bg-zinc-950/60 border-white/10 text-zinc-400 hover:border-emerald-500/30'
                        }`}
                      >
                        {isSelected ? '✓ ' : '+ '}
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Professional Links */}
              <div className="space-y-3 pt-2">
                <p className="text-xs font-medium text-zinc-300">Professional Links (Optional)</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="relative">
                    <Github className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
                    <input
                      type="url"
                      value={github}
                      onChange={(e) => setGithub(e.target.value)}
                      placeholder="https://github.com/username"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                    />
                  </div>
                  <div className="relative">
                    <Linkedin className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
                    <input
                      type="url"
                      value={linkedin}
                      onChange={(e) => setLinkedin(e.target.value)}
                      placeholder="https://linkedin.com/in/username"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                    />
                  </div>
                  <div className="relative">
                    <Globe className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
                    <input
                      type="url"
                      value={portfolio}
                      onChange={(e) => setPortfolio(e.target.value)}
                      placeholder="https://yourportfolio.dev"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                    />
                  </div>
                  <div className="relative">
                    <Code2 className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
                    <input
                      type="url"
                      value={leetcode}
                      onChange={(e) => setLeetcode(e.target.value)}
                      placeholder="https://leetcode.com/username"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: REVIEW & FINISH */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold tracking-tight text-zinc-50 flex items-center gap-2">
                  <FileCheck className="w-5 h-5 text-emerald-400" /> Review Your Career Profile
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Everything looks ready! Review your information below or jump back to edit any section.
                </p>
              </div>

              {/* Review Section Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-zinc-950/60 border border-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Account</h4>
                  </div>
                  <p className="text-sm font-semibold text-zinc-100">{user?.name || 'Student'}</p>
                  <p className="text-xs text-zinc-400 mt-0.5">{user?.email}</p>
                </div>

                <div className="p-4 rounded-xl bg-zinc-950/60 border border-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Education</h4>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(2)}
                      className="text-xs text-emerald-400 hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="text-xs font-bold text-zinc-100">
                    {qualification} in {degree || 'Engineering'}
                  </p>
                  <p className="text-xs text-zinc-300 mt-0.5">{institution || 'Institution not specified'}</p>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    Status: {educationStatus} • Class of {graduationYear}
                    {grade ? ` • Grade: ${grade}` : ''}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-zinc-950/60 border border-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Target Job</h4>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(3)}
                      className="text-xs text-emerald-400 hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="text-sm font-bold text-emerald-400">
                    {isCustomRole ? customRoleInput || 'Software Engineer' : targetRole}
                  </p>
                  <p className="text-xs text-zinc-300 mt-1">Goal: {primaryGoal}</p>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    Timeline: {targetTimeline} • Arrangement: {workArrangement} ({employmentType})
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-zinc-950/60 border border-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Skills</h4>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(4)}
                      className="text-xs text-emerald-400 hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="text-xs text-zinc-300 mb-2">Level: {experienceLevel}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedSkills.map((s) => (
                      <span
                        key={s.name}
                        className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300"
                      >
                        {s.name} ({s.proficiency || 'Mid'})
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Footer */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-8 border-t border-white/10 mt-8">
            {currentStep > 2 ? (
              <button
                type="button"
                onClick={handleBack}
                disabled={saving}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-white/15 bg-white/[0.04] text-xs font-semibold text-zinc-200 hover:bg-white/[0.08] hover:border-emerald-500/40 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
            ) : (
              <div className="hidden sm:block" />
            )}

            {currentStep < 5 ? (
              <button
                type="button"
                onClick={handleNext}
                disabled={saving}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_24px_-6px_rgba(16,185,129,0.6)] hover:brightness-110 transition-all"
              >
                {saving ? (
                  <div className="w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    Continue <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleComplete}
                disabled={saving}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_24px_-6px_rgba(16,185,129,0.6)] hover:brightness-110 transition-all"
              >
                {saving ? (
                  <div className="w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" /> Complete Setup &amp; Launch Dashboard
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

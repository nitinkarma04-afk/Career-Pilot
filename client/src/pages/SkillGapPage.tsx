import React, { useState, useEffect } from 'react';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { Target, AlertTriangle, CheckCircle2, Sparkles, RefreshCw, Layers } from 'lucide-react';
import { Badge } from '../components/Badge';
import { SkillBar } from '../components/SkillBar';
import api from '../services/api';
import { SkillGap, JobDescription } from '../types';

export const SkillGapPage: React.FC = () => {
  const [skillGap, setSkillGap] = useState<SkillGap | null>(null);
  const [job, setJob] = useState<JobDescription | null>(null);
  const [jobDescriptionText, setJobDescriptionText] = useState('');
  const [company, setCompany] = useState('InnovateTech');
  const [jobTitle, setJobTitle] = useState('Software Development Engineer');
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [resGap, resJob] = await Promise.all([
        api.get('/skills').catch(() => ({ data: { skillGap: null } })),
        api.get('/jobs').catch(() => ({ data: { job: null } }))
      ]);

      if (resGap.data.skillGap) setSkillGap(resGap.data.skillGap);
      if (resJob.data.job) {
        setJob(resJob.data.job);
        setJobDescriptionText(resJob.data.job.description || '');
        setCompany(resJob.data.job.company || '');
        setJobTitle(resJob.data.job.jobTitle || '');
      }
    } catch (err) {
      console.error('Failed to load skill gap data:', err);
    }
  };

  const handleRunAnalysis = async () => {
    setAnalyzing(true);
    setErrorMsg('');
    try {
      // Save job description only when description text is provided
      if (jobDescriptionText.trim()) {
        const jobRes = await api.post('/jobs', {
          company,
          jobTitle,
          description: jobDescriptionText.trim(),
          requiredSkills: ['React', 'JavaScript', 'SQL', 'DSA'],
          preferredSkills: ['Docker', 'TypeScript', 'System Design']
        });
        if (jobRes.data?.job) {
          setJob(jobRes.data.job);
        }
      }

      // Run skill gap engine
      const res = await api.post('/skills/analyze');
      const updatedGap = res.data?.skillGap;

      if (
        updatedGap &&
        Array.isArray(updatedGap.gapItems) &&
        Array.isArray(updatedGap.highPriorityGaps)
      ) {
        setSkillGap({ ...updatedGap });
      } else {
        await fetchData();
      }
    } catch (err: any) {
      console.error('Skill gap analysis failed:', err);
      setErrorMsg(err.response?.data?.message || 'Skill gap analysis failed. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar title="Skill-Gap Engine" subtitle="Analyze technical proficiency against target job requirements" />

        <main className="p-6 max-w-6xl mx-auto w-full space-y-6">
          {/* Target Job Description Input Card */}
          <div className="p-6 rounded-2xl glass-panel space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Target className="w-5 h-5 text-sky-400" /> Target Job Description Input
              </h3>
              <button
                onClick={handleRunAnalysis}
                disabled={analyzing}
                className="gradient-button px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-brand-500/20"
              >
                {analyzing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <><Sparkles className="w-4 h-4" /> Run Skill-Gap Engine</>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Company Name</label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-brand-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Job Title</label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-brand-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Paste Job Description</label>
              <textarea
                rows={4}
                value={jobDescriptionText}
                onChange={(e) => setJobDescriptionText(e.target.value)}
                placeholder="Paste the target job description requirements here..."
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-brand-400"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          {/* Analysis Results */}
          {skillGap && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* High Priority Gaps */}
                <div className="p-6 rounded-2xl glass-panel space-y-3">
                  <h4 className="text-sm font-bold text-rose-400 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" /> High Priority Missing Skills
                  </h4>
                  <p className="text-xs text-slate-400">Immediate learning required for target role</p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {skillGap.highPriorityGaps.map((gap, i) => (
                      <Badge key={i} variant="High">{gap}</Badge>
                    ))}
                  </div>
                </div>

                {/* Medium Priority Gaps */}
                <div className="p-6 rounded-2xl glass-panel space-y-3">
                  <h4 className="text-sm font-bold text-amber-400 flex items-center gap-2">
                    <Layers className="w-4 h-4" /> Medium Priority Gaps
                  </h4>
                  <p className="text-xs text-slate-400">Needs refinement and practice</p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {skillGap.mediumPriorityGaps.map((gap, i) => (
                      <Badge key={i} variant="Medium">{gap}</Badge>
                    ))}
                  </div>
                </div>

                {/* Strong Matching Skills */}
                <div className="p-6 rounded-2xl glass-panel space-y-3">
                  <h4 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> Strong Matching Skills
                  </h4>
                  <p className="text-xs text-slate-400">Proficiency meets target expectations</p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {skillGap.strongSkills.map((sk, i) => (
                      <Badge key={i} variant="Strong">{sk}</Badge>
                    ))}
                  </div>
                </div>
              </div>

              {/* Detailed Gap Items Table */}
              <div className="p-6 rounded-2xl glass-panel space-y-4">
                <h4 className="text-base font-bold text-white">Skill Gap Breakdown</h4>
                <div className="space-y-4">
                  {skillGap.gapItems.map((item, idx) => (
                    <SkillBar
                      key={idx}
                      name={item.skill}
                      proficiencyLevel={item.currentProficiency}
                      requiredLevel={item.requiredProficiency}
                      priority={item.priority}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { Sparkles, Copy, Check, FileText } from 'lucide-react';

export const ResumeGeneratorPage: React.FC = () => {
  const [role, setRole] = useState('Software Development Engineer');
  const [copied, setCopied] = useState(false);

  const sampleBulletPoints = [
    "Developed high-performance RESTful APIs using Node.js & Express, reducing average response latency by 25%.",
    "Engineered interactive, responsive UI components with React & TypeScript following clean modular component design.",
    "Integrated database indexes in SQL resulting in 40% faster query execution on large datasets.",
    "Utilized Docker to containerize multi-service applications for streamlined local development and cloud deployment."
  ];

  const handleCopy = () => {
    navigator.clipboard.writeText(sampleBulletPoints.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar title="Resume Bullet Generator" subtitle="Generate ATS-optimized resume bullet points tailored to your target role" />

        <main className="p-6 max-w-4xl mx-auto w-full space-y-6">
          <div className="p-6 rounded-2xl glass-panel space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-400" /> AI Resume Bullet Point Assistant
            </h3>
            
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Target Role</label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-brand-400"
              />
            </div>

            <div className="pt-4 border-t border-slate-800">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Recommended Impact Bullets</h4>
                <button
                  onClick={handleCopy}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white flex items-center gap-1.5"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy All'}
                </button>
              </div>

              <div className="space-y-3">
                {sampleBulletPoints.map((bullet, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-200 flex items-start gap-2">
                    <span className="text-brand-400 font-bold">•</span>
                    <span>{bullet}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

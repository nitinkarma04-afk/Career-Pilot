import React from 'react';
import { Badge } from './Badge';

interface SkillBarProps {
  name: string;
  proficiencyLevel: number;
  requiredLevel?: number;
  priority?: 'High' | 'Medium' | 'Low' | 'Strong';
}

export const SkillBar: React.FC<SkillBarProps> = ({ name, proficiencyLevel, requiredLevel = 80, priority }) => {
  const getBarColor = (level: number) => {
    if (level >= 75) return 'bg-gradient-to-r from-emerald-500 to-teal-400';
    if (level >= 50) return 'bg-gradient-to-r from-brand-500 to-sky-400';
    return 'bg-gradient-to-r from-amber-500 to-rose-400';
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-200">{name}</span>
        <div className="flex items-center gap-2">
          {priority && <Badge variant={priority}>{priority}</Badge>}
          <span className="font-mono text-slate-400">{proficiencyLevel}%</span>
        </div>
      </div>
      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden relative">
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${getBarColor(proficiencyLevel)}`}
          style={{ width: `${proficiencyLevel}%` }}
        />
        {requiredLevel && (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-slate-400/60 z-10"
            style={{ left: `${requiredLevel}%` }}
            title={`Required: ${requiredLevel}%`}
          />
        )}
      </div>
    </div>
  );
};

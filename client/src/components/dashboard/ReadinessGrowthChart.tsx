import React, { useState } from 'react';

interface ReadinessGrowthChartProps {
  readinessScore: number;
  roadmapProgress: number;
  currentWeek?: number;
}

interface DataPoint {
  label: string;
  sublabel: string;
  value: number;
}

/**
 * Smooth cubic-bezier SVG area line chart with dynamic active-week highlight,
 * neon-emerald stroke gradient, vertical light-beam drop line, and hover tooltips.
 */
export const ReadinessGrowthChart: React.FC<ReadinessGrowthChartProps> = ({
  readinessScore,
  roadmapProgress,
  currentWeek = 1,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const current = Math.min(100, Math.max(0, readinessScore));
  const activeWeek =
    roadmapProgress === 0 ? 1 : Math.min(3, Math.max(1, currentWeek));

  const startVal = Math.max(6, Math.round(current * 0.25));
  const w1Val =
    activeWeek === 1
      ? current > 0
        ? current
        : 12
      : Math.max(startVal + 6, Math.round(current * 0.55));
  const w2Val =
    activeWeek === 2
      ? current > 0
        ? current
        : Math.max(w1Val + 10, 24)
      : activeWeek < 2
        ? Math.max(w1Val + 12, Math.min(92, Math.round(current + (100 - current) * 0.22)))
        : Math.max(w1Val + 8, Math.round(current * 0.8));
  const w3Val =
    activeWeek === 3
      ? current > 0
        ? current
        : Math.max(w2Val + 10, 38)
      : Math.max(w2Val + 10, Math.min(96, Math.round(current + (100 - current) * 0.45)));
  const targetVal = Math.max(w3Val + 6, Math.min(100, Math.max(85, current + 22)));

  const points: DataPoint[] = [
    { label: 'Start', sublabel: 'Baseline', value: Math.min(100, startVal) },
    {
      label: 'Week 1',
      sublabel: activeWeek === 1 ? 'Current' : 'Completed',
      value: Math.min(100, w1Val),
    },
    {
      label: 'Week 2',
      sublabel:
        activeWeek === 2
          ? 'Current'
          : activeWeek > 2
            ? 'Completed'
            : 'Projected',
      value: Math.min(100, w2Val),
    },
    {
      label: 'Week 3',
      sublabel: activeWeek === 3 ? 'Current' : 'Projected',
      value: Math.min(100, w3Val),
    },
    {
      label: 'Target',
      sublabel: 'Placement Ready',
      value: Math.min(100, targetVal),
    },
  ];

  const width = 520;
  const height = 186;
  const padX = 28;
  const padTop = 22;
  const padBottom = 28;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;

  const coords = points.map((pt, i) => {
    const x = padX + (i / (points.length - 1)) * chartW;
    const y = padTop + chartH - (pt.value / 100) * chartH;
    return { ...pt, x, y };
  });

  // Build smooth cubic bezier path
  const linePath = coords.reduce((acc, pt, idx) => {
    if (idx === 0) return `M ${pt.x},${pt.y}`;
    const prev = coords[idx - 1];
    const cx = (prev.x + pt.x) / 2;
    return `${acc} C ${cx},${prev.y} ${cx},${pt.y} ${pt.x},${pt.y}`;
  }, '');

  const areaPath = `${linePath} L ${coords[coords.length - 1].x},${
    padTop + chartH
  } L ${coords[0].x},${padTop + chartH} Z`;

  const defaultActiveIdx = activeWeek; // 1 => Week 1, 2 => Week 2, 3 => Week 3
  const activeIdx = hoveredIdx !== null ? hoveredIdx : defaultActiveIdx;
  const activePoint = coords[activeIdx];

  return (
    <div className="relative w-full select-none pt-3">
      {/* Interactive Hover Tooltip Bar */}
      <div className="flex items-center justify-between text-[11px] mb-1.5 px-1">
        <span className="inline-flex items-center gap-1.5 text-zinc-300 font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
          {activePoint.label} ({activePoint.sublabel})
        </span>
        <span className="font-bold text-emerald-400 tabular-nums">
          {activePoint.value}/100 Readiness
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-44 overflow-visible"
        role="img"
        aria-label="Placement Readiness Growth Chart"
      >
        <defs>
          <linearGradient id="readinessAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(16, 185, 129, 0.34)" />
            <stop offset="65%" stopColor="rgba(16, 185, 129, 0.08)" />
            <stop offset="100%" stopColor="rgba(16, 185, 129, 0)" />
          </linearGradient>

          <linearGradient id="readinessStrokeGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="55%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#6EE7B7" />
          </linearGradient>

          <linearGradient id="activeBeamGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(52, 211, 153, 0.75)" />
            <stop offset="100%" stopColor="rgba(16, 185, 129, 0)" />
          </linearGradient>
        </defs>

        {/* Horizontal dashed grid lines */}
        {[0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padTop + chartH - ratio * chartH;
          return (
            <line
              key={ratio}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="rgba(255,255,255,0.05)"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
          );
        })}

        {/* Vertical dashed grid lines */}
        {coords.map((pt) => (
          <line
            key={pt.label}
            x1={pt.x}
            y1={padTop}
            x2={pt.x}
            y2={padTop + chartH}
            stroke="rgba(255,255,255,0.05)"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
        ))}

        {/* Emerald Gradient Area Fill */}
        <path d={areaPath} fill="url(#readinessAreaGrad)" />

        {/* Vertical Light-Beam Drop Line under Active Node */}
        <line
          x1={activePoint.x}
          y1={activePoint.y}
          x2={activePoint.x}
          y2={padTop + chartH}
          stroke="url(#activeBeamGrad)"
          strokeWidth="2"
        />

        {/* Smooth Neon-Emerald Line */}
        <path
          d={linePath}
          fill="none"
          stroke="url(#readinessStrokeGrad)"
          strokeWidth="2.75"
          strokeLinecap="round"
        />

        {/* Interactive Milestone Dots & Labels */}
        {coords.map((pt, idx) => {
          const isActive = idx === activeIdx;
          return (
            <g
              key={pt.label}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {/* Invisible hit target */}
              <circle cx={pt.x} cy={pt.y} r="18" fill="transparent" />

              {isActive && (
                <>
                  {/* Outer pulsing emerald halo ring */}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="11"
                    fill="rgba(16, 185, 129, 0.22)"
                    className="motion-safe:animate-ping origin-center"
                    style={{ transformBox: 'fill-box' }}
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="9"
                    fill="rgba(16, 185, 129, 0.24)"
                    stroke="rgba(52, 211, 153, 0.55)"
                    strokeWidth="1"
                  />
                </>
              )}

              <circle
                cx={pt.x}
                cy={pt.y}
                r={isActive ? 4.75 : 3.25}
                fill={isActive ? '#6EE7B7' : '#10B981'}
                stroke="#09090B"
                strokeWidth="2"
              />

              <text
                x={pt.x}
                y={height - 6}
                textAnchor="middle"
                className={`text-[10px] font-medium ${
                  isActive ? 'fill-emerald-300 font-semibold' : 'fill-zinc-500'
                }`}
              >
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

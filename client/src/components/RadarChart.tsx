import React from 'react';

interface AxisData {
  label: string;
  value: number; // 0 to 100
}

interface RadarChartProps {
  data: AxisData[];
  size?: number;
}

export const RadarChart: React.FC<RadarChartProps> = ({ data, size = 260 }) => {
  const center = size / 2;
  const radius = center - 45; // Leave space for labels
  const totalAxes = data.length;

  // Calculate coordinates for a given index and value (0-100)
  const getCoordinates = (index: number, value: number) => {
    const angle = (Math.PI * 2 / totalAxes) * index - Math.PI / 2;
    const r = (value / 100) * radius;
    const x = center + r * Math.cos(angle);
    const y = center + r * Math.sin(angle);
    return { x, y, angle };
  };

  // Concentric polygon grid levels (20%, 40%, 60%, 80%, 100%)
  const levels = [0.2, 0.4, 0.6, 0.8, 1.0];

  // Data polygon points
  const points = data.map((d, i) => {
    const { x, y } = getCoordinates(i, d.value);
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="relative flex items-center justify-center select-none py-2">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Background Grid Polygons */}
        {levels.map((level, levelIdx) => {
          const gridPoints = data.map((_, i) => {
            const angle = (Math.PI * 2 / totalAxes) * i - Math.PI / 2;
            const r = level * radius;
            const x = center + r * Math.cos(angle);
            const y = center + r * Math.sin(angle);
            return `${x},${y}`;
          }).join(' ');

          return (
            <polygon
              key={levelIdx}
              points={gridPoints}
              fill="none"
              stroke="#334155"
              strokeWidth="1"
              strokeDasharray={levelIdx === levels.length - 1 ? 'none' : '2,2'}
            />
          );
        })}

        {/* Axis Lines */}
        {data.map((_, i) => {
          const { x, y } = getCoordinates(i, 100);
          return (
            <line
              key={i}
              x1={center}
              y1={center}
              x2={x}
              y2={y}
              stroke="#334155"
              strokeWidth="1"
            />
          );
        })}

        {/* Filled Data Polygon */}
        <polygon
          points={points}
          fill="rgba(16, 185, 129, 0.25)"
          stroke="#10b981"
          strokeWidth="2.2"
        />

        {/* Data Point Dots */}
        {data.map((d, i) => {
          const { x, y } = getCoordinates(i, d.value);
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r="3.8"
              fill="#34d399"
              stroke="#065f46"
              strokeWidth="2"
            />
          );
        })}

        {/* Axis Labels & Values */}
        {data.map((d, i) => {
          const { angle } = getCoordinates(i, 100);
          const labelRadius = radius + 22;
          const labelX = center + labelRadius * Math.cos(angle);
          const labelY = center + labelRadius * Math.sin(angle);

          // Text alignment based on angle position
          let textAnchor: 'middle' | 'start' | 'end' = 'middle';
          if (Math.abs(Math.cos(angle)) > 0.3) {
            textAnchor = Math.cos(angle) > 0 ? 'start' : 'end';
          }

          return (
            <g key={i}>
              <text
                x={labelX}
                y={labelY - 5}
                textAnchor={textAnchor}
                className="fill-slate-300 text-[11px] font-semibold"
              >
                {d.label}
              </text>
              <text
                x={labelX}
                y={labelY + 8}
                textAnchor={textAnchor}
                className="fill-emerald-400 text-[10px] font-bold"
              >
                {d.value}%
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

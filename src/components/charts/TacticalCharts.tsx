import React, { useState } from 'react';
import { INCIDENT_TIMELINE_SERIES } from '../../data/demoScenario';
import type { AffectedSector } from '../../types/disaster';

interface BarDatum {
  label: string;
  value: number;
  color: string;
  sublabel?: string;
}

export const HorizontalBarChart: React.FC<{
  title: string;
  subtitle: string;
  data: BarDatum[];
}> = ({ title, subtitle, data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-5 transition-colors hover:border-cyan-400/30">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
        </div>
        <span className="font-mono text-xs text-cyan-300 tabular-nums">
          Total: {data.reduce((acc, item) => acc + item.value, 0)}
        </span>
      </div>

      <div className="mt-5 space-y-3.5">
        {data.map((item, idx) => {
          const pct = Math.round((item.value / maxVal) * 100);
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={item.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="group"
            >
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-200">{item.label}</span>
                <span className="font-mono text-slate-300 tabular-nums">
                  {item.value}
                  {item.sublabel ? ` · ${item.sublabel}` : ''}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-sm bg-white/8">
                <div
                  className="h-full transition-all duration-200"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: item.color,
                    opacity: hoveredIdx === null || isHovered ? 1 : 0.6,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ZoneRiskChart: React.FC<{
  sectors: AffectedSector[];
  onSelectSector?: (sectorId: string) => void;
}> = ({ sectors, onSelectSector }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const sorted = [...sectors].sort((a, b) => b.riskScore - a.riskScore);

  const barColor = (sev: AffectedSector['severity']) => {
    if (sev === 'Critical') return '#F97316';
    if (sev === 'High') return '#22D3EE';
    return '#60A5FA';
  };

  return (
    <div className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-5 transition-colors hover:border-cyan-400/30">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-white">
            Zone-Wise Risk Analysis (SIMULATION DATA)
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Composite flood risk score (0–100) and simulated population exposure
          </p>
        </div>
        <span className="font-mono text-xs text-orange-300 tabular-nums">
          {sectors.length} Zones
        </span>
      </div>

      <div className="mt-5 space-y-3.5">
        {sorted.map((sec) => {
          const isHovered = hoveredId === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => onSelectSector?.(sec.id)}
              onMouseEnter={() => setHoveredId(sec.id)}
              onMouseLeave={() => setHoveredId(null)}
              className="block w-full text-left"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-medium text-slate-200">
                  {sec.name}
                </span>
                <span className="shrink-0 font-mono text-slate-300 tabular-nums">
                  Risk {sec.riskScore}/100 · {sec.populationExposed.toLocaleString()} pop
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-sm bg-white/8">
                <div
                  className="h-full transition-all duration-200"
                  style={{
                    width: `${sec.riskScore}%`,
                    backgroundColor: barColor(sec.severity),
                    opacity: hoveredId === null || isHovered ? 1 : 0.65,
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const AssessmentTimelineChart: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState<number>(
    INCIDENT_TIMELINE_SERIES.length - 1
  );

  const width = 520;
  const height = 180;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const maxDetections = 160;

  const points = INCIDENT_TIMELINE_SERIES.map((pt, i) => {
    const x =
      padL + (i / (INCIDENT_TIMELINE_SERIES.length - 1)) * innerW;
    const yDet = padT + innerH - (pt.detectionsLogged / maxDetections) * innerH;
    const yBld =
      padT + innerH - (pt.buildingsAssessed / maxDetections) * innerH;
    return { ...pt, x, yDet, yBld };
  });

  const detPath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.yDet}`)
    .join(' ');
  const bldPath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.yBld}`)
    .join(' ');
  const areaPath = `${detPath} L ${points[points.length - 1].x} ${
    padT + innerH
  } L ${points[0].x} ${padT + innerH} Z`;

  const activePoint = points[activeIndex];

  return (
    <div className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-5 transition-colors hover:border-cyan-400/30">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-white">
            Disaster Assessment Timeline (SIMULATION DATA)
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Simulated detection volume vs buildings graded (UTC)
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-300">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-3 bg-cyan-400" />
            Detections
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-3 bg-orange-400" />
            Buildings
          </span>
        </div>
      </div>

      <div className="mt-4">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full overflow-visible"
          role="img"
          aria-label="Disaster assessment timeline chart"
        >
          <defs>
            <linearGradient id="detAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {[0, 50, 100, 150].map((tick) => {
            const y = padT + innerH - (tick / maxDetections) * innerH;
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="rgba(255,255,255,0.08)"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 font-mono text-[10px] tabular-nums"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          <path d={areaPath} fill="url(#detAreaGrad)" />
          <path
            d={detPath}
            fill="none"
            stroke="#22D3EE"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d={bldPath}
            fill="none"
            stroke="#FB923C"
            strokeWidth="2"
            strokeDasharray="4 3"
            strokeLinejoin="round"
          />

          {points.map((pt, idx) => (
            <g
              key={pt.time}
              className="cursor-pointer"
              onMouseEnter={() => setActiveIndex(idx)}
              onClick={() => setActiveIndex(idx)}
            >
              <line
                x1={pt.x}
                y1={padT}
                x2={pt.x}
                y2={padT + innerH}
                stroke={
                  idx === activeIndex
                    ? 'rgba(34,211,238,0.28)'
                    : 'transparent'
                }
              />
              <circle
                cx={pt.x}
                cy={pt.yDet}
                r={idx === activeIndex ? 5 : 3.5}
                fill="#22D3EE"
                stroke="#061022"
                strokeWidth="1.5"
              />
              <circle
                cx={pt.x}
                cy={pt.yBld}
                r={idx === activeIndex ? 4.5 : 3}
                fill="#FB923C"
                stroke="#061022"
                strokeWidth="1.5"
              />
              <text
                x={pt.x}
                y={height - 6}
                textAnchor="middle"
                className={`font-mono text-[10px] tabular-nums ${
                  idx === activeIndex ? 'fill-white font-semibold' : 'fill-slate-400'
                }`}
              >
                {pt.time}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs text-slate-300 tabular-nums">
        <span>Snapshot: {activePoint.time} UTC</span>
        <span>
          {activePoint.detectionsLogged} detections · {activePoint.buildingsAssessed} buildings ·{' '}
          {activePoint.openRoutesPct}% passable routes
        </span>
      </div>
    </div>
  );
};

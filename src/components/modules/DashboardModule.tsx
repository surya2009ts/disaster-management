import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Building2,
  FolderUp,
  Hospital,
  Route,
  ScanSearch,
  Search,
  ShieldAlert,
  Users,
  Waves,
} from 'lucide-react';
import type {
  AffectedSector,
  BackendConnectionState,
  DamageAssessmentRecord,
  DetectionRecord,
  MediaAsset,
  ModuleId,
  PriorityTier,
  RescueTeam,
  SimulationActivityEvent,
  SpatialFacility,
} from '../../types/disaster';
import { DEMO_SCENARIO_META } from '../../data/demoScenario';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import {
  AssessmentTimelineChart,
  HorizontalBarChart,
  ZoneRiskChart,
} from '../charts/TacticalCharts';

interface DashboardModuleProps {
  backend: BackendConnectionState;
  sectors: AffectedSector[];
  detections: DetectionRecord[];
  assessments: DamageAssessmentRecord[];
  assets: MediaAsset[];
  facilities: SpatialFacility[];
  rescueTeams: RescueTeam[];
  activityFeed: SimulationActivityEvent[];
  onNavigate: (moduleId: ModuleId) => void;
  onOpenSettings: () => void;
}

export const DashboardModule: React.FC<DashboardModuleProps> = ({
  backend,
  sectors,
  detections,
  assessments,
  assets,
  facilities,
  rescueTeams,
  activityFeed,
  onNavigate,
  onOpenSettings,
}) => {
  const [severityFilter, setSeverityFilter] = useState<'All' | PriorityTier>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredSectors = sectors.filter((s) => {
    const matchesSeverity = severityFilter === 'All' || s.severity === severityFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.district.toLowerCase().includes(q) ||
      s.disasterType.toLowerCase().includes(q);
    return matchesSeverity && matchesSearch;
  });

  const totalExposed = sectors.reduce((sum, s) => sum + s.populationExposed, 0);
  const totalDamagedBuildings = sectors.reduce((sum, s) => sum + s.damagedBuildingsCount, 0);
  const totalBlockedRoads = sectors.reduce((sum, s) => sum + s.blockedRoadsCount, 0);
  const maxFloodDepth = Math.max(...sectors.map((s) => s.floodDepthMeters));
  const availableTeamsCount = rescueTeams.filter((t) => t.availability === 'Available').length;
  const hospitalsCount = facilities.filter((f) => f.facilityType === 'Hospital').length;
  const operationalHospitalsCount = facilities.filter(
    (f) => f.facilityType === 'Hospital' && f.status === 'Operational'
  ).length;

  const damageBarData = [
    {
      label: 'Destroyed Structures',
      value: assessments.filter((a) => a.buildingDamage === 'Destroyed').length,
      color: '#EF4444',
      sublabel: 'SIMULATION',
    },
    {
      label: 'Major Building Damage',
      value: assessments.filter((a) => a.buildingDamage === 'Major').length,
      color: '#F97316',
      sublabel: 'SIMULATION',
    },
    {
      label: 'Minor Surface Impact',
      value: assessments.filter((a) => a.buildingDamage === 'Minor').length,
      color: '#22D3EE',
      sublabel: 'SIMULATION',
    },
    {
      label: 'Impassable Roads / Bridges',
      value: assessments.filter((a) => a.roadStatus === 'Impassable').length,
      color: '#FB7185',
      sublabel: 'SIMULATION',
    },
    {
      label: 'Accessible Dry Corridors',
      value: assessments.filter((a) => a.roadStatus === 'Accessible').length,
      color: '#22C55E',
      sublabel: 'SIMULATION',
    },
  ];

  const kpiCards: Array<{
    title: string;
    value: string;
    subtext: string;
    icon: React.ComponentType<{ className?: string }>;
    accentClass: string;
    targetModule: ModuleId;
  }> = [
    {
      title: 'Simulated Population Exposed',
      value: totalExposed.toLocaleString(),
      subtext: `Across ${sectors.length} Adyar zones · SIMULATION DATA`,
      icon: Users,
      accentClass: 'text-cyan-400',
      targetModule: 'interactive-map',
    },
    {
      title: 'Simulated Damaged Buildings',
      value: String(totalDamagedBuildings),
      subtext: `${assessments.filter((a) => a.buildingDamage === 'Destroyed').length} destroyed · SIMULATION DATA`,
      icon: Building2,
      accentClass: 'text-orange-400',
      targetModule: 'damage-assessment',
    },
    {
      title: 'Inaccessible Roads',
      value: String(totalBlockedRoads),
      subtext: 'Kotturpuram Bridge & Canal Bank Rd (Sim.)',
      icon: Route,
      accentClass: 'text-rose-400',
      targetModule: 'interactive-map',
    },
    {
      title: 'Flood Severity',
      value: `${maxFloodDepth.toFixed(1)} m Peak`,
      subtext: `${DEMO_SCENARIO_META.floodSeverityLabel} · SIMULATION DATA`,
      icon: Waves,
      accentClass: 'text-cyan-300',
      targetModule: 'object-detection',
    },
    {
      title: 'Rescue Teams Available',
      value: `${availableTeamsCount} / ${rescueTeams.length}`,
      subtext: `${rescueTeams.filter((t) => t.availability === 'Deployed').length} deployed · SIMULATION DATA`,
      icon: ShieldAlert,
      accentClass: 'text-emerald-400',
      targetModule: 'emergency-planning',
    },
    {
      title: 'Hospitals Available',
      value: `${operationalHospitalsCount} / ${hospitalsCount}`,
      subtext: 'Real Adyar sites · Availability simulated',
      icon: Hospital,
      accentClass: 'text-cyan-400',
      targetModule: 'spatial-analysis',
    },
    {
      title: 'Media Assets Uploaded',
      value: String(assets.length),
      subtext: `${assets.filter((a) => !a.isDemoData).length} user uploads · ${assets.filter((a) => a.isDemoData).length} baseline`,
      icon: FolderUp,
      accentClass: 'text-white',
      targetModule: 'data-collection',
    },
    {
      title: 'AI Detection Results',
      value: String(detections.length),
      subtext: backend.status === 'connected' ? 'FastAPI live enabled' : 'Simulated baseline records',
      icon: ScanSearch,
      accentClass: 'text-orange-300',
      targetModule: 'object-detection',
    },
  ];

  const severityTextClass = (tier: PriorityTier) => {
    if (tier === 'Critical') return 'text-rose-400';
    if (tier === 'High') return 'text-orange-300';
    if (tier === 'Moderate') return 'text-cyan-300';
    return 'text-slate-300';
  };

  return (
    <div className="space-y-6">
      <DemoNoticeBanner
        backend={backend}
        contextNote={DEMO_SCENARIO_META.disclaimer}
        onOpenSettings={onOpenSettings}
      />

      {/* 8 Interactive Dashboard KPI Cards */}
      <section aria-label="Operations Dashboard Metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.title}
                type="button"
                onClick={() => onNavigate(card.targetModule)}
                className="group rounded-lg border border-cyan-400/15 bg-[#0A172D] p-5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-cyan-400/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="truncate font-medium">{card.title}</span>
                  <Icon className={`h-4 w-4 shrink-0 ${card.accentClass}`} />
                </div>
                <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
                  {card.value}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="truncate">{card.subtext}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-cyan-400 opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive Charts + Zone-wise Risk */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <AssessmentTimelineChart />
        <ZoneRiskChart
          sectors={sectors}
          onSelectSector={() => onNavigate('interactive-map')}
        />
      </section>

      {/* Damage Distribution + Live Simulation Activity Feed */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <HorizontalBarChart
            title="Damage & Corridor Accessibility Breakdown"
            subtitle="Graded Adyar simulation buildings, bridges, and arterial lanes"
            data={damageBarData}
          />
        </div>

        <div className="lg:col-span-6 rounded-lg border border-cyan-400/15 bg-[#0A172D] p-5 flex flex-col">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-white">
                Simulation Activity Feed
              </h3>
            </div>
            <span className="font-mono text-xs text-orange-300">
              SIMULATION LOG
            </span>
          </div>

          <div className="mt-3 divide-y divide-white/8 overflow-y-auto max-h-64 pr-1">
            {activityFeed.map((ev) => (
              <div key={ev.id} className="py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      ev.severity === 'critical'
                        ? 'text-rose-400'
                        : ev.severity === 'warning'
                        ? 'text-orange-300'
                        : ev.severity === 'success'
                        ? 'text-emerald-400'
                        : 'text-cyan-300'
                    }`}
                  >
                    {ev.title}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                    {new Date(ev.timestampIso).toISOString().slice(11, 19)} UTC
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {ev.module} · {ev.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Emergency Priority Indicators & Searchable Sector Table */}
      <section className="rounded-lg border border-cyan-400/15 bg-[#0A172D]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Emergency Priority Zones — Adyar, Chennai (SIMULATION DATA)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Ranked by composite flood depth, population exposure, and road isolation
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Adyar zones..."
                className="w-48 rounded-md border border-white/15 bg-[#061022] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                aria-label="Search affected zones"
              />
            </div>

            <div
              className="flex flex-wrap items-center gap-1 rounded-md border border-white/10 bg-[#061022] p-1"
              role="group"
              aria-label="Filter sectors by priority tier"
            >
              {(['All', 'Critical', 'High', 'Moderate'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setSeverityFilter(tier)}
                  className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    severityFilter === tier
                      ? 'bg-white text-[#061022]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-[#071327] text-xs text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">Zone & Coordinates</th>
                <th className="px-4 py-3 font-medium">Priority Indicator</th>
                <th className="px-4 py-3 text-right font-medium">Risk Score</th>
                <th className="px-4 py-3 text-right font-medium">Flood Depth</th>
                <th className="px-4 py-3 text-right font-medium">Sim. Exposed</th>
                <th className="px-4 py-3 text-right font-medium">Sim. Damaged</th>
                <th className="px-5 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8 text-xs sm:text-sm">
              {filteredSectors.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-xs text-slate-400">
                    No Adyar simulation zones match your search or priority filter.
                  </td>
                </tr>
              ) : (
                filteredSectors.map((sector) => (
                  <tr key={sector.id} className="hover:bg-white/4 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-white">{sector.name}</div>
                      <div className="mt-0.5 text-xs text-slate-400">
                        {sector.district} ·{' '}
                        <span className="font-mono tabular-nums">
                          {sector.centerLat.toFixed(4)}, {sector.centerLng.toFixed(4)}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className={`font-semibold ${severityTextClass(sector.severity)}`}>
                        {sector.severity} Priority
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-white tabular-nums">
                      {sector.riskScore}/100
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-cyan-300 tabular-nums">
                      {sector.floodDepthMeters.toFixed(2)} m
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-white tabular-nums">
                      {sector.populationExposed.toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-white tabular-nums">
                      {sector.damagedBuildingsCount}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onNavigate('interactive-map')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-white whitespace-nowrap"
                      >
                        <span>Inspect Map</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

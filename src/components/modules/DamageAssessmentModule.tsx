import React, { useState } from 'react';
import { RefreshCw, Search, ShieldAlert } from 'lucide-react';
import type {
  BackendConnectionState,
  DamageAssessmentRecord,
} from '../../types/disaster';
import { runFastApiDamageAssessment } from '../../services/fastapiClient';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';

interface DamageAssessmentModuleProps {
  backend: BackendConnectionState;
  assessments: DamageAssessmentRecord[];
  onOpenSettings: () => void;
}

export const DamageAssessmentModule: React.FC<DamageAssessmentModuleProps> = ({
  backend,
  assessments,
  onOpenSettings,
}) => {
  const [classFilter, setClassFilter] = useState<
    'All' | 'Building' | 'Road & Bridge'
  >('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(assessments[0]?.id ?? '');
  const [assessing, setAssessing] = useState(false);
  const [apiNotice, setApiNotice] = useState<string | null>(null);

  const filtered = assessments.filter((a) => {
    const matchesClass =
      classFilter === 'All'
        ? true
        : classFilter === 'Building'
        ? a.assetClass === 'Building'
        : a.assetClass === 'Road Segment' || a.assetClass === 'Bridge Span';

    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      a.structureName.toLowerCase().includes(q) ||
      a.sector.toLowerCase().includes(q) ||
      a.structureId.toLowerCase().includes(q);

    return matchesClass && matchesSearch;
  });

  const selectedRecord =
    filtered.find((item) => item.id === selectedId) || filtered[0];

  const handleRunFastApiAssessment = async () => {
    if (backend.status !== 'connected') {
      setApiNotice(
        'FastAPI backend disconnected. Displaying Adyar SIMULATION DATA grading.'
      );
      return;
    }
    setAssessing(true);
    setApiNotice(null);
    const res = await runFastApiDamageAssessment(
      backend.baseUrl,
      selectedRecord?.assetId || 'asset-sat-01'
    );
    setAssessing(false);
    setApiNotice(
      res.ok
        ? `FastAPI /api/v1/damage-assessment returned ${res.data?.assessments.length ?? 0} live structural assessments.`
        : res.error || 'FastAPI damage assessment request failed.'
    );
  };

  const getSeverityLabel = (rec: DamageAssessmentRecord) =>
    rec.buildingDamage || rec.roadStatus || 'Unclassified';

  const getSeverityTextClass = (label: string) => {
    if (label === 'Destroyed' || label === 'Impassable') return 'text-rose-400';
    if (label === 'Major' || label === 'Obstructed') return 'text-orange-300';
    if (label === 'Minor') return 'text-cyan-300';
    return 'text-emerald-400';
  };

  const getBarColor = (pct: number) => {
    if (pct <= 25) return '#EF4444';
    if (pct <= 60) return '#F97316';
    return '#22C55E';
  };

  return (
    <div className="space-y-6">
      <DemoNoticeBanner
        backend={backend}
        contextNote="Structural integrity grades and road passability records reflect Adyar SIMULATION DATA unless live FastAPI POST /api/v1/damage-assessment is connected."
        onOpenSettings={onOpenSettings}
      />

      {/* Summary Counts */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4">
          <p className="text-xs text-slate-400">Destroyed Structures (Sim.)</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-rose-400 tabular-nums">
            {assessments.filter((a) => a.buildingDamage === 'Destroyed').length}
          </p>
        </div>
        <div className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4">
          <p className="text-xs text-slate-400">Major Damage (Sim.)</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-orange-300 tabular-nums">
            {assessments.filter((a) => a.buildingDamage === 'Major').length}
          </p>
        </div>
        <div className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4">
          <p className="text-xs text-slate-400">Impassable Corridors (Sim.)</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-rose-400 tabular-nums">
            {assessments.filter((a) => a.roadStatus === 'Impassable').length}
          </p>
        </div>
        <div className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4">
          <p className="text-xs text-slate-400">Accessible Corridors (Sim.)</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
            {assessments.filter((a) => a.roadStatus === 'Accessible').length}
          </p>
        </div>
      </div>

      {/* Main Split View */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-lg border border-cyan-400/15 bg-[#0A172D]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
            <h2 className="text-base font-semibold text-white">
              Building & Road Damage Ledger (SIMULATION DATA)
            </h2>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search structures..."
                  className="w-40 rounded-md border border-white/15 bg-[#061022] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  aria-label="Search damaged structures"
                />
              </div>

              <div className="flex items-center gap-1 rounded-md border border-white/10 bg-[#061022] p-1">
                {(['All', 'Building', 'Road & Bridge'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setClassFilter(tab)}
                    className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      classFilter === tab
                        ? 'bg-white text-[#061022]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-white/10 bg-[#071327] text-xs text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Structure / Corridor</th>
                  <th className="px-4 py-3 font-medium">Class</th>
                  <th className="px-4 py-3 font-medium">Classification</th>
                  <th className="px-4 py-3 font-medium">Integrity</th>
                  <th className="px-5 py-3 text-right font-medium">Occupants Est.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-xs text-slate-400">
                      No structures match your current search or filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((rec) => {
                    const sevLabel = getSeverityLabel(rec);
                    const active = selectedRecord?.id === rec.id;
                    return (
                      <tr
                        key={rec.id}
                        onClick={() => setSelectedId(rec.id)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-cyan-400/10' : 'hover:bg-white/4'
                        }`}
                      >
                        <td className="px-5 py-3.5">
                          <div className="font-medium text-white">
                            {rec.structureName}
                          </div>
                          <div className="mt-0.5 font-mono text-xs text-slate-400 tabular-nums">
                            {rec.structureId} · {rec.sector}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-300 whitespace-nowrap">
                          {rec.assetClass}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className={`font-semibold ${getSeverityTextClass(sevLabel)}`}>
                            {sevLabel}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-20 overflow-hidden rounded-sm bg-white/10">
                              <div
                                className="h-full"
                                style={{
                                  width: `${rec.structuralIntegrityPct}%`,
                                  backgroundColor: getBarColor(
                                    rec.structuralIntegrityPct
                                  ),
                                }}
                              />
                            </div>
                            <span className="font-mono text-xs text-slate-200 tabular-nums">
                              {rec.structuralIntegrityPct}%
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono text-white tabular-nums">
                          {rec.estimatedAffectedOccupants}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Assessment Detail */}
        <aside className="lg:col-span-4 rounded-lg border border-cyan-400/15 bg-[#0A172D] p-5 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-2 text-cyan-300 font-medium">
              <ShieldAlert className="h-4 w-4" />
              <span>Structural Assessment Detail</span>
            </span>
            <span className="font-mono text-[11px] text-orange-300">
              SIMULATION
            </span>
          </div>

          {selectedRecord ? (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold text-white">
                  {selectedRecord.structureName}
                </h3>
                <p className="mt-1 font-mono text-xs text-slate-400 tabular-nums">
                  {selectedRecord.structureId} · Assessed{' '}
                  {new Date(selectedRecord.assessedAt).toUTCString()}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 border-y border-white/10 py-3.5 text-xs">
                <div>
                  <span className="text-slate-400">Damage Grade</span>
                  <p
                    className={`mt-1 text-sm font-semibold ${getSeverityTextClass(
                      getSeverityLabel(selectedRecord)
                    )}`}
                  >
                    {getSeverityLabel(selectedRecord)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Integrity Index</span>
                  <p className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
                    {selectedRecord.structuralIntegrityPct}%
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Latitude</span>
                  <p className="mt-1 font-mono text-slate-200 tabular-nums">
                    {selectedRecord.latitude.toFixed(6)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Longitude</span>
                  <p className="mt-1 font-mono text-slate-200 tabular-nums">
                    {selectedRecord.longitude.toFixed(6)}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-medium text-slate-300">
                  Engineering Summary (SIMULATION DATA)
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {selectedRecord.summary}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void handleRunFastApiAssessment()}
                disabled={assessing}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-cyan-400/30 bg-cyan-400/10 px-3 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-400/20 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${assessing ? 'animate-spin' : ''}`} />
                <span>
                  {assessing
                    ? 'Calling FastAPI...'
                    : 'Trigger FastAPI /api/v1/damage-assessment'}
                </span>
              </button>

              {apiNotice && (
                <p className="rounded-md border border-orange-400/30 bg-orange-950/25 p-2.5 text-xs text-orange-200">
                  {apiNotice}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-4 text-xs text-slate-400">
              Select a structure from the table to view details.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
};

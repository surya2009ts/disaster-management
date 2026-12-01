import React, { useMemo, useState } from 'react';
import { Eye, EyeOff, RefreshCw, ScanSearch, Search } from 'lucide-react';
import type {
  BackendConnectionState,
  DetectionCategory,
  DetectionRecord,
  MediaAsset,
  PriorityTier,
} from '../../types/disaster';
import { runFastApiDetection } from '../../services/fastapiClient';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';

interface ObjectDetectionModuleProps {
  backend: BackendConnectionState;
  assets: MediaAsset[];
  detections: DetectionRecord[];
  selectedAssetId: string;
  onSelectAssetId: (id: string) => void;
  onOpenSettings: () => void;
}

const CATEGORY_COLORS: Record<
  DetectionCategory,
  { stroke: string; text: string; label: string }
> = {
  flood: { stroke: '#22D3EE', text: 'text-cyan-300', label: 'Flood' },
  person: { stroke: '#60A5FA', text: 'text-sky-300', label: 'Human' },
  vehicle: { stroke: '#FB923C', text: 'text-orange-300', label: 'Vehicle' },
  building: { stroke: '#EF4444', text: 'text-rose-300', label: 'Building Damage' },
  infrastructure: { stroke: '#22C55E', text: 'text-emerald-300', label: 'Road / Infra' },
};

export const ObjectDetectionModule: React.FC<ObjectDetectionModuleProps> = ({
  backend,
  assets,
  detections,
  selectedAssetId,
  onSelectAssetId,
  onOpenSettings,
}) => {
  const imageAssets = useMemo(
    () => assets.filter((a) => a.sourceType !== 'uav-video'),
    [assets]
  );

  const activeAsset =
    imageAssets.find((a) => a.id === selectedAssetId) || imageAssets[0];

  const [categoryFilter, setCategoryFilter] = useState<'all' | DetectionCategory>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | PriorityTier>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [minConfidence, setMinConfidence] = useState<number>(0.75);
  const [showOverlays, setShowOverlays] = useState<boolean>(true);
  const [focusedDetectionId, setFocusedDetectionId] = useState<string | null>(null);

  const [runningLiveDetect, setRunningLiveDetect] = useState(false);
  const [liveStatusMsg, setLiveStatusMsg] = useState<string | null>(null);
  const [liveDetectionsByAsset, setLiveDetectionsByAsset] = useState<
    Record<string, DetectionRecord[]>
  >({});

  const mergedAssetDetections = useMemo(() => {
    if (!activeAsset) return [];
    const live = liveDetectionsByAsset[activeAsset.id];
    const base = live ?? detections.filter((d) => d.assetId === activeAsset.id);
    const q = searchQuery.trim().toLowerCase();

    return base.filter((d) => {
      if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
      if (severityFilter !== 'all' && d.severity !== severityFilter) return false;
      if (d.confidence < minConfidence) return false;
      if (
        q &&
        !d.label.toLowerCase().includes(q) &&
        !d.detectionType.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    activeAsset,
    liveDetectionsByAsset,
    detections,
    categoryFilter,
    severityFilter,
    minConfidence,
    searchQuery,
  ]);

  const countsByCategory = useMemo(() => {
    if (!activeAsset) {
      return { flood: 0, person: 0, vehicle: 0, building: 0, infrastructure: 0 };
    }
    const base =
      liveDetectionsByAsset[activeAsset.id] ??
      detections.filter((d) => d.assetId === activeAsset.id);
    return {
      flood: base.filter((d) => d.category === 'flood').length,
      person: base.filter((d) => d.category === 'person').length,
      vehicle: base.filter((d) => d.category === 'vehicle').length,
      building: base.filter((d) => d.category === 'building').length,
      infrastructure: base.filter((d) => d.category === 'infrastructure').length,
    };
  }, [activeAsset, liveDetectionsByAsset, detections]);

  const handleRunLiveDetection = async () => {
    if (!activeAsset) return;
    if (backend.status !== 'connected') {
      setLiveStatusMsg(
        'FastAPI backend is disconnected. Showing pre-computed SIMULATION DATA annotations only.'
      );
      return;
    }

    setRunningLiveDetect(true);
    setLiveStatusMsg(null);
    const res = await runFastApiDetection(backend.baseUrl, activeAsset.id);
    setRunningLiveDetect(false);

    if (!res.ok || !res.data) {
      setLiveStatusMsg(res.error || 'FastAPI /api/v1/detect call failed.');
      return;
    }

    const mapped: DetectionRecord[] = res.data.detections.map((item) => ({
      id: item.id,
      assetId: activeAsset.id,
      category: item.category,
      detectionType:
        item.category === 'flood'
          ? 'Flood Detection'
          : item.category === 'person'
          ? 'Human Detection'
          : item.category === 'vehicle'
          ? 'Vehicle Detection'
          : item.category === 'building'
          ? 'Building Damage'
          : 'Infrastructure Classification',
      label: item.label,
      confidence: item.confidence,
      severity: item.confidence > 0.9 ? 'Critical' : 'High',
      bbox: item.bbox,
      latitude: activeAsset.georef.latitude,
      longitude: activeAsset.georef.longitude,
      timestampIso: new Date().toISOString(),
      damageLevel: item.damage_level as DetectionRecord['damageLevel'],
      isDemoData: false,
      modelSource: `Live FastAPI (${res.data?.model_name || 'CV Model'})`,
    }));

    setLiveDetectionsByAsset((prev) => ({ ...prev, [activeAsset.id]: mapped }));
    setLiveStatusMsg(
      `Received ${mapped.length} live model predictions from FastAPI POST /api/v1/detect.`
    );
  };

  return (
    <div className="space-y-6">
      <DemoNoticeBanner
        backend={backend}
        contextNote="Covers Flood, Human, Vehicle, Building Damage, Road Blockage, and Infrastructure Classification. Simulated annotations are explicitly separated from live FastAPI model predictions."
        onOpenSettings={onOpenSettings}
      />

      {/* Detection Controls Toolbar */}
      <section className="space-y-3 rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <select
              id="detection-asset-select"
              aria-label="Select Imagery Frame"
              value={activeAsset?.id || ''}
              onChange={(e) => {
                onSelectAssetId(e.target.value);
                setFocusedDetectionId(null);
              }}
              className="rounded-md border border-white/15 bg-[#061022] px-3 py-2 text-xs font-medium text-white focus:border-cyan-400 focus:outline-none"
            >
              {imageAssets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title} {a.isDemoData ? '(SIMULATION)' : '(Uploaded)'}
                </option>
              ))}
            </select>

            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter detections..."
                className="w-44 rounded-md border border-white/15 bg-[#061022] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                aria-label="Search detection labels"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-300 tabular-nums">
              <span>Confidence ≥ {Math.round(minConfidence * 100)}%</span>
              <input
                type="range"
                min={0.5}
                max={0.95}
                step={0.05}
                value={minConfidence}
                onChange={(e) => setMinConfidence(Number(e.target.value))}
                className="w-24 accent-cyan-400"
              />
            </label>

            <button
              type="button"
              onClick={() => setShowOverlays((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10 whitespace-nowrap"
            >
              {showOverlays ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Hide Boxes</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Show Boxes</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleRunLiveDetection()}
              disabled={runningLiveDetect}
              className="inline-flex items-center gap-1.5 rounded-md bg-white px-3.5 py-1.5 text-xs font-semibold text-[#061022] hover:bg-cyan-100 disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${runningLiveDetect ? 'animate-spin' : ''}`}
              />
              <span>
                {runningLiveDetect
                  ? 'Running /api/v1/detect...'
                  : 'Run FastAPI Detection'}
              </span>
            </button>
          </div>
        </div>

        {/* Category & Severity Filter Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
          <div
            className="flex flex-wrap items-center gap-1 rounded-md border border-white/10 bg-[#061022] p-1"
            role="group"
            aria-label="Filter detection classes"
          >
            {(
              [
                { id: 'all', label: 'All Types' },
                { id: 'flood', label: `Flood (${countsByCategory.flood})` },
                { id: 'person', label: `Human (${countsByCategory.person})` },
                { id: 'vehicle', label: `Vehicle (${countsByCategory.vehicle})` },
                { id: 'building', label: `Building (${countsByCategory.building})` },
                {
                  id: 'infrastructure',
                  label: `Roads & Infra (${countsByCategory.infrastructure})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  categoryFilter === tab.id
                    ? 'bg-white text-[#061022]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-md border border-white/10 bg-[#061022] p-1">
            {(['all', 'Critical', 'High', 'Moderate', 'Low'] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`rounded-sm px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                  severityFilter === sev
                    ? 'bg-cyan-400 text-[#061022]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {sev === 'all' ? 'All Severities' : sev}
              </button>
            ))}
          </div>
        </div>

        {liveStatusMsg && (
          <div className="rounded-md border border-orange-400/30 bg-orange-950/25 px-3.5 py-2 text-xs text-orange-200">
            {liveStatusMsg}
          </div>
        )}
      </section>

      {/* Visual Inspection Viewport + Detection Table */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7 rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-white">{activeAsset?.title}</span>
            <span className="font-mono text-orange-300 tabular-nums">
              {liveDetectionsByAsset[activeAsset?.id || '']
                ? 'LIVE FASTAPI PREDICTION'
                : activeAsset?.isDemoData
                ? 'SIMULATION DATA · Pre-computed Annotations'
                : 'Awaiting FastAPI /api/v1/detect'}
            </span>
          </div>

          {activeAsset ? (
            <div className="relative aspect-video w-full overflow-hidden rounded-md border border-white/10 bg-[#050C1A]">
              <img
                src={activeAsset.previewUrl}
                alt={activeAsset.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />

              {showOverlays &&
                mergedAssetDetections.map((det) => {
                  const style = CATEGORY_COLORS[det.category];
                  const isFocused = focusedDetectionId === det.id;
                  return (
                    <button
                      key={det.id}
                      type="button"
                      onClick={() =>
                        setFocusedDetectionId(isFocused ? null : det.id)
                      }
                      style={{
                        left: `${det.bbox.x}%`,
                        top: `${det.bbox.y}%`,
                        width: `${det.bbox.w}%`,
                        height: `${det.bbox.h}%`,
                        borderColor: style.stroke,
                        backgroundColor: isFocused
                          ? 'rgba(34,211,238,0.16)'
                          : 'rgba(5,12,26,0.16)',
                      }}
                      className="absolute border-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      aria-label={`${det.label} (${Math.round(det.confidence * 100)}%)`}
                    >
                      <span
                        style={{ backgroundColor: style.stroke }}
                        className="inline-block max-w-full truncate px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#050C1A] tabular-nums"
                      >
                        {det.label} · {Math.round(det.confidence * 100)}%
                      </span>
                    </button>
                  );
                })}

              {!activeAsset.isDemoData && mergedAssetDetections.length === 0 && (
                <div className="absolute inset-x-4 bottom-4 rounded-md border border-orange-400/35 bg-[#050C1A]/90 px-4 py-3 text-xs text-orange-200 backdrop-blur-xs">
                  Demo Mode does not fabricate detections for uploaded files. Connect your Python FastAPI backend and click "Run FastAPI Detection" for real inference.
                </div>
              )}
            </div>
          ) : (
            <div className="flex aspect-video items-center justify-center rounded-md border border-white/10 bg-[#061022] text-xs text-slate-400">
              No image frame available.
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-5 text-xs text-slate-300">
            {(Object.keys(CATEGORY_COLORS) as DetectionCategory[]).map((cat) => (
              <span key={cat} className="inline-flex items-center gap-2">
                <span
                  className="inline-block h-2.5 w-2.5 border"
                  style={{ borderColor: CATEGORY_COLORS[cat].stroke }}
                />
                <span>{CATEGORY_COLORS[cat].label}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Detections Log */}
        <div className="xl:col-span-5 rounded-lg border border-cyan-400/15 bg-[#0A172D] flex flex-col">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
            <div className="flex items-center gap-2">
              <ScanSearch className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-white">
                Detection Results ({mergedAssetDetections.length})
              </h3>
            </div>
            <span className="text-xs text-slate-400">Click row to highlight</span>
          </div>

          {mergedAssetDetections.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <p className="text-sm font-medium text-white">
                {activeAsset?.isDemoData
                  ? 'No detections match current filters'
                  : 'Live FastAPI Detection Required'}
              </p>
              <p className="mt-1.5 max-w-xs text-xs text-slate-400">
                {activeAsset?.isDemoData
                  ? 'Adjust the confidence slider, severity filter, or search query.'
                  : 'Connect FastAPI POST /api/v1/detect to run real AI detection on uploaded imagery.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/8 overflow-y-auto max-h-[460px]">
              {mergedAssetDetections.map((det) => {
                const catStyle = CATEGORY_COLORS[det.category];
                const isFocused = focusedDetectionId === det.id;
                return (
                  <button
                    key={det.id}
                    type="button"
                    onClick={() =>
                      setFocusedDetectionId(isFocused ? null : det.id)
                    }
                    className={`w-full px-4 py-3 text-left transition-colors hover:bg-white/5 ${
                      isFocused ? 'bg-cyan-400/10' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">
                        {det.label}
                      </span>
                      <span className="font-mono text-xs text-cyan-300 tabular-nums">
                        {Math.round(det.confidence * 100)}%
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className={catStyle.text}>{det.detectionType}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          det.severity === 'Critical'
                            ? 'text-rose-400 font-medium'
                            : det.severity === 'High'
                            ? 'text-orange-300 font-medium'
                            : 'text-slate-300'
                        }
                      >
                        {det.severity}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {det.isDemoData ? 'SIMULATION DATA' : 'Live Prediction'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

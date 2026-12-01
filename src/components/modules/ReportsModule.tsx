import React, { useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Pause,
  Play,
  RotateCcw,
  Video,
} from 'lucide-react';
import type {
  AffectedSector,
  BackendConnectionState,
  DamageAssessmentRecord,
  DetectionRecord,
  MediaAsset,
  RescueMission,
  RescueTeam,
  SpatialFacility,
} from '../../types/disaster';
import {
  buildCsvPayload,
  buildGeoJsonPayload,
  DEMO_SCENARIO_META,
  DEMO_VIDEO_KEYFRAMES,
} from '../../data/demoScenario';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { HorizontalBarChart, ZoneRiskChart } from '../charts/TacticalCharts';

interface ReportsModuleProps {
  backend: BackendConnectionState;
  detections: DetectionRecord[];
  sectors: AffectedSector[];
  assessments: DamageAssessmentRecord[];
  facilities: SpatialFacility[];
  rescueTeams: RescueTeam[];
  missions: RescueMission[];
  assets: MediaAsset[];
  onExportLogged?: (format: 'PDF' | 'CSV' | 'GeoJSON') => void;
  onOpenSettings: () => void;
}

export const ReportsModule: React.FC<ReportsModuleProps> = ({
  backend,
  detections,
  sectors,
  assessments,
  facilities,
  rescueTeams,
  missions,
  assets,
  onExportLogged,
  onOpenSettings,
}) => {
  const [previewFormat, setPreviewFormat] = useState<'geojson' | 'csv'>('geojson');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [selectedUserVideoId, setSelectedUserVideoId] = useState<string>('demo-feed');

  const userVideos = useMemo(
    () => assets.filter((a) => a.sourceType === 'uav-video'),
    [assets]
  );

  const totalDemoDuration = 16;

  useEffect(() => {
    if (!isPlaying || selectedUserVideoId !== 'demo-feed') return;
    const interval = setInterval(() => {
      setCurrentSec((prev) => {
        if (prev + 0.5 >= totalDemoDuration) {
          setIsPlaying(false);
          return totalDemoDuration;
        }
        return prev + 0.5;
      });
    }, 500);
    return () => clearInterval(interval);
  }, [isPlaying, selectedUserVideoId]);

  const activeKeyframe = useMemo(() => {
    let chosen = DEMO_VIDEO_KEYFRAMES[0];
    for (const kf of DEMO_VIDEO_KEYFRAMES) {
      if (currentSec >= kf.timestampSec) {
        chosen = kf;
      }
    }
    return chosen;
  }, [currentSec]);

  const activeDemoFrameImage =
    currentSec >= 12
      ? '/src/assets/images/uav_corridor_recon_1796098706748.jpg'
      : '/src/assets/images/uav_drone_damage_survey_1796098705443.jpg';

  const geoJsonString = useMemo(
    () =>
      JSON.stringify(
        buildGeoJsonPayload(detections, sectors, facilities),
        null,
        2
      ),
    [detections, sectors, facilities]
  );

  const csvString = useMemo(
    () => buildCsvPayload(detections, sectors),
    [detections, sectors]
  );

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = () => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    let y = 48;

    const totalExposed = sectors.reduce((s, z) => s + z.populationExposed, 0);
    const totalDamaged = sectors.reduce((s, z) => s + z.damagedBuildingsCount, 0);
    const totalBlocked = sectors.reduce((s, z) => s + z.blockedRoadsCount, 0);
    const maxFlood = Math.max(...sectors.map((s) => s.floodDepthMeters));

    // Header band
    doc.setFillColor(6, 16, 34);
    doc.rect(0, 0, pageW, 84, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text('Disaster Rescue AI — Simulation Assessment Report', 40, 36);
    doc.setFontSize(10);
    doc.setTextColor(34, 211, 238);
    doc.text(
      `Scenario: Adyar, Chennai Flood Simulation (${DEMO_SCENARIO_META.id})`,
      40,
      56
    );
    doc.setTextColor(251, 146, 60);
    doc.text(
      `SIMULATION DATA ONLY · Generated ${new Date().toISOString()}`,
      40,
      72
    );

    y = 108;
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(9);
    const disclaimerLines = doc.splitTextToSize(
      DEMO_SCENARIO_META.disclaimer,
      pageW - 80
    );
    doc.text(disclaimerLines, 40, y);
    y += disclaimerLines.length * 12 + 12;

    // 1. Disaster Overview & Flood Severity
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('1. Disaster Overview & Flood Severity (SIMULATION DATA)', 40, y);
    y += 16;
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    doc.text(
      `Simulated Exposed Population: ${totalExposed.toLocaleString()}   |   Peak Flood Depth: ${maxFlood.toFixed(2)} m`,
      40,
      y
    );
    y += 15;
    doc.text(
      `Simulated Damaged Buildings: ${totalDamaged}   |   Inaccessible Roads: ${totalBlocked}   |   Detections Logged: ${detections.length}`,
      40,
      y
    );
    y += 24;

    // 2. Zone-wise Risk Assessment Chart (Vector bars inside PDF)
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('2. Zone-Wise Risk Classification & Population Exposure', 40, y);
    y += 18;
    doc.setFontSize(9);

    sectors.forEach((sec) => {
      doc.setTextColor(30, 41, 59);
      doc.text(
        `${sec.name} (${sec.severity} · Risk ${sec.riskScore}/100 · ${sec.populationExposed.toLocaleString()} pop.)`,
        40,
        y
      );
      y += 6;
      doc.setFillColor(226, 232, 240);
      doc.rect(40, y, 360, 7, 'F');
      if (sec.severity === 'Critical') {
        doc.setFillColor(239, 68, 68);
      } else if (sec.severity === 'High') {
        doc.setFillColor(249, 115, 22);
      } else {
        doc.setFillColor(6, 182, 212);
      }
      doc.rect(40, y, Math.round((sec.riskScore / 100) * 360), 7, 'F');
      y += 18;
    });

    y += 8;

    // 3. Damage Statistics & AI Detection Summary
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('3. Damage Statistics & AI Detection Summary (SIMULATION DATA)', 40, y);
    y += 16;
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    doc.text(
      `Destroyed Buildings: ${assessments.filter((a) => a.buildingDamage === 'Destroyed').length}   |   Major Damage: ${assessments.filter((a) => a.buildingDamage === 'Major').length}   |   Impassable Roads: ${assessments.filter((a) => a.roadStatus === 'Impassable').length}`,
      40,
      y
    );
    y += 14;
    doc.text(
      `Detections: Flood (${detections.filter((d) => d.category === 'flood').length}), Humans (${detections.filter((d) => d.category === 'person').length}), Vehicles (${detections.filter((d) => d.category === 'vehicle').length}), Buildings (${detections.filter((d) => d.category === 'building').length}), Roads/Infra (${detections.filter((d) => d.category === 'infrastructure').length})`,
      40,
      y
    );
    y += 24;

    // 4. Rescue Operations & Hospitals Summary
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('4. Rescue Operations & Hospital Summary (SIMULATION DATA)', 40, y);
    y += 16;
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    doc.text(
      `Rescue Teams: ${rescueTeams.length} total (${rescueTeams.filter((t) => t.availability === 'Available').length} available, ${rescueTeams.filter((t) => t.availability === 'Deployed').length} deployed)`,
      40,
      y
    );
    y += 14;
    doc.text(
      `Missions: ${missions.filter((m) => m.status === 'In Progress').length} In Progress, ${missions.filter((m) => m.status === 'Pending').length} Pending, ${missions.filter((m) => m.status === 'Completed').length} Completed`,
      40,
      y
    );
    y += 16;

    missions.slice(0, 5).forEach((m) => {
      if (y > 760) {
        doc.addPage();
        y = 48;
      }
      doc.text(
        `- [${m.priority}] ${m.title} (${m.status}, ${m.progressPct}%)`,
        48,
        y
      );
      y += 14;
    });

    y += 10;
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'Note: Real Adyar, Chennai hospital locations are used; live hospital bed availability and disaster impacts are simulated.',
      40,
      y
    );

    doc.save('adyar_chennai_flood_simulation_report.pdf');
    onExportLogged?.('PDF');
  };

  const detectionBarData = [
    {
      label: 'Flood Detection',
      value: detections.filter((d) => d.category === 'flood').length,
      color: '#22D3EE',
    },
    {
      label: 'Human Detection',
      value: detections.filter((d) => d.category === 'person').length,
      color: '#60A5FA',
    },
    {
      label: 'Vehicle Detection',
      value: detections.filter((d) => d.category === 'vehicle').length,
      color: '#FB923C',
    },
    {
      label: 'Building Damage',
      value: detections.filter((d) => d.category === 'building').length,
      color: '#EF4444',
    },
    {
      label: 'Road & Infra',
      value: detections.filter((d) => d.category === 'infrastructure').length,
      color: '#22C55E',
    },
  ];

  const activeUserVideo = userVideos.find((v) => v.id === selectedUserVideoId);

  return (
    <div className="space-y-6">
      <DemoNoticeBanner
        backend={backend}
        contextNote="Generate downloadable PDF, CSV, and GeoJSON simulation reports containing disaster overview, exposed population, damage stats, rescue summaries, and risk analytics."
        onOpenSettings={onOpenSettings}
      />

      {/* Analytics Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ZoneRiskChart sectors={sectors} />
        <HorizontalBarChart
          title="AI Detection Summary by Class (SIMULATION DATA)"
          subtitle="Counts across Adyar simulation baseline and live predictions"
          data={detectionBarData}
        />
      </section>

      {/* Export Controls & Payload Preview */}
      <section className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Downloadable Simulation Reports (PDF, CSV, GeoJSON)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
              Includes overview, affected population, damage stats, flood severity, rescue operations, and risk charts
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2 text-xs font-semibold text-[#061022] hover:bg-cyan-100 whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Download PDF Report</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerDownload(
                  csvString,
                  'adyar_chennai_flood_simulation.csv',
                  'text/csv;charset=utf-8;'
                );
                onExportLogged?.('CSV');
              }}
              className="inline-flex items-center gap-2 rounded-md border border-cyan-400/35 bg-cyan-400/15 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/25 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerDownload(
                  geoJsonString,
                  'adyar_chennai_flood_simulation.geojson',
                  'application/geo+json'
                );
                onExportLogged?.('GeoJSON');
              }}
              className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/8 px-4 py-2 text-xs font-semibold text-white hover:bg-white/15 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download GeoJSON</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewFormat('geojson')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              previewFormat === 'geojson'
                ? 'bg-white text-[#061022]'
                : 'border border-white/15 text-slate-300 hover:text-white'
            }`}
          >
            <FileJson className="h-3.5 w-3.5" />
            <span>GeoJSON Preview</span>
          </button>

          <button
            type="button"
            onClick={() => setPreviewFormat('csv')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              previewFormat === 'csv'
                ? 'bg-white text-[#061022]'
                : 'border border-white/15 text-slate-300 hover:text-white'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>CSV Preview</span>
          </button>
        </div>

        <pre className="mt-3 max-h-64 overflow-auto rounded-md border border-white/10 bg-[#050C1A] p-4 font-mono text-xs leading-relaxed text-slate-200">
          {previewFormat === 'geojson' ? geoJsonString : csvString}
        </pre>
      </section>

      {/* Annotated UAV Video Section */}
      <section className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <Video className="h-4 w-4 text-cyan-400" />
            <div>
              <h3 className="text-base font-semibold text-white">
                Annotated UAV Reconnaissance Video (SIMULATION DATA)
              </h3>
              <p className="text-xs text-slate-400">
                Synchronized bounding boxes and flight telemetry overlay
              </p>
            </div>
          </div>

          {userVideos.length > 0 && (
            <select
              value={selectedUserVideoId}
              onChange={(e) => {
                setSelectedUserVideoId(e.target.value);
                setIsPlaying(false);
              }}
              className="rounded-md border border-white/15 bg-[#061022] px-3 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
              aria-label="Select UAV video feed"
            >
              <option value="demo-feed">
                Demo Annotated UAV Flight Feed (Adyar Simulation)
              </option>
              {userVideos.map((v) => (
                <option key={v.id} value={v.id}>
                  Uploaded Video: {v.title}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="mt-4">
          {selectedUserVideoId !== 'demo-feed' && activeUserVideo ? (
            <div className="space-y-3">
              <video
                src={activeUserVideo.previewUrl}
                controls
                className="aspect-video w-full rounded-md border border-white/10 bg-black"
              />
              <p className="text-xs text-orange-300">
                Playing user-uploaded video ({activeUserVideo.filename}). Connect FastAPI /api/v1/detect to generate frame-by-frame bounding boxes for uploaded video streams.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative aspect-video w-full overflow-hidden rounded-md border border-white/10 bg-[#050C1A]">
                <img
                  src={activeDemoFrameImage}
                  alt={activeKeyframe.frameLabel}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out"
                  style={{
                    transform: `scale(${1 + (currentSec % 4) * 0.015})`,
                  }}
                />

                <div className="absolute inset-x-0 top-0 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-b from-black/85 via-black/45 to-transparent px-4 py-3 font-mono text-xs text-white tabular-nums">
                  <span>{activeKeyframe.frameLabel}</span>
                  <span>
                    ALT {activeKeyframe.altitudeM}m · HDG {activeKeyframe.headingDeg}° ·{' '}
                    {activeKeyframe.latitude.toFixed(5)},{' '}
                    {activeKeyframe.longitude.toFixed(5)}
                  </span>
                </div>

                {activeKeyframe.detections.map((det) => {
                  const boxColor =
                    det.category === 'building'
                      ? '#EF4444'
                      : det.category === 'vehicle'
                      ? '#FB923C'
                      : det.category === 'person'
                      ? '#60A5FA'
                      : '#22C55E';
                  return (
                    <div
                      key={det.id}
                      style={{
                        left: `${det.bbox.x}%`,
                        top: `${det.bbox.y}%`,
                        width: `${det.bbox.w}%`,
                        height: `${det.bbox.h}%`,
                        borderColor: boxColor,
                      }}
                      className="absolute border-2 bg-black/10"
                    >
                      <span
                        style={{ backgroundColor: boxColor }}
                        className="inline-block px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#050C1A] tabular-nums"
                      >
                        {det.label} · {Math.round(det.confidence * 100)}%
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-4 rounded-md border border-white/10 bg-[#061022] px-4 py-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (currentSec >= totalDemoDuration) setCurrentSec(0);
                    setIsPlaying((p) => !p);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-sm bg-white px-3 py-1.5 text-xs font-semibold text-[#061022] hover:bg-cyan-100 whitespace-nowrap"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>Play Annotated Feed</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setCurrentSec(0);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restart</span>
                </button>

                <input
                  type="range"
                  min={0}
                  max={totalDemoDuration}
                  step={0.5}
                  value={currentSec}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setCurrentSec(Number(e.target.value));
                  }}
                  aria-label="Scrub UAV video timeline"
                  className="flex-1 accent-cyan-400"
                />

                <span className="font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                  00:{String(Math.floor(currentSec)).padStart(2, '0')} / 00:
                  {String(totalDemoDuration).padStart(2, '0')}
                </span>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, Map as MapIcon, ZoomIn, ZoomOut } from 'lucide-react';
import type {
  AffectedSector,
  BackendConnectionState,
  DamageAssessmentRecord,
  EmergencyPlanItem,
  RescueTeam,
  SpatialFacility,
  TacticalRoute,
} from '../../types/disaster';
import {
  ADYAR_FLOOD_CORRIDOR_POLYGON,
  ADYAR_MAP_CENTER,
  ADYAR_RIVER_COORDINATES,
} from '../../data/demoScenario';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';

interface InteractiveMapModuleProps {
  backend: BackendConnectionState;
  sectors: AffectedSector[];
  facilities: SpatialFacility[];
  routes: TacticalRoute[];
  assessments: DamageAssessmentRecord[];
  rescueTeams: RescueTeam[];
  planItems: EmergencyPlanItem[];
  onOpenSettings: () => void;
}

type SelectionPayload =
  | { kind: 'sector'; item: AffectedSector }
  | { kind: 'facility'; item: SpatialFacility }
  | { kind: 'route'; item: TacticalRoute }
  | { kind: 'team'; item: RescueTeam }
  | { kind: 'damage'; item: DamageAssessmentRecord };

export const InteractiveMapModule: React.FC<InteractiveMapModuleProps> = ({
  backend,
  sectors,
  facilities,
  routes,
  assessments,
  rescueTeams,
  planItems,
  onOpenSettings,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);

  const [basemap, setBasemap] = useState<'dark' | 'osm'>('dark');
  const [showZones, setShowZones] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showDamagedBuildings, setShowDamagedBuildings] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);
  const [showFacilities, setShowFacilities] = useState(true);
  const [showRescueTeams, setShowRescueTeams] = useState(true);
  const [selected, setSelected] = useState<SelectionPayload>({
    kind: 'sector',
    item: sectors[0],
  });

  const routeStroke = (status: TacticalRoute['status']) => {
    if (status === 'Accessible') return '#22C55E';
    if (status === 'Obstructed') return '#F97316';
    return '#EF4444';
  };

  const facilityColor = (status: SpatialFacility['status']) => {
    if (status === 'Operational') return '#22C55E';
    if (status === 'Limited Capacity') return '#F97316';
    return '#22D3EE';
  };

  const sectorColor = (sev: AffectedSector['severity']) => {
    if (sev === 'Critical') return '#EF4444';
    if (sev === 'High') return '#F97316';
    return '#22D3EE';
  };

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: ADYAR_MAP_CENTER,
      zoom: 14,
      zoomControl: false,
      attributionControl: true,
    });

    const overlayGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    overlayLayerRef.current = overlayGroup;

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize();
          })
        : null;
    if (resizeObserver && mapContainerRef.current) {
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      resizeObserver?.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      overlayLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const url =
      basemap === 'dark'
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    const attribution =
      basemap === 'dark'
        ? '&copy; OpenStreetMap &copy; CARTO'
        : '&copy; OpenStreetMap contributors';

    tileLayerRef.current = L.tileLayer(url, {
      attribution,
      maxZoom: 19,
    }).addTo(map);
  }, [basemap]);

  useEffect(() => {
    const group = overlayLayerRef.current;
    if (!group) return;
    group.clearLayers();

    // Adyar River Overflow Corridor
    L.polyline(ADYAR_RIVER_COORDINATES, {
      color: '#22D3EE',
      weight: 5,
      opacity: 0.8,
    })
      .bindTooltip('Adyar River (Simulated Overflow Corridor)', { sticky: true })
      .addTo(group);

    // Risk Heatmap Layer (concentric intensity gradients)
    if (showHeatmap) {
      sectors.forEach((sec) => {
        const intensityColor = sec.riskScore >= 85 ? '#EF4444' : sec.riskScore >= 60 ? '#F97316' : '#22D3EE';
        [1.55, 1.05, 0.55].forEach((mult, idx) => {
          L.circle([sec.centerLat, sec.centerLng], {
            radius: sec.radiusMeters * mult,
            stroke: false,
            fillColor: intensityColor,
            fillOpacity: idx === 0 ? 0.08 : idx === 1 ? 0.14 : 0.22,
            interactive: false,
          }).addTo(group);
        });
      });
    }

    if (showZones) {
      L.polygon(ADYAR_FLOOD_CORRIDOR_POLYGON, {
        color: '#22D3EE',
        weight: 1.5,
        dashArray: '4 4',
        fillColor: '#06B6D4',
        fillOpacity: 0.1,
      })
        .bindTooltip('SIMULATION DATA: Estimated Adyar Spillover Footprint')
        .addTo(group);

      sectors.forEach((sec) => {
        const color = sectorColor(sec.severity);
        L.circle([sec.centerLat, sec.centerLng], {
          radius: sec.radiusMeters,
          color,
          weight: 2,
          fillColor: color,
          fillOpacity: 0.12,
        })
          .on('click', () => setSelected({ kind: 'sector', item: sec }))
          .bindTooltip(
            `<strong>SIMULATION DATA: ${sec.name}</strong><br/>Risk: ${sec.severity} (${sec.riskScore}/100) · Pop: ${sec.populationExposed.toLocaleString()}`,
            { direction: 'top' }
          )
          .addTo(group);

        L.circleMarker([sec.centerLat, sec.centerLng], {
          radius: 6,
          color: '#FFFFFF',
          weight: 2,
          fillColor: color,
          fillOpacity: 1,
        })
          .on('click', () => setSelected({ kind: 'sector', item: sec }))
          .addTo(group);
      });
    }

    if (showRoutes) {
      routes.forEach((route) => {
        const color = routeStroke(route.status);
        L.polyline(route.latLngPoints, {
          color,
          weight: 5,
          opacity: 0.9,
          dashArray:
            route.status === 'Impassable'
              ? '10 6'
              : route.status === 'Obstructed'
              ? '6 4'
              : undefined,
        })
          .on('click', () => setSelected({ kind: 'route', item: route }))
          .bindTooltip(
            `<strong>${route.name}</strong><br/>Status: ${route.status} (SIMULATION DATA)`,
            { sticky: true }
          )
          .addTo(group);
      });
    }

    if (showDamagedBuildings) {
      assessments
        .filter((a) => a.assetClass === 'Building')
        .forEach((bld) => {
          const bColor =
            bld.buildingDamage === 'Destroyed'
              ? '#EF4444'
              : bld.buildingDamage === 'Major'
              ? '#F97316'
              : '#22D3EE';
          L.circleMarker([bld.latitude, bld.longitude], {
            radius: 5,
            color: '#050C1A',
            weight: 1.5,
            fillColor: bColor,
            fillOpacity: 0.95,
          })
            .on('click', () => setSelected({ kind: 'damage', item: bld }))
            .bindTooltip(
              `<strong>${bld.structureName}</strong><br/>Grade: ${bld.buildingDamage} · Integrity ${bld.structuralIntegrityPct}% (SIMULATION)`,
              { direction: 'top' }
            )
            .addTo(group);
        });
    }

    if (showFacilities) {
      facilities.forEach((fac) => {
        const color = facilityColor(fac.status);
        const icon = L.divIcon({
          className: 'custom-facility-pin',
          html: `<div style="width:18px;height:18px;border-radius:4px;background:#061022;border:2px solid ${color};display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#fff;">${
            fac.facilityType === 'Hospital'
              ? 'H'
              : fac.facilityType === 'Emergency Shelter'
              ? 'S'
              : fac.facilityType === 'Fire & Rescue Depot'
              ? 'F'
              : 'P'
          }</div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        });

        L.marker([fac.latitude, fac.longitude], { icon })
          .on('click', () => setSelected({ kind: 'facility', item: fac }))
          .bindTooltip(
            `<strong>${fac.name}</strong><br/>${fac.facilityType} · ${fac.status} (SIMULATION DATA)`,
            { direction: 'top' }
          )
          .addTo(group);
      });
    }

    if (showRescueTeams) {
      rescueTeams.forEach((team) => {
        const tColor =
          team.availability === 'Deployed'
            ? '#22D3EE'
            : team.availability === 'En Route'
            ? '#F97316'
            : '#22C55E';
        const icon = L.divIcon({
          className: 'custom-team-pin',
          html: `<div style="width:16px;height:16px;border-radius:9999px;background:${tColor};border:2px solid #050C1A;"></div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });

        L.marker([team.latitude, team.longitude], { icon })
          .on('click', () => setSelected({ kind: 'team', item: team }))
          .bindTooltip(
            `<strong>${team.callsign}</strong><br/>${team.specialty} · ${team.availability} (SIMULATION DATA)`,
            { direction: 'top' }
          )
          .addTo(group);
      });
    }
  }, [
    sectors,
    facilities,
    routes,
    assessments,
    rescueTeams,
    showZones,
    showHeatmap,
    showDamagedBuildings,
    showRoutes,
    showFacilities,
    showRescueTeams,
  ]);

  const handleResetView = () => {
    mapRef.current?.setView(ADYAR_MAP_CENTER, 14);
  };

  const selectedSectorPlan =
    selected.kind === 'sector'
      ? planItems.find((p) => p.sectorId === selected.item.id)
      : undefined;

  return (
    <div className="space-y-6">
      <DemoNoticeBanner
        backend={backend}
        contextNote="Real OpenStreetMap / CARTO geography centered on Adyar, Chennai. Flood polygons, risk heatmaps, damaged buildings, rescue team positions, population exposure, and hospital availability are SIMULATION DATA."
        onOpenSettings={onOpenSettings}
      />

      {/* Layer & Basemap Controls */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { label: 'Flood Zones', active: showZones, toggle: () => setShowZones((v) => !v) },
              { label: 'Risk Heatmap', active: showHeatmap, toggle: () => setShowHeatmap((v) => !v) },
              {
                label: 'Damaged Buildings',
                active: showDamagedBuildings,
                toggle: () => setShowDamagedBuildings((v) => !v),
              },
              { label: 'Blocked & Open Roads', active: showRoutes, toggle: () => setShowRoutes((v) => !v) },
              {
                label: 'Hospitals & Shelters',
                active: showFacilities,
                toggle: () => setShowFacilities((v) => !v),
              },
              {
                label: 'Rescue Teams',
                active: showRescueTeams,
                toggle: () => setShowRescueTeams((v) => !v),
              },
            ] as const
          ).map((layer) => (
            <button
              key={layer.label}
              type="button"
              onClick={layer.toggle}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                layer.active
                  ? 'border-cyan-400/50 bg-cyan-400/15 text-cyan-200'
                  : 'border-white/15 bg-[#061022] text-slate-400 hover:text-white'
              }`}
            >
              {layer.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-md border border-white/10 bg-[#061022] p-0.5">
            <button
              type="button"
              onClick={() => setBasemap('dark')}
              className={`rounded-sm px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                basemap === 'dark'
                  ? 'bg-white text-[#061022]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Dark Map
            </button>
            <button
              type="button"
              onClick={() => setBasemap('osm')}
              className={`rounded-sm px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                basemap === 'osm'
                  ? 'bg-white text-[#061022]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Street Map
            </button>
          </div>

          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-[#061022] text-slate-200 hover:bg-white/10"
            aria-label="Zoom out map"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-[#061022] text-slate-200 hover:bg-white/10"
            aria-label="Zoom in map"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#061022] px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10 whitespace-nowrap"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            <span>Center Adyar</span>
          </button>
        </div>
      </section>

      {/* Map Canvas + Zone-wise Information Panel */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8 rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4">
          <div
            ref={mapContainerRef}
            className="h-[440px] w-full overflow-hidden rounded-md border border-white/10 bg-[#050C1A] sm:h-[540px]"
            aria-label="Interactive Leaflet Map of Adyar, Chennai"
          />

          <div className="mt-3 flex flex-wrap items-center gap-5 text-xs text-slate-300">
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-2.5 w-4 bg-cyan-400" />
              Adyar River / Rescue Boat Team
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-2.5 w-4 bg-emerald-500" />
              Accessible Corridor / Operational
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-2.5 w-4 bg-orange-500" />
              Obstructed Road / High Risk
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-2.5 w-4 bg-rose-500" />
              Impassable Road / Critical Zone
            </span>
          </div>
        </div>

        <aside className="xl:col-span-4 rounded-lg border border-cyan-400/15 bg-[#0A172D] p-5 space-y-5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2 text-cyan-300 font-medium">
              <MapIcon className="h-4 w-4" />
              <span>Zone & Marker Inspector</span>
            </span>
            <span className="font-mono text-[11px] font-semibold text-orange-300">
              SIMULATION DATA
            </span>
          </div>

          {selected.kind === 'sector' && (
            <div className="space-y-3">
              <div>
                <h3 className="text-base font-semibold text-white">
                  {selected.item.name}
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {selected.item.disasterType}
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-3 border-y border-white/10 py-3 text-xs">
                <div>
                  <dt className="text-slate-400">Risk Classification</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {selected.item.severity} ({selected.item.riskScore}/100)
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Sim. Population Exposed</dt>
                  <dd className="mt-1 font-mono text-white tabular-nums">
                    {selected.item.populationExposed.toLocaleString()}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Sim. Flood Depth</dt>
                  <dd className="mt-1 font-mono text-cyan-300 tabular-nums">
                    {selected.item.floodDepthMeters.toFixed(2)} m
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Coordinates (WGS 84)</dt>
                  <dd className="mt-1 font-mono text-slate-200 tabular-nums">
                    {selected.item.centerLat.toFixed(4)},{' '}
                    {selected.item.centerLng.toFixed(4)}
                  </dd>
                </div>
              </dl>

              {selectedSectorPlan && (
                <div className="rounded-md border border-white/10 bg-[#061022] p-3 text-xs space-y-1.5">
                  <p className="font-semibold text-cyan-300">
                    Recommended Response (SIMULATION DATA)
                  </p>
                  <p className="text-slate-300 leading-relaxed">
                    {selectedSectorPlan.rationale}
                  </p>
                </div>
              )}
            </div>
          )}

          {selected.kind === 'facility' && (
            <div className="space-y-3">
              <div>
                <h3 className="text-base font-semibold text-white">
                  {selected.item.name}
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {selected.item.facilityType} · Real Location
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-3 border-y border-white/10 py-3 text-xs">
                <div>
                  <dt className="text-slate-400">Simulated Status</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {selected.item.status}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Simulated Road Access</dt>
                  <dd className="mt-1 text-white">
                    {selected.item.accessibleViaPrimaryRoute
                      ? 'Accessible'
                      : 'Approach Flooded'}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-400">Assessment Note</dt>
                  <dd className="mt-1 text-slate-200">
                    {selected.item.capacityLabel}
                  </dd>
                </div>
              </dl>
            </div>
          )}

          {selected.kind === 'route' && (
            <div className="space-y-3">
              <div>
                <h3 className="text-base font-semibold text-white">
                  {selected.item.name}
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {selected.item.fromLabel} → {selected.item.toLabel}
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-3 border-y border-white/10 py-3 text-xs">
                <div>
                  <dt className="text-slate-400">Passability Status</dt>
                  <dd className="mt-1 font-semibold text-white">
                    {selected.item.status}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Distance / Est. Transit</dt>
                  <dd className="mt-1 font-mono text-white tabular-nums">
                    {selected.item.distanceKm} km ·{' '}
                    {selected.item.estimatedEtaMinutes !== null
                      ? `${selected.item.estimatedEtaMinutes} min`
                      : 'Blocked'}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-400">Simulation Assessment</dt>
                  <dd className="mt-1 text-slate-200">{selected.item.notes}</dd>
                </div>
              </dl>
            </div>
          )}

          {selected.kind === 'team' && (
            <div className="space-y-3">
              <div>
                <h3 className="text-base font-semibold text-white">
                  {selected.item.callsign}
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {selected.item.specialty} · {selected.item.personnelCount} personnel
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-3 border-y border-white/10 py-3 text-xs">
                <div>
                  <dt className="text-slate-400">Availability</dt>
                  <dd className="mt-1 font-semibold text-cyan-300">
                    {selected.item.availability}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Coordinates</dt>
                  <dd className="mt-1 font-mono text-slate-200 tabular-nums">
                    {selected.item.latitude.toFixed(4)},{' '}
                    {selected.item.longitude.toFixed(4)}
                  </dd>
                </div>
              </dl>
            </div>
          )}

          {selected.kind === 'damage' && (
            <div className="space-y-3">
              <div>
                <h3 className="text-base font-semibold text-white">
                  {selected.item.structureName}
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {selected.item.sector}
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-3 border-y border-white/10 py-3 text-xs">
                <div>
                  <dt className="text-slate-400">Damage Grade</dt>
                  <dd className="mt-1 font-semibold text-orange-300">
                    {selected.item.buildingDamage}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Integrity</dt>
                  <dd className="mt-1 font-mono text-white tabular-nums">
                    {selected.item.structuralIntegrityPct}%
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-400">Summary</dt>
                  <dd className="mt-1 text-slate-200">{selected.item.summary}</dd>
                </div>
              </dl>
            </div>
          )}

          {/* Zone-wise quick jump list */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-slate-300">
              Zone-Wise Quick Focus (Adyar)
            </h4>
            <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
              {sectors.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSelected({ kind: 'sector', item: s });
                    mapRef.current?.setView([s.centerLat, s.centerLng], 15);
                  }}
                  className="flex w-full items-center justify-between rounded-md border border-white/10 bg-[#061022] px-3 py-2 text-left text-xs hover:border-cyan-400/40"
                >
                  <span className="truncate font-medium text-slate-200 pr-2">
                    {s.name}
                  </span>
                  <span
                    className={`shrink-0 font-semibold ${
                      s.severity === 'Critical'
                        ? 'text-rose-400'
                        : s.severity === 'High'
                        ? 'text-orange-300'
                        : 'text-cyan-300'
                    }`}
                  >
                    {s.severity}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

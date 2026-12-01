import React, { useState } from 'react';
import { Hospital, Layers, Navigation, Search, Users } from 'lucide-react';
import type {
  AffectedSector,
  BackendConnectionState,
  SpatialFacility,
  TacticalRoute,
} from '../../types/disaster';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';

interface SpatialAnalysisModuleProps {
  backend: BackendConnectionState;
  facilities: SpatialFacility[];
  sectors: AffectedSector[];
  routes: TacticalRoute[];
  onOpenSettings: () => void;
}

export const SpatialAnalysisModule: React.FC<SpatialAnalysisModuleProps> = ({
  backend,
  facilities,
  sectors,
  routes,
  onOpenSettings,
}) => {
  const [facilityFilter, setFacilityFilter] = useState<
    'All' | SpatialFacility['facilityType']
  >('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredFacilities = facilities.filter((f) => {
    const matchesType =
      facilityFilter === 'All' || f.facilityType === facilityFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      f.name.toLowerCase().includes(q) ||
      f.facilityType.toLowerCase().includes(q) ||
      f.capacityLabel.toLowerCase().includes(q);
    return matchesType && matchesSearch;
  });

  const statusColor = (status: SpatialFacility['status']) => {
    switch (status) {
      case 'Operational':
        return 'text-emerald-400';
      case 'Limited Capacity':
        return 'text-orange-300';
      case 'Availability Unverified':
        return 'text-cyan-300';
    }
  };

  const routeStatusColor = (status: TacticalRoute['status']) => {
    switch (status) {
      case 'Accessible':
        return 'text-emerald-400';
      case 'Obstructed':
        return 'text-orange-300';
      case 'Impassable':
        return 'text-rose-400';
    }
  };

  const totalPop = sectors.reduce((sum, s) => sum + s.populationExposed, 0);
  const hospitals = facilities.filter((f) => f.facilityType === 'Hospital');
  const shelters = facilities.filter((f) => f.facilityType === 'Emergency Shelter');

  return (
    <div className="space-y-6">
      <DemoNoticeBanner
        backend={backend}
        contextNote="Real Adyar, Chennai hospital and shelter coordinates. Bed availability, shelter occupancy, and road statuses are SIMULATION DATA and are not connected to live hospital feeds."
        onOpenSettings={onOpenSettings}
      />

      {/* Spatial Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Hospitals & Shelters Mapped</span>
            <Hospital className="h-4 w-4 text-cyan-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {hospitals.length} Hospitals · {shelters.length} Shelters
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Real Adyar locations · Capacity SIMULATION DATA
          </p>
        </div>

        <div className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Simulated Population Exposed</span>
            <Users className="h-4 w-4 text-orange-300" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {totalPop.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Across 5 Adyar simulation zones (SIMULATION DATA)
          </p>
        </div>

        <div className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Passable Corridors (Sim.)</span>
            <Navigation className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {routes.filter((r) => r.status === 'Accessible').length} / {routes.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {routes.filter((r) => r.status === 'Impassable').length} inaccessible (Kotturpuram & Canal Bank)
          </p>
        </div>
      </div>

      {/* Hospitals & Emergency Shelters Registry */}
      <section className="rounded-lg border border-cyan-400/15 bg-[#0A172D]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-cyan-400" />
            <h2 className="text-base font-semibold text-white">
              Hospital & Emergency Shelter Management (SIMULATION DATA)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search hospitals/shelters..."
                className="w-44 rounded-md border border-white/15 bg-[#061022] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                aria-label="Search hospitals and shelters"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-md border border-white/10 bg-[#061022] p-1">
              {(
                [
                  'All',
                  'Hospital',
                  'Emergency Shelter',
                  'Fire & Rescue Depot',
                  'Power Substation',
                ] as const
              ).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setFacilityFilter(type)}
                  className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    facilityFilter === type
                      ? 'bg-white text-[#061022]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-white/10 bg-[#071327] text-xs text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">Facility Name</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Simulated Status</th>
                <th className="px-4 py-3 font-medium">Sim. Capacity / Beds</th>
                <th className="px-4 py-3 font-medium">Road Access</th>
                <th className="px-4 py-3 text-right font-medium">Distance</th>
                <th className="px-5 py-3 font-medium">Assessment Notes (SIMULATION)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {filteredFacilities.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-xs text-slate-400">
                    No hospitals or shelters match your search or filter.
                  </td>
                </tr>
              ) : (
                filteredFacilities.map((fac) => (
                  <tr key={fac.id} className="hover:bg-white/4">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-white">{fac.name}</div>
                      <div className="mt-0.5 font-mono text-xs text-slate-400 tabular-nums">
                        {fac.latitude.toFixed(4)}, {fac.longitude.toFixed(4)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-300 whitespace-nowrap">
                      {fac.facilityType}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className={`font-semibold ${statusColor(fac.status)}`}>
                        {fac.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-200 tabular-nums whitespace-nowrap">
                      {fac.simulatedCapacityTotal !== undefined
                        ? `${fac.simulatedCapacityAvailable} / ${fac.simulatedCapacityTotal} avail (Sim.)`
                        : 'N/A'}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={
                          fac.accessibleViaPrimaryRoute
                            ? 'text-emerald-400'
                            : 'text-rose-400'
                        }
                      >
                        {fac.accessibleViaPrimaryRoute
                          ? 'Accessible (Sim.)'
                          : 'Approach Flooded (Sim.)'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-white tabular-nums whitespace-nowrap">
                      {fac.distanceKmToEpicenter.toFixed(1)} km
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-300">
                      {fac.capacityLabel}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Road Corridor Accessibility & Population Exposure */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-5">
          <h3 className="text-sm font-semibold text-white">
            Simulated Road Accessibility (Adyar)
          </h3>
          <div className="mt-4 divide-y divide-white/8">
            {routes.map((route) => (
              <div key={route.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">
                    {route.name}
                  </span>
                  <span
                    className={`text-xs font-semibold ${routeStatusColor(
                      route.status
                    )}`}
                  >
                    {route.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {route.fromLabel} → {route.toLabel} ·{' '}
                  <span className="font-mono tabular-nums">
                    {route.distanceKm} km
                  </span>
                  {route.estimatedEtaMinutes !== null
                    ? ` · Est. ${route.estimatedEtaMinutes} min`
                    : ' · Inaccessible'}
                </p>
                <p className="mt-1 text-xs text-slate-300">{route.notes}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-5">
          <h3 className="text-sm font-semibold text-white">
            Simulated Population Exposure by Zone
          </h3>
          <div className="mt-4 space-y-4">
            {sectors.map((sector) => {
              const pct = Math.round((sector.populationExposed / totalPop) * 100);
              return (
                <div key={sector.id}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-white">{sector.name}</span>
                    <span className="font-mono text-slate-300 tabular-nums">
                      {sector.populationExposed.toLocaleString()} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-sm bg-white/10">
                    <div
                      className="h-full bg-cyan-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};

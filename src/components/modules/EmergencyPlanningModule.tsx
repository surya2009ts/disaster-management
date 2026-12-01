import React, { useState } from 'react';
import { CheckCircle2, Minus, Plus, Siren, Users } from 'lucide-react';
import type {
  AffectedSector,
  BackendConnectionState,
  EmergencyPlanItem,
  PriorityTier,
  RescueMission,
  RescueTeam,
} from '../../types/disaster';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';

interface EmergencyPlanningModuleProps {
  backend: BackendConnectionState;
  sectors: AffectedSector[];
  planItems: EmergencyPlanItem[];
  rescueTeams: RescueTeam[];
  missions: RescueMission[];
  onUpdateAllocation: (
    planId: string,
    field: 'usarTeams' | 'medicalAmbulances' | 'heavyClearance',
    delta: number
  ) => void;
  onUpdateTeamStatus: (
    teamId: string,
    availability: RescueTeam['availability'],
    assignedSectorId: string | null
  ) => void;
  onUpdateMission: (
    missionId: string,
    updates: Partial<Pick<RescueMission, 'status' | 'progressPct' | 'assignedTeamId'>>
  ) => void;
  onCreateMission: (mission: Omit<RescueMission, 'id' | 'updatedAt' | 'isDemoData'>) => void;
  onOpenSettings: () => void;
}

const FLEET_INVENTORY = {
  usarTeams: 7,
  medicalAmbulances: 11,
  heavyClearance: 5,
};

export const EmergencyPlanningModule: React.FC<EmergencyPlanningModuleProps> = ({
  backend,
  sectors,
  planItems,
  rescueTeams,
  missions,
  onUpdateAllocation,
  onUpdateTeamStatus,
  onUpdateMission,
  onCreateMission,
  onOpenSettings,
}) => {
  const [activeTab, setActiveTab] = useState<'missions' | 'teams' | 'resources'>('missions');

  // New Mission form state with validation
  const [newTitle, setNewTitle] = useState('');
  const [newSectorId, setNewSectorId] = useState(sectors[0]?.id || 'SIM-ADY-01');
  const [newPriority, setNewPriority] = useState<PriorityTier>('High');
  const [newTargetEvacuees, setNewTargetEvacuees] = useState('25');
  const [newNotes, setNewNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const sortedPlans = [...planItems].sort((a, b) => b.riskIndex - a.riskIndex);

  const totalAssigned = planItems.reduce(
    (acc, item) => ({
      usarTeams: acc.usarTeams + item.assignedUnits.usarTeams,
      medicalAmbulances:
        acc.medicalAmbulances + item.assignedUnits.medicalAmbulances,
      heavyClearance: acc.heavyClearance + item.assignedUnits.heavyClearance,
    }),
    { usarTeams: 0, medicalAmbulances: 0, heavyClearance: 0 }
  );

  const handleAddMission = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = newTitle.trim();
    const evacCount = Number(newTargetEvacuees);

    if (trimmedTitle.length < 4) {
      setFormError('Mission title must be at least 4 characters.');
      return;
    }
    if (Number.isNaN(evacCount) || evacCount < 0 || evacCount > 5000) {
      setFormError('Target evacuees must be a number between 0 and 5000.');
      return;
    }

    const sector = sectors.find((s) => s.id === newSectorId);
    setFormError(null);
    onCreateMission({
      title: trimmedTitle,
      sectorId: newSectorId,
      sectorName: sector?.name || 'Adyar Sector',
      priority: newPriority,
      assignedTeamId: null,
      status: 'Pending',
      progressPct: 0,
      targetEvacuees: evacCount,
      notes:
        newNotes.trim() ||
        'SIMULATION DATA: Operator-created rescue simulation task.',
    });

    setNewTitle('');
    setNewNotes('');
  };

  const tierTextClass = (tier: PriorityTier) => {
    if (tier === 'Critical') return 'text-rose-400';
    if (tier === 'High') return 'text-orange-300';
    return 'text-cyan-300';
  };

  return (
    <div className="space-y-6">
      <DemoNoticeBanner
        backend={backend}
        contextNote="Rescue Operations manages simulated rescue teams, priority-based tasks, mission completion tracking, and unit dispatch. All team statuses and assignments are SIMULATION DATA."
        onOpenSettings={onOpenSettings}
      />

      {/* Operation Tracking Summary Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4">
          <p className="text-xs text-slate-400">Rescue Teams Available</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
            {rescueTeams.filter((t) => t.availability === 'Available').length} /{' '}
            {rescueTeams.length}
          </p>
        </div>
        <div className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4">
          <p className="text-xs text-slate-400">Active Missions</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-cyan-300 tabular-nums">
            {missions.filter((m) => m.status === 'In Progress').length}
          </p>
        </div>
        <div className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4">
          <p className="text-xs text-slate-400">Pending Assignments</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-orange-300 tabular-nums">
            {missions.filter((m) => m.status === 'Pending').length}
          </p>
        </div>
        <div className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4">
          <p className="text-xs text-slate-400">Completed Missions</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
            {missions.filter((m) => m.status === 'Completed').length}
          </p>
        </div>
      </section>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-white/10 bg-[#0A172D] p-1.5 w-fit">
        {(
          [
            { id: 'missions', label: `Mission Tracking (${missions.length})` },
            { id: 'teams', label: `Rescue Teams (${rescueTeams.length})` },
            { id: 'resources', label: 'Zone Resource Allocation' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-white text-[#061022]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Rescue Missions & Tracking */}
      {activeTab === 'missions' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-8 space-y-3">
            {missions.map((m) => (
              <div
                key={m.id}
                className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono text-cyan-300">{m.id}</span>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span className={`font-semibold ${tierTextClass(m.priority)}`}>
                        {m.priority} Priority
                      </span>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span className="text-slate-400">{m.sectorName}</span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-white">
                      {m.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-300">{m.notes}</p>
                  </div>

                  <div className="text-right text-xs">
                    <span className="font-mono text-white tabular-nums">
                      Target: {m.targetEvacuees} evacuees
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-[11px] text-slate-400">
                      Assigned Team
                    </label>
                    <select
                      value={m.assignedTeamId || ''}
                      onChange={(e) =>
                        onUpdateMission(m.id, {
                          assignedTeamId: e.target.value || null,
                        })
                      }
                      className="mt-1 w-full rounded-md border border-white/15 bg-[#061022] px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    >
                      <option value="">Unassigned</option>
                      {rescueTeams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.callsign} ({t.availability})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400">
                      Mission Status
                    </label>
                    <select
                      value={m.status}
                      onChange={(e) => {
                        const nextStatus = e.target.value as RescueMission['status'];
                        onUpdateMission(m.id, {
                          status: nextStatus,
                          progressPct:
                            nextStatus === 'Completed'
                              ? 100
                              : nextStatus === 'Pending'
                              ? 0
                              : Math.max(m.progressPct, 25),
                        });
                      }}
                      className="mt-1 w-full rounded-md border border-white/15 bg-[#061022] px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
                      <span>Completion</span>
                      <span className="font-mono text-cyan-300">{m.progressPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={m.progressPct}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        onUpdateMission(m.id, {
                          progressPct: val,
                          status:
                            val === 100
                              ? 'Completed'
                              : val === 0
                              ? 'Pending'
                              : 'In Progress',
                        });
                      }}
                      aria-label={`Progress for ${m.title}`}
                      className="mt-2 w-full accent-cyan-400"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Create Rescue Mission Form */}
          <form
            onSubmit={handleAddMission}
            className="xl:col-span-4 rounded-lg border border-cyan-400/15 bg-[#0A172D] p-5 space-y-4 h-fit"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Siren className="h-4 w-4 text-orange-400" />
              <span>Assign New Simulation Mission</span>
            </div>

            <div>
              <label htmlFor="msn-title" className="block text-xs text-slate-300">
                Mission Title
              </label>
              <input
                id="msn-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Boat evac along 2nd Main Rd"
                className="mt-1 w-full rounded-md border border-white/15 bg-[#061022] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="msn-sector" className="block text-xs text-slate-300">
                Target Adyar Zone
              </label>
              <select
                id="msn-sector"
                value={newSectorId}
                onChange={(e) => setNewSectorId(e.target.value)}
                className="mt-1 w-full rounded-md border border-white/15 bg-[#061022] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
              >
                {sectors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="msn-priority" className="block text-xs text-slate-300">
                  Priority
                </label>
                <select
                  id="msn-priority"
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as PriorityTier)}
                  className="mt-1 w-full rounded-md border border-white/15 bg-[#061022] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Moderate">Moderate</option>
                </select>
              </div>
              <div>
                <label htmlFor="msn-evac" className="block text-xs text-slate-300">
                  Target Evacuees
                </label>
                <input
                  id="msn-evac"
                  type="number"
                  min={0}
                  max={5000}
                  value={newTargetEvacuees}
                  onChange={(e) => setNewTargetEvacuees(e.target.value)}
                  className="mt-1 w-full rounded-md border border-white/15 bg-[#061022] px-3 py-2 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="msn-notes" className="block text-xs text-slate-300">
                Operational Notes
              </label>
              <textarea
                id="msn-notes"
                rows={2}
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Staging corridor or equipment notes..."
                className="mt-1 w-full rounded-md border border-white/15 bg-[#061022] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            {formError && (
              <p className="text-xs text-rose-400">{formError}</p>
            )}

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-white px-4 py-2 text-xs font-semibold text-[#061022] hover:bg-cyan-100"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Add Simulation Mission</span>
            </button>
          </form>
        </div>
      )}

      {/* Tab 2: Rescue Teams Management */}
      {activeTab === 'teams' && (
        <div className="rounded-lg border border-cyan-400/15 bg-[#0A172D] overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-white/10 bg-[#071327] text-xs text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">Team Callsign</th>
                <th className="px-4 py-3 font-medium">Specialty</th>
                <th className="px-4 py-3 text-right font-medium">Personnel</th>
                <th className="px-4 py-3 font-medium">Availability Status</th>
                <th className="px-5 py-3 font-medium">Assigned Adyar Sector</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {rescueTeams.map((team) => (
                <tr key={team.id} className="hover:bg-white/4">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2 font-medium text-white">
                      <Users className="h-3.5 w-3.5 text-cyan-400" />
                      <span>{team.callsign}</span>
                    </div>
                    <div className="mt-0.5 font-mono text-xs text-slate-400 tabular-nums">
                      {team.id} · {team.latitude.toFixed(4)}, {team.longitude.toFixed(4)}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-slate-300 whitespace-nowrap">
                    {team.specialty}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-white tabular-nums">
                    {team.personnelCount}
                  </td>
                  <td className="px-4 py-3.5">
                    <select
                      value={team.availability}
                      onChange={(e) =>
                        onUpdateTeamStatus(
                          team.id,
                          e.target.value as RescueTeam['availability'],
                          team.assignedSectorId
                        )
                      }
                      aria-label={`Availability for ${team.callsign}`}
                      className="rounded-md border border-white/15 bg-[#061022] px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    >
                      <option value="Available">Available</option>
                      <option value="Deployed">Deployed</option>
                      <option value="En Route">En Route</option>
                      <option value="Standby">Standby</option>
                    </select>
                  </td>
                  <td className="px-5 py-3.5">
                    <select
                      value={team.assignedSectorId || ''}
                      onChange={(e) =>
                        onUpdateTeamStatus(
                          team.id,
                          team.availability,
                          e.target.value || null
                        )
                      }
                      aria-label={`Assigned sector for ${team.callsign}`}
                      className="rounded-md border border-white/15 bg-[#061022] px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    >
                      <option value="">Staging / Unassigned</option>
                      {sectors.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Zone Resource Allocation */}
      {activeTab === 'resources' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4">
              <p className="text-xs text-slate-400">USAR / Boat Squads Assigned</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
                {totalAssigned.usarTeams} / {FLEET_INVENTORY.usarTeams}
              </p>
            </div>
            <div className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4">
              <p className="text-xs text-slate-400">Ambulances Assigned</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
                {totalAssigned.medicalAmbulances} / {FLEET_INVENTORY.medicalAmbulances}
              </p>
            </div>
            <div className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-4">
              <p className="text-xs text-slate-400">Clearance Units Assigned</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
                {totalAssigned.heavyClearance} / {FLEET_INVENTORY.heavyClearance}
              </p>
            </div>
          </div>

          {sortedPlans.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-lg border border-cyan-400/15 bg-[#0A172D] p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-cyan-400 tabular-nums">
                      Priority #{idx + 1}
                    </span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span className={`font-semibold ${tierTextClass(item.priorityTier)}`}>
                      {item.priorityTier} Risk
                    </span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span className="font-mono text-slate-300 tabular-nums">
                      Risk Index {item.riskIndex}/100
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold text-white">
                    {item.sectorName}
                  </h3>
                  <p className="mt-1 text-xs text-slate-300">{item.rationale}</p>
                </div>

                <div className="text-right text-xs">
                  <div className="text-slate-400">Vulnerable Est.</div>
                  <div className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
                    {item.trappedOrVulnerable}
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {(
                  [
                    {
                      key: 'usarTeams',
                      label: 'Boat / USAR Squads',
                      rec: item.recommendedUnits.usarTeams,
                      assigned: item.assignedUnits.usarTeams,
                    },
                    {
                      key: 'medicalAmbulances',
                      label: 'Ambulances',
                      rec: item.recommendedUnits.medicalAmbulances,
                      assigned: item.assignedUnits.medicalAmbulances,
                    },
                    {
                      key: 'heavyClearance',
                      label: 'Heavy Clearance',
                      rec: item.recommendedUnits.heavyClearance,
                      assigned: item.assignedUnits.heavyClearance,
                    },
                  ] as const
                ).map((unit) => (
                  <div
                    key={unit.key}
                    className="flex items-center justify-between rounded-md border border-white/10 bg-[#061022] px-3.5 py-2.5"
                  >
                    <div>
                      <div className="text-xs font-medium text-white">
                        {unit.label}
                      </div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        Recommended: {unit.rec}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateAllocation(item.id, unit.key, -1)}
                        disabled={unit.assigned <= 0}
                        className="flex h-7 w-7 items-center justify-center rounded-sm border border-white/15 text-slate-200 hover:bg-white/10 disabled:opacity-40"
                        aria-label={`Decrease ${unit.label} for ${item.sectorName}`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center font-mono text-sm font-semibold text-white tabular-nums">
                        {unit.assigned}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateAllocation(item.id, unit.key, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-sm border border-white/15 text-slate-200 hover:bg-white/10"
                        aria-label={`Increase ${unit.label} for ${item.sectorName}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

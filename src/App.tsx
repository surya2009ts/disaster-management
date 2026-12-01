import { useState } from 'react';
import {
  DEMO_DAMAGE_ASSESSMENTS,
  DEMO_DETECTIONS,
  DEMO_EMERGENCY_PLAN,
  DEMO_FACILITIES,
  DEMO_MEDIA_ASSETS,
  DEMO_RESCUE_MISSIONS,
  DEMO_RESCUE_TEAMS,
  DEMO_ROUTES,
  DEMO_SECTORS,
  INITIAL_ACTIVITY_FEED,
} from './data/demoScenario';
import { getStoredFastApiUrl } from './services/fastapiClient';
import type {
  BackendConnectionState,
  EmergencyPlanItem,
  MediaAsset,
  ModuleId,
  RescueMission,
  RescueTeam,
  SimulationActivityEvent,
} from './types/disaster';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { DashboardModule } from './components/modules/DashboardModule';
import { DataCollectionModule } from './components/modules/DataCollectionModule';
import { ObjectDetectionModule } from './components/modules/ObjectDetectionModule';
import { DamageAssessmentModule } from './components/modules/DamageAssessmentModule';
import { GeoreferencingModule } from './components/modules/GeoreferencingModule';
import { SpatialAnalysisModule } from './components/modules/SpatialAnalysisModule';
import { AgenticAICentreModule } from './components/modules/AgenticAICentreModule';
import { EmergencyPlanningModule } from './components/modules/EmergencyPlanningModule';
import { InteractiveMapModule } from './components/modules/InteractiveMapModule';
import { ReportsModule } from './components/modules/ReportsModule';
import { SystemSettingsModule } from './components/modules/SystemSettingsModule';

export default function App() {
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [backend, setBackend] = useState<BackendConnectionState>({
    baseUrl: getStoredFastApiUrl(),
    status: 'disconnected',
    lastCheckedAt: null,
    latencyMs: null,
    errorMessage: null,
    activeMode: 'demo',
  });

  const [assets, setAssets] = useState<MediaAsset[]>(DEMO_MEDIA_ASSETS);
  const [selectedDetectionAssetId, setSelectedDetectionAssetId] = useState<string>(
    DEMO_MEDIA_ASSETS[1].id
  );
  const [planItems, setPlanItems] = useState<EmergencyPlanItem[]>(
    DEMO_EMERGENCY_PLAN
  );
  const [rescueTeams, setRescueTeams] = useState<RescueTeam[]>(DEMO_RESCUE_TEAMS);
  const [missions, setMissions] = useState<RescueMission[]>(DEMO_RESCUE_MISSIONS);
  const [activityFeed, setActivityFeed] = useState<SimulationActivityEvent[]>(
    INITIAL_ACTIVITY_FEED
  );

  const pushActivity = (
    module: string,
    title: string,
    detail: string,
    severity: SimulationActivityEvent['severity'] = 'info'
  ) => {
    setActivityFeed((prev) => [
      {
        id: `ACT-${Date.now()}`,
        timestampIso: new Date().toISOString(),
        module,
        title,
        detail,
        severity,
        isSimulation: true,
      },
      ...prev.slice(0, 19),
    ]);
  };

  const handleAddAsset = (asset: MediaAsset) => {
    setAssets((prev) => [asset, ...prev]);
    pushActivity(
      'Data Collection',
      `Ingested ${asset.filename}`,
      `${asset.processingStatus} · ${asset.sectorName}`,
      'info'
    );
  };

  const handleRemoveAsset = (id: string) => {
    setAssets((prev) => prev.filter((item) => item.id !== id));
  };

  const handleInspectInDetection = (assetId: string) => {
    setSelectedDetectionAssetId(assetId);
    setActiveModule('object-detection');
  };

  const handleUpdateAllocation = (
    planId: string,
    field: 'usarTeams' | 'medicalAmbulances' | 'heavyClearance',
    delta: number
  ) => {
    setPlanItems((prev) =>
      prev.map((item) => {
        if (item.id !== planId) return item;
        const nextVal = Math.max(0, item.assignedUnits[field] + delta);
        return {
          ...item,
          assignedUnits: {
            ...item.assignedUnits,
            [field]: nextVal,
          },
        };
      })
    );
  };

  const handleUpdateTeamStatus = (
    teamId: string,
    availability: RescueTeam['availability'],
    assignedSectorId: string | null
  ) => {
    setRescueTeams((prev) =>
      prev.map((t) =>
        t.id === teamId ? { ...t, availability, assignedSectorId } : t
      )
    );
    const team = rescueTeams.find((t) => t.id === teamId);
    if (team) {
      pushActivity(
        'Rescue Operations',
        `${team.callsign} set to ${availability}`,
        'SIMULATION DATA: Team deployment status updated.',
        availability === 'Deployed' ? 'warning' : 'success'
      );
    }
  };

  const handleUpdateMission = (
    missionId: string,
    updates: Partial<Pick<RescueMission, 'status' | 'progressPct' | 'assignedTeamId'>>
  ) => {
    setMissions((prev) =>
      prev.map((m) =>
        m.id === missionId
          ? { ...m, ...updates, updatedAt: new Date().toISOString() }
          : m
      )
    );
  };

  const handleCreateMission = (
    mission: Omit<RescueMission, 'id' | 'updatedAt' | 'isDemoData'>
  ) => {
    const newMission: RescueMission = {
      ...mission,
      id: `MSN-SIM-${Math.floor(110 + Math.random() * 880)}`,
      updatedAt: new Date().toISOString(),
      isDemoData: true,
    };
    setMissions((prev) => [newMission, ...prev]);
    pushActivity(
      'Rescue Operations',
      `New mission created: ${newMission.title}`,
      `SIMULATION DATA: ${newMission.priority} priority in ${newMission.sectorName}`,
      newMission.priority === 'Critical' ? 'critical' : 'warning'
    );
  };

  const handleResetSimulation = () => {
    setAssets(DEMO_MEDIA_ASSETS);
    setPlanItems(DEMO_EMERGENCY_PLAN);
    setRescueTeams(DEMO_RESCUE_TEAMS);
    setMissions(DEMO_RESCUE_MISSIONS);
    setActivityFeed(INITIAL_ACTIVITY_FEED);
  };

  const renderActiveModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return (
          <DashboardModule
            backend={backend}
            sectors={DEMO_SECTORS}
            detections={DEMO_DETECTIONS}
            assessments={DEMO_DAMAGE_ASSESSMENTS}
            assets={assets}
            facilities={DEMO_FACILITIES}
            rescueTeams={rescueTeams}
            activityFeed={activityFeed}
            onNavigate={setActiveModule}
            onOpenSettings={() => setActiveModule('settings')}
          />
        );
      case 'data-collection':
        return (
          <DataCollectionModule
            backend={backend}
            assets={assets}
            onAddAsset={handleAddAsset}
            onRemoveAsset={handleRemoveAsset}
            onInspectInDetection={handleInspectInDetection}
            onOpenSettings={() => setActiveModule('settings')}
          />
        );
      case 'object-detection':
        return (
          <ObjectDetectionModule
            backend={backend}
            assets={assets}
            detections={DEMO_DETECTIONS}
            selectedAssetId={selectedDetectionAssetId}
            onSelectAssetId={setSelectedDetectionAssetId}
            onOpenSettings={() => setActiveModule('settings')}
          />
        );
      case 'damage-assessment':
        return (
          <DamageAssessmentModule
            backend={backend}
            assessments={DEMO_DAMAGE_ASSESSMENTS}
            onOpenSettings={() => setActiveModule('settings')}
          />
        );
      case 'georeferencing':
        return (
          <GeoreferencingModule
            backend={backend}
            assets={assets}
            onOpenSettings={() => setActiveModule('settings')}
          />
        );
      case 'spatial-analysis':
        return (
          <SpatialAnalysisModule
            backend={backend}
            facilities={DEMO_FACILITIES}
            sectors={DEMO_SECTORS}
            routes={DEMO_ROUTES}
            onOpenSettings={() => setActiveModule('settings')}
          />
        );
      case 'agentic-ai':
        return (
          <AgenticAICentreModule
            backend={backend}
            assets={assets}
            onPipelineComplete={() =>
              pushActivity(
                'AI Agents',
                'All 5 AI simulation agents completed pass',
                'SIMULATION DATA: Detection, damage, population risk, route optimization & coordination updated.',
                'success'
              )
            }
            onOpenSettings={() => setActiveModule('settings')}
          />
        );
      case 'emergency-planning':
        return (
          <EmergencyPlanningModule
            backend={backend}
            sectors={DEMO_SECTORS}
            planItems={planItems}
            rescueTeams={rescueTeams}
            missions={missions}
            onUpdateAllocation={handleUpdateAllocation}
            onUpdateTeamStatus={handleUpdateTeamStatus}
            onUpdateMission={handleUpdateMission}
            onCreateMission={handleCreateMission}
            onOpenSettings={() => setActiveModule('settings')}
          />
        );
      case 'interactive-map':
        return (
          <InteractiveMapModule
            backend={backend}
            sectors={DEMO_SECTORS}
            facilities={DEMO_FACILITIES}
            routes={DEMO_ROUTES}
            assessments={DEMO_DAMAGE_ASSESSMENTS}
            rescueTeams={rescueTeams}
            planItems={planItems}
            onOpenSettings={() => setActiveModule('settings')}
          />
        );
      case 'reports':
        return (
          <ReportsModule
            backend={backend}
            detections={DEMO_DETECTIONS}
            sectors={DEMO_SECTORS}
            assessments={DEMO_DAMAGE_ASSESSMENTS}
            facilities={DEMO_FACILITIES}
            rescueTeams={rescueTeams}
            missions={missions}
            assets={assets}
            onExportLogged={(fmt) =>
              pushActivity(
                'Reports & Analytics',
                `Exported ${fmt} simulation report`,
                'SIMULATION DATA: Downloaded Adyar, Chennai flood assessment package.',
                'success'
              )
            }
            onOpenSettings={() => setActiveModule('settings')}
          />
        );
      case 'settings':
        return (
          <SystemSettingsModule
            backend={backend}
            onUpdateBackend={(next) => {
              setBackend(next);
              pushActivity(
                'System Settings',
                next.status === 'connected'
                  ? 'FastAPI Backend connected'
                  : 'FastAPI Backend disconnected (Demo Mode)',
                next.errorMessage || `Target: ${next.baseUrl}`,
                next.status === 'connected' ? 'success' : 'warning'
              );
            }}
            onResetSimulationData={handleResetSimulation}
          />
        );
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#050C1A] text-white">
      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        backend={backend}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar
          activeModule={activeModule}
          backend={backend}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenSettings={() => setActiveModule('settings')}
          onQuickUpload={() => setActiveModule('data-collection')}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-[1360px]">{renderActiveModule()}</div>
        </main>
      </div>
    </div>
  );
}

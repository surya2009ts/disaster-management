export type ModuleId =
  | 'dashboard'
  | 'data-collection'
  | 'object-detection'
  | 'damage-assessment'
  | 'georeferencing'
  | 'interactive-map'
  | 'emergency-planning'
  | 'spatial-analysis'
  | 'agentic-ai'
  | 'reports'
  | 'settings';

export type MediaSourceType = 'satellite-image' | 'uav-image' | 'uav-video';

export type DetectionCategory =
  | 'flood'
  | 'person'
  | 'vehicle'
  | 'building'
  | 'infrastructure';

export type BuildingDamageLevel = 'Intact' | 'Minor' | 'Major' | 'Destroyed';

export type RoadAccessStatus = 'Accessible' | 'Obstructed' | 'Impassable';

export type PriorityTier = 'Critical' | 'High' | 'Moderate' | 'Low';

export interface GeorefMetadata {
  latitude: number | null;
  longitude: number | null;
  altitudeMeters: number | null;
  timestampIso: string | null;
  coordinateSystem: string;
  sourceLabel: 'EXIF GPS' | 'Simulation Telemetry' | 'Metadata Unavailable';
  gsdCmPerPx: number | null;
  sensorName: string | null;
}

export interface MediaAsset {
  id: string;
  title: string;
  filename: string;
  sourceType: MediaSourceType;
  previewUrl: string;
  fileSizeBytes: number;
  mimeType: string;
  uploadedAt: string;
  isDemoData: boolean;
  ingestionStatus: 'demo-preloaded' | 'queued-local' | 'uploaded-fastapi' | 'backend-unavailable';
  processingStatus: 'Simulation Baseline' | 'Queued for FastAPI' | 'Processed (Live)' | 'Metadata Extracted';
  sectorName: string;
  georef: GeorefMetadata;
  notes?: string;
}

export interface BoundingBoxPercent {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DetectionRecord {
  id: string;
  assetId: string;
  category: DetectionCategory;
  detectionType:
    | 'Flood Detection'
    | 'Human Detection'
    | 'Vehicle Detection'
    | 'Building Damage'
    | 'Road Blockage'
    | 'Infrastructure Classification';
  label: string;
  confidence: number;
  severity: PriorityTier;
  bbox: BoundingBoxPercent;
  latitude: number | null;
  longitude: number | null;
  timestampIso: string | null;
  damageLevel?: BuildingDamageLevel | RoadAccessStatus;
  isDemoData: boolean;
  modelSource: string;
}

export interface DamageAssessmentRecord {
  id: string;
  assetId: string;
  structureId: string;
  structureName: string;
  assetClass: 'Building' | 'Road Segment' | 'Bridge Span' | 'Utility Substation';
  sector: string;
  buildingDamage?: BuildingDamageLevel;
  roadStatus?: RoadAccessStatus;
  structuralIntegrityPct: number;
  estimatedAffectedOccupants: number;
  latitude: number;
  longitude: number;
  assessedAt: string;
  summary: string;
  isDemoData: boolean;
}

export interface AffectedSector {
  id: string;
  name: string;
  district: string;
  disasterType: string;
  severity: PriorityTier;
  riskScore: number;
  floodDepthMeters: number;
  populationExposed: number;
  damagedBuildingsCount: number;
  blockedRoadsCount: number;
  trappedEstimate: number;
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  isDemoData: boolean;
}

export interface SpatialFacility {
  id: string;
  name: string;
  facilityType: 'Hospital' | 'Emergency Shelter' | 'Fire & Rescue Depot' | 'Power Substation';
  status: 'Operational' | 'Limited Capacity' | 'Availability Unverified';
  distanceKmToEpicenter: number;
  capacityLabel: string;
  simulatedCapacityTotal?: number;
  simulatedCapacityAvailable?: number;
  accessibleViaPrimaryRoute: boolean;
  latitude: number;
  longitude: number;
  isDemoData: boolean;
}

export interface TacticalRoute {
  id: string;
  name: string;
  fromLabel: string;
  toLabel: string;
  status: RoadAccessStatus;
  distanceKm: number;
  estimatedEtaMinutes: number | null;
  latLngPoints: Array<[number, number]>;
  notes: string;
}

export interface RescueTeam {
  id: string;
  callsign: string;
  specialty: 'Swift-Water Boat' | 'USAR Structural' | 'Medical EMS' | 'Road Clearance';
  availability: 'Available' | 'Deployed' | 'En Route' | 'Standby';
  assignedSectorId: string | null;
  personnelCount: number;
  latitude: number;
  longitude: number;
  isDemoData: boolean;
}

export interface RescueMission {
  id: string;
  title: string;
  sectorId: string;
  sectorName: string;
  priority: PriorityTier;
  assignedTeamId: string | null;
  status: 'Pending' | 'In Progress' | 'Completed';
  progressPct: number;
  targetEvacuees: number;
  notes: string;
  updatedAt: string;
  isDemoData: boolean;
}

export type AgentRoleId =
  | 'disaster-detection'
  | 'damage-assessment'
  | 'population-risk'
  | 'rescue-route'
  | 'emergency-coordination';

export interface AgentProfile {
  id: AgentRoleId;
  order: number;
  name: string;
  specialty: string;
  assignedTask: string;
  endpointPath: string;
  inputContract: string[];
  outputContract: string[];
  demoReasoningTrace: string;
  demoActivityLog: string[];
  demoStructuredOutput: Record<string, string | number | string[]>;
}

export interface EmergencyPlanItem {
  id: string;
  sectorId: string;
  sectorName: string;
  priorityTier: PriorityTier;
  riskIndex: number;
  trappedOrVulnerable: number;
  accessRouteStatus: RoadAccessStatus;
  recommendedUnits: {
    usarTeams: number;
    medicalAmbulances: number;
    heavyClearance: number;
    reliefWaterPacks: number;
  };
  assignedUnits: {
    usarTeams: number;
    medicalAmbulances: number;
    heavyClearance: number;
  };
  rationale: string;
  isDemoData: boolean;
}

export interface SimulationActivityEvent {
  id: string;
  timestampIso: string;
  module: string;
  title: string;
  detail: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  isSimulation: boolean;
}

export interface BackendConnectionState {
  baseUrl: string;
  status: 'disconnected' | 'checking' | 'connected' | 'error';
  lastCheckedAt: string | null;
  latencyMs: number | null;
  errorMessage: string | null;
  activeMode: 'demo' | 'fastapi';
  modelsLoaded?: string[];
  apiVersion?: string;
}

export interface AnnotatedVideoKeyframe {
  timestampSec: number;
  frameLabel: string;
  altitudeM: number;
  headingDeg: number;
  latitude: number;
  longitude: number;
  detections: Array<{
    id: string;
    category: DetectionCategory;
    label: string;
    confidence: number;
    bbox: BoundingBoxPercent;
  }>;
}

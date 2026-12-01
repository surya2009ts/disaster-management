import type {
  AgentRoleId,
  GeorefMetadata,
  MediaAsset,
  MediaSourceType,
} from '../types/disaster';

export interface FastApiHealthResponse {
  status: string;
  version?: string;
  models_loaded?: string[];
}

export interface FastApiIngestResponse {
  asset_id: string;
  status: string;
  georef?: Partial<GeorefMetadata>;
}

export interface FastApiDetectResponse {
  asset_id: string;
  model_name?: string;
  detections: Array<{
    id: string;
    category: 'flood' | 'person' | 'vehicle' | 'building' | 'infrastructure';
    label: string;
    confidence: number;
    bbox: { x: number; y: number; w: number; h: number };
    damage_level?: string;
  }>;
}

export interface FastApiDamageAssessmentResponse {
  asset_id: string;
  assessments: Array<{
    structure_id: string;
    structure_name: string;
    asset_class: string;
    severity: string;
    structural_integrity_pct: number;
    summary: string;
  }>;
}

export interface FastApiAgentRunResponse {
  run_id: string;
  agent_id: AgentRoleId;
  status: string;
  summary: string;
  structured_output: Record<string, unknown>;
}

const DEFAULT_FASTAPI_URL = 'http://localhost:8000';

export function getStoredFastApiUrl(): string {
  try {
    return localStorage.getItem('disaster_rescue_fastapi_url') || DEFAULT_FASTAPI_URL;
  } catch {
    return DEFAULT_FASTAPI_URL;
  }
}

export function setStoredFastApiUrl(url: string): void {
  try {
    localStorage.setItem('disaster_rescue_fastapi_url', url.trim() || DEFAULT_FASTAPI_URL);
  } catch {
    // Ignore storage errors in restricted iframes
  }
}

export function validateFastApiUrl(rawUrl: string): { valid: boolean; error?: string; normalized?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Backend URL cannot be empty.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, error: 'URL must start with http:// or https://' };
    }
    return { valid: true, normalized: trimmed.replace(/\/+$/, '') };
  } catch {
    return { valid: false, error: 'Enter a valid URL (e.g., http://localhost:8000).' };
  }
}

function classifyFetchError(err: unknown, endpoint: string): string {
  if (err instanceof DOMException && err.name === 'AbortError') {
    return `Request to ${endpoint} timed out. Ensure FastAPI server is running.`;
  }
  if (err instanceof TypeError) {
    return `Unable to reach ${endpoint}. Possible causes: server offline, mixed-content HTTPS block, or CORS policy not allowing this origin.`;
  }
  return `Unexpected network error calling ${endpoint}.`;
}

export async function checkFastApiHealth(
  baseUrl: string
): Promise<{ ok: boolean; latencyMs: number; message: string; payload?: FastApiHealthResponse }> {
  const validation = validateFastApiUrl(baseUrl);
  if (!validation.valid || !validation.normalized) {
    return {
      ok: false,
      latencyMs: 0,
      message: validation.error || 'Invalid URL',
    };
  }

  const endpoint = `${validation.normalized}/api/v1/health`;
  const started = performance.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);

  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    const latencyMs = Math.round(performance.now() - started);
    if (!res.ok) {
      return {
        ok: false,
        latencyMs,
        message: `HTTP ${res.status} returned from ${endpoint}`,
      };
    }
    const payload = (await res.json()) as FastApiHealthResponse;
    return {
      ok: true,
      latencyMs,
      message: `Connected to FastAPI (${payload.status || 'ok'})`,
      payload,
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - started);
    return {
      ok: false,
      latencyMs,
      message: classifyFetchError(err, endpoint),
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function uploadAssetToFastApi(
  baseUrl: string,
  file: File,
  sourceType: MediaSourceType,
  sectorName: string
): Promise<{ ok: boolean; data?: FastApiIngestResponse; error?: string }> {
  const cleanUrl = baseUrl.replace(/\/+$/, '');
  const endpoint = `${cleanUrl}/api/v1/ingest`;
  const formData = new FormData();
  formData.append('file', file);
  formData.append('source_type', sourceType);
  formData.append('sector_name', sectorName);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      return { ok: false, error: `FastAPI returned HTTP ${res.status}` };
    }
    const data = (await res.json()) as FastApiIngestResponse;
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: classifyFetchError(err, endpoint),
    };
  }
}

export async function runFastApiDetection(
  baseUrl: string,
  assetId: string
): Promise<{ ok: boolean; data?: FastApiDetectResponse; error?: string }> {
  const cleanUrl = baseUrl.replace(/\/+$/, '');
  const endpoint = `${cleanUrl}/api/v1/detect`;
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ asset_id: assetId }),
    });
    if (!res.ok) {
      return { ok: false, error: `FastAPI /api/v1/detect returned HTTP ${res.status}` };
    }
    const data = (await res.json()) as FastApiDetectResponse;
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: classifyFetchError(err, endpoint) };
  }
}

export async function runFastApiDamageAssessment(
  baseUrl: string,
  assetId: string
): Promise<{ ok: boolean; data?: FastApiDamageAssessmentResponse; error?: string }> {
  const cleanUrl = baseUrl.replace(/\/+$/, '');
  const endpoint = `${cleanUrl}/api/v1/damage-assessment`;
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ asset_id: assetId }),
    });
    if (!res.ok) {
      return { ok: false, error: `FastAPI /api/v1/damage-assessment returned HTTP ${res.status}` };
    }
    const data = (await res.json()) as FastApiDamageAssessmentResponse;
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: classifyFetchError(err, endpoint) };
  }
}

export async function fetchFastApiGeoreference(
  baseUrl: string,
  assetId: string
): Promise<{ ok: boolean; data?: Partial<GeorefMetadata>; error?: string }> {
  const cleanUrl = baseUrl.replace(/\/+$/, '');
  const endpoint = `${cleanUrl}/api/v1/georeference/${encodeURIComponent(assetId)}`;
  try {
    const res = await fetch(endpoint, { method: 'GET' });
    if (!res.ok) {
      return { ok: false, error: `FastAPI georeference returned HTTP ${res.status}` };
    }
    const data = (await res.json()) as Partial<GeorefMetadata>;
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: classifyFetchError(err, endpoint) };
  }
}

export async function runFastApiAgent(
  baseUrl: string,
  agentId: AgentRoleId,
  assetIds: string[]
): Promise<{ ok: boolean; data?: FastApiAgentRunResponse; error?: string }> {
  const cleanUrl = baseUrl.replace(/\/+$/, '');
  const endpoint = `${cleanUrl}/api/v1/agents/run`;
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent_id: agentId, asset_ids: assetIds }),
    });
    if (!res.ok) {
      return { ok: false, error: `FastAPI agent endpoint returned HTTP ${res.status}` };
    }
    const data = (await res.json()) as FastApiAgentRunResponse;
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: classifyFetchError(err, endpoint),
    };
  }
}

/**
 * Pure client-side JPEG EXIF parser for real GPS latitude, longitude, altitude, and DateTimeOriginal.
 * Never fabricates coordinates: returns null fields when source metadata is absent.
 */
export async function extractClientMetadata(file: File): Promise<GeorefMetadata> {
  const fallback: GeorefMetadata = {
    latitude: null,
    longitude: null,
    altitudeMeters: null,
    timestampIso: file.lastModified ? new Date(file.lastModified).toISOString() : null,
    coordinateSystem: 'EPSG:4326 (WGS 84)',
    sourceLabel: 'Metadata Unavailable',
    gsdCmPerPx: null,
    sensorName: null,
  };

  if (!file.type.includes('jpeg') && !file.name.toLowerCase().match(/\.jpe?g$/)) {
    return fallback;
  }

  try {
    const slice = file.slice(0, 128 * 1024);
    const buffer = await slice.arrayBuffer();
    const view = new DataView(buffer);

    if (view.byteLength < 12 || view.getUint16(0, false) !== 0xffd8) {
      return fallback;
    }

    let offset = 2;
    while (offset + 4 < view.byteLength) {
      const marker = view.getUint16(offset, false);
      offset += 2;
      if (marker === 0xffe1) {
        const length = view.getUint16(offset, false);
        const exifHeader =
          view.getUint32(offset + 2, false) === 0x45786966 &&
          view.getUint16(offset + 6, false) === 0x0000;
        if (!exifHeader) {
          offset += length;
          continue;
        }
        const tiffStart = offset + 8;
        const parsed = parseTiffExif(view, tiffStart);
        return {
          latitude: parsed.latitude,
          longitude: parsed.longitude,
          altitudeMeters: parsed.altitudeMeters,
          timestampIso: parsed.timestampIso ?? fallback.timestampIso,
          coordinateSystem: 'EPSG:4326 (WGS 84)',
          sourceLabel:
            parsed.latitude !== null && parsed.longitude !== null
              ? 'EXIF GPS'
              : 'Metadata Unavailable',
          gsdCmPerPx: null,
          sensorName: parsed.cameraModel,
        };
      } else if ((marker & 0xff00) !== 0xff00) {
        break;
      } else {
        const size = view.getUint16(offset, false);
        offset += size;
      }
    }
  } catch {
    return fallback;
  }

  return fallback;
}

function parseTiffExif(view: DataView, tiffStart: number) {
  let latitude: number | null = null;
  let longitude: number | null = null;
  let altitudeMeters: number | null = null;
  let timestampIso: string | null = null;
  let cameraModel: string | null = null;

  if (tiffStart + 8 >= view.byteLength) {
    return { latitude, longitude, altitudeMeters, timestampIso, cameraModel };
  }

  const endianMarker = view.getUint16(tiffStart, false);
  const littleEndian = endianMarker === 0x4949;
  const ifd0Offset = view.getUint32(tiffStart + 4, littleEndian);
  const ifd0Abs = tiffStart + ifd0Offset;

  const readAscii = (valOffset: number, count: number) => {
    const chars: string[] = [];
    for (let i = 0; i < count - 1 && valOffset + i < view.byteLength; i++) {
      const code = view.getUint8(valOffset + i);
      if (code === 0) break;
      chars.push(String.fromCharCode(code));
    }
    return chars.join('').trim() || null;
  };

  const readRational = (valOffset: number): number | null => {
    if (valOffset + 8 > view.byteLength) return null;
    const num = view.getUint32(valOffset, littleEndian);
    const den = view.getUint32(valOffset + 4, littleEndian);
    if (den === 0) return null;
    return num / den;
  };

  let gpsIfdPointer: number | null = null;
  let exifIfdPointer: number | null = null;

  const scanIfd = (ifdAbs: number, onEntry: (tag: number, type: number, count: number, valueFieldOffset: number) => void) => {
    if (ifdAbs + 2 > view.byteLength) return;
    const count = view.getUint16(ifdAbs, littleEndian);
    for (let i = 0; i < count; i++) {
      const entryOffset = ifdAbs + 2 + i * 12;
      if (entryOffset + 12 > view.byteLength) break;
      const tag = view.getUint16(entryOffset, littleEndian);
      const type = view.getUint16(entryOffset + 2, littleEndian);
      const valCount = view.getUint32(entryOffset + 4, littleEndian);
      onEntry(tag, type, valCount, entryOffset + 8);
    }
  };

  scanIfd(ifd0Abs, (tag, _type, valCount, valueFieldOffset) => {
    if (tag === 0x0110) {
      const strOffset = valCount <= 4 ? valueFieldOffset : tiffStart + view.getUint32(valueFieldOffset, littleEndian);
      cameraModel = readAscii(strOffset, valCount);
    } else if (tag === 0x8769) {
      exifIfdPointer = tiffStart + view.getUint32(valueFieldOffset, littleEndian);
    } else if (tag === 0x8825) {
      gpsIfdPointer = tiffStart + view.getUint32(valueFieldOffset, littleEndian);
    } else if (tag === 0x0132 && !timestampIso) {
      const strOffset = tiffStart + view.getUint32(valueFieldOffset, littleEndian);
      const raw = readAscii(strOffset, valCount);
      if (raw) {
        const normalized = raw.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3').replace(' ', 'T');
        const dt = new Date(normalized);
        if (!Number.isNaN(dt.getTime())) timestampIso = dt.toISOString();
      }
    }
  });

  if (exifIfdPointer !== null) {
    scanIfd(exifIfdPointer, (tag, _type, valCount, valueFieldOffset) => {
      if (tag === 0x9003) {
        const strOffset = tiffStart + view.getUint32(valueFieldOffset, littleEndian);
        const raw = readAscii(strOffset, valCount);
        if (raw) {
          const normalized = raw.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3').replace(' ', 'T');
          const dt = new Date(normalized);
          if (!Number.isNaN(dt.getTime())) timestampIso = dt.toISOString();
        }
      }
    });
  }

  if (gpsIfdPointer !== null) {
    let latRef = 'N';
    let lngRef = 'E';
    let latVals: number[] | null = null;
    let lngVals: number[] | null = null;

    scanIfd(gpsIfdPointer, (tag, _type, valCount, valueFieldOffset) => {
      if (tag === 0x0001) {
        latRef = String.fromCharCode(view.getUint8(valueFieldOffset)) || 'N';
      } else if (tag === 0x0003) {
        lngRef = String.fromCharCode(view.getUint8(valueFieldOffset)) || 'E';
      } else if (tag === 0x0002 && valCount === 3) {
        const arrOffset = tiffStart + view.getUint32(valueFieldOffset, littleEndian);
        const d = readRational(arrOffset);
        const m = readRational(arrOffset + 8);
        const s = readRational(arrOffset + 16);
        if (d !== null && m !== null && s !== null) latVals = [d, m, s];
      } else if (tag === 0x0004 && valCount === 3) {
        const arrOffset = tiffStart + view.getUint32(valueFieldOffset, littleEndian);
        const d = readRational(arrOffset);
        const m = readRational(arrOffset + 8);
        const s = readRational(arrOffset + 16);
        if (d !== null && m !== null && s !== null) lngVals = [d, m, s];
      } else if (tag === 0x0006) {
        const altOffset = tiffStart + view.getUint32(valueFieldOffset, littleEndian);
        const alt = readRational(altOffset);
        if (alt !== null) altitudeMeters = Number(alt.toFixed(1));
      }
    });

    if (latVals) {
      const dec = latVals[0] + latVals[1] / 60 + latVals[2] / 3600;
      latitude = Number((latRef === 'S' ? -dec : dec).toFixed(6));
    }
    if (lngVals) {
      const dec = lngVals[0] + lngVals[1] / 60 + lngVals[2] / 3600;
      longitude = Number((lngRef === 'W' ? -dec : dec).toFixed(6));
    }
  }

  return { latitude, longitude, altitudeMeters, timestampIso, cameraModel };
}

export const FASTAPI_ENDPOINTS_SPEC = [
  {
    method: 'GET',
    path: '/api/v1/health',
    purpose: 'Verify FastAPI readiness, CORS headers, and loaded CV/VLM models',
  },
  {
    method: 'POST',
    path: '/api/v1/ingest',
    purpose: 'Upload JPG/PNG/WEBP/GeoTIFF imagery or MP4/WEBM UAV video stream',
  },
  {
    method: 'POST',
    path: '/api/v1/detect',
    purpose: 'Run flood, human, vehicle, building damage, and road blockage detection',
  },
  {
    method: 'POST',
    path: '/api/v1/damage-assessment',
    purpose: 'Classify structural building and road damage severity',
  },
  {
    method: 'GET',
    path: '/api/v1/georeference/{asset_id}',
    purpose: 'Extract EXIF / GeoTIFF / SRT telemetry coordinates & timestamps',
  },
  {
    method: 'POST',
    path: '/api/v1/agents/run',
    purpose: 'Execute 5-agent disaster orchestration pipeline',
  },
];

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function buildDemoAssetFromUpload(
  file: File,
  sourceType: MediaSourceType,
  sectorName: string,
  georef: GeorefMetadata,
  ingestionStatus: MediaAsset['ingestionStatus']
): MediaAsset {
  return {
    id: `upload-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: file.name.replace(/\.[^/.]+$/, ''),
    filename: file.name,
    sourceType,
    previewUrl: URL.createObjectURL(file),
    fileSizeBytes: file.size,
    mimeType: file.type || 'application/octet-stream',
    uploadedAt: new Date().toISOString(),
    isDemoData: false,
    ingestionStatus,
    processingStatus:
      ingestionStatus === 'uploaded-fastapi' ? 'Processed (Live)' : 'Metadata Extracted',
    sectorName,
    georef,
    notes:
      georef.sourceLabel === 'EXIF GPS'
        ? 'Real GPS EXIF metadata extracted client-side.'
        : 'Source file lacks embedded EXIF GPS coordinates; awaiting FastAPI telemetry sidecar or manual GCP.',
  };
}

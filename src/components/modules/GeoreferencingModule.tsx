import React, { useState } from 'react';
import { Compass, RefreshCw } from 'lucide-react';
import type { BackendConnectionState, MediaAsset } from '../../types/disaster';
import { fetchFastApiGeoreference } from '../../services/fastapiClient';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';

interface GeoreferencingModuleProps {
  backend: BackendConnectionState;
  assets: MediaAsset[];
  onOpenSettings: () => void;
}

export const GeoreferencingModule: React.FC<GeoreferencingModuleProps> = ({
  backend,
  assets,
  onOpenSettings,
}) => {
  const [selectedAssetId, setSelectedAssetId] = useState<string>(
    assets[0]?.id ?? ''
  );
  const [syncing, setSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const selectedAsset =
    assets.find((a) => a.id === selectedAssetId) || assets[0];

  const handleSyncGeoref = async () => {
    if (!selectedAsset) return;
    if (backend.status !== 'connected') {
      setSyncNotice(
        'FastAPI backend offline. Showing client-side EXIF / Simulation telemetry.'
      );
      return;
    }
    setSyncing(true);
    setSyncNotice(null);
    const res = await fetchFastApiGeoreference(backend.baseUrl, selectedAsset.id);
    setSyncing(false);
    setSyncNotice(
      res.ok
        ? `Synced georeference telemetry from GET /api/v1/georeference/${selectedAsset.id}.`
        : res.error || 'Failed to fetch georeference metadata.'
    );
  };

  return (
    <div className="space-y-6">
      <DemoNoticeBanner
        backend={backend}
        contextNote="Displays latitude, longitude, altitude, and timestamps when embedded EXIF GPS or simulation telemetry is present. Files uploaded without GPS metadata explicitly report unavailable coordinates."
        onOpenSettings={onOpenSettings}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-lg border border-cyan-400/15 bg-[#0A172D]">
          <div className="border-b border-white/10 px-5 py-4">
            <h2 className="text-base font-semibold text-white">
              Georeferenced Media Registry
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Coordinates in EPSG:4326 (WGS 84) and acquisition timestamps
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-white/10 bg-[#071327] text-xs text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Media Asset</th>
                  <th className="px-4 py-3 font-medium">Metadata Source</th>
                  <th className="px-4 py-3 font-medium">Latitude / Longitude</th>
                  <th className="px-5 py-3 font-medium">Timestamp (UTC)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {assets.map((asset) => {
                  const hasCoords =
                    asset.georef.latitude !== null &&
                    asset.georef.longitude !== null;
                  const active = selectedAsset?.id === asset.id;
                  return (
                    <tr
                      key={asset.id}
                      onClick={() => setSelectedAssetId(asset.id)}
                      className={`cursor-pointer transition-colors ${
                        active ? 'bg-cyan-400/10' : 'hover:bg-white/4'
                      }`}
                    >
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-white">{asset.title}</div>
                        <div className="mt-0.5 font-mono text-xs text-slate-400">
                          {asset.filename}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium ${
                            asset.georef.sourceLabel === 'EXIF GPS'
                              ? 'text-emerald-400'
                              : asset.georef.sourceLabel ===
                                'Simulation Telemetry'
                              ? 'text-cyan-300'
                              : 'text-orange-300'
                          }`}
                        >
                          {asset.georef.sourceLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs tabular-nums">
                        {hasCoords ? (
                          <span className="text-white">
                            {asset.georef.latitude?.toFixed(6)},{' '}
                            {asset.georef.longitude?.toFixed(6)}
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            Unavailable in source file
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                        {asset.georef.timestampIso
                          ? new Date(asset.georef.timestampIso)
                              .toISOString()
                              .replace('T', ' ')
                              .slice(0, 19)
                          : 'Unavailable'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Metadata Inspector */}
        <aside className="lg:col-span-5 rounded-lg border border-cyan-400/15 bg-[#0A172D] p-5">
          <div className="flex items-center justify-between text-xs text-cyan-300">
            <span className="inline-flex items-center gap-2 font-medium">
              <Compass className="h-4 w-4" />
              <span>Source Telemetry Inspector</span>
            </span>
          </div>

          {selectedAsset ? (
            <div className="mt-4 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-white">
                  {selectedAsset.title}
                </h3>
                <p className="mt-0.5 font-mono text-xs text-slate-400">
                  {selectedAsset.filename}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-y border-white/10 py-4 text-xs">
                <div>
                  <dt className="text-slate-400">Latitude</dt>
                  <dd className="mt-1 font-mono text-sm text-white tabular-nums">
                    {selectedAsset.georef.latitude !== null
                      ? `${selectedAsset.georef.latitude.toFixed(6)}°`
                      : 'Unavailable'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Longitude</dt>
                  <dd className="mt-1 font-mono text-sm text-white tabular-nums">
                    {selectedAsset.georef.longitude !== null
                      ? `${selectedAsset.georef.longitude.toFixed(6)}°`
                      : 'Unavailable'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Altitude</dt>
                  <dd className="mt-1 font-mono text-slate-200 tabular-nums">
                    {selectedAsset.georef.altitudeMeters !== null
                      ? `${selectedAsset.georef.altitudeMeters.toLocaleString()} m`
                      : 'Unavailable'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Ground Sample Distance</dt>
                  <dd className="mt-1 font-mono text-slate-200 tabular-nums">
                    {selectedAsset.georef.gsdCmPerPx !== null
                      ? `${selectedAsset.georef.gsdCmPerPx} cm/px`
                      : 'Unavailable'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Coordinate System</dt>
                  <dd className="mt-1 font-mono text-slate-200">
                    {selectedAsset.georef.coordinateSystem}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Sensor / Platform</dt>
                  <dd className="mt-1 text-slate-200">
                    {selectedAsset.georef.sensorName ?? 'Not embedded in file'}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-400">Timestamp (ISO 8601)</dt>
                  <dd className="mt-1 font-mono text-slate-200 tabular-nums">
                    {selectedAsset.georef.timestampIso ?? 'Timestamp Unavailable'}
                  </dd>
                </div>
              </dl>

              <p className="text-xs leading-relaxed text-slate-400">
                {selectedAsset.notes}
              </p>

              <button
                type="button"
                onClick={() => void handleSyncGeoref()}
                disabled={syncing}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-cyan-400/25 bg-cyan-400/10 px-3 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-400/20 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span>
                  {syncing
                    ? 'Querying FastAPI...'
                    : 'Query GET /api/v1/georeference/{asset_id}'}
                </span>
              </button>

              {syncNotice && (
                <p className="rounded-md border border-orange-400/30 bg-orange-950/25 p-2.5 text-xs text-orange-200">
                  {syncNotice}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-4 text-xs text-slate-400">No media asset selected.</p>
          )}
        </aside>
      </div>
    </div>
  );
};

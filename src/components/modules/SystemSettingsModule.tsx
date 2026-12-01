import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Server,
} from 'lucide-react';
import type { BackendConnectionState } from '../../types/disaster';
import {
  checkFastApiHealth,
  FASTAPI_ENDPOINTS_SPEC,
  setStoredFastApiUrl,
  validateFastApiUrl,
} from '../../services/fastapiClient';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';

interface SystemSettingsModuleProps {
  backend: BackendConnectionState;
  onUpdateBackend: (next: BackendConnectionState) => void;
  onResetSimulationData: () => void;
}

export const SystemSettingsModule: React.FC<SystemSettingsModuleProps> = ({
  backend,
  onUpdateBackend,
  onResetSimulationData,
}) => {
  const [urlInput, setUrlInput] = useState(backend.baseUrl);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [resetMsg, setResetMsg] = useState<string | null>(null);

  const handleTestConnection = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateFastApiUrl(urlInput);
    if (!check.valid || !check.normalized) {
      setValidationError(check.error || 'Enter a valid FastAPI URL.');
      return;
    }

    setValidationError(null);
    setStoredFastApiUrl(check.normalized);
    setTesting(true);
    onUpdateBackend({
      ...backend,
      baseUrl: check.normalized,
      status: 'checking',
      errorMessage: null,
    });

    const result = await checkFastApiHealth(check.normalized);
    setTesting(false);

    onUpdateBackend({
      baseUrl: check.normalized,
      status: result.ok ? 'connected' : 'error',
      lastCheckedAt: new Date().toISOString(),
      latencyMs: result.latencyMs,
      errorMessage: result.ok ? null : result.message,
      activeMode: result.ok ? 'fastapi' : 'demo',
      modelsLoaded: result.payload?.models_loaded,
      apiVersion: result.payload?.version,
    });
  };

  const handleSwitchDemo = () => {
    setValidationError(null);
    onUpdateBackend({
      ...backend,
      status: 'disconnected',
      activeMode: 'demo',
      errorMessage: null,
    });
  };

  const handleReset = () => {
    onResetSimulationData();
    setResetMsg('Restored baseline Adyar, Chennai simulation dataset and rescue missions.');
    setTimeout(() => setResetMsg(null), 4000);
  };

  return (
    <div className="space-y-6">
      <DemoNoticeBanner
        backend={backend}
        contextNote="Configure your Python FastAPI server URL. The platform stays strictly in Demo Dataset Mode whenever FastAPI is unreachable and never fakes a successful backend connection."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* FastAPI Configuration Card */}
        <section className="lg:col-span-7 rounded-lg border border-cyan-400/15 bg-[#0A172D] p-6 space-y-5">
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-cyan-400/25 bg-[#061022]">
              <Server className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Python FastAPI Backend Configuration
              </h2>
              <p className="text-xs text-slate-400">
                Verify GET /api/v1/health before switching from Demo Dataset Mode to Live Backend Mode
              </p>
            </div>
          </div>

          <form onSubmit={handleTestConnection} className="space-y-4">
            <div>
              <label
                htmlFor="settings-fastapi-url"
                className="block text-xs font-medium text-slate-300"
              >
                Configurable FastAPI Base URL
              </label>
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <input
                  id="settings-fastapi-url"
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="http://localhost:8000"
                  className="flex-1 rounded-md border border-white/15 bg-[#061022] px-3.5 py-2 font-mono text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={testing}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-white px-4 py-2 text-xs font-semibold text-[#061022] transition-colors hover:bg-cyan-100 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${testing ? 'animate-spin' : ''}`} />
                  <span>{testing ? 'Checking Health...' : 'Test Connection'}</span>
                </button>
              </div>
              {validationError && (
                <p className="mt-1.5 text-xs text-rose-400">{validationError}</p>
              )}
            </div>

            <div className="rounded-md border border-white/10 bg-[#061022] p-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-slate-300">Active Operating Mode</span>
                {backend.status === 'connected' ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Live Backend Mode ({backend.latencyMs} ms)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-orange-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Demo Dataset Mode (Backend Unavailable)
                  </span>
                )}
              </div>

              {backend.lastCheckedAt && (
                <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                  Last checked: {new Date(backend.lastCheckedAt).toUTCString()}
                </p>
              )}

              {backend.errorMessage && (
                <p className="rounded-sm border border-rose-400/25 bg-rose-950/30 p-2.5 font-mono text-[11px] text-rose-300">
                  {backend.errorMessage}
                </p>
              )}

              {backend.modelsLoaded && backend.modelsLoaded.length > 0 && (
                <p className="text-emerald-300">
                  Loaded Models: {backend.modelsLoaded.join(', ')}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleSwitchDemo}
                className="rounded-md border border-white/15 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap"
              >
                Force Demo Dataset Mode
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-md border border-cyan-400/25 bg-cyan-400/10 px-3.5 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-400/20 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Adyar Simulation State</span>
              </button>
            </div>

            {resetMsg && (
              <p className="text-xs text-emerald-400">{resetMsg}</p>
            )}
          </form>
        </section>

        {/* Expected FastAPI Endpoints & CORS Guidance */}
        <section className="lg:col-span-5 rounded-lg border border-cyan-400/15 bg-[#0A172D] p-6 space-y-4">
          <h3 className="text-base font-semibold text-white">
            FastAPI Endpoint Contract
          </h3>
          <p className="text-xs text-slate-400">
            Enable CORSMiddleware in FastAPI for this origin so browser requests succeed cleanly.
          </p>

          <div className="overflow-x-auto rounded-md border border-white/10">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-[#061022] text-slate-400">
                <tr>
                  <th className="px-3 py-2 font-medium">Method</th>
                  <th className="px-3 py-2 font-medium">Endpoint</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {FASTAPI_ENDPOINTS_SPEC.map((ep) => (
                  <tr key={ep.path} className="hover:bg-white/4">
                    <td className="px-3 py-2 font-mono font-semibold text-cyan-300 whitespace-nowrap">
                      {ep.method}
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-mono text-white">{ep.path}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {ep.purpose}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};

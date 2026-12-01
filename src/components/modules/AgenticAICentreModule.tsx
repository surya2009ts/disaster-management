import React, { useState } from 'react';
import { Bot, CheckCircle2, Play, RotateCcw } from 'lucide-react';
import type {
  AgentProfile,
  AgentRoleId,
  BackendConnectionState,
  MediaAsset,
} from '../../types/disaster';
import { AGENTIC_AI_PROFILES } from '../../data/demoScenario';
import { runFastApiAgent } from '../../services/fastapiClient';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';

interface AgenticAICentreModuleProps {
  backend: BackendConnectionState;
  assets: MediaAsset[];
  onPipelineComplete?: () => void;
  onOpenSettings: () => void;
}

type AgentRunStatus = 'idle' | 'running' | 'completed';

export const AgenticAICentreModule: React.FC<AgenticAICentreModuleProps> = ({
  backend,
  assets,
  onPipelineComplete,
  onOpenSettings,
}) => {
  const [selectedAgentId, setSelectedAgentId] = useState<AgentRoleId>(
    'disaster-detection'
  );
  const [agentStatuses, setAgentStatuses] = useState<
    Record<AgentRoleId, AgentRunStatus>
  >({
    'disaster-detection': 'completed',
    'damage-assessment': 'completed',
    'population-risk': 'completed',
    'rescue-route': 'completed',
    'emergency-coordination': 'completed',
  });
  const [pipelineRunning, setPipelineRunning] = useState(false);
  const [liveOverrides, setLiveOverrides] = useState<
    Partial<
      Record<
        AgentRoleId,
        { trace: string; output: Record<string, unknown>; logs?: string[] }
      >
    >
  >({});

  const activeAgent: AgentProfile =
    AGENTIC_AI_PROFILES.find((a) => a.id === selectedAgentId) ||
    AGENTIC_AI_PROFILES[0];

  const uploadedImages = assets.filter((a) => !a.isDemoData);

  const handleRunPipeline = async () => {
    setPipelineRunning(true);
    setAgentStatuses({
      'disaster-detection': 'idle',
      'damage-assessment': 'idle',
      'population-risk': 'idle',
      'rescue-route': 'idle',
      'emergency-coordination': 'idle',
    });

    const assetIds = assets.map((a) => a.id);

    for (const agent of AGENTIC_AI_PROFILES) {
      setSelectedAgentId(agent.id);
      setAgentStatuses((prev) => ({ ...prev, [agent.id]: 'running' }));

      if (backend.status === 'connected') {
        const res = await runFastApiAgent(backend.baseUrl, agent.id, assetIds);
        if (res.ok && res.data) {
          setLiveOverrides((prev) => ({
            ...prev,
            [agent.id]: {
              trace: res.data!.summary,
              output: res.data!.structured_output,
              logs: [
                `${new Date().toISOString().slice(11, 19)} UTC · FastAPI POST /api/v1/agents/run completed (${res.data!.run_id})`,
              ],
            },
          }));
        }
      } else {
        await new Promise((r) => setTimeout(r, 380));
        if (agent.id === 'disaster-detection' && uploadedImages.length > 0) {
          setLiveOverrides((prev) => ({
            ...prev,
            'disaster-detection': {
              trace: `SIMULATION DATA: Scanned ${assets.length} frames (${uploadedImages.length} user-uploaded + 3 Adyar simulation baseline frames). User uploads queued for Python FastAPI CV inference; simulation baseline indexes 18 detections across floodwater, humans, vehicles, buildings, and roads.`,
              output: {
                simulationData: 'true',
                totalImagesInQueue: assets.length,
                userUploadedFilenames: uploadedImages.map((u) => u.filename),
                baselineSimulationDetections: 18,
              },
              logs: [
                `${new Date().toISOString().slice(11, 19)} UTC · Queued ${uploadedImages.length} user uploads + 3 baseline frames`,
                ...agent.demoActivityLog,
              ],
            },
          }));
        }
      }

      setAgentStatuses((prev) => ({ ...prev, [agent.id]: 'completed' }));
    }

    setPipelineRunning(false);
    onPipelineComplete?.();
  };

  const handleResetDemo = () => {
    setLiveOverrides({});
    setAgentStatuses({
      'disaster-detection': 'completed',
      'damage-assessment': 'completed',
      'population-risk': 'completed',
      'rescue-route': 'completed',
      'emergency-coordination': 'completed',
    });
  };

  const override = liveOverrides[activeAgent.id];
  const displayTrace = override?.trace ?? activeAgent.demoReasoningTrace;
  const displayOutput = override?.output ?? activeAgent.demoStructuredOutput;
  const displayLogs = override?.logs ?? activeAgent.demoActivityLog;

  return (
    <div className="space-y-6">
      <DemoNoticeBanner
        backend={backend}
        contextNote={
          backend.status === 'connected'
            ? 'Connected to Python FastAPI orchestrator. Running the 5 agents invokes POST /api/v1/agents/run.'
            : 'All 5 AI Agents are running in SIMULATION DATA mode against the Adyar, Chennai flood scenario. Connect FastAPI for live orchestration.'
        }
        onOpenSettings={onOpenSettings}
      />

      {/* Orchestration Header */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-cyan-400/15 bg-[#0A172D] p-5">
        <div>
          <h2 className="text-base font-semibold text-white">
            AI Multi-Agent Orchestration (Adyar, Chennai Simulation)
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Disaster Detection · Damage Assessment · Population Risk · Rescue Route Optimization · Emergency Coordination
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleResetDemo}
            disabled={pipelineRunning}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white hover:bg-white/10 disabled:opacity-50 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={() => void handleRunPipeline()}
            disabled={pipelineRunning}
            className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2 text-xs font-semibold text-[#061022] transition-colors hover:bg-cyan-100 disabled:opacity-60 whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5" />
            <span>
              {pipelineRunning
                ? 'Running 5 Agents...'
                : backend.status === 'connected'
                ? 'Run All 5 Agents (FastAPI Live)'
                : 'Run All 5 Simulated Agents'}
            </span>
          </button>
        </div>
      </section>

      {/* 5 Agent Selector Strip */}
      <section className="grid grid-cols-1 gap-3 md:grid-cols-5">
        {AGENTIC_AI_PROFILES.map((agent) => {
          const isSelected = activeAgent.id === agent.id;
          const runState = agentStatuses[agent.id];
          return (
            <button
              key={agent.id}
              type="button"
              onClick={() => setSelectedAgentId(agent.id)}
              className={`flex flex-col justify-between rounded-lg border p-4 text-left transition-all ${
                isSelected
                  ? 'border-cyan-400 bg-cyan-400/15 text-white'
                  : 'border-cyan-400/15 bg-[#0A172D] text-white hover:border-cyan-400/35'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-cyan-300 tabular-nums">
                    0{agent.order}
                  </span>
                  <span
                    className={`text-[11px] font-medium ${
                      runState === 'completed'
                        ? 'text-emerald-400'
                        : runState === 'running'
                        ? 'text-orange-300'
                        : 'text-slate-400'
                    }`}
                  >
                    {runState === 'completed'
                      ? 'Completed'
                      : runState === 'running'
                      ? 'Processing'
                      : 'Queued'}
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-semibold leading-snug text-white">
                  {agent.name}
                </h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {agent.assignedTask}
              </p>
            </button>
          );
        })}
      </section>

      {/* Active Agent Workspace */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-lg border border-cyan-400/15 bg-[#0A172D] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-cyan-400/25 bg-[#061022]">
                <Bot className="h-5 w-5 text-cyan-400" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white">
                  0{activeAgent.order}. {activeAgent.name}
                </h3>
                <p className="font-mono text-xs text-slate-400">
                  {activeAgent.specialty}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {backend.status === 'connected' && liveOverrides[activeAgent.id]
                ? 'FastAPI Live Result'
                : 'SIMULATION DATA Result'}
            </span>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-300">
              Processing Result & Reasoning Trace
            </h4>
            <p className="mt-2 rounded-md border border-white/10 bg-[#061022] p-4 text-sm leading-relaxed text-slate-200">
              {displayTrace}
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-300">
              Agent Activity Log
            </h4>
            <ul className="mt-2 space-y-1.5 rounded-md border border-white/10 bg-[#061022] p-3.5 font-mono text-xs text-slate-300">
              {displayLogs.map((log, i) => (
                <li key={i}>{log}</li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <h4 className="text-xs font-semibold text-slate-300">Input Contract</h4>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-400">
                {activeAgent.inputContract.map((item) => (
                  <li key={item}>· {item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-slate-300">Output Contract</h4>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-400">
                {activeAgent.outputContract.map((item) => (
                  <li key={item}>· {item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Structured JSON Payload */}
        <div className="lg:col-span-5 rounded-lg border border-cyan-400/15 bg-[#0A172D] p-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h4 className="text-sm font-semibold text-white">
              Structured Agent Output
            </h4>
            <span className="font-mono text-xs text-orange-300">SIMULATION JSON</span>
          </div>
          <pre className="mt-4 overflow-x-auto rounded-md border border-white/10 bg-[#050C1A] p-4 font-mono text-xs leading-relaxed text-cyan-200">
            {JSON.stringify(displayOutput, null, 2)}
          </pre>
        </div>
      </section>
    </div>
  );
};

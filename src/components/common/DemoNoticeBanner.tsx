import React from 'react';
import { ShieldAlert } from 'lucide-react';
import type { BackendConnectionState } from '../../types/disaster';

interface DemoNoticeBannerProps {
  backend: BackendConnectionState;
  contextNote: string;
  onOpenSettings?: () => void;
}

export const DemoNoticeBanner: React.FC<DemoNoticeBannerProps> = ({
  backend,
  contextNote,
  onOpenSettings,
}) => {
  const isLive = backend.status === 'connected';

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-orange-400/25 bg-[#0A1830] px-4 py-2.5 text-xs text-slate-300">
      <div className="flex items-start sm:items-center gap-2.5">
        <ShieldAlert className="mt-0.5 sm:mt-0 h-4 w-4 shrink-0 text-orange-400" />
        <p className="leading-relaxed">
          <span className="font-semibold text-orange-300">
            {isLive
              ? 'SIMULATION DATA + FastAPI Connected'
              : 'SIMULATION DATA · Educational Flood Test (Adyar, Chennai)'}
          </span>
          <span className="mx-1.5 text-slate-500" aria-hidden="true">
            ·
          </span>
          <span>{contextNote}</span>
        </p>
      </div>

      {!isLive && onOpenSettings && (
        <button
          type="button"
          onClick={onOpenSettings}
          className="text-xs font-medium text-cyan-300 underline underline-offset-4 hover:text-white whitespace-nowrap shrink-0"
        >
          Configure FastAPI Backend
        </button>
      )}
    </div>
  );
};

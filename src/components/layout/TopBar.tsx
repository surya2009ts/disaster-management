import React from 'react';
import { Menu, Server, Upload } from 'lucide-react';
import type { BackendConnectionState, ModuleId } from '../../types/disaster';
import { NAV_ITEMS } from './Sidebar';

interface TopBarProps {
  activeModule: ModuleId;
  backend: BackendConnectionState;
  onOpenMobileMenu: () => void;
  onOpenSettings: () => void;
  onQuickUpload: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeModule,
  backend,
  onOpenMobileMenu,
  onOpenSettings,
  onQuickUpload,
}) => {
  const currentItem = NAV_ITEMS.find((item) => item.id === activeModule);
  const isLive = backend.status === 'connected';

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-cyan-400/15 bg-[#071327] px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-white/15 text-slate-200 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 min-w-0 text-sm">
          <span className="hidden text-cyan-300/80 sm:inline whitespace-nowrap">
            Adyar, Chennai Simulation
          </span>
          <span className="hidden text-slate-600 sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="truncate font-semibold text-white text-base sm:text-lg">
            {currentItem?.label ?? 'Operations Dashboard'}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onOpenSettings}
          className={`hidden sm:inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
            isLive
              ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
              : 'border-orange-400/30 bg-orange-500/10 text-orange-200 hover:bg-orange-500/20'
          }`}
        >
          <Server className="h-3.5 w-3.5" />
          <span>
            {isLive
              ? `Live Backend · ${backend.latencyMs ?? 0}ms`
              : 'Demo Dataset Mode · FastAPI Offline'}
          </span>
        </button>

        <button
          type="button"
          onClick={onQuickUpload}
          className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2 text-xs font-semibold text-[#061022] transition-colors hover:bg-cyan-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <Upload className="h-3.5 w-3.5" />
          <span>Upload Media</span>
        </button>
      </div>
    </header>
  );
};

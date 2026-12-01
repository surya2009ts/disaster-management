import React from 'react';
import {
  Activity,
  Bot,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileSpreadsheet,
  FolderUp,
  Hospital,
  LayoutDashboard,
  Map as MapIcon,
  ScanSearch,
  Settings,
  ShieldAlert,
  Siren,
  X,
} from 'lucide-react';
import type { BackendConnectionState, ModuleId } from '../../types/disaster';

export interface NavItem {
  id: ModuleId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Operations Dashboard', icon: LayoutDashboard },
  { id: 'data-collection', label: 'Data Collection', icon: FolderUp },
  { id: 'object-detection', label: 'Disaster Intelligence', icon: ScanSearch },
  { id: 'damage-assessment', label: 'Damage Assessment', icon: ShieldAlert },
  { id: 'georeferencing', label: 'Georeferencing', icon: Compass },
  { id: 'interactive-map', label: 'Map & Geointelligence', icon: MapIcon },
  { id: 'emergency-planning', label: 'Rescue Operations', icon: Siren },
  { id: 'spatial-analysis', label: 'Hospitals & Shelters', icon: Hospital },
  { id: 'agentic-ai', label: 'AI Agents', icon: Bot },
  { id: 'reports', label: 'Reports & Analytics', icon: FileSpreadsheet },
  { id: 'settings', label: 'System Settings', icon: Settings },
];

interface SidebarProps {
  activeModule: ModuleId;
  onSelectModule: (moduleId: ModuleId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  backend: BackendConnectionState;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  mobileOpen,
  onCloseMobile,
  collapsed,
  onToggleCollapse,
  backend,
}) => {
  const handleSelect = (id: ModuleId) => {
    onSelectModule(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-cyan-400/15 bg-[#061022] transition-all duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0 w-68' : '-translate-x-full'
        } ${collapsed ? 'lg:w-[74px]' : 'lg:w-64'}`}
        aria-label="Primary Module Navigation"
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-cyan-400/15 px-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-cyan-400 to-sky-500 text-[#050C1A] shadow-sm">
              <Activity className="h-4 w-4" />
            </div>
            {!collapsed && (
              <span className="truncate font-semibold tracking-tight text-white text-base whitespace-nowrap">
                Disaster Rescue AI
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-10 w-10 items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden h-8 w-8 items-center justify-center rounded-md border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 lg:flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {!collapsed && (
          <div className="px-4 pt-4 pb-2">
            <p className="text-xs font-medium text-slate-400">Command Modules</p>
          </div>
        )}

        <nav className={`flex-1 space-y-1 overflow-y-auto px-2.5 pb-4 ${collapsed ? 'pt-3' : ''}`}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                title={collapsed ? item.label : undefined}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm font-medium transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  collapsed ? 'justify-center px-2' : ''
                } ${
                  isActive
                    ? 'bg-cyan-400/15 text-cyan-300 border border-cyan-400/35'
                    : 'text-slate-300 border border-transparent hover:bg-white/6 hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-cyan-300' : 'text-slate-400'
                  }`}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Bottom Mode Card */}
        <div className="border-t border-cyan-400/15 p-3">
          {collapsed ? (
            <button
              type="button"
              onClick={() => handleSelect('settings')}
              title={`Mode: ${backend.status === 'connected' ? 'FastAPI Live' : 'Demo Dataset Mode'}`}
              className="flex h-10 w-full items-center justify-center rounded-md border border-white/10 bg-[#0A1830] text-cyan-300 hover:bg-white/10"
              aria-label="Open System Settings"
            >
              <Settings className="h-4 w-4" />
            </button>
          ) : (
            <div className="rounded-lg border border-cyan-400/15 bg-[#0A1830] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-white">Runtime Mode</span>
                <span
                  className={`text-xs font-semibold ${
                    backend.status === 'connected'
                      ? 'text-emerald-400'
                      : 'text-orange-300'
                  }`}
                >
                  {backend.status === 'connected' ? 'Live Backend' : 'Demo Mode'}
                </span>
              </div>
              <p className="mt-1 truncate font-mono text-[11px] text-slate-400 tabular-nums">
                Adyar, Chennai · {backend.baseUrl}
              </p>
              <button
                type="button"
                onClick={() => handleSelect('settings')}
                className="mt-2.5 w-full rounded-md border border-cyan-400/25 bg-cyan-400/10 px-3 py-1.5 text-xs font-medium text-cyan-200 transition-colors hover:bg-cyan-400/20 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                Backend & Settings
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

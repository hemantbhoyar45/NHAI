import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  History,
  AlertTriangle,
  BarChart3,
  FileSpreadsheet,
  Settings
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
}

export default function Sidebar({ currentTab, setCurrentTab }: SidebarProps) {
  const primaryNav = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'attendance', label: 'Attendance', icon: Users },
    { id: 'trust', label: 'Trust Scores', icon: ShieldCheck },
    { id: 'audit', label: 'Audit Logs', icon: History },
  ];

  const secondaryNav = [
    { id: 'fraud', label: 'Fraud Alerts', icon: AlertTriangle, phase2: true },
    { id: 'workforce', label: 'Workforce', icon: BarChart3, phase2: true },
    { id: 'reports', label: 'Reports', icon: FileSpreadsheet, phase2: true },
    { id: 'settings', label: 'Settings', icon: Settings, phase2: true },
  ];

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between h-screen sticky top-0">
      <div className="flex flex-col">
        {/* Logo / Brand header */}
        <div className="h-16 flex items-center px-6 border-b border-slate-800 gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <span className="font-extrabold text-white text-sm">N</span>
          </div>
          <div>
            <span className="font-extrabold text-white tracking-wide text-lg">NETRA AI</span>
            <span className="text-[10px] text-indigo-400 font-bold block leading-none">NHAI CORE v1</span>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="p-4 space-y-1">
          <p className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Main Console</p>
          {primaryNav.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg shadow-indigo-600/10'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`} />
                {item.label}
              </button>
            );
          })}

          <div className="h-px bg-slate-800 my-4" />

          <p className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Phase 2 Preview</p>
          {secondaryNav.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-slate-800 text-slate-100'
                    : 'text-slate-500 hover:bg-slate-800/40 hover:text-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
                <span className="text-[9px] bg-slate-800 text-indigo-400 font-bold px-1.5 py-0.5 rounded border border-indigo-500/20">P2</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Info */}
      <div className="p-4 border-t border-slate-800 bg-slate-900/60 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs text-slate-400 font-medium">Node Sync Active</span>
        </div>
        <span className="text-[10px] font-mono text-slate-600">v1.0.0</span>
      </div>
    </aside>
  );
}

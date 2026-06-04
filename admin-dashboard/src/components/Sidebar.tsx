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
    <aside className="w-72 bg-gradient-to-b from-blue-600 to-blue-700 flex flex-col justify-between h-screen sticky top-0 shadow-xl">
      <div className="flex flex-col">
        {/* Logo / Brand Header */}
        <div className="h-20 flex items-center px-6 border-b border-blue-400/30 gap-4 bg-gradient-to-r from-blue-600 to-blue-700">
          <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center shadow-lg transform hover:scale-110 transition">
            <span className="font-extrabold text-blue-600 text-lg">N</span>
          </div>
          <div>
            <span className="font-extrabold text-white tracking-tight text-base">NETRA AI</span>
            <span className="text-[9px] text-blue-100 font-bold block leading-none">NHAI CORE v1</span>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="p-4 space-y-2 overflow-y-auto flex-1">
          <p className="px-4 text-[9px] font-bold text-blue-100 uppercase tracking-widest mb-3 mt-2">Main Console</p>
          {primaryNav.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 group relative overflow-hidden ${
                  isActive
                    ? 'bg-white text-blue-700 shadow-lg'
                    : 'text-blue-100 hover:text-white hover:bg-blue-500/40'
                }`}
              >
                <Icon className={`w-5 h-5 relative z-10 ${isActive ? 'text-blue-600' : 'text-blue-100 group-hover:text-white'}`} />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}

          <div className="h-px bg-blue-400/30 my-4" />

          <p className="px-4 text-[9px] font-bold text-blue-100 uppercase tracking-widest mb-3">Phase 2 Preview</p>
          {secondaryNav.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 group ${
                  isActive
                    ? 'bg-blue-400 text-white'
                    : 'text-blue-100 hover:bg-blue-500/40 hover:text-white border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </div>
                <span className="text-[8px] bg-white text-blue-600 font-bold px-2 py-1 rounded-full">P2</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Info */}
      <div className="p-4 border-t border-blue-400/30 bg-blue-700 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-white animate-pulse shadow-lg" />
          <span className="text-xs text-blue-100 font-semibold">Sync Active</span>
        </div>
        <span className="text-[10px] font-mono text-slate-600">v1.0.0</span>
      </div>
    </aside>
  );
}

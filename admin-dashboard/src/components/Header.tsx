import { useEffect, useState } from 'react';
import { Shield, Wifi, WifiOff, ChevronDown, CheckCircle } from 'lucide-react';
import axios from 'axios';

interface HeaderProps {
  currentTab: string;
  role: string;
  setRole: (role: string) => void;
}

export default function Header({ currentTab, role, setRole }: HeaderProps) {
  const [online, setOnline] = useState<boolean | null>(null);

  useEffect(() => {
    const checkBackend = async () => {
      try {
        await axios.get('/api/v1/health');
        setOnline(true);
      } catch {
        setOnline(false);
      }
    };
    checkBackend();
    const interval = setInterval(checkBackend, 15000);
    return () => clearInterval(interval);
  }, []);

  const getTitle = () => {
    switch (currentTab) {
      case 'overview':
        return 'System Performance Overview';
      case 'attendance':
        return 'Attendance Ledger Analytics';
      case 'trust':
        return 'Trust & Identity Monitoring';
      case 'audit':
        return 'Security Audit Trails';
      case 'fraud':
        return 'Fraud Detections (Phase 2 Preview)';
      case 'workforce':
        return 'Workforce Capacity (Phase 2 Preview)';
      case 'reports':
        return 'Data Reports Export (Phase 2 Preview)';
      case 'settings':
        return 'Core System Configuration';
      default:
        return 'NHAI Control Center';
    }
  };

  return (
    <header className="h-16 border-b border-slate-800 bg-slate-900/60 backdrop-blur-md sticky top-0 z-40 px-8 flex items-center justify-between">
      <div className="flex flex-col">
        <h1 className="text-lg font-bold text-white leading-none">{getTitle()}</h1>
        <span className="text-xs text-slate-400 mt-1 font-medium">NHAI National Highways Network</span>
      </div>

      <div className="flex items-center gap-6">
        {/* Backend connectivity indicator */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700/50 text-xs">
          {online === null ? (
            <div className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-pulse" />
          ) : online ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-slate-300 font-semibold">Node Connected</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-slate-300 font-semibold">Offline (Local Demo)</span>
            </>
          )}
        </div>

        {/* Demo Session Role Switcher */}
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-indigo-400" />
          <div className="relative group">
            <button className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs py-1.5 px-3 rounded-lg border border-slate-700 transition-colors">
              <span className="capitalize">Role: {role}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>
            
            <div className="absolute right-0 mt-1 w-40 bg-slate-900 border border-slate-800 rounded-lg shadow-xl py-1 hidden group-hover:block z-50">
              {['admin', 'supervisor', 'auditor'].map((r) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  className={`w-full text-left px-3 py-1.5 text-xs capitalize transition-colors flex items-center justify-between ${
                    role === r
                      ? 'text-white bg-indigo-600/30 font-bold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <span>{r}</span>
                  {role === r && <CheckCircle className="w-3.5 h-3.5 text-indigo-400" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

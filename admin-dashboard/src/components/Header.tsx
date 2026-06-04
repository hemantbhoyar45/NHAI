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
    <header className="h-20 border-b border-blue-200 bg-gradient-to-r from-white via-blue-50 to-white sticky top-0 z-40 px-8 flex items-center justify-between shadow-md">
      <div className="flex flex-col gap-0.5">
        <h1 className="text-xl font-bold text-slate-900 leading-none tracking-tight">{getTitle()}</h1>
        <span className="text-xs text-slate-600 font-medium">NHAI National Highways Authority of India</span>
      </div>

      <div className="flex items-center gap-4">
        {/* Backend connectivity indicator */}
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-blue-50 border border-blue-200 text-xs font-semibold hover:bg-blue-100 transition">
          {online === null ? (
            <>
              <div className="w-2 h-2 rounded-full bg-slate-400 animate-pulse" />
              <span className="text-slate-700">Checking...</span>
            </>
          ) : online ? (
            <>
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-lg shadow-emerald-500/50" />
              <span className="text-emerald-700">Connected</span>
            </>
          ) : (
            <>
              <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shadow-lg shadow-amber-500/50" />
              <span className="text-amber-700">Offline Demo</span>
            </>
          )}
        </div>

        {/* Demo Session Role Switcher */}
        <div className="flex items-center gap-3 px-4 py-2 rounded-full bg-blue-50 border border-blue-200 hover:bg-blue-100 transition">
          <Shield className="w-4 h-4 text-blue-600" />
          <div className="relative group">
            <button className="flex items-center gap-2 text-slate-800 font-semibold text-xs capitalize transition-all py-0">
              <span>{role}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-800 transition" />
            </button>
            
            <div className="absolute right-0 mt-2 w-44 bg-white border border-blue-200 rounded-xl shadow-xl py-2 hidden group-hover:block z-50">
              {['admin', 'supervisor', 'auditor'].map((r) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  className={`w-full text-left px-4 py-2.5 text-xs capitalize font-semibold transition-all flex items-center justify-between hover:bg-blue-50 ${
                    role === r
                      ? 'text-blue-700 bg-blue-100 border-l-2 border-blue-600'
                      : 'text-slate-700'
                  }`}
                >
                  <span>{r}</span>
                  {role === r && <CheckCircle className="w-3.5 h-3.5 text-blue-600" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

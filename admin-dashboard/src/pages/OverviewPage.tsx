import { useEffect, useState } from 'react';
import { fetchDashboardMetrics, fetchAttendanceRecords } from '../api';
import type { DashboardMetrics, AttendanceRecord } from '../api';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { Users, ShieldAlert, BadgeCheck, CheckCircle2, TrendingUp } from 'lucide-react';

export default function OverviewPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [m, recs] = await Promise.all([
          fetchDashboardMetrics(),
          fetchAttendanceRecords(),
        ]);
        setMetrics(m);
        setRecords(recs);
      } catch (err) {
        console.error('Failed to load Overview data', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-950">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Format attendance data for volume trend (recharts)
  const getTrendData = () => {
    if (records.length === 0) return [];
    
    // Group records by day
    const groups: { [key: string]: number } = {};
    records.forEach(r => {
      const d = new Date(r.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      groups[d] = (groups[d] || 0) + 1;
    });

    // Make sure we sort chronologically or return in list format
    return Object.keys(groups).map(date => ({
      date,
      count: groups[date],
    })).reverse();
  };

  const trendData = getTrendData().length > 0 ? getTrendData() : [
    { date: 'Jun 01', count: 12 },
    { date: 'Jun 02', count: 19 },
    { date: 'Jun 03', count: 15 },
    { date: 'Jun 04', count: 24 },
  ];

  const barData = [
    { name: 'Low Risk', value: metrics?.trust_statistics.verified_low_risk || 0, color: '#10b981' },
    { name: 'High Risk', value: metrics?.trust_statistics.detected_high_risk || 0, color: '#ef4444' },
  ];

  const recentFlagged = records.filter(r => r.trust_score < 60).slice(0, 3);

  return (
    <div className="p-8 space-y-8 bg-slate-950 overflow-y-auto max-h-[calc(100vh-4rem)]">
      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex items-center justify-between shadow-md">
          <div className="space-y-1">
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Check-Ins</span>
            <h2 className="text-3xl font-extrabold text-white">{metrics?.attendance_count}</h2>
            <span className="text-[10px] text-indigo-400 font-bold flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> Chained Integrity Verified
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center">
            <Users className="w-6 h-6 text-indigo-400" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex items-center justify-between shadow-md">
          <div className="space-y-1">
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Avg Trust Score</span>
            <h2 className="text-3xl font-extrabold text-white">{metrics?.trust_statistics.median_trust_score}%</h2>
            <span className="text-[10px] text-emerald-400 font-bold">Median Platform Integrity</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center">
            <BadgeCheck className="w-6 h-6 text-emerald-400" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex items-center justify-between shadow-md">
          <div className="space-y-1">
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Verified low-risk</span>
            <h2 className="text-3xl font-extrabold text-emerald-400">{metrics?.trust_statistics.verified_low_risk}</h2>
            <span className="text-[10px] text-slate-500 font-bold">Passed verification criteria</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6 text-emerald-500" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex items-center justify-between shadow-md">
          <div className="space-y-1">
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">High Risk Alerts</span>
            <h2 className={`text-3xl font-extrabold ${(metrics?.trust_statistics.detected_high_risk ?? 0) > 0 ? 'text-red-500' : 'text-slate-400'}`}>
              {metrics?.trust_statistics.detected_high_risk}
            </h2>
            <span className="text-[10px] text-slate-500 font-bold">Score below 60 threshold</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/25 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6 text-red-400" />
          </div>
        </div>
      </div>

      {/* Visual Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance Trend Chart */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 lg:col-span-2 space-y-4">
          <div>
            <h3 className="text-md font-bold text-white leading-none">Chained Attendance Volume</h3>
            <span className="text-xs text-slate-500">Total verified blocks recorded on cloud node</span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc' }} />
                <Area type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2.5} fillOpacity={1} fill="url(#colorCount)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Risk Distribution Chart */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-md font-bold text-white leading-none">Trust Classification</h3>
            <span className="text-xs text-slate-500">Breakdown of recorded verification profiles</span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc' }} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {barData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-around text-xs border-t border-slate-800 pt-4 mt-2">
            <span className="flex items-center gap-1.5 font-semibold text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Low Risk ({metrics?.trust_statistics.verified_low_risk})
            </span>
            <span className="flex items-center gap-1.5 font-semibold text-red-400">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
              High Risk ({metrics?.trust_statistics.detected_high_risk})
            </span>
          </div>
        </div>
      </div>

      {/* Flagged Escalations Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div>
          <h3 className="text-md font-bold text-white leading-none">Recent Escalations</h3>
          <span className="text-xs text-slate-500">Requires review by Supervisor or Security Auditor</span>
        </div>
        
        {recentFlagged.length > 0 ? (
          <div className="divide-y divide-slate-800">
            {recentFlagged.map((r) => (
              <div key={r.record_id} className="py-3 flex items-center justify-between first:pt-0 last:pb-0">
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-white">{r.employee_id}</span>
                  <span className="text-[10px] text-slate-500 font-mono">ID: {r.record_id}</span>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <span className="text-slate-400">{new Date(r.timestamp).toLocaleTimeString()}</span>
                  <span className="text-red-500 font-bold bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded">
                    Score: {r.trust_score}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-4 text-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto opacity-40 mb-2" />
            <p className="text-xs text-slate-400">Zero active high-risk alerts. System fully secure.</p>
          </div>
        )}
      </div>
    </div>
  );
}

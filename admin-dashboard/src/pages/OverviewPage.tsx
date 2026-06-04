import { useCallback, useEffect, useState } from 'react';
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
import ErrorState from '../components/ErrorState';

export default function OverviewPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [m, recs] = await Promise.all([
        fetchDashboardMetrics(),
        fetchAttendanceRecords(),
      ]);
      setMetrics(m);
      setRecords(recs);
    } catch (err) {
      console.error('Failed to load Overview data', err);
      setError('Could not load dashboard metrics from the backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-950">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !metrics) {
    return <ErrorState message={error ?? 'No dashboard metrics were returned.'} onRetry={loadData} />;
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

  const trendData = getTrendData();

  const barData = [
    { name: 'Low Risk', value: metrics.trust_statistics.verified_low_risk || 0, color: '#10b981' },
    { name: 'High Risk', value: metrics.trust_statistics.detected_high_risk || 0, color: '#ef4444' },
  ];

  const recentFlagged = records.filter(r => r.trust_score < 60).slice(0, 3);

  return (
    <div className="p-8 space-y-8 bg-white overflow-y-auto max-h-[calc(100vh-4rem)]">
      {/* Top Section Title */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Dashboard Analytics</h2>
          <p className="text-sm text-slate-500 mt-1">Real-time system performance metrics</p>
        </div>
      </div>

      {/* Metrics Cards - Premium Design */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Check-Ins Card */}
        <div className="group relative">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-blue-500 rounded-2xl blur opacity-0 group-hover:opacity-100 transition duration-1000" />
          <div className="card-premium relative p-6 flex flex-col justify-between h-full min-h-[180px] bg-white border border-blue-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Total Check-Ins</span>
                <h2 className="text-4xl font-bold text-slate-900 mt-2">{metrics.attendance_count}</h2>
              </div>
            </div>
            <div className="flex items-end justify-between">
              <span className="text-[11px] text-blue-700 font-bold flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                Chained Integrity Verified
              </span>
              <div className="w-14 h-14 rounded-xl bg-blue-100 border border-blue-300 flex items-center justify-center">
                <Users className="w-7 h-7 text-blue-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Avg Trust Score Card */}
        <div className="group relative">
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-100 to-emerald-50 rounded-2xl blur opacity-50 group-hover:opacity-100 transition duration-1000" />
          <div className="card-premium relative p-6 flex flex-col justify-between h-full min-h-[180px]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-slate-600 text-xs font-semibold uppercase tracking-wider">Avg Trust Score</span>
                <h2 className="text-4xl font-bold text-emerald-600 mt-2">{metrics.trust_statistics.median_trust_score}%</h2>
              </div>
            </div>
            <div className="flex items-end justify-between">
              <span className="text-[11px] text-emerald-700 font-bold">Median Platform Integrity</span>
              <div className="w-14 h-14 rounded-xl bg-emerald-100 border border-emerald-300 flex items-center justify-center">
                <BadgeCheck className="w-7 h-7 text-emerald-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Verified Low-Risk Card */}
        <div className="group relative">
          <div className="absolute inset-0 bg-gradient-to-r from-green-100 to-green-50 rounded-2xl blur opacity-50 group-hover:opacity-100 transition duration-1000" />
          <div className="card-premium relative p-6 flex flex-col justify-between h-full min-h-[180px]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-slate-600 text-xs font-semibold uppercase tracking-wider">Verified Low-Risk</span>
                <h2 className="text-4xl font-bold text-green-600 mt-2">{metrics.trust_statistics.verified_low_risk}</h2>
              </div>
            </div>
            <div className="flex items-end justify-between">
              <span className="text-[11px] text-green-700 font-bold">Passed Verification</span>
              <div className="w-14 h-14 rounded-xl bg-green-100 border border-green-300 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7 text-green-600" />
              </div>
            </div>
          </div>
        </div>

        {/* High Risk Alerts Card */}
        <div className="group relative">
          <div className="absolute inset-0 bg-gradient-to-r from-red-100 to-red-50 rounded-2xl blur opacity-50 group-hover:opacity-100 transition duration-1000" />
          <div className="card-premium relative p-6 flex flex-col justify-between h-full min-h-[180px]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-slate-600 text-xs font-semibold uppercase tracking-wider">High Risk Alerts</span>
                <h2 className={`text-4xl font-bold mt-2 ${(metrics.trust_statistics.detected_high_risk ?? 0) > 0 ? 'text-red-600' : 'text-slate-400'}`}>
                  {metrics.trust_statistics.detected_high_risk}
                </h2>
              </div>
            </div>
            <div className="flex items-end justify-between">
              <span className="text-[11px] text-red-700 font-bold">Score below 60</span>
              <div className="w-14 h-14 rounded-xl bg-red-100 border border-red-300 flex items-center justify-center">
                <ShieldAlert className="w-7 h-7 text-red-600" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance Trend Chart - Large Card */}
        <div className="lg:col-span-2 group relative">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-100 to-blue-50 rounded-2xl blur opacity-50 group-hover:opacity-100 transition duration-1000" />
          <div className="card-premium relative p-8 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Attendance Trends</h3>
                <span className="text-sm text-slate-600 mt-1 block">Blockchain-verified check-ins timeline</span>
              </div>
              <div className="px-3 py-1.5 rounded-full bg-blue-100 border border-blue-300 text-blue-700 text-xs font-semibold">Live Data</div>
            </div>
            <div className="h-80 w-full">
              {trendData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#bfdbfe" />
                    <XAxis dataKey="date" stroke="#6b7280" fontSize={12} tickLine={false} />
                    <YAxis stroke="#6b7280" fontSize={12} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#bfdbfe', color: '#1f2937', borderRadius: '8px' }} />
                    <Area type="monotone" dataKey="count" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#colorCount)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center border border-dashed border-blue-200 rounded-xl">
                  <TrendingUp className="w-12 h-12 text-slate-400 mb-3" />
                  <p className="text-base text-slate-600 font-medium">No attendance recorded yet</p>
                  <p className="text-xs text-slate-500 mt-2">Check-ins will appear here in real-time</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Risk Distribution Chart */}
        <div className="group relative">
          <div className="absolute inset-0 bg-gradient-to-r from-orange-100 to-orange-50 rounded-2xl blur opacity-50 group-hover:opacity-100 transition duration-1000" />
          <div className="card-premium relative p-8 flex flex-col justify-between space-y-6">
            <div>
              <h3 className="text-xl font-bold text-slate-900">Trust Distribution</h3>
              <span className="text-sm text-slate-600 mt-1 block">Verification profile breakdown</span>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#bfdbfe" />
                  <XAxis dataKey="name" stroke="#6b7280" fontSize={11} tickLine={false} />
                  <YAxis stroke="#6b7280" fontSize={11} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#bfdbfe', color: '#1f2937', borderRadius: '8px' }} />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                    {barData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="border-t border-blue-200 pt-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                  <span className="w-3 h-3 rounded-full bg-emerald-500" />
                  Low Risk
                </span>
                <span className="text-lg font-bold text-emerald-600">{metrics.trust_statistics.verified_low_risk}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-semibold text-red-700">
                  <span className="w-3 h-3 rounded-full bg-red-500" />
                  High Risk
                </span>
                <span className="text-lg font-bold text-red-600">{metrics.trust_statistics.detected_high_risk}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Flagged Escalations Panel */}
      <div className="group relative">
        <div className="absolute inset-0 bg-gradient-to-r from-red-100 to-pink-50 rounded-2xl blur opacity-50 group-hover:opacity-100 transition duration-1000" />
        <div className="card-premium relative p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-slate-900">Active Escalations</h3>
              <span className="text-sm text-slate-600 mt-1 block">High-risk records requiring review</span>
            </div>
            <div className="px-3 py-1.5 rounded-full bg-red-100 border border-red-300 text-red-700 text-xs font-semibold">
              {recentFlagged.length} Alert(s)
            </div>
          </div>
          
          {recentFlagged.length > 0 ? (
            <div className="space-y-3">
              {recentFlagged.map((r) => (
                <div key={r.record_id} className="p-4 rounded-xl bg-red-50 border border-red-200 hover:border-red-300 transition">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <ShieldAlert className="w-4 h-4 text-red-600" />
                        <span className="text-sm font-bold text-red-700">{r.employee_id}</span>
                        <span className="text-xs text-slate-600">#{r.record_id}</span>
                      </div>
                      <p className="text-xs text-slate-600">
                        {new Date(r.timestamp).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="text-2xl font-bold text-red-600">{r.trust_score}%</span>
                      <span className="text-[10px] text-red-700 font-semibold">High Risk</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center border border-dashed border-blue-200 rounded-xl">
              <CheckCircle2 className="w-12 h-12 text-emerald-500/40 mx-auto mb-3" />
              <p className="text-base text-slate-700 font-medium">No Active Alerts</p>
              <p className="text-xs text-slate-600 mt-2">All records are within safe parameters</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { fetchAttendanceRecords } from '../api';
import type { AttendanceRecord } from '../api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ShieldAlert, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function TrustPage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchAttendanceRecords();
        setRecords(data);
      } catch (err) {
        console.error('Failed to load records', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-950">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Calculate histogram bins: [0-20, 21-40, 41-60, 61-80, 81-100]
  const getHistogramData = () => {
    const bins = [
      { name: '0-20', count: 0, color: '#ef4444' },
      { name: '21-40', count: 0, color: '#f97316' },
      { name: '41-60', count: 0, color: '#eab308' },
      { name: '61-80', count: 0, color: '#3b82f6' },
      { name: '81-100', count: 0, color: '#10b981' },
    ];

    records.forEach(r => {
      const score = r.trust_score;
      if (score <= 20) bins[0].count++;
      else if (score <= 40) bins[1].count++;
      else if (score <= 60) bins[2].count++;
      else if (score <= 80) bins[3].count++;
      else bins[4].count++;
    });

    return bins;
  };

  const histogramData = getHistogramData();
  const lowTrustRecords = records.filter(r => r.trust_score < 60);

  return (
    <div className="p-8 space-y-8 bg-slate-950 overflow-y-auto max-h-[calc(100vh-4rem)]">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trust Score Histogram */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 lg:col-span-2 space-y-4">
          <div>
            <h3 className="text-md font-bold text-white leading-none">Trust Score Distribution</h3>
            <span className="text-xs text-slate-500">Distribution frequency across identity scores</span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={histogramData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc' }} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {histogramData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bands breakdown */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div>
            <h3 className="text-md font-bold text-white leading-none">Score Classification Bands</h3>
            <span className="text-xs text-slate-500">How verification thresholds dictate action</span>
          </div>
          <div className="space-y-4 text-xs">
            <div className="flex items-start gap-3 bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-lg">
              <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1" />
              <div>
                <span className="font-bold text-emerald-400 block">High Trust (≥ 80)</span>
                <span className="text-slate-400">Automatic check-in approval. Verified low-risk.</span>
              </div>
            </div>

            <div className="flex items-start gap-3 bg-amber-500/10 border border-amber-500/20 p-3 rounded-lg">
              <span className="w-2 h-2 rounded-full bg-amber-500 mt-1" />
              <div>
                <span className="font-bold text-amber-400 block">Escalate (60–79)</span>
                <span className="text-slate-400">Supervisor validation required. Secondary geofence checks triggered.</span>
              </div>
            </div>

            <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/20 p-3 rounded-lg">
              <span className="w-2 h-2 rounded-full bg-red-500 mt-1" />
              <div>
                <span className="font-bold text-red-400 block">Reject (&lt; 60)</span>
                <span className="text-slate-400">Blocked entry. High-risk match failure or liveness spoof detected.</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Flagged Detections list */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-amber-500" />
          <div>
            <h3 className="text-md font-bold text-white leading-none">Security Flagged Cases</h3>
            <span className="text-xs text-slate-500">Identity score below threshold level requiring direct attention</span>
          </div>
        </div>

        {lowTrustRecords.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-800/40 border-b border-slate-800 text-slate-400 uppercase font-bold tracking-wider">
                  <th className="p-3">Employee ID</th>
                  <th className="p-3">Timestamp</th>
                  <th className="p-3">Face Score</th>
                  <th className="p-3">Liveness Score</th>
                  <th className="p-3">Overall Trust</th>
                  <th className="p-3">Detections</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {lowTrustRecords.map((r) => (
                  <tr key={r.record_id} className="hover:bg-slate-800/20 transition-colors">
                    <td className="p-3 font-bold text-white">{r.employee_id}</td>
                    <td className="p-3">{new Date(r.timestamp).toLocaleDateString()} {new Date(r.timestamp).toLocaleTimeString()}</td>
                    <td className="p-3 font-mono">{(r.face_match_score ?? 0).toFixed(4)}</td>
                    <td className="p-3 font-mono">{(r.liveness_score ?? 0).toFixed(4)}</td>
                    <td className="p-3 font-bold text-red-400">{r.trust_score}%</td>
                    <td className="p-3">
                      <span className="flex items-center gap-1 text-red-400 font-bold bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20 w-fit">
                        <AlertTriangle className="w-3.5 h-3.5" /> High Risk
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-8 text-center bg-slate-950/20 border border-dashed border-slate-800 rounded-xl">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto opacity-50 mb-2" />
            <p className="text-sm font-semibold text-slate-300">No anomalies detected.</p>
            <p className="text-xs text-slate-500 mt-1">All processed identity check-ins exceed safety limits.</p>
          </div>
        )}
      </div>
    </div>
  );
}

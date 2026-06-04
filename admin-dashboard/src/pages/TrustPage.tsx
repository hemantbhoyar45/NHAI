import { useCallback, useEffect, useState } from 'react';
import { fetchAttendanceRecords } from '../api';
import type { AttendanceRecord } from '../api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ShieldAlert, AlertTriangle, CheckCircle2 } from 'lucide-react';
import ErrorState from '../components/ErrorState';

export default function TrustPage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAttendanceRecords();
      setRecords(data);
    } catch (err) {
      console.error('Failed to load records', err);
      setError('Could not load trust data from the backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gradient-to-b from-blue-50 to-white">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
          <p className="text-sm text-slate-600 font-medium">Analyzing trust scores...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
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
    <div className="p-8 space-y-8 bg-white overflow-y-auto max-h-[calc(100vh-4rem)]">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trust Score Histogram */}
        <div className="bg-white border border-blue-200 rounded-2xl p-6 lg:col-span-2 space-y-4">
          <div>
            <h3 className="text-md font-bold text-slate-900 leading-none">Trust Score Distribution</h3>
            <span className="text-xs text-slate-600">Distribution frequency across identity scores</span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={histogramData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#bfdbfe" />
                <XAxis dataKey="name" stroke="#4b5563" fontSize={11} tickLine={false} />
                <YAxis stroke="#4b5563" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#3b82f6', color: '#1f2937' }} />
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
        <div className="bg-white border border-blue-200 rounded-2xl p-6 space-y-6">
          <div>
            <h3 className="text-md font-bold text-slate-900 leading-none">Score Classification Bands</h3>
            <span className="text-xs text-slate-600">How verification thresholds dictate action</span>
          </div>
          <div className="space-y-4 text-xs">
            <div className="flex items-start gap-3 bg-emerald-50 border border-emerald-300 p-3 rounded-lg">
              <span className="w-2 h-2 rounded-full bg-emerald-600 mt-1" />
              <div>
                <span className="font-bold text-emerald-700 block">High Trust (≥ 80)</span>
                <span className="text-slate-600">Automatic check-in approval. Verified low-risk.</span>
              </div>
            </div>

            <div className="flex items-start gap-3 bg-amber-50 border border-amber-300 p-3 rounded-lg">
              <span className="w-2 h-2 rounded-full bg-amber-600 mt-1" />
              <div>
                <span className="font-bold text-amber-700 block">Escalate (60–79)</span>
                <span className="text-slate-600">Supervisor validation required. Secondary geofence checks triggered.</span>
              </div>
            </div>

            <div className="flex items-start gap-3 bg-red-50 border border-red-300 p-3 rounded-lg">
              <span className="w-2 h-2 rounded-full bg-red-600 mt-1" />
              <div>
                <span className="font-bold text-red-700 block">Reject (&lt; 60)</span>
                <span className="text-slate-600">Blocked entry. High-risk match failure or liveness spoof detected.</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Flagged Detections list */}
      <div className="bg-white border border-blue-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-amber-600" />
          <div>
            <h3 className="text-md font-bold text-slate-900 leading-none">Security Flagged Cases</h3>
            <span className="text-xs text-slate-600">Identity score below threshold level requiring direct attention</span>
          </div>
        </div>

        {lowTrustRecords.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-blue-50 border-b border-blue-200 text-slate-600 uppercase font-bold tracking-wider">
                  <th className="p-3">Employee ID</th>
                  <th className="p-3">Timestamp</th>
                  <th className="p-3">Face Score</th>
                  <th className="p-3">Liveness Score</th>
                  <th className="p-3">Overall Trust</th>
                  <th className="p-3">Detections</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-100 text-slate-700">
                {lowTrustRecords.map((r) => (
                  <tr key={r.record_id} className="hover:bg-blue-50 transition-colors">
                    <td className="p-3 font-bold text-slate-900">{r.employee_id}</td>
                    <td className="p-3">{new Date(r.timestamp).toLocaleDateString()} {new Date(r.timestamp).toLocaleTimeString()}</td>
                    <td className="p-3 font-mono">{(r.face_match_score ?? 0).toFixed(4)}</td>
                    <td className="p-3 font-mono">{(r.liveness_score ?? 0).toFixed(4)}</td>
                    <td className="p-3 font-bold text-red-600">{r.trust_score}%</td>
                    <td className="p-3">
                      <span className="flex items-center gap-1 text-red-700 font-bold bg-red-100 px-2 py-0.5 rounded border border-red-300 w-fit">
                        <AlertTriangle className="w-3.5 h-3.5" /> High Risk
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-8 text-center bg-blue-50 border border-dashed border-blue-300 rounded-xl">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto opacity-50 mb-2" />
            <p className="text-sm font-semibold text-slate-700">No anomalies detected.</p>
            <p className="text-xs text-slate-600 mt-1">All processed identity check-ins exceed safety limits.</p>
          </div>
        )}
      </div>
    </div>
  );
}

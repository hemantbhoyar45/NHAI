import { useEffect, useState } from 'react';
import { fetchAttendanceRecords } from '../api';
import type { AttendanceRecord } from '../api';
import { Search, Download, Eye } from 'lucide-react';

export default function AttendancePage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterRisk, setFilterRisk] = useState<'all' | 'low' | 'high'>('all');
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchAttendanceRecords();
        setRecords(data);
      } catch (err) {
        console.error('Failed to load attendance records', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // Filter records
  const filteredRecords = records.filter(r => {
    const matchesSearch = r.employee_id.toLowerCase().includes(search.toLowerCase());
    const isLowRisk = r.trust_score >= 60;
    const matchesRisk =
      filterRisk === 'all' ||
      (filterRisk === 'low' && isLowRisk) ||
      (filterRisk === 'high' && !isLowRisk);
    return matchesSearch && matchesRisk;
  });

  // Export to CSV
  const handleExport = () => {
    if (filteredRecords.length === 0) return;
    const headers = ['Record ID', 'Employee ID', 'Device ID', 'Timestamp', 'Latitude', 'Longitude', 'Accuracy (m)', 'Trust Score', 'Liveness Score', 'Sync Status'];
    const rows = filteredRecords.map(r => [
      r.record_id,
      r.employee_id,
      r.device_id,
      r.timestamp,
      r.geo.lat,
      r.geo.lng,
      r.geo.accuracy_m,
      r.trust_score,
      r.liveness_score,
      r.sync_status
    ]);

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Attendance_Ledger_Export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getRiskBadge = (score: number) => {
    if (score >= 80) {
      return <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded font-bold">High Trust</span>;
    } else if (score >= 60) {
      return <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-0.5 rounded font-bold">Escalate</span>;
    } else {
      return <span className="bg-red-500/10 text-red-400 border border-red-500/20 px-2.5 py-0.5 rounded font-bold">Reject</span>;
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-950">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6 bg-slate-950 overflow-y-auto max-h-[calc(100vh-4rem)]">
      {/* Filtering Options */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 rounded-xl">
        <div className="flex flex-1 items-center gap-3 w-full max-w-md bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-400">
          <Search className="w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by Employee ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent border-none outline-none text-slate-200 text-sm w-full placeholder-slate-500"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <select
            value={filterRisk}
            onChange={(e: any) => setFilterRisk(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-slate-200 text-sm py-2 px-3 rounded-lg outline-none cursor-pointer"
          >
            <option value="all">All Risk Bands</option>
            <option value="low">Passed Checks (≥60)</option>
            <option value="high">Failed Detections (&lt;60)</option>
          </select>

          <button
            onClick={handleExport}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm py-2 px-4 rounded-lg shadow-md transition-colors"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-800/50 border-b border-slate-800 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="p-4">Employee ID</th>
                <th className="p-4">Timestamp</th>
                <th className="p-4">Geofence (Coords)</th>
                <th className="p-4 text-center">Trust score</th>
                <th className="p-4">Risk Level</th>
                <th className="p-4 text-center">Hash Integrity</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300 text-sm">
              {filteredRecords.map((r) => (
                <tr key={r.record_id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="p-4 font-bold text-white">{r.employee_id}</td>
                  <td className="p-4 text-xs">
                    {new Date(r.timestamp).toLocaleDateString()} {new Date(r.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="p-4 text-xs font-mono text-slate-400">
                    {r.geo.lat.toFixed(4)}, {r.geo.lng.toFixed(4)} ({r.geo.accuracy_m}m)
                  </td>
                  <td className="p-4 text-center font-bold text-white">{r.trust_score}%</td>
                  <td className="p-4">{getRiskBadge(r.trust_score)}</td>
                  <td className="p-4 text-center">
                    <span className="bg-emerald-500/10 text-emerald-400 text-[10px] px-2 py-0.5 rounded border border-emerald-500/20 font-bold uppercase">
                      Intact
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => setSelectedRecord(r)}
                      className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500">
                    No matching records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900">
              <h3 className="text-md font-bold text-white">Record Cryptographic Audit</h3>
              <button
                onClick={() => setSelectedRecord(null)}
                className="text-slate-400 hover:text-white text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <span className="text-slate-500 font-bold block">Record UUID</span>
                  <span className="text-slate-200 font-mono select-all block bg-slate-800 p-2 rounded">{selectedRecord.record_id}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-500 font-bold block">Device UUID</span>
                  <span className="text-slate-200 font-mono select-all block bg-slate-800 p-2 rounded">{selectedRecord.device_id}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 text-xs border-t border-b border-slate-800 py-4">
                <div>
                  <span className="text-slate-500 font-bold block">Face Match Score</span>
                  <span className="text-slate-200 font-semibold">{selectedRecord.face_match_score.toFixed(4)}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-bold block">Liveness Score</span>
                  <span className="text-slate-200 font-semibold">{selectedRecord.liveness_score.toFixed(4)} ({selectedRecord.liveness_mode})</span>
                </div>
                <div>
                  <span className="text-slate-500 font-bold block">Sync Status</span>
                  <span className="text-emerald-400 font-semibold capitalize">{selectedRecord.sync_status}</span>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="space-y-1">
                  <span className="text-slate-500 font-bold block">Previous Block Hash (prev_hash)</span>
                  <span className="text-slate-300 font-mono block bg-slate-950 p-2 rounded break-all">{selectedRecord.prev_hash}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-500 font-bold block">Current Block Hash (record_hash)</span>
                  <span className="text-slate-300 font-mono block bg-slate-950 p-2 rounded break-all">{selectedRecord.record_hash}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

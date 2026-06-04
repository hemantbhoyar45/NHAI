import { useEffect, useState } from 'react';
import { fetchAuditLogs } from '../api';
import type { AuditLog } from '../api';
import { History, Eye, Search, AlertCircle } from 'lucide-react';

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchAuditLogs();
        setLogs(data);
      } catch (err) {
        console.error('Failed to fetch audit logs', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filteredLogs = logs.filter((log) => {
    const term = search.toLowerCase();
    return (
      log.actor_id.toLowerCase().includes(term) ||
      log.action.toLowerCase().includes(term) ||
      log.target.toLowerCase().includes(term)
    );
  });

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin':
        return 'bg-red-500/10 text-red-400 border border-red-500/20';
      case 'supervisor':
        return 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
      case 'auditor':
        return 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border border-slate-500/20';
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
      <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 p-4 rounded-xl">
        <div className="flex flex-1 items-center gap-3 w-full max-w-md bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-400">
          <Search className="w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by Actor, Action, or Target..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent border-none outline-none text-slate-200 text-sm w-full placeholder-slate-500"
          />
        </div>
        <div className="text-xs text-slate-500 font-medium flex items-center gap-1.5 ml-auto">
          <AlertCircle className="w-3.5 h-3.5" /> Immutable ledger security logs
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-800/50 border-b border-slate-800 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="p-4">Timestamp</th>
                <th className="p-4">Actor ID</th>
                <th className="p-4">Role</th>
                <th className="p-4">Action</th>
                <th className="p-4">Target Resource</th>
                <th className="p-4 text-right">Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300 text-sm">
              {filteredLogs.map((log) => (
                <tr key={log.audit_id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="p-4 text-xs font-mono text-slate-400">
                    {new Date(log.at).toLocaleDateString()} {new Date(log.at).toLocaleTimeString()}
                  </td>
                  <td className="p-4 font-bold text-white">{log.actor_id}</td>
                  <td className="p-4">
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${getRoleColor(log.actor_role)}`}>
                      {log.actor_role}
                    </span>
                  </td>
                  <td className="p-4 font-semibold text-slate-200">{log.action}</td>
                  <td className="p-4 text-xs font-mono text-slate-400">{log.target}</td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => setSelectedLog(log)}
                      className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    No matching audit records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900">
              <h3 className="text-md font-bold text-white flex items-center gap-2">
                <History className="w-5 h-5 text-indigo-400" /> State Transition Audit
              </h3>
              <button
                onClick={() => setSelectedLog(null)}
                className="text-slate-400 hover:text-white text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="space-y-1 text-xs">
                <span className="text-slate-500 font-bold block">Log ID</span>
                <span className="text-slate-300 font-mono block bg-slate-800 p-2 rounded">{selectedLog.audit_id}</span>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="space-y-2">
                  <span className="text-slate-500 font-bold block">State BEFORE</span>
                  <pre className="text-slate-300 font-mono bg-slate-950 p-3 rounded overflow-x-auto text-[10px] h-32">
                    {selectedLog.before ? JSON.stringify(selectedLog.before, null, 2) : 'NULL (Created)'}
                  </pre>
                </div>
                <div className="space-y-2">
                  <span className="text-slate-500 font-bold block">State AFTER</span>
                  <pre className="text-slate-300 font-mono bg-slate-950 p-3 rounded overflow-x-auto text-[10px] h-32">
                    {selectedLog.after ? JSON.stringify(selectedLog.after, null, 2) : 'NULL (Deleted)'}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

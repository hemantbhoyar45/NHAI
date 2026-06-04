import { useEffect, useState } from 'react';
import axios from 'axios';
import { Users, FileSpreadsheet, Settings as SettingsIcon, Download } from 'lucide-react';

interface IdentityProfile {
    employee_id: string;
    devices_seen: string[];
    sites_seen: string[];
    trust_history: number[];
    typical_hours: Record<string, unknown>;
    baseline_features: Record<string, unknown>;
}

export function WorkforceInsightsPage() {
    const [profiles, setProfiles] = useState<IdentityProfile[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            try {
                const res = await axios.get<IdentityProfile[]>('/api/v1/workforce/profiles');
                setProfiles(res.data);
            } catch (e) {
                console.error('Failed to load workforce profiles', e);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const avg = (nums: number[]) =>
        nums.length ? Math.round(nums.reduce((s, n) => s + n, 0) / nums.length) : null;

    return (
        <div className="p-8 space-y-6 bg-white overflow-y-auto max-h-[calc(100vh-4rem)]">
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <Users className="text-blue-600" /> Workforce Insights
            </h2>

            {loading ? (
                <div className="text-slate-500">Loading profiles…</div>
            ) : profiles.length === 0 ? (
                <div className="bg-white border border-blue-200 rounded-xl p-6">
                    <p className="text-slate-600">No workforce profiles yet. Profiles are built automatically as employees sync attendance.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {profiles.map((p) => {
                        const avgTrust = avg(p.trust_history ?? []);
                        return (
                            <div key={p.employee_id} className="bg-white border border-blue-200 rounded-xl p-5 shadow-sm space-y-3">
                                <div className="flex items-center justify-between">
                                    <h3 className="font-bold text-slate-900">{p.employee_id}</h3>
                                    {avgTrust !== null && (
                                        <span className={`text-xs font-bold px-2 py-0.5 rounded border ${avgTrust >= 60 ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-red-50 text-red-700 border-red-300'}`}>
                                            Avg Trust {avgTrust}%
                                        </span>
                                    )}
                                </div>
                                <div className="text-xs text-slate-600 space-y-1">
                                    <p><span className="font-semibold text-slate-700">Devices seen:</span> {(p.devices_seen ?? []).length}</p>
                                    <p><span className="font-semibold text-slate-700">Sites seen:</span> {(p.sites_seen ?? []).length}</p>
                                    <p><span className="font-semibold text-slate-700">Check-ins recorded:</span> {(p.trust_history ?? []).length}</p>
                                </div>
                                {(p.trust_history ?? []).length > 0 && (
                                    <div className="flex items-end gap-1 h-12 pt-2 border-t border-blue-100">
                                        {p.trust_history.slice(-10).map((t, i) => (
                                            <div
                                                key={i}
                                                className={`flex-1 rounded-t ${t >= 60 ? 'bg-emerald-400' : 'bg-red-400'}`}
                                                style={{ height: `${Math.max(8, t)}%` }}
                                                title={`${t}%`}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export function ReportsPage() {
    const [generating, setGenerating] = useState(false);
    const [url, setUrl] = useState<string | null>(null);

    const handleGenerate = async () => {
        setGenerating(true);
        try {
            const res = await axios.post('/api/v1/reports', {
                date_from: new Date().toISOString(),
                date_to: new Date().toISOString(),
                report_type: 'attendance_summary'
            });
            setUrl(res.data.download_url);
        } catch (e) {
            console.error(e);
        } finally {
            setGenerating(false);
        }
    };

    return (
        <div className="p-8 space-y-6 bg-white">
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <FileSpreadsheet className="text-emerald-600" /> Reports Generator
            </h2>
            <div className="bg-white border border-blue-200 rounded-xl p-6 flex flex-col gap-4 max-w-md">
                <p className="text-slate-600 text-sm">Generate signed CSV/PDF exports of attendance data.</p>
                <button 
                    onClick={handleGenerate}
                    disabled={generating}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold flex justify-center items-center gap-2"
                >
                    {generating ? 'Generating...' : 'Generate Attendance Report'}
                </button>
                {url && (
                    <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-lg">
                        <p className="text-sm text-emerald-700 mb-2">Report Ready!</p>
                        <a href={url} className="text-emerald-600 text-xs underline flex items-center gap-1">
                            <Download className="w-3 h-3" /> {url}
                        </a>
                    </div>
                )}
            </div>
        </div>
    );
}

export function SettingsPage() {
    return (
        <div className="p-8 space-y-6 bg-white">
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <SettingsIcon className="text-slate-600" /> System Settings
            </h2>
            <div className="bg-white border border-blue-200 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Trust Thresholds</h3>
                <div className="space-y-4 max-w-sm">
                    <div>
                        <label className="text-xs font-bold text-slate-600 uppercase">Accept Threshold</label>
                        <input type="number" defaultValue={80} className="w-full mt-1 bg-white border border-blue-300 rounded p-2 text-slate-900" />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-slate-600 uppercase">Escalate Threshold</label>
                        <input type="number" defaultValue={60} className="w-full mt-1 bg-white border border-blue-300 rounded p-2 text-slate-900" />
                    </div>
                    <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold w-full">
                        Save Configuration
                    </button>
                </div>
            </div>
        </div>
    );
}

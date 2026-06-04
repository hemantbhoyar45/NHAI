import { useEffect, useState } from 'react';
import axios from 'axios';
import { Users, FileSpreadsheet, Settings as SettingsIcon, Download } from 'lucide-react';

export function WorkforceInsightsPage() {
    return (
        <div className="p-8 space-y-6">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <Users className="text-indigo-400" /> Workforce Insights
            </h2>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <p className="text-slate-400">Detailed workforce identity profiles and trust histories will appear here.</p>
                <div className="mt-4 h-64 border border-dashed border-slate-700 rounded flex items-center justify-center text-slate-600">
                    Employee Profile Data Visualization
                </div>
            </div>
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
        <div className="p-8 space-y-6">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <FileSpreadsheet className="text-emerald-400" /> Reports Generator
            </h2>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col gap-4 max-w-md">
                <p className="text-slate-400 text-sm">Generate signed CSV/PDF exports of attendance data.</p>
                <button 
                    onClick={handleGenerate}
                    disabled={generating}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg font-semibold flex justify-center items-center gap-2"
                >
                    {generating ? 'Generating...' : 'Generate Attendance Report'}
                </button>
                {url && (
                    <div className="p-4 bg-emerald-900/20 border border-emerald-500/30 rounded-lg">
                        <p className="text-sm text-emerald-400 mb-2">Report Ready!</p>
                        <a href={url} className="text-white text-xs underline flex items-center gap-1">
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
        <div className="p-8 space-y-6">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <SettingsIcon className="text-slate-400" /> System Settings
            </h2>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Trust Thresholds</h3>
                <div className="space-y-4 max-w-sm">
                    <div>
                        <label className="text-xs font-bold text-slate-500 uppercase">Accept Threshold</label>
                        <input type="number" defaultValue={80} className="w-full mt-1 bg-slate-800 border border-slate-700 rounded p-2 text-white" />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-slate-500 uppercase">Escalate Threshold</label>
                        <input type="number" defaultValue={60} className="w-full mt-1 bg-slate-800 border border-slate-700 rounded p-2 text-white" />
                    </div>
                    <button className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg font-semibold w-full">
                        Save Configuration
                    </button>
                </div>
            </div>
        </div>
    );
}

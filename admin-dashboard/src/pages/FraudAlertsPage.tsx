import { useEffect, useState } from 'react';
import axios from 'axios';
import { AlertTriangle, CheckCircle, ShieldAlert } from 'lucide-react';

interface FraudFlag {
    flag_id: string;
    employee_id: string;
    type: string;
    severity: string;
    related_record_ids: string[];
    detected_at: string;
    status: string;
    evidence: any;
}

export default function FraudAlertsPage() {
    const [flags, setFlags] = useState<FraudFlag[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchFlags = async () => {
            try {
                const response = await axios.get('/api/v1/fraud/flags');
                setFlags(response.data);
            } catch (error) {
                console.error("Failed to fetch fraud flags", error);
            } finally {
                setLoading(false);
            }
        };
        fetchFlags();
    }, []);

    const handleDismiss = async (flagId: string) => {
        try {
            await axios.patch(`/api/v1/fraud/flags/${flagId}`, { status: "dismissed" });
            setFlags(flags.filter(f => f.flag_id !== flagId));
        } catch (error) {
            console.error("Failed to dismiss flag", error);
        }
    };

    if (loading) return <div className="p-8 text-white">Loading...</div>;

    return (
        <div className="p-8 space-y-6">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <ShieldAlert className="text-red-500" /> Fraud Alerts
            </h2>
            <div className="grid gap-4">
                {flags.length === 0 ? (
                    <div className="text-slate-400">No active fraud alerts.</div>
                ) : (
                    flags.map((flag) => (
                        <div key={flag.flag_id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex justify-between items-center">
                            <div>
                                <h3 className="text-lg font-semibold text-red-400 capitalize">{flag.type.replace('_', ' ')}</h3>
                                <p className="text-sm text-slate-400">Employee: {flag.employee_id} | Severity: {flag.severity}</p>
                                <p className="text-xs text-slate-500 mt-1">Detected: {new Date(flag.detected_at).toLocaleString()}</p>
                            </div>
                            <button
                                onClick={() => handleDismiss(flag.flag_id)}
                                className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2"
                            >
                                <CheckCircle className="w-4 h-4 text-emerald-400" /> Dismiss
                            </button>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

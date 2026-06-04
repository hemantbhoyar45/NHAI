import { Terminal, HelpCircle, Construction } from 'lucide-react';

interface PlaceholderProps {
  tab: string;
}

export default function PlaceholderPage({ tab }: PlaceholderProps) {
  const getTabDetails = () => {
    switch (tab) {
      case 'fraud':
        return {
          title: 'Identity Spoofing & Fraud Monitor',
          description: 'Advanced edge-based fraud flags, deepfake liveness bypass alerts, and spatial geofence anomaly tracking.',
          features: [
            'Silent Face Liveness neural network classification logs',
            'Multiple device registration correlation (MAC-to-Employee binding mapping)',
            'Dynamic threat intelligence aggregation (GPS spoofing signatures)'
          ]
        };
      case 'workforce':
        return {
          title: 'Workforce Performance & Operations',
          description: 'Real-time NHAI highway construction staffing capacity planning, contractor availability, and compliance metrics.',
          features: [
            'Real-time check-in heatmaps across NHAI national highway toll sections',
            'Weekly attendance projection charts based on historic check-in data',
            'Contractor SLA compliance percentage monitoring'
          ]
        };
      case 'reports':
        return {
          title: 'Secure PDF & CSV Reports Generator',
          description: 'Build customized, digitally signed audit exports containing attendance lists and device trust scores.',
          features: [
            'Audit-ready PDF downloads signed with NHAI cryptographic node keys',
            'Bulk CSV export filters covering multiple national corridor divisions',
            'Automated reports delivery scheduler via SMTP or AWS S3 buckets'
          ]
        };
      case 'settings':
        return {
          title: 'Console Administration & Policy Management',
          description: 'Configure edge neural-network thresholds, geofencing radii, and AWS cloud synchronization variables.',
          features: [
            'Biometric embedding matching distance limit configurations',
            'Global geofencing check-in radius settings (Default: 200m)',
            'IAM and Role Based Access Control permissions policies mapping'
          ]
        };
      default:
        return {
          title: 'Console Operations Module',
          description: 'This feature module is currently under deployment pipeline.',
          features: ['Check back soon for upcoming releases.']
        };
    }
  };

  const details = getTabDetails();

  return (
    <div className="p-8 space-y-6 bg-slate-950 flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] text-center max-w-2xl mx-auto">
      <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center mb-2">
        <Construction className="w-8 h-8 text-indigo-400 animate-pulse" />
      </div>
      
      <div className="space-y-2">
        <span className="text-[10px] bg-indigo-600/20 text-indigo-400 font-extrabold uppercase px-2.5 py-1 rounded-full border border-indigo-500/20 tracking-wider">
          Scheduled for Phase 2 Integration
        </span>
        <h2 className="text-2xl font-extrabold text-white">{details.title}</h2>
        <p className="text-sm text-slate-400 leading-relaxed">{details.description}</p>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-left w-full space-y-4">
        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
          <Terminal className="w-4 h-4 text-indigo-400" /> Planned Core Functionalities:
        </h3>
        <ul className="space-y-2.5 text-xs text-slate-400">
          {details.features.map((f, i) => (
            <li key={i} className="flex items-start gap-2.5 leading-relaxed">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-600 mt-1.5 shrink-0" />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="text-[10px] text-slate-600 flex items-center gap-1">
        <HelpCircle className="w-3 h-3" /> Core engine architecture is already scaffolded in shared library.
      </div>
    </div>
  );
}

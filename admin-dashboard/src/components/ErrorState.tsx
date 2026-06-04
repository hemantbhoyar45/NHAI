import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

/**
 * Honest error state shown when a backend request fails.
 * Replaces the old silent mock-data fallbacks so an outage looks like an
 * outage instead of a populated dashboard.
 */
export default function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="flex-1 flex items-center justify-center bg-gradient-to-b from-blue-50 to-white p-8">
      <div className="max-w-md w-full">
        <div className="group relative">
          <div className="absolute inset-0 bg-gradient-to-r from-red-100 to-orange-50 rounded-2xl blur opacity-50 group-hover:opacity-100 transition duration-1000" />
          <div className="card-premium relative p-8 text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-red-100 border border-red-300 flex items-center justify-center mx-auto shadow-lg shadow-red-500/10">
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold text-slate-900">Unable to Load Data</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {message || 'The backend could not be reached. Check that the API server is running.'}
              </p>
            </div>
            {onRetry && (
              <button
                onClick={onRetry}
                className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:shadow-lg hover:shadow-blue-600/30 text-white font-bold text-sm py-3 px-6 rounded-lg shadow-md transition-all duration-200 hover:scale-105"
              >
                <RefreshCw className="w-4 h-4" /> Try Again
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

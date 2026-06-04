import { useState } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import OverviewPage from './pages/OverviewPage';
import AttendancePage from './pages/AttendancePage';
import TrustPage from './pages/TrustPage';
import AuditPage from './pages/AuditPage';
import FraudAlertsPage from './pages/FraudAlertsPage';
import { WorkforceInsightsPage, ReportsPage, SettingsPage } from './pages/Phase2Pages';

export default function App() {
  const [currentTab, setCurrentTab] = useState('overview');
  const [role, setRole] = useState('admin'); // Default mock role

  const renderActivePage = () => {
    switch (currentTab) {
      case 'overview':
        return <OverviewPage />;
      case 'attendance':
        return <AttendancePage />;
      case 'trust':
        return <TrustPage />;
      case 'audit':
        return <AuditPage />;
      case 'fraud':
        return <FraudAlertsPage />;
      case 'workforce':
        return <WorkforceInsightsPage />;
      case 'reports':
        return <ReportsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <OverviewPage />;
    }
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 text-slate-800 overflow-hidden font-sans select-none">
      {/* Background gradients */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-100/30 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-50/50 rounded-full blur-3xl" />
      </div>

      {/* Sidebar Layout Left */}
      <Sidebar currentTab={currentTab} setCurrentTab={setCurrentTab} />

      {/* Main Container Right */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative z-10">
        {/* Header Dashboard Nav */}
        <Header currentTab={currentTab} role={role} setRole={setRole} />

        {/* Dynamic Pages Area */}
        <main className="flex-1 overflow-hidden bg-gradient-to-b from-white via-blue-50 to-white">
          {renderActivePage()}
        </main>
      </div>
    </div>
  );
}

import { useState } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import OverviewPage from './pages/OverviewPage';
import AttendancePage from './pages/AttendancePage';
import TrustPage from './pages/TrustPage';
import AuditPage from './pages/AuditPage';
import PlaceholderPage from './pages/PlaceholderPage';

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
      case 'workforce':
      case 'reports':
      case 'settings':
        return <PlaceholderPage tab={currentTab} />;
      default:
        return <OverviewPage />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans select-none">
      {/* Sidebar Layout Left */}
      <Sidebar currentTab={currentTab} setCurrentTab={setCurrentTab} />

      {/* Main Container Right */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header Dashboard Nav */}
        <Header currentTab={currentTab} role={role} setRole={setRole} />

        {/* Dynamic Pages Area */}
        <main className="flex-1 overflow-hidden bg-slate-950">
          {renderActivePage()}
        </main>
      </div>
    </div>
  );
}

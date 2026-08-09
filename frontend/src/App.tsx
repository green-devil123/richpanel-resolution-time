import { Navigate, Route, Routes } from 'react-router-dom';
import { NavBar } from './components/common/NavBar';
import { ResolutionTimeReportPage } from './pages/ResolutionTimeReportPage';
import { ScheduleConfigurationPage } from './pages/ScheduleConfigurationPage';

export function App() {
  return (
    <div className="min-h-screen bg-slate-50">
      <NavBar />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Routes>
          <Route path="/" element={<Navigate to="/schedules" replace />} />
          <Route path="/schedules" element={<ScheduleConfigurationPage />} />
          <Route path="/reports" element={<ResolutionTimeReportPage />} />
        </Routes>
      </main>
    </div>
  );
}

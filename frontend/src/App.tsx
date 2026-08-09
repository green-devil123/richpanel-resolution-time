import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { ToastProvider } from './components/ui/Toast';
import { ResolutionTimeReportPage } from './pages/ResolutionTimeReportPage';
import { ScheduleConfigurationPage } from './pages/ScheduleConfigurationPage';

export function App() {
  return (
    <ToastProvider>
      <AppLayout>
        <Routes>
          <Route path="/" element={<Navigate to="/schedules" replace />} />
          <Route path="/schedules" element={<ScheduleConfigurationPage />} />
          <Route path="/reports" element={<ResolutionTimeReportPage />} />
        </Routes>
      </AppLayout>
    </ToastProvider>
  );
}

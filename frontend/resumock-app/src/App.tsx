import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import ResumeLibraryPage from './pages/ResumeLibraryPage';
import TestSetupPage from './pages/TestSetupPage';
import TestScreenPage from './pages/TestScreenPage';
import ProcessingPage from './pages/ProcessingPage';
import ReportPage from './pages/ReportPage';
import HistoryPage from './pages/HistoryPage';
import SettingsPage from './pages/SettingsPage';
import { ErrorState } from './components/ErrorState';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* All 9 routes matching APP_FLOW.md */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/resume-library" element={<ResumeLibraryPage />} />
        <Route path="/test-setup" element={<TestSetupPage />} />
        <Route path="/test-screen" element={<TestScreenPage />} />
        <Route path="/processing" element={<ProcessingPage />} />
        <Route path="/report/:sessionId" element={<ReportPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/settings" element={<SettingsPage />} />

        {/* 404 Catch-All using reusable ErrorState component */}
        <Route path="*" element={<ErrorState type="not-found" />} />
      </Routes>
    </BrowserRouter>
  );
}

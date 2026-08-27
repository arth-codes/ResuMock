import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import ResumeLibraryPage from './pages/ResumeLibraryPage';
import TestSetupPage from './pages/TestSetupPage';
import TestScreenPage from './pages/TestScreenPage';
import ProcessingPage from './pages/ProcessingPage';
import ReportPage from './pages/ReportPage';
import HistoryPage from './pages/HistoryPage';
import SettingsPage from './pages/SettingsPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import { ErrorState } from './components/ErrorState';
import { getMe, getCachedUser } from './lib/api';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  if (getCachedUser() === null) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [initError, setInitError] = useState(false);

  useEffect(() => {
    getMe()
      .catch((err: Error & { status?: number }) => {
        // 401 = no session yet — expected, not an error
        if (err.status !== 401) setInitError(true);
      })
      .finally(() => setLoading(false));
  }, []);

  if (initError) return <ErrorState type="server-error" />;

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--color-surface)] flex items-center justify-center">
        <div className="w-8 h-8 rounded-lg bg-[var(--color-primary)] animate-spin"></div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* All 9 routes matching APP_FLOW.md */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/resume-library" element={<ProtectedRoute><ResumeLibraryPage /></ProtectedRoute>} />
        <Route path="/test-setup" element={<ProtectedRoute><TestSetupPage /></ProtectedRoute>} />
        <Route path="/test-screen" element={<ProtectedRoute><TestScreenPage /></ProtectedRoute>} />
        <Route path="/processing" element={<ProtectedRoute><ProcessingPage /></ProtectedRoute>} />
        <Route path="/report/:sessionId" element={<ProtectedRoute><ReportPage /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* 404 Catch-All using reusable ErrorState component */}
        <Route path="*" element={<ErrorState type="not-found" />} />
      </Routes>
    </BrowserRouter>
  );
}

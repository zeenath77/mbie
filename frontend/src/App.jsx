import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './utils/store';
import { authAPI } from './utils/api';

import LoginPage      from './pages/LoginPage';
import DashboardPage  from './pages/DashboardPage';
import SessionPage    from './pages/SessionPage';
import CandidatesPage from './pages/CandidatesPage';
import ReportPage     from './pages/ReportPage';
import Layout         from './components/Layout';

function ProtectedRoute({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { isAuthenticated, setAuth, logout } = useAuthStore();

  // Rehydrate user on refresh
  useEffect(() => {
    const token = localStorage.getItem('mbie_token');
    if (token && !isAuthenticated) {
      authAPI.me()
        .then(({ user }) => setAuth(user, token))
        .catch(() => logout());
    }
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard"          element={<DashboardPage />} />
          <Route path="candidates"         element={<CandidatesPage />} />
          <Route path="session/:sessionId" element={<SessionPage />} />
          <Route path="report/:sessionId"  element={<ReportPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

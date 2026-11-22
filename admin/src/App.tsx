import type { ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { LiveMapPage } from './pages/LiveMapPage';
import { RoutesPage } from './pages/RoutesPage';
import { StopsPage } from './pages/StopsPage';
import { JeepneysPage } from './pages/JeepneysPage';
import { DriversPage } from './pages/DriversPage';
import { UsersPage } from './pages/UsersPage';
import { ReportsPage } from './pages/ReportsPage';
import { SosPage } from './pages/SosPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { SettingsPage } from './pages/SettingsPage';
import { FarePage } from './pages/FarePage';
import { AnnouncementsPage } from './pages/AnnouncementsPage';
import { LostFoundPage } from './pages/LostFoundPage';

function BootScreen(): ReactNode {
  return (
    <div className="boot">
      <span className="spinner" aria-hidden />
      <p>Checking your session…</p>
    </div>
  );
}

function Protected(): ReactNode {
  const { user, ready } = useAuth();
  if (!ready) return <BootScreen />;
  if (!user) return <Navigate to="/login" replace />;
  return <Layout />;
}

export function App(): ReactNode {
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<Protected />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/live" element={<LiveMapPage />} />
            <Route path="/routes" element={<RoutesPage />} />
            <Route path="/stops" element={<StopsPage />} />
            <Route path="/jeepneys" element={<JeepneysPage />} />
            <Route path="/drivers" element={<DriversPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/fare" element={<FarePage />} />
            <Route path="/announcements" element={<AnnouncementsPage />} />
            <Route path="/lost-found" element={<LostFoundPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/sos" element={<SosPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  );
}

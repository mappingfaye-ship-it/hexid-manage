import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/pages/Login/LoginPage';
import { DashboardPage } from '@/pages/Dashboard/DashboardPage';
import { ProjectsPage } from '@/pages/Projects/ProjectsPage';
import { ProjectDetailPage } from '@/pages/Projects/ProjectDetailPage';
import { EquipmentPage } from '@/pages/Equipment/EquipmentPage';
import { ClientsPage } from '@/pages/Clients/ClientsPage';
import { RequestsPage } from '@/pages/Requests/RequestsPage';
import { CalendarPage } from '@/pages/Calendar/CalendarPage';
import { MessagesPage } from '@/pages/Messages/MessagesPage';
import { TasksPage } from '@/pages/Tasks/TasksPage';
import { DocumentsPage } from '@/pages/Documents/DocumentsPage';
import { FinancePage } from '@/pages/Finance/FinancePage';
import { TeamPage } from '@/pages/Team/TeamPage';
import { MovementsPage } from '@/pages/Equipment/MovementsPage';
import { SettingsPage } from '@/pages/Settings/SettingsPage';
import { AdministrationPage } from '@/pages/Administration/AdministrationPage';
import { LegalPage } from '@/pages/Legal/LegalPage';
import { Loader2 } from 'lucide-react';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-hexid-bg">
        <Loader2 className="animate-spin text-hexid-muted" size={32} />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!user.active) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-hexid-bg p-4">
        <div className="card p-8 max-w-md text-center">
          <h1 className="text-lg font-medium mb-2">Compte suspendu</h1>
          <p className="text-sm text-hexid-muted">
            Votre compte a été désactivé. Contactez un administrateur.
          </p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="projects" element={<ProjectsPage />} />
        <Route path="projects/:id" element={<ProjectDetailPage />} />
        <Route path="equipment" element={<EquipmentPage />} />
        <Route path="movements" element={<MovementsPage />} />
        <Route path="clients" element={<ClientsPage />} />
        <Route path="requests" element={<RequestsPage />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="tasks" element={<TasksPage />} />
        <Route path="documents" element={<DocumentsPage />} />
        <Route path="finance" element={<FinancePage />} />
        <Route path="team" element={<TeamPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="admin" element={<AdministrationPage />} />
        <Route path="legal" element={<LegalPage />} />
        <Route path="profile" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  // Doit correspondre à vite.config base (sans slash final)
  const basename = (import.meta.env.BASE_URL || '/hexid-manage/').replace(/\/$/, '') || '/hexid-manage';
  return (
    <BrowserRouter basename={basename}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

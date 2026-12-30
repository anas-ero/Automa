import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
import AuthPage from './pages/AuthPage.jsx';
import AutomationsPage from './pages/AutomationsPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ExecutionHistoryPage from './pages/ExecutionHistoryPage.jsx';
import HelpCenterPage from './pages/HelpCenterPage.jsx';
import IntegrationsPage from './pages/IntegrationsPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import TemplatesPage from './pages/TemplatesPage.jsx';
import WorkflowBuilderPage from './pages/WorkflowBuilderPage.jsx';

export default function App() {
  return (
    <ToastProvider>
      <AppProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/automations" element={<AutomationsPage />} />
              <Route path="/automations/new" element={<WorkflowBuilderPage />} />
              <Route path="/automations/:id/edit" element={<WorkflowBuilderPage />} />
              <Route path="/templates" element={<TemplatesPage />} />
              <Route path="/integrations" element={<IntegrationsPage />} />
              <Route path="/history" element={<ExecutionHistoryPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/help" element={<HelpCenterPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </ToastProvider>
  );
}

import AppShell from '@/components/AppShell';
import StatusPanel from '@/components/StatusPanel';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { MemoryProvider } from '@/context/MemoryContext';
import { ToastProvider } from '@/context/ToastContext';
import { navigate, useRoute, type Route } from '@/hooks/useRoute';
import AuthPage from '@/pages/AuthPage';
import CapturePage from '@/pages/CapturePage';
import DashboardPage from '@/pages/DashboardPage';
import LibraryPage from '@/pages/LibraryPage';
import MemoryDetailPage from '@/pages/MemoryDetailPage';
import RecallPage from '@/pages/RecallPage';

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AuthGate />
      </ToastProvider>
    </AuthProvider>
  );
}

function AuthGate() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6">
        <StatusPanel kind="loading" title="Opening RecallOS..." />
      </div>
    );
  }

  if (!session) return <AuthPage />;

  return (
    <MemoryProvider>
      <SignedInApp />
    </MemoryProvider>
  );
}

function SignedInApp() {
  const route = useRoute();
  return <AppShell route={route}>{renderPage(route)}</AppShell>;
}

function renderPage(route: Route) {
  switch (route.name) {
    case 'dashboard':
      return <DashboardPage />;
    case 'library':
      return <LibraryPage key={route.category ?? 'all'} initialCategory={route.category} />;
    case 'recall':
      return <RecallPage key={route.question} initialQuestion={route.question} />;
    case 'capture':
      return <CapturePage />;
    case 'memory':
      return <MemoryDetailPage key={route.id} id={route.id} />;
    case 'not-found':
      return (
        <StatusPanel
          kind="empty"
          title="This page does not exist"
          message="The link may be out of date."
          action={
            <button type="button" onClick={() => navigate('/')} className="btn-secondary">
              Go to overview
            </button>
          }
        />
      );
  }
}

import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { BottomNav } from './components/BottomNav';
import { MobileMoreDrawer } from './components/MobileMoreDrawer';
import { OnboardingModal } from './components/OnboardingModal';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { QuickAddExpenseModal } from './components/QuickAddExpenseModal';
import { ExpenseDetailModal } from './components/ExpenseDetailModal';
import { TaskModal } from './components/TaskModal';
import { BudgetModal } from './components/BudgetModal';
import { DownloadReportModal } from './components/DownloadReportModal';
import { Toast } from './components/Toast';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { PWAUpdater, PWAOfflineIndicator } from './components/PWAStatus';
import { BrandStack } from './components/Brand';
import { EmptyState } from './components/EmptyState';

import { DashboardView } from './views/DashboardView';
import { ExpenseView } from './views/ExpenseView';
import { TodoView } from './views/TodoView';
import { AnalyticsView } from './views/AnalyticsView';
import { CalendarView } from './views/CalendarView';
import { SettingsView } from './views/SettingsView';
import { ProfileView } from './views/ProfileView';
import { AuthView } from './views/AuthView';

const MainContent = () => {
  const { activePage, setActivePage, theme } = useApp();

  const renderView = () => {
    switch (activePage) {
      case 'dashboard': return <DashboardView />;
      case 'expenses':  return <ExpenseView />;
      case 'todos':     return <TodoView />;
      case 'analytics': return <AnalyticsView />;
      case 'calendar':  return <CalendarView />;
      case 'settings':  return <SettingsView />;
      case 'profile':   return <ProfileView />;
      default:
        return (
          <EmptyState
            sentence="That ledger page could not be found."
            actionLabel="Return to Overview"
            onAction={() => setActivePage('dashboard')}
            theme={theme}
          />
        );
    }
  };

  return (
    <div className="ledger-shell">
      <Sidebar />

      <div className="ledger-main-wrap">
        <Navbar />
        <main className="ledger-body">
          {renderView()}
        </main>
      </div>

      <BottomNav />
      <MobileMoreDrawer />

      {/* Portaled Overlays & Modals */}
      <OnboardingModal />
      <GlobalSearchModal />
      <ExpenseDetailModal />
      <QuickAddExpenseModal />
      <TaskModal />
      <BudgetModal />
      <DownloadReportModal />
      <Toast />

      {/* PWA Components */}
      <PWAInstallBanner />
      <PWAUpdater />
      <PWAOfflineIndicator />
    </div>
  );
};

export default function App() {
  const { currentUser, loading } = useAuth();

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--bg)',
          gap: 16,
        }}
      >
        <BrandStack markSize={44} wordSize={22} theme="dark" />
        <div style={{ fontSize: 13, color: 'var(--muted)' }}>
          Opening your ledger...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <AuthView />;
  }

  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}

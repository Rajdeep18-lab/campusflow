import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { useAuth } from './context/AuthContext';
import { NavRail } from './components/shell/NavRail';
import { CommandBar } from './components/shell/CommandBar';
import { MobileTabBar } from './components/shell/MobileTabBar';
import { MobileMoreDrawer } from './components/MobileMoreDrawer';
import { OnboardingModal } from './components/OnboardingModal';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { QuickAddExpenseModal } from './components/QuickAddExpenseModal';
import { ExpenseDetailDrawer } from './components/ExpenseDetailDrawer';
import { TaskModal } from './components/TaskModal';
import { BudgetModal } from './components/BudgetModal';
import { DownloadReportModal } from './components/DownloadReportModal';
import { Toast } from './components/Toast';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { PWAInstallModal } from './components/PWAInstallModal';
import { PWAUpdater, PWAOfflineIndicator } from './components/PWAStatus';
import { NotificationCenter } from './components/NotificationCenter';
import { NotificationPermissionModal } from './components/NotificationPermissionModal';
import { BrandStack } from './components/brand/BrandLogo';

import { DashboardView } from './views/DashboardView';
import { AnalyticsView } from './views/AnalyticsView';
import { ExpenseView } from './views/ExpenseView';
import { TodoView } from './views/TodoView';
import { CalendarView } from './views/CalendarView';
import { SettingsView } from './views/SettingsView';
import { ProfileView } from './views/ProfileView';
import { AuthView } from './views/AuthView';

const MainContent = () => {
  const { activePage } = useApp();

  const renderView = () => {
    switch (activePage) {
      case 'dashboard': return <DashboardView />;
      case 'analytics': return <AnalyticsView />;
      case 'expenses':  return <ExpenseView />;
      case 'todos':     return <TodoView />;
      case 'calendar':  return <CalendarView />;
      case 'settings':  return <SettingsView />;
      case 'profile':   return <ProfileView />;
      default:          return <DashboardView />;
    }
  };

  return (
    <div className="ledger-shell">
      {/* 64px Icon Rail (>= 640px) */}
      <NavRail />

      {/* Main Column */}
      <div className="ledger-main-wrap">
        <CommandBar />
        <main className="ledger-content-frame">
          {renderView()}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (< 640px) */}
      <MobileTabBar />
      <MobileMoreDrawer />

      {/* Portaled Overlays & Modals */}
      <OnboardingModal />
      <GlobalSearchModal />
      <NotificationCenter />
      <NotificationPermissionModal />
      <ExpenseDetailDrawer />
      <QuickAddExpenseModal />
      <TaskModal />
      <BudgetModal />
      <DownloadReportModal />
      <PWAInstallModal />
      <Toast />

      {/* PWA Helpers */}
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
          background: 'var(--bg)',
          color: 'var(--ink)',
          gap: 14,
          padding: 24,
        }}
      >
        <BrandStack markSize={44} wordmarkSize="1.375rem" theme="auto" align="center" />
        <div className="font-display" style={{ fontSize: 14, fontStyle: 'italic', color: 'var(--muted)' }}>
          Opening your notebook...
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

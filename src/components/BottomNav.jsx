import React from 'react';
import {
  LayoutDashboard,
  Receipt,
  Plus,
  CalendarDays,
  MoreHorizontal,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const BottomNav = () => {
  const {
    activePage,
    setActivePage,
    isMobileMoreOpen,
    setIsMobileMoreOpen,
    openAddExpenseModal,
  } = useApp();

  const navigate = (page) => {
    setIsMobileMoreOpen(false);
    setActivePage(page);
  };

  const isMoreActive = isMobileMoreOpen || ['todos', 'analytics', 'profile', 'settings'].includes(activePage);

  return (
    <nav className="mobile-tabbar" aria-label="Mobile navigation">
      <button
        type="button"
        onClick={() => navigate('dashboard')}
        className={`mobile-tab-btn${!isMobileMoreOpen && activePage === 'dashboard' ? ' active' : ''}`}
        aria-current={!isMobileMoreOpen && activePage === 'dashboard' ? 'page' : undefined}
      >
        <LayoutDashboard size={20} strokeWidth={!isMobileMoreOpen && activePage === 'dashboard' ? 2.1 : 1.75} />
        <span>Overview</span>
      </button>

      <button
        type="button"
        onClick={() => navigate('expenses')}
        className={`mobile-tab-btn${!isMobileMoreOpen && activePage === 'expenses' ? ' active' : ''}`}
        aria-current={!isMobileMoreOpen && activePage === 'expenses' ? 'page' : undefined}
      >
        <Receipt size={20} strokeWidth={!isMobileMoreOpen && activePage === 'expenses' ? 2.1 : 1.75} />
        <span>Expenses</span>
      </button>

      <div className="mobile-add-center">
        <button
          type="button"
          onClick={() => {
            setIsMobileMoreOpen(false);
            openAddExpenseModal();
          }}
          className="mobile-add-btn"
          aria-label="Add expense"
          title="Add expense"
        >
          <Plus size={22} strokeWidth={2.4} />
        </button>
      </div>

      <button
        type="button"
        onClick={() => navigate('calendar')}
        className={`mobile-tab-btn${!isMobileMoreOpen && activePage === 'calendar' ? ' active' : ''}`}
        aria-current={!isMobileMoreOpen && activePage === 'calendar' ? 'page' : undefined}
      >
        <CalendarDays size={20} strokeWidth={!isMobileMoreOpen && activePage === 'calendar' ? 2.1 : 1.75} />
        <span>Calendar</span>
      </button>

      <button
        type="button"
        onClick={() => setIsMobileMoreOpen((prev) => !prev)}
        className={`mobile-tab-btn${isMoreActive ? ' active' : ''}`}
        aria-expanded={isMobileMoreOpen}
        aria-label="More navigation options"
      >
        <MoreHorizontal size={20} strokeWidth={isMoreActive ? 2.1 : 1.75} />
        <span>More</span>
      </button>
    </nav>
  );
};

import React from 'react';
import {
  LayoutDashboard,
  Receipt,
  Plus,
  CalendarDays,
  MoreHorizontal,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const MobileTabBar = () => {
  const {
    activePage,
    setActivePage,
    isMobileMoreOpen,
    setIsMobileMoreOpen,
    openAddExpenseModal,
  } = useApp();

  const isMoreActive = isMobileMoreOpen || ['analytics', 'todos', 'profile', 'settings'].includes(activePage);

  return (
    <nav className="mobile-tabbar" aria-label="Mobile Navigation">
      {/* 1. Overview */}
      <button
        type="button"
        onClick={() => {
          setIsMobileMoreOpen(false);
          setActivePage('dashboard');
        }}
        className={`mobile-tab-btn${!isMobileMoreOpen && activePage === 'dashboard' ? ' active' : ''}`}
        aria-current={!isMobileMoreOpen && activePage === 'dashboard' ? 'page' : undefined}
      >
        <LayoutDashboard size={19} strokeWidth={activePage === 'dashboard' ? 2.1 : 1.75} />
        <span>Overview</span>
      </button>

      {/* 2. Expenses */}
      <button
        type="button"
        onClick={() => {
          setIsMobileMoreOpen(false);
          setActivePage('expenses');
        }}
        className={`mobile-tab-btn${!isMobileMoreOpen && activePage === 'expenses' ? ' active' : ''}`}
        aria-current={!isMobileMoreOpen && activePage === 'expenses' ? 'page' : undefined}
      >
        <Receipt size={19} strokeWidth={activePage === 'expenses' ? 2.1 : 1.75} />
        <span>Expenses</span>
      </button>

      {/* 3. Centered Raised + Add */}
      <div className="mobile-tab-add-wrap">
        <button
          type="button"
          onClick={() => {
            setIsMobileMoreOpen(false);
            openAddExpenseModal();
          }}
          className="mobile-tab-add-btn"
          aria-label="Add expense"
        >
          <Plus size={22} strokeWidth={2.4} />
        </button>
      </div>

      {/* 4. Calendar */}
      <button
        type="button"
        onClick={() => {
          setIsMobileMoreOpen(false);
          setActivePage('calendar');
        }}
        className={`mobile-tab-btn${!isMobileMoreOpen && activePage === 'calendar' ? ' active' : ''}`}
        aria-current={!isMobileMoreOpen && activePage === 'calendar' ? 'page' : undefined}
      >
        <CalendarDays size={19} strokeWidth={activePage === 'calendar' ? 2.1 : 1.75} />
        <span>Calendar</span>
      </button>

      {/* 5. More */}
      <button
        type="button"
        onClick={() => setIsMobileMoreOpen(prev => !prev)}
        className={`mobile-tab-btn${isMoreActive ? ' active' : ''}`}
        aria-expanded={isMobileMoreOpen}
        aria-label="More navigation options"
      >
        <MoreHorizontal size={19} strokeWidth={isMoreActive ? 2.1 : 1.75} />
        <span>More</span>
      </button>
    </nav>
  );
};

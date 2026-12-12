import React, { useState, useRef } from 'react';
import { X, FileText, Download, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { generateMonthlyExpensePDF } from '../utils/pdfGenerator';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { Portal } from './Portal';

const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

export const DownloadReportModal = () => {
  const {
    isReportModalOpen,
    setIsReportModalOpen,
    expenses,
    monthlyBudget,
    profile,
    preferences,
    formatCurrency,
    showToast,
  } = useApp();

  const { currentUser } = useAuth();
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [isGenerating, setIsGenerating] = useState(false);

  const modalRef = useRef(null);
  const handleClose = () => setIsReportModalOpen(false);

  useDialogA11y({
    isOpen: isReportModalOpen,
    onClose: handleClose,
    containerRef: modalRef,
  });

  if (!isReportModalOpen) return null;

  const monthStr = String(selectedMonth).padStart(2, '0');
  const monthKey = `${selectedYear}-${monthStr}`;
  const monthExpenses = expenses.filter((e) => e.date && e.date.startsWith(monthKey));
  const totalSpent = monthExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const count = monthExpenses.length;
  const monthName = MONTHS.find((m) => m.value === selectedMonth)?.label || 'Selected Month';

  const currentYear = now.getFullYear();
  const years = [currentYear - 2, currentYear - 1, currentYear, currentYear + 1];

  const handleDownload = async () => {
    if (count === 0) {
      showToast(`No expenses found in ${monthName} ${selectedYear}`, 'danger');
      return;
    }

    try {
      setIsGenerating(true);
      const userName = profile?.name || currentUser?.displayName || 'CampusFlow User';
      const userEmail = currentUser?.email || '';

      generateMonthlyExpensePDF({
        expenses,
        year: selectedYear,
        month: selectedMonth,
        monthlyBudget,
        userName,
        userEmail,
        currency: preferences?.currency || 'INR',
      });

      showToast(`PDF statement downloaded for ${monthName} ${selectedYear}`, 'success');
      handleClose();
    } catch (err) {
      showToast(err.message || 'Failed to generate PDF report', 'danger');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Portal>
      <div
        className="overlay-backdrop"
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-modal-title"
      >
        <div
          ref={modalRef}
          tabIndex={-1}
          className="ledger-modal compact"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sheet-grab-handle" />

          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid var(--line)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <FileText size={18} color="var(--accent)" />
              <div>
                <h2 id="report-modal-title" className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 600, color: 'var(--ink)' }}>
                  Ledger Statement (PDF)
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--muted)' }}>
                  Export monthly summary &amp; itemized transactions
                </p>
              </div>
            </div>
            <button type="button" onClick={handleClose} className="btn-icon" aria-label="Close">
              <X size={18} />
            </button>
          </div>

          <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label htmlFor="report-month" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                  Month
                </label>
                <select
                  id="report-month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="ledger-input"
                  style={{ cursor: 'pointer' }}
                >
                  {MONTHS.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="report-year" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                  Year
                </label>
                <select
                  id="report-year"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="ledger-input"
                  style={{ cursor: 'pointer' }}
                >
                  {years.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 'var(--radius-control)',
                border: '1px solid var(--line)',
                backgroundColor: 'var(--bg)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span className="label-caps">{monthName} {selectedYear}</span>
                <span className="tnum" style={{ fontSize: 12, color: 'var(--muted)' }}>
                  {count} {count === 1 ? 'entry' : 'entries'}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <span className="font-display tnum" style={{ fontSize: 22, fontWeight: 600, color: 'var(--ink)' }}>
                  {formatCurrency(totalSpent)}
                </span>
                <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                  {monthlyBudget > 0 ? `${Math.round((totalSpent / monthlyBudget) * 100)}% of budget` : 'No budget limit'}
                </span>
              </div>
              {count === 0 && (
                <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--muted)' }}>
                  <AlertCircle size={14} />
                  <span>No records in this month to export.</span>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 6, borderTop: '1px solid var(--line)' }}>
              <button type="button" onClick={handleClose} className="btn btn-secondary">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={count === 0 || isGenerating}
                className="btn btn-primary"
              >
                <Download size={14} />
                <span>{isGenerating ? 'Generating...' : 'Download PDF'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Portal>
  );
};

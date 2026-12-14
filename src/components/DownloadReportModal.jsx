import React, { useState, useRef } from 'react';
import { X, FileText, Download, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { generateMonthlyExpensePDF } from '../utils/pdfGenerator';
import { Portal } from './ui/Portal';
import { useFocusTrap } from '../hooks/useFocusTrap';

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
  const dialogRef = useRef(null);

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [isGenerating, setIsGenerating] = useState(false);

  const handleClose = () => setIsReportModalOpen(false);
  useFocusTrap(dialogRef, isReportModalOpen, handleClose);

  if (!isReportModalOpen) return null;

  const monthStr = String(selectedMonth).padStart(2, '0');
  const monthKey = `${selectedYear}-${monthStr}`;
  const monthExpenses = expenses.filter(e => e.date && e.date.startsWith(monthKey));
  const totalSpent = monthExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const count = monthExpenses.length;
  const monthName = MONTHS.find(m => m.value === selectedMonth)?.label || 'Selected Month';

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

      showToast(`Report downloaded for ${monthName} ${selectedYear}`, 'success');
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
        className="portal-backdrop modal-backdrop"
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-modal-title"
      >
        <div
          ref={dialogRef}
          tabIndex={-1}
          className="modal-dialog compact"
          onClick={e => e.stopPropagation()}
        >
          <div className="sheet-handle" />

          {/* Header */}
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
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  background: 'var(--accent-soft)',
                  color: 'var(--accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <FileText size={16} />
              </div>
              <div>
                <h2 id="report-modal-title" className="font-display" style={{ fontSize: '1.125rem', fontWeight: 500, color: 'var(--ink)', margin: 0 }}>
                  Download Expense Report
                </h2>
                <p style={{ fontSize: 12, color: 'var(--muted)', margin: '2px 0 0' }}>
                  Monthly financial statement PDF
                </p>
              </div>
            </div>
            <button type="button" onClick={handleClose} className="btn-icon" aria-label="Close report modal">
              <X size={18} />
            </button>
          </div>

          <div className="modal-form-body">
            <div className="modal-form-scroll">
              <div className="modal-two-col">
                <div>
                  <label htmlFor="report-month-select" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                    Month
                  </label>
                  <select
                    id="report-month-select"
                    value={selectedMonth}
                    onChange={e => setSelectedMonth(Number(e.target.value))}
                    className="ledger-input"
                    style={{ cursor: 'pointer' }}
                  >
                    {MONTHS.map(m => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="report-year-select" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                    Year
                  </label>
                  <select
                    id="report-year-select"
                    value={selectedYear}
                    onChange={e => setSelectedYear(Number(e.target.value))}
                    className="ledger-input"
                    style={{ cursor: 'pointer' }}
                  >
                    {years.map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Preview */}
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-control)',
                  border: '1px solid var(--line)',
                  background: 'var(--bg)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span className="label-caps">{monthName} {selectedYear}</span>
                  <span style={{ fontSize: 12, color: count > 0 ? 'var(--accent)' : 'var(--muted)', fontWeight: 600 }}>
                    {count} {count === 1 ? 'record' : 'records'}
                  </span>
                </div>
                <div className="font-display tnum" style={{ fontSize: 22, fontWeight: 600, color: 'var(--ink)' }}>
                  {formatCurrency(totalSpent)}
                </div>
                {count === 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, fontSize: 12, color: 'var(--muted)' }}>
                    <AlertCircle size={13} />
                    <span>No expenses recorded in this month.</span>
                  </div>
                )}
              </div>
            </div>

            <div className="modal-form-footer">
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

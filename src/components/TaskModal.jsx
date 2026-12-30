import React, { useState, useEffect, useRef } from 'react';
import { X, Check } from 'lucide-react';
import { useApp, getLocalDateStr } from '../context/AppContext';
import { Portal } from './ui/Portal';
import { useFocusTrap } from '../hooks/useFocusTrap';

const PRIORITIES = [
  { level: 'High',   color: 'var(--danger)' },
  { level: 'Medium', color: 'var(--warning)' },
  { level: 'Low',    color: 'var(--success)' },
];

export const TaskModal = () => {
  const {
    isTaskModalOpen,
    setIsTaskModalOpen,
    editingTask,
    setEditingTask,
    prefilledDate,
    setPrefilledDate,
    addTodo,
    editTodo,
  } = useApp();

  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [dueDate, setDueDate] = useState(getLocalDateStr());
  const [tag, setTag] = useState('');
  const [reminderDate, setReminderDate] = useState('');
  const [reminderTime, setReminderTime] = useState('09:00');
  const [error, setError] = useState('');

  const dialogRef = useRef(null);
  const titleInputRef = useRef(null);
  const isOpen = isTaskModalOpen || Boolean(editingTask);

  const handleClose = () => {
    setIsTaskModalOpen(false);
    setEditingTask(null);
    setPrefilledDate?.(null);
    setError('');
  };

  useFocusTrap(dialogRef, isOpen, handleClose);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTask) {
      setTitle(editingTask.title || '');
      setPriority(editingTask.priority || 'Medium');
      setDueDate(editingTask.dueDate || getLocalDateStr());
      setTag(editingTask.tag || '');
      setReminderDate(editingTask.reminderDate || '');
      setReminderTime(editingTask.reminderTime || '09:00');
    } else {
      setTitle('');
      setPriority('Medium');
      setDueDate(prefilledDate || getLocalDateStr());
      setTag('');
      setReminderDate('');
      setReminderTime('09:00');
    }
    setError('');
    setTimeout(() => titleInputRef.current?.focus(), 60);
  }, [editingTask, isOpen, prefilledDate]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a task title.');
      titleInputRef.current?.focus();
      return;
    }

    const payload = {
      title: title.trim(),
      priority,
      dueDate,
      tag: tag.trim(),
      reminderDate: reminderDate || null,
      reminderTime: reminderDate ? (reminderTime || '09:00') : null,
    };

    const success = editingTask
      ? editTodo(editingTask.id, payload)
      : addTodo(payload);

    if (success) handleClose();
  };

  return (
    <Portal>
      <div
        className="portal-backdrop modal-backdrop"
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
      >
        <div
          ref={dialogRef}
          tabIndex={-1}
          className="modal-dialog compact"
          onClick={e => e.stopPropagation()}
        >
          <div className="sheet-handle" />

          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid var(--line)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <h2 id="task-modal-title" className="font-display" style={{ fontSize: '1.1875rem', fontWeight: 500, color: 'var(--ink)', margin: 0 }}>
              {editingTask ? 'Edit Task' : 'New Task'}
            </h2>
            <button type="button" onClick={handleClose} className="btn-icon" aria-label="Close task modal">
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="modal-form-body">
            <div className="modal-form-scroll">
              {error && (
                <div
                  role="alert"
                  style={{
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-control)',
                    background: 'var(--danger-soft)',
                    border: '1px solid var(--danger)',
                    color: 'var(--danger)',
                    fontSize: 13,
                  }}
                >
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="task-title-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                  Title *
                </label>
                <input
                  id="task-title-input"
                  ref={titleInputRef}
                  type="text"
                  value={title}
                  onChange={e => { setTitle(e.target.value); setError(''); }}
                  placeholder="e.g. Revise Unit 3 for mid-sem"
                  className="ledger-input"
                  required
                />
              </div>

              <div className="modal-two-col">
                <div>
                  <span className="label-caps" style={{ display: 'block', marginBottom: 6 }}>Priority</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {PRIORITIES.map(p => {
                      const selected = priority === p.level;
                      return (
                        <button
                          key={p.level}
                          type="button"
                          onClick={() => setPriority(p.level)}
                          className={`ledger-chip${selected ? ' active' : ''}`}
                          style={{ flex: 1, justifyContent: 'center', padding: '0 8px', minHeight: 42 }}
                        >
                          <span style={{ width: 7, height: 7, borderRadius: '50%', background: p.color }} />
                          <span>{p.level}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="task-date-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                    Due Date *
                  </label>
                  <input
                    id="task-date-input"
                    type="date"
                    value={dueDate}
                    onChange={e => setDueDate(e.target.value)}
                    className="ledger-input"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="task-tag-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                  Subject / Tag (optional)
                </label>
                <input
                  id="task-tag-input"
                  type="text"
                  value={tag}
                  onChange={e => setTag(e.target.value)}
                  placeholder="e.g. Mathematics, Lab, Personal"
                  className="ledger-input"
                  maxLength={40}
                />
              </div>

              <div className="modal-two-col">
                <div>
                  <label htmlFor="task-reminder-date" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                    Custom Reminder Date (optional)
                  </label>
                  <input
                    id="task-reminder-date"
                    type="date"
                    value={reminderDate}
                    onChange={e => setReminderDate(e.target.value)}
                    className="ledger-input"
                  />
                </div>

                <div>
                  <label htmlFor="task-reminder-time" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                    Reminder Time
                  </label>
                  <input
                    id="task-reminder-time"
                    type="time"
                    value={reminderTime}
                    onChange={e => setReminderTime(e.target.value)}
                    disabled={!reminderDate}
                    className="ledger-input"
                  />
                </div>
              </div>
            </div>

            <div className="modal-form-footer">
              <button type="button" onClick={handleClose} className="btn btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                <Check size={15} />
                <span>{editingTask ? 'Save task' : 'Add task'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
};

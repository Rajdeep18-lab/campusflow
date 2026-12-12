import React, { useState, useEffect, useRef } from 'react';
import { X, Check } from 'lucide-react';
import { useApp, getLocalDateStr } from '../context/AppContext';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { Portal } from './Portal';

const PRIORITIES = [
  { level: 'High', color: 'var(--danger)' },
  { level: 'Medium', color: 'var(--warning)' },
  { level: 'Low', color: 'var(--success)' },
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
  const [error, setError] = useState('');

  const isOpen = isTaskModalOpen || Boolean(editingTask);
  const modalRef = useRef(null);
  const titleRef = useRef(null);

  const handleClose = () => {
    setIsTaskModalOpen(false);
    setEditingTask(null);
    setPrefilledDate?.(null);
    setError('');
  };

  useDialogA11y({
    isOpen,
    onClose: handleClose,
    containerRef: modalRef,
    initialFocusRef: titleRef,
  });

  useEffect(() => {
    if (!isOpen) return;
    if (editingTask) {
      setTitle(editingTask.title || '');
      setPriority(editingTask.priority || 'Medium');
      setDueDate(editingTask.dueDate || getLocalDateStr());
      setTag(editingTask.tag || '');
    } else {
      setTitle('');
      setPriority('Medium');
      setDueDate(prefilledDate || getLocalDateStr());
      setTag('');
    }
    setError('');
  }, [editingTask, isOpen, prefilledDate]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter a task title.');
      titleRef.current?.focus();
      return;
    }

    const payload = {
      title: title.trim(),
      priority,
      dueDate,
      tag: tag.trim(),
    };

    const success = editingTask
      ? editTodo(editingTask.id, payload)
      : addTodo(payload);

    if (success) handleClose();
  };

  return (
    <Portal>
      <div
        className="overlay-backdrop"
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
      >
        <div
          ref={modalRef}
          tabIndex={-1}
          className="ledger-modal"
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
            <h2 id="task-modal-title" className="font-display" style={{ margin: 0, fontSize: 20, fontWeight: 600, color: 'var(--ink)' }}>
              {editingTask ? 'Edit Task' : 'New Task'}
            </h2>
            <button type="button" onClick={handleClose} className="btn-icon" aria-label="Close">
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {error && (
              <div
                role="alert"
                style={{
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-control)',
                  backgroundColor: 'var(--danger-soft)',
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
                ref={titleRef}
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Revise Unit 3 for mid-sem"
                className="ledger-input"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
              <div>
                <span className="label-caps" style={{ display: 'block', marginBottom: 6 }}>Priority</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  {PRIORITIES.map((p) => {
                    const isSelected = priority === p.level;
                    return (
                      <button
                        key={p.level}
                        type="button"
                        onClick={() => setPriority(p.level)}
                        className={`chip${isSelected ? ' active' : ''}`}
                        style={{ flex: 1, justifyContent: 'center' }}
                      >
                        <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: p.color }} />
                        <span>{p.level}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="task-due-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                  Due Date *
                </label>
                <input
                  id="task-due-input"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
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
                onChange={(e) => setTag(e.target.value)}
                placeholder="Mathematics, Lab, Personal"
                className="ledger-input"
                maxLength={40}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 10, borderTop: '1px solid var(--line)' }}>
              <button type="button" onClick={handleClose} className="btn btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                <Check size={14} strokeWidth={2.4} />
                <span>{editingTask ? 'Save task' : 'Add task'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
};

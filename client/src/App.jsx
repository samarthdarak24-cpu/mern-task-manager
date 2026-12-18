import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';

const PRIORITIES = ['low', 'medium', 'high'];
const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
];

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.listTasks();
      setTasks(data);
    } catch (err) {
      setError(err.message || 'Could not load tasks. Is the API server running?');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const counts = useMemo(() => {
    const completed = tasks.filter((t) => t.completed).length;
    return { total: tasks.length, completed, active: tasks.length - completed };
  }, [tasks]);

  const visibleTasks = useMemo(() => {
    if (filter === 'active') return tasks.filter((t) => !t.completed);
    if (filter === 'completed') return tasks.filter((t) => t.completed);
    return tasks;
  }, [tasks, filter]);

  async function handleAdd(e) {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Please enter a task title.');
      return;
    }
    setSubmitting(true);
    setFormError('');
    try {
      const created = await api.createTask({
        title: title.trim(),
        description: description.trim(),
        priority,
      });
      setTasks((prev) => [created, ...prev]);
      setTitle('');
      setDescription('');
      setPriority('medium');
      if (filter === 'completed') setFilter('all');
    } catch (err) {
      setFormError(err.message || 'Could not create the task.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(id) {
    setBusyId(id);
    setError('');
    try {
      const updated = await api.toggleTask(id);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch (err) {
      setError(err.message || 'Could not update the task.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id) {
    setBusyId(id);
    setError('');
    try {
      await api.deleteTask(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      setError(err.message || 'Could not delete the task.');
    } finally {
      setBusyId(null);
    }
  }

  async function handlePriorityChange(task, nextPriority) {
    setBusyId(task.id);
    setError('');
    try {
      const updated = await api.updateTask(task.id, { priority: nextPriority });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    } catch (err) {
      setError(err.message || 'Could not update the task.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="app">
      <header className="hero">
        <div className="hero-badge">MERN Stack</div>
        <h1>Task Manager</h1>
        <p className="hero-sub">
          MongoDB &middot; Express &middot; React &middot; Node.js
        </p>
      </header>

      <section className="stats" aria-label="Task summary">
        <div className="stat">
          <span className="stat-value">{counts.total}</span>
          <span className="stat-label">Total</span>
        </div>
        <div className="stat">
          <span className="stat-value">{counts.active}</span>
          <span className="stat-label">Active</span>
        </div>
        <div className="stat">
          <span className="stat-value">{counts.completed}</span>
          <span className="stat-label">Completed</span>
        </div>
      </section>

      <form className="card add-form" onSubmit={handleAdd}>
        <h2>Add a task</h2>
        <div className="form-row">
          <input
            className="input"
            type="text"
            placeholder="What needs to be done?"
            value={title}
            maxLength={120}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Task title"
            disabled={submitting}
          />
          <select
            className="input select"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            aria-label="Priority"
            disabled={submitting}
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p[0].toUpperCase() + p.slice(1)} priority
              </option>
            ))}
          </select>
        </div>
        <textarea
          className="input textarea"
          placeholder="Description (optional)"
          value={description}
          maxLength={500}
          rows={2}
          onChange={(e) => setDescription(e.target.value)}
          aria-label="Task description"
          disabled={submitting}
        />
        {formError && <p className="error-inline">{formError}</p>}
        <div className="form-actions">
          <button className="btn primary" type="submit" disabled={submitting}>
            {submitting ? 'Adding...' : 'Add task'}
          </button>
        </div>
      </form>

      <section className="card list-card">
        <div className="list-header">
          <h2>Your tasks</h2>
          <div className="filters" role="tablist" aria-label="Filter tasks">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                className={`filter-btn ${filter === f.id ? 'active' : ''}`}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            <button type="button" className="btn ghost small" onClick={loadTasks}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <p className="empty">Loading tasks...</p>
        ) : visibleTasks.length === 0 ? (
          <p className="empty">
            {filter === 'all'
              ? 'No tasks yet. Add your first task above!'
              : filter === 'active'
                ? 'No active tasks. Nice work!'
                : 'No completed tasks yet.'}
          </p>
        ) : (
          <ul className="task-list">
            {visibleTasks.map((task) => (
              <li
                key={task.id}
                className={`task ${task.completed ? 'done' : ''} ${busyId === task.id ? 'busy' : ''}`}
              >
                <label className="check">
                  <input
                    type="checkbox"
                    checked={task.completed}
                    disabled={busyId === task.id}
                    onChange={() => handleToggle(task.id)}
                    aria-label={`Mark "${task.title}" as ${task.completed ? 'active' : 'completed'}`}
                  />
                  <span className="checkmark" aria-hidden="true" />
                </label>

                <div className="task-body">
                  <div className="task-top">
                    <span className="task-title">{task.title}</span>
                    <select
                      className={`priority priority-${task.priority}`}
                      value={task.priority}
                      disabled={busyId === task.id}
                      onChange={(e) => handlePriorityChange(task, e.target.value)}
                      aria-label="Task priority"
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  {task.description && <p className="task-desc">{task.description}</p>}
                  <p className="task-meta">Created {formatDate(task.createdAt)}</p>
                </div>

                <button
                  type="button"
                  className="btn danger small"
                  onClick={() => handleDelete(task.id)}
                  disabled={busyId === task.id}
                  aria-label={`Delete "${task.title}"`}
                  title="Delete task"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="footer">
        <span>Data stored in MongoDB &middot; Served by Express &middot; Built with React</span>
      </footer>
    </div>
  );
}

import { useState } from 'react';
import api from './api';
import { useAuth } from './AuthContext';

const initials = (name) => name ? name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2) : '?';

function formatDate(d) {
  if (!d) return '';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
}

const STATUS_LABELS = { todo: 'To Do', in_progress: 'In Progress', done: 'Done' };
const PRIORITY_CLASSES = { high: 'priority-badge-high', medium: 'priority-badge-medium', low: 'priority-badge-low' };

export default function TaskModal({ task, projectId, members, isAdmin, onClose, onUpdated, onDeleted }) {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    title: task.title, description: task.description || '', due_date: task.due_date || '',
    priority: task.priority, status: task.status, assignee_id: task.assignee_id || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const isAssignee = task.assignee_id === user?.id;
  const canEdit = isAdmin || isAssignee;

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const payload = { status: form.status };
      if (isAdmin) {
        payload.title = form.title;
        payload.description = form.description;
        payload.due_date = form.due_date || null;
        payload.priority = form.priority;
        payload.assignee_id = form.assignee_id || null;
      }
      const r = await api.patch(`/projects/${projectId}/tasks/${task.id}`, payload);
      onUpdated(r.data.task);
      setEditing(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update task');
    } finally {
      setSaving(false);
    }
  };

  const deleteTask = async () => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.delete(`/projects/${projectId}/tasks/${task.id}`);
      onDeleted(task.id);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete task');
    }
  };

  const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'done';

  return (
    <div className="modal show d-block" tabIndex="-1" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
      <div className="modal-dialog modal-dialog-centered modal-lg">
        <div className="modal-content border-0 shadow-lg" style={{borderRadius: 12}}>
          <div className="modal-header bg-light border-0 py-3 d-flex align-items-center justify-content-between">
            <div className="d-flex align-items-center gap-2">
              <span className={PRIORITY_CLASSES[task.priority] || 'badge bg-secondary'}>{task.priority}</span>
              <h5 className="modal-title fw-bold text-dark">{editing ? 'Edit Task' : task.title}</h5>
            </div>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>

          <div className="modal-body p-4">
            {error && <div className="alert alert-danger py-2 small">{error}</div>}

            {editing ? (
              <form onSubmit={e => { e.preventDefault(); save(); }}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Title</label>
                  <input className="form-control" value={form.title} onChange={e => setForm({...form, title: e.target.value})} disabled={!isAdmin} required />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Description</label>
                  <textarea className="form-control" value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={3} disabled={!isAdmin}/>
                </div>
                <div className="row g-3 mb-3">
                  <div className="col-6">
                    <label className="form-label small fw-semibold">Status</label>
                    <select className="form-select" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                      <option value="todo">To Do</option>
                      <option value="in_progress">In Progress</option>
                      <option value="done">Done</option>
                    </select>
                  </div>
                  {isAdmin && (
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Priority</label>
                      <select className="form-select" value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}>
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </div>
                  )}
                </div>
                {isAdmin && (
                  <div className="row g-3 mb-4">
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Due Date</label>
                      <input className="form-control" type="date" value={form.due_date} onChange={e => setForm({...form, due_date: e.target.value})}/>
                    </div>
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Assignee</label>
                      <select className="form-select" value={form.assignee_id} onChange={e => setForm({...form, assignee_id: e.target.value})}>
                        <option value="">Unassigned</option>
                        {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                      </select>
                    </div>
                  </div>
                )}
                <div className="d-flex justify-content-between pt-3 border-top">
                  {isAdmin && <button type="button" className="btn btn-outline-danger btn-sm" onClick={deleteTask}>Delete</button>}
                  <div className="d-flex gap-2 ms-auto">
                    <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setEditing(false)}>Cancel</button>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
                  </div>
                </div>
              </form>
            ) : (
              <div>
                <div className="d-flex flex-wrap gap-2 mb-4">
                  <span className={`badge ${task.status === 'done' ? 'bg-success' : task.status === 'in_progress' ? 'bg-warning' : 'bg-secondary'}`}>
                    {STATUS_LABELS[task.status]}
                  </span>
                  {task.due_date && (
                    <span className={`small d-inline-flex align-items-center gap-1 ${isOverdue ? 'text-danger fw-semibold' : 'text-secondary'}`}>
                      📅 {formatDate(task.due_date)} {isOverdue && '(Overdue)'}
                    </span>
                  )}
                </div>

                {task.description && (
                  <div className="p-3 bg-light rounded mb-4 small text-secondary" style={{lineHeight: 1.6}}>
                    {task.description}
                  </div>
                )}

                <div className="row g-3 mb-4">
                  <div className="col-6">
                    <div className="text-secondary small fw-semibold text-uppercase mb-2">Assigned to</div>
                    {task.assignee_name ? (
                      <div className="d-flex align-items-center">
                        <div className="avatar-circle-sm me-2">{initials(task.assignee_name)}</div>
                        <span className="small text-dark fw-medium">{task.assignee_name}</span>
                      </div>
                    ) : <span className="text-secondary small">Unassigned</span>}
                  </div>
                  <div className="col-6">
                    <div className="text-secondary small fw-semibold text-uppercase mb-2">Created by</div>
                    <div className="d-flex align-items-center">
                      <div className="avatar-circle-sm me-2">{initials(task.creator_name)}</div>
                      <span className="small text-dark fw-medium">{task.creator_name}</span>
                    </div>
                  </div>
                </div>

                <div className="text-secondary small border-top pt-3 mb-4" style={{fontSize: '0.75rem'}}>
                  Created: {new Date(task.created_at).toLocaleString()} · Updated: {new Date(task.updated_at).toLocaleString()}
                </div>

                {canEdit && (
                  <div className="d-flex justify-content-between pt-3 border-top">
                    {isAdmin && <button type="button" className="btn btn-outline-danger btn-sm" onClick={deleteTask}>Delete Task</button>}
                    <button type="button" className="btn btn-primary btn-sm ms-auto" onClick={() => setEditing(true)}>Edit Task</button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

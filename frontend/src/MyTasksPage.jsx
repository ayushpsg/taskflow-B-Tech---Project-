import { useState, useEffect } from 'react';
import api from './api';

const PRIORITY_CLASSES = { 
  high: 'priority-badge-high', 
  medium: 'priority-badge-medium', 
  low: 'priority-badge-low' 
};

function formatDate(d) {
  if (!d) return '';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
}

export default function MyTasksPage({ setView }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');

  useEffect(() => {
    api.get('/dashboard')
      .then(r => setData(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="d-flex justify-content-center align-items-center" style={{minHeight: '200px'}}>
      <div className="spinner-border text-primary" role="status">
        <span className="visually-hidden">Loading...</span>
      </div>
    </div>
  );

  const myTasks = (data?.myTasks || []).filter(t => !filterStatus || t.status === filterStatus);

  const getStatusError = (err) => {
    const statusCode = err.response?.status;
    const serverMessage = err.response?.data?.error;
    if (!err.response) return 'Cannot reach server. Check API URL/CORS/backend.';
    if (statusCode === 401) return 'Unauthorized. Please log in again.';
    if (statusCode === 403) return serverMessage || 'You are not allowed to update this task.';
    if (statusCode >= 500) return serverMessage || 'Server error while updating task.';
    return serverMessage || `Failed to update task (HTTP ${statusCode}).`;
  };

  const updateStatus = async (task, newStatus) => {
    try {
      const endpoint = `/projects/${task.project_id}/tasks/${task.id}`;
      const payload = { status: newStatus };
      const response = await api.patch(endpoint, payload);
      setData(prev => ({
        ...prev,
        myTasks: prev.myTasks.map(t => t.id === task.id ? { ...t, ...response.data.task } : t)
      }));
    } catch (err) {
      console.error('[MyTasks] status update failed', err);
      alert(getStatusError(err));
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">My Tasks</h2>
          <p className="text-secondary mb-0">{data?.myTasks?.length || 0} tasks assigned to you</p>
        </div>
      </div>

      <div className="mb-3 d-flex flex-wrap gap-2">
        {['','todo','in_progress','done'].map(s => (
          <button 
            key={s} 
            className={`btn btn-sm ${filterStatus === s ? 'btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => setFilterStatus(s)}
          >
            {s==='' ? 'All' : s==='in_progress' ? 'In Progress' : s==='done' ? 'Done' : 'To Do'}
          </button>
        ))}
      </div>

      {myTasks.length === 0 ? (
        <div className="text-center py-5 bg-white rounded shadow-sm">
          <div className="fs-1 mb-2">✅</div>
          <h4 className="fw-bold">No tasks here</h4>
          <p className="text-secondary small mb-0">Tasks assigned to you will appear here</p>
        </div>
      ) : (
        <div className="table-card-custom mb-4 border-0">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th className="px-4">Task</th>
                  <th>Project</th>
                  <th>Priority</th>
                  <th>Due Date</th>
                  <th className="px-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {myTasks.map(t => {
                  const isOverdue = t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done';
                  return (
                    <tr key={t.id}>
                      <td className="px-4">
                        <div className="fw-bold text-dark mb-0">{t.title}</div>
                        {t.description && <div className="text-secondary text-truncate small" style={{maxWidth: '240px'}}>{t.description}</div>}
                      </td>
                      <td>
                        <span 
                          onClick={() => setView(`project-${t.project_id}`)}
                          className="text-primary fw-semibold text-decoration-none"
                          style={{cursor: 'pointer'}}
                        >
                          {t.project_name}
                        </span>
                      </td>
                      <td>
                        <span className={PRIORITY_CLASSES[t.priority] || 'badge bg-secondary'}>
                          {t.priority}
                        </span>
                      </td>
                      <td className={isOverdue ? 'text-danger fw-semibold' : 'text-secondary'}>
                        {t.due_date ? formatDate(t.due_date) : '—'}
                        {isOverdue && ' ⚠️'}
                      </td>
                      <td className="px-4">
                        <select 
                          className="form-select form-select-sm fw-semibold"
                          style={{width: '130px', cursor: 'pointer'}}
                          value={t.status} 
                          onChange={e => updateStatus(t, e.target.value)}
                        >
                          <option value="todo">To Do</option>
                          <option value="in_progress">In Progress</option>
                          <option value="done">Done</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

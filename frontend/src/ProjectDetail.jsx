import { useState, useEffect } from 'react';
import { Pencil } from 'lucide-react';
import api from './api';
import { useAuth } from './AuthContext';
import TaskModal from './TaskModal';

const initials = (name) => name ? name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2) : '?';

const PRIORITY_CLASSES = { 
  high: 'priority-badge-high', 
  medium: 'priority-badge-medium', 
  low: 'priority-badge-low' 
};

function formatDate(d) {
  if (!d) return '';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function ProjectDetail({ projectId, setView, onProjectUpdated }) {
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('board');
  const [selectedTask, setSelectedTask] = useState(null);
  const [showNewTask, setShowNewTask] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [addMemberError, setAddMemberError] = useState('');
  const [taskForm, setTaskForm] = useState({ title:'', description:'', due_date:'', priority:'medium', assignee_id:'' });
  const [creatingTask, setCreatingTask] = useState(false);
  const [taskError, setTaskError] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterAssignee, setFilterAssignee] = useState('');
  const [showEditProject, setShowEditProject] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', description: '' });
  const [editingProject, setEditingProject] = useState(false);
  const [editProjectError, setEditProjectError] = useState('');
  const [toast, setToast] = useState(null);

  const isAdmin = project?.admin_id === user?.id;

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get(`/projects/${projectId}`),
      api.get(`/projects/${projectId}/tasks`),
    ]).then(([pd, td]) => {
      setProject(pd.data.project);
      setMembers(pd.data.members);
      setTasks(td.data.tasks);
    }).catch(err => {
      if (err.response?.status === 403) setView('projects');
    }).finally(() => setLoading(false));
  }, [projectId]);

  const createTask = async (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    setCreatingTask(true);
    setTaskError('');
    try {
      const payload = { ...taskForm, assignee_id: taskForm.assignee_id || undefined, due_date: taskForm.due_date || undefined };
      const r = await api.post(`/projects/${projectId}/tasks`, payload);
      setTasks(prev => [...prev, r.data.task]);
      setShowNewTask(false);
      setTaskForm({ title:'', description:'', due_date:'', priority:'medium', assignee_id:'' });
    } catch (err) {
      setTaskError(err.response?.data?.error || 'Failed to create task');
    } finally {
      setCreatingTask(false);
    }
  };

  const addMember = async (e) => {
    e.preventDefault();
    setAddMemberError('');
    try {
      const r = await api.post(`/projects/${projectId}/members`, { email: newMemberEmail });
      setMembers(prev => [...prev, r.data.member]);
      setNewMemberEmail('');
      setShowAddMember(false);
    } catch (err) {
      setAddMemberError(err.response?.data?.error || 'Failed to add member');
    }
  };

  const removeMember = async (uid) => {
    if (!confirm('Remove this member?')) return;
    try {
      await api.delete(`/projects/${projectId}/members/${uid}`);
      setMembers(prev => prev.filter(m => m.id !== uid));
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to remove member');
    }
  };

  const updateTask = (updated) => {
    setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
    setSelectedTask(updated);
  };

  const deleteTask = (id) => {
    setTasks(prev => prev.filter(t => t.id !== id));
    setSelectedTask(null);
  };

  const openEditProject = () => {
    setEditProjectError('');
    setEditForm({
      name: project?.name || '',
      description: project?.description || '',
    });
    setShowEditProject(true);
  };

  const saveProjectChanges = async (e) => {
    e.preventDefault();
    const trimmedName = editForm.name.trim();

    if (!trimmedName) {
      setEditProjectError('Project name cannot be empty');
      return;
    }

    setEditingProject(true);
    setEditProjectError('');

    try {
      const response = await api.put(`/projects/${projectId}`, {
        name: trimmedName,
        description: editForm.description.trim(),
      });

      setProject(response.data.project);
      onProjectUpdated?.(response.data.project);
      setShowEditProject(false);
      setToast({ type: 'success', message: 'Project updated successfully' });
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'Failed to update project';
      setEditProjectError(errorMsg);
      setToast({ type: 'error', message: errorMsg });
    } finally {
      setEditingProject(false);
    }
  };

  const filteredTasks = tasks.filter(t => {
    if (filterStatus && t.status !== filterStatus) return false;
    if (filterAssignee && t.assignee_id !== filterAssignee) return false;
    return true;
  });

  const byStatus = (s) => filteredTasks.filter(t => t.status === s);
  const pct = tasks.length ? Math.round((tasks.filter(t=>t.status==='done').length / tasks.length) * 100) : 0;

  if (loading) return (
    <div className="d-flex justify-content-center align-items-center" style={{minHeight: '200px'}}>
      <div className="spinner-border text-primary" role="status">
        <span className="visually-hidden">Loading...</span>
      </div>
    </div>
  );

  if (!project) return null;

  return (
    <div>
      {/* Header and Breadcrumbs */}
      <nav aria-label="breadcrumb" className="mb-2">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><a href="#" className="text-decoration-none" onClick={(e) => { e.preventDefault(); setView('projects'); }}>Projects</a></li>
          <li className="breadcrumb-item active" aria-current="page">{project.name}</li>
        </ol>
      </nav>

      <div className="d-flex flex-wrap justify-content-between align-items-start mb-3 gap-3">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <h2 className="fw-bold mb-0 text-dark">{project.name}</h2>
            {isAdmin && (
              <button
                className="btn btn-sm btn-outline-secondary border-0 rounded-circle d-flex align-items-center justify-content-center"
                style={{width: 28, height: 28}}
                onClick={openEditProject}
                title="Edit Project"
              >
                <Pencil size={14} />
              </button>
            )}
          </div>
          {project.description && <p className="text-secondary mb-3 small">{project.description}</p>}
          <div className="d-flex align-items-center flex-wrap gap-3">
            <div className="d-flex align-items-center">
              {members.slice(0,5).map(m => (
                <div key={m.id} className="avatar-circle-sm border border-white" style={{marginLeft: '-6px'}} title={m.name}>{initials(m.name)}</div>
              ))}
              {members.length > 5 && <span className="ms-2 small text-secondary">+{members.length-5}</span>}
            </div>
            <span className="small text-secondary fw-medium">{tasks.length} tasks · {pct}% done</span>
          </div>
        </div>

        <div className="d-flex gap-2">
          {isAdmin && <button className="btn btn-outline-primary btn-sm fw-medium" onClick={() => setShowAddMember(true)}>+ Add Member</button>}
          {isAdmin && <button className="btn btn-primary btn-sm fw-medium" onClick={() => setShowNewTask(true)}>+ Add Task</button>}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="progress mb-4" style={{height: 8}}>
        <div className="progress-bar bg-primary" role="progressbar" style={{width: `${pct}%`}} />
      </div>

      {/* Tab bar */}
      <ul className="nav nav-tabs mb-4 border-bottom">
        <li className="nav-item">
          <button className={`nav-link border-0 fw-semibold px-4 py-2 ${tab === 'board' ? 'active text-primary border-bottom border-primary border-3' : 'text-secondary'}`} onClick={() => setTab('board')}>
            📋 Board
          </button>
        </li>
        <li className="nav-item">
          <button className={`nav-link border-0 fw-semibold px-4 py-2 ${tab === 'list' ? 'active text-primary border-bottom border-primary border-3' : 'text-secondary'}`} onClick={() => setTab('list')}>
            📄 List
          </button>
        </li>
        <li className="nav-item">
          <button className={`nav-link border-0 fw-semibold px-4 py-2 ${tab === 'members' ? 'active text-primary border-bottom border-primary border-3' : 'text-secondary'}`} onClick={() => setTab('members')}>
            👥 Members ({members.length})
          </button>
        </li>
      </ul>

      {/* Filters (only for board & list tabs) */}
      {(tab === 'board' || tab === 'list') && (
        <div className="d-flex flex-wrap gap-2 mb-3 bg-white p-3 rounded shadow-sm">
          <select className="form-select form-select-sm w-auto" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Done</option>
          </select>
          <select className="form-select form-select-sm w-auto" value={filterAssignee} onChange={e => setFilterAssignee(e.target.value)}>
            <option value="">All Assignees</option>
            {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          {(filterStatus || filterAssignee) && (
            <button className="btn btn-sm btn-link text-decoration-none" onClick={() => { setFilterStatus(''); setFilterAssignee(''); }}>Clear Filters</button>
          )}
        </div>
      )}

      {/* Board Tab */}
      {tab === 'board' && (
        <div className="row g-3">
          {[
            { key: 'todo', label: 'To Do', border: 'border-secondary' },
            { key: 'in_progress', label: 'In Progress', border: 'border-warning' },
            { key: 'done', label: 'Done', border: 'border-success' }
          ].map(col => (
            <div key={col.key} className="col-12 col-md-4">
              <div className="kanban-col h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0 text-dark d-flex align-items-center gap-2">
                    <span className={`d-inline-block rounded-circle bg-${col.key === 'todo' ? 'secondary' : col.key === 'in_progress' ? 'warning' : 'success'}`} style={{width: 8, height: 8}} />
                    {col.label}
                  </h6>
                  <span className="badge bg-white text-secondary shadow-sm">{byStatus(col.key).length}</span>
                </div>
                <div className="d-flex flex-column gap-2" style={{minHeight: '400px'}}>
                  {byStatus(col.key).length === 0 ? (
                    <div className="text-center py-4 text-secondary small">No tasks</div>
                  ) : byStatus(col.key).map(task => {
                    const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'done';
                    return (
                      <div key={task.id} className="task-card-custom bg-white border" onClick={() => setSelectedTask(task)}>
                        <h6 className="fw-bold text-dark mb-1 text-truncate">{task.title}</h6>
                        {task.description && <p className="text-secondary small text-truncate-2 mb-3">{task.description}</p>}
                        <div className="d-flex justify-content-between align-items-center mt-2 pt-2 border-top">
                          <span className={PRIORITY_CLASSES[task.priority] || 'badge bg-secondary'}>{task.priority}</span>
                          <div className="d-flex align-items-center gap-2">
                            {task.due_date && <span className={`small ${isOverdue ? 'text-danger fw-semibold' : 'text-secondary'}`} style={{fontSize: '0.75rem'}}>📅 {formatDate(task.due_date)}</span>}
                            {task.assignee_name && <div className="avatar-circle-sm" style={{width: 22, height: 22}} title={task.assignee_name}>{initials(task.assignee_name)}</div>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* List Tab */}
      {tab === 'list' && (
        <div className="table-card-custom mb-4 border-0">
          {filteredTasks.length === 0 ? (
            <div className="text-center py-5">
              <div className="fs-1 mb-2">✅</div>
              <h5 className="fw-bold">No tasks found</h5>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="px-4">Title</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Assignee</th>
                    <th className="px-4">Due Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTasks.map(t => {
                    const isOverdue = t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done';
                    return (
                      <tr key={t.id} style={{cursor: 'pointer'}} onClick={() => setSelectedTask(t)}>
                        <td className="px-4 fw-semibold text-dark">{t.title}</td>
                        <td>
                          <span className={`badge ${t.status === 'done' ? 'bg-success' : t.status === 'in_progress' ? 'bg-warning' : 'bg-secondary'}`}>
                            {t.status === 'in_progress' ? 'In Progress' : t.status === 'done' ? 'Done' : 'To Do'}
                          </span>
                        </td>
                        <td>
                          <span className={PRIORITY_CLASSES[t.priority] || 'badge bg-secondary'}>{t.priority}</span>
                        </td>
                        <td>
                          {t.assignee_name ? (
                            <div className="d-flex align-items-center gap-2">
                              <div className="avatar-circle-sm" style={{width: 22, height: 22}}>{initials(t.assignee_name)}</div>
                              <span className="small">{t.assignee_name}</span>
                            </div>
                          ) : <span className="text-secondary small">—</span>}
                        </td>
                        <td className={`px-4 ${isOverdue ? 'text-danger fw-semibold' : 'text-secondary'}`}>
                          {t.due_date ? formatDate(t.due_date) : '—'}
                          {isOverdue && ' ⚠️'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Members Tab */}
      {tab === 'members' && (
        <div className="card border-0 shadow-sm p-4" style={{borderRadius: 12}}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold mb-0">{members.length} Members</h5>
            {isAdmin && <button className="btn btn-primary btn-sm fw-medium" onClick={() => setShowAddMember(true)}>+ Add Member</button>}
          </div>
          <div className="d-flex flex-column gap-3">
            {members.map(m => (
              <div key={m.id} className="d-flex justify-content-between align-items-center p-2 border-bottom pb-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-circle me-3">{initials(m.name)}</div>
                  <div>
                    <h6 className="fw-bold mb-0 text-dark">
                      {m.name} {m.id===user?.id && <span className="text-muted small fw-normal">(you)</span>}
                    </h6>
                    <span className="text-secondary small">{m.email}</span>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <span className={`badge ${m.id === project.admin_id ? 'bg-primary' : 'bg-secondary'}`}>
                    {m.id === project.admin_id ? 'Admin' : 'Member'}
                  </span>
                  {isAdmin && m.id !== user?.id && m.id !== project.admin_id && (
                    <button className="btn btn-outline-danger btn-sm" onClick={() => removeMember(m.id)}>Remove</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Task detail modal */}
      {selectedTask && (
        <TaskModal 
          task={selectedTask} 
          projectId={projectId} 
          members={members} 
          isAdmin={isAdmin}
          onClose={() => setSelectedTask(null)} 
          onUpdated={updateTask} 
          onDeleted={deleteTask}
        />
      )}

      {/* New task modal */}
      {showNewTask && (
        <div className="modal show d-block" tabIndex="-1" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{borderRadius: 12}}>
              <div className="modal-header bg-light border-0 py-3">
                <h5 className="modal-title fw-bold">New Task</h5>
                <button type="button" className="btn-close" onClick={() => setShowNewTask(false)}></button>
              </div>
              <form onSubmit={createTask}>
                <div className="modal-body p-4">
                  {taskError && <div className="alert alert-danger py-2 small">{taskError}</div>}
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Title *</label>
                    <input className="form-control" placeholder="Task title" value={taskForm.title}
                      onChange={e => setTaskForm({...taskForm, title: e.target.value})} required autoFocus/>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Description</label>
                    <textarea className="form-control" placeholder="Optional description..." value={taskForm.description}
                      onChange={e => setTaskForm({...taskForm, description: e.target.value})} rows={3}/>
                  </div>
                  <div className="row g-3 mb-3">
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Priority</label>
                      <select className="form-select" value={taskForm.priority} onChange={e => setTaskForm({...taskForm, priority: e.target.value})}>
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </div>
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Due Date</label>
                      <input className="form-control" type="date" value={taskForm.due_date}
                        onChange={e => setTaskForm({...taskForm, due_date: e.target.value})}/>
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Assignee</label>
                    <select className="form-select" value={taskForm.assignee_id} onChange={e => setTaskForm({...taskForm, assignee_id: e.target.value})}>
                      <option value="">Unassigned</option>
                      {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="modal-footer bg-light border-0 py-3">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowNewTask(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={creatingTask}>
                    {creatingTask ? 'Creating...' : 'Create Task'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Add member modal */}
      {showAddMember && (
        <div className="modal show d-block" tabIndex="-1" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{borderRadius: 12}}>
              <div className="modal-header bg-light border-0 py-3">
                <h5 className="modal-title fw-bold">Add Member</h5>
                <button type="button" className="btn-close" onClick={() => setShowAddMember(false)}></button>
              </div>
              <form onSubmit={addMember}>
                <div className="modal-body p-4">
                  {addMemberError && <div className="alert alert-danger py-2 small">{addMemberError}</div>}
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Email Address</label>
                    <input className="form-control" type="email" placeholder="member@company.com"
                      value={newMemberEmail} onChange={e => setNewMemberEmail(e.target.value)} required autoFocus/>
                    <div className="form-text small mt-2">User must be registered on TaskFlow first.</div>
                  </div>
                </div>
                <div className="modal-footer bg-light border-0 py-3">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowAddMember(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Add Member</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit project modal */}
      {showEditProject && (
        <div className="modal show d-block" tabIndex="-1" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{borderRadius: 12}}>
              <div className="modal-header bg-light border-0 py-3">
                <h5 className="modal-title fw-bold">Edit Project</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditProject(false)}></button>
              </div>
              <form onSubmit={saveProjectChanges}>
                <div className="modal-body p-4">
                  {editProjectError && <div className="alert alert-danger py-2 small">{editProjectError}</div>}
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Project Name *</label>
                    <input
                      className="form-control"
                      placeholder="Project name"
                      value={editForm.name}
                      onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                      required
                      autoFocus
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Project Description</label>
                    <textarea
                      className="form-control"
                      placeholder="Project description..."
                      value={editForm.description}
                      onChange={e => setEditForm({ ...editForm, description: e.target.value })}
                      rows={4}
                    />
                  </div>
                </div>
                <div className="modal-footer bg-light border-0 py-3">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowEditProject(false)} disabled={editingProject}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={editingProject}>
                    {editingProject ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="position-fixed bottom-0 end-0 p-3" style={{zIndex: 1100}}>
          <div className={`toast show align-items-center text-white border-0 ${toast.type === 'success' ? 'bg-success' : 'bg-danger'}`} role="alert" aria-live="assertive" aria-atomic="true">
            <div className="d-flex">
              <div className="toast-body">
                {toast.message}
              </div>
              <button type="button" className="btn-close btn-close-white me-2 m-auto" onClick={() => setToast(null)}></button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

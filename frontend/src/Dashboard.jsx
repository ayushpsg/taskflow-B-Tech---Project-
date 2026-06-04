import { useState, useEffect } from 'react';
import api from './api';

const initials = (name) => name ? name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2) : '?';

export default function Dashboard({ setView }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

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

  if (!data) return (
    <div className="alert alert-danger" role="alert">
      Failed to load dashboard data.
    </div>
  );

  const statusMap = {};
  data.statusCounts.forEach(s => { statusMap[s.status] = Number(s.count); });
  const total = (statusMap.todo||0) + (statusMap.in_progress||0) + (statusMap.done||0);

  const priorityMap = {};
  data.priorityCounts.forEach(p => { priorityMap[p.priority] = Number(p.count); });

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Dashboard</h2>
          <p className="text-secondary mb-0">Your team task workspace overview</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="stat-card-custom p-3 d-flex align-items-center">
            <div className="bg-primary bg-opacity-10 text-primary p-3 rounded-circle me-3" style={{fontSize: '1.25rem'}}>📊</div>
            <div>
              <div className="text-muted small fw-semibold">Total Tasks</div>
              <h3 className="fw-bold mb-0 text-primary">{total}</h3>
            </div>
          </div>
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="stat-card-custom p-3 d-flex align-items-center">
            <div className="bg-warning bg-opacity-10 text-warning p-3 rounded-circle me-3" style={{fontSize: '1.25rem'}}>⏳</div>
            <div>
              <div className="text-muted small fw-semibold">In Progress</div>
              <h3 className="fw-bold mb-0 text-warning">{statusMap.in_progress||0}</h3>
            </div>
          </div>
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="stat-card-custom p-3 d-flex align-items-center">
            <div className="bg-success bg-opacity-10 text-success p-3 rounded-circle me-3" style={{fontSize: '1.25rem'}}>✅</div>
            <div>
              <div className="text-muted small fw-semibold">Completed</div>
              <h3 className="fw-bold mb-0 text-success">{statusMap.done||0}</h3>
            </div>
          </div>
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="stat-card-custom p-3 d-flex align-items-center">
            <div className="bg-danger bg-opacity-10 text-danger p-3 rounded-circle me-3" style={{fontSize: '1.25rem'}}>⚠️</div>
            <div>
              <div className="text-muted small fw-semibold">Overdue</div>
              <h3 className="fw-bold mb-0 text-danger">{data.overdueTasks.length}</h3>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4 mb-4">
        {/* Tasks by Status Chart Card */}
        <div className="col-12 col-lg-6">
          <div className="card shadow-sm border-0 p-4" style={{borderRadius: 12}}>
            <h5 className="fw-bold mb-3">Tasks by Status</h5>
            {total === 0 ? (
              <p className="text-secondary small mb-0">No tasks created yet</p>
            ) : (
              <div className="d-flex flex-column gap-3">
                <div>
                  <div className="d-flex justify-content-between mb-1 small fw-medium">
                    <span>To Do</span>
                    <span>{statusMap.todo||0} ({total ? Math.round((statusMap.todo||0)/total*100) : 0}%)</span>
                  </div>
                  <div className="progress" style={{height: 8}}>
                    <div className="progress-bar bg-secondary" role="progressbar" style={{width: `${total ? ((statusMap.todo||0)/total*100) : 0}%`}} />
                  </div>
                </div>
                <div>
                  <div className="d-flex justify-content-between mb-1 small fw-medium">
                    <span>In Progress</span>
                    <span>{statusMap.in_progress||0} ({total ? Math.round((statusMap.in_progress||0)/total*100) : 0}%)</span>
                  </div>
                  <div className="progress" style={{height: 8}}>
                    <div className="progress-bar bg-warning" role="progressbar" style={{width: `${total ? ((statusMap.in_progress||0)/total*100) : 0}%`}} />
                  </div>
                </div>
                <div>
                  <div className="d-flex justify-content-between mb-1 small fw-medium">
                    <span>Done</span>
                    <span>{statusMap.done||0} ({total ? Math.round((statusMap.done||0)/total*100) : 0}%)</span>
                  </div>
                  <div className="progress" style={{height: 8}}>
                    <div className="progress-bar bg-success" role="progressbar" style={{width: `${total ? ((statusMap.done||0)/total*100) : 0}%`}} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Priority breakdown */}
        <div className="col-12 col-lg-6">
          <div className="card shadow-sm border-0 p-4" style={{borderRadius: 12}}>
            <h5 className="fw-bold mb-3">Active Tasks by Priority</h5>
            {Object.keys(priorityMap).length === 0 ? (
              <p className="text-secondary small mb-0">No active tasks</p>
            ) : (
              <div className="d-flex flex-column gap-3">
                {['high', 'medium', 'low'].map(p => {
                  const pTotal = Object.values(priorityMap).reduce((a,b)=>a+b,0);
                  const pColors = { high: 'bg-danger', medium: 'bg-warning', low: 'bg-success' };
                  return (
                    <div key={p}>
                      <div className="d-flex justify-content-between mb-1 small fw-medium text-capitalize">
                        <span>{p}</span>
                        <span>{priorityMap[p]||0}</span>
                      </div>
                      <div className="progress" style={{height: 8}}>
                        <div className={`progress-bar ${pColors[p]}`} role="progressbar" style={{width: `${pTotal ? ((priorityMap[p]||0)/pTotal*100) : 0}%`}} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="row g-4 mb-4">
        {/* Overdue tasks list */}
        <div className="col-12 col-lg-6">
          <div className="card shadow-sm border-0 p-4" style={{borderRadius: 12}}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Overdue Tasks</h5>
              {data.overdueTasks.length > 0 && <span className="badge bg-danger">{data.overdueTasks.length} overdue</span>}
            </div>
            {data.overdueTasks.length === 0 ? (
              <p className="text-success small mb-0">✨ No overdue tasks</p>
            ) : (
              <div className="d-flex flex-column gap-2 overflow-auto" style={{maxHeight: '300px'}}>
                {data.overdueTasks.slice(0,5).map(t => (
                  <div key={t.id} className="p-3 border rounded border-danger border-opacity-20 bg-danger bg-opacity-10">
                    <div className="fw-bold small mb-1">{t.title}</div>
                    <div className="d-flex gap-3 text-secondary" style={{fontSize: '0.75rem'}}>
                      <span>📁 {t.project_name}</span>
                      <span className="text-danger fw-semibold">📅 {t.due_date}</span>
                      {t.assignee_name && <span>👤 {t.assignee_name}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Tasks per user */}
        <div className="col-12 col-lg-6">
          <div className="card shadow-sm border-0 p-4" style={{borderRadius: 12}}>
            <h5 className="fw-bold mb-3">Tasks per Team Member</h5>
            {data.tasksPerUser.length === 0 ? (
              <p className="text-secondary small mb-0">No assigned tasks</p>
            ) : (
              <div className="d-flex flex-column gap-3 overflow-auto" style={{maxHeight: '300px'}}>
                {data.tasksPerUser.slice(0,6).map(u => (
                  <div key={u.id} className="d-flex align-items-center">
                    <div className="avatar-circle-sm me-3">{initials(u.name)}</div>
                    <div className="flex-grow-1">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="fw-medium small text-truncate d-inline-block" style={{maxWidth: '180px'}}>{u.name}</span>
                        <span className="text-muted small">{u.task_count} tasks</span>
                      </div>
                      <div className="progress" style={{height: 6}}>
                        <div className="progress-bar bg-success" role="progressbar" style={{width: `${u.task_count ? ((u.done_count||0)/u.task_count*100) : 0}%`}} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Project summary table */}
      {data.projects.length > 0 && (
        <div className="table-card-custom mb-4 border-0">
          <div className="p-4 bg-white border-bottom">
            <h5 className="fw-bold mb-0">Projects Overview</h5>
          </div>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th className="px-4">Project</th>
                  <th>Total Tasks</th>
                  <th>Done</th>
                  <th>Members</th>
                  <th className="px-4" style={{width: '200px'}}>Progress</th>
                </tr>
              </thead>
              <tbody>
                {data.projects.map(p => {
                  const projectPct = p.total_tasks ? Math.round((p.done_tasks||0)/p.total_tasks*100) : 0;
                  return (
                    <tr key={p.id} style={{cursor: 'pointer'}} onClick={() => setView(`project-${p.id}`)}>
                      <td className="px-4 fw-bold text-dark">{p.name}</td>
                      <td>{p.total_tasks||0}</td>
                      <td className="text-success fw-semibold">{p.done_tasks||0}</td>
                      <td>{p.member_count||0}</td>
                      <td className="px-4">
                        <div className="d-flex align-items-center gap-2">
                          <div className="progress flex-grow-1" style={{height: 6}}>
                            <div className="progress-bar bg-primary" role="progressbar" style={{width: `${projectPct}%`}} />
                          </div>
                          <span className="small text-secondary fw-semibold" style={{minWidth: '35px'}}>{projectPct}%</span>
                        </div>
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

import { useState } from 'react';
import api from './api';

export default function ProjectsPage({ projects, onProjectCreated, setView, loading }) {
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const createProject = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setCreating(true);
    setError('');
    try {
      const r = await api.post('/projects', form);
      onProjectCreated(r.data.project);
      setShowModal(false);
      setForm({ name: '', description: '' });
      setView(`project-${r.data.project.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create project');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Projects</h2>
          <p className="text-secondary mb-0">{projects.length} project{projects.length !== 1 ? 's' : ''} in your workspace</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Project</button>
      </div>

      <div>
        {loading ? (
          <div className="d-flex justify-content-center align-items-center" style={{minHeight: '200px'}}>
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        ) : projects.length === 0 ? (
          <div className="text-center py-5 bg-white rounded shadow-sm">
            <div className="fs-1 mb-3">📁</div>
            <h4 className="fw-bold">No projects yet</h4>
            <p className="text-secondary small mb-4">Create your first project to start managing tasks</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>Create Project</button>
          </div>
        ) : (
          <div className="row g-3">
            {projects.map(p => (
              <div key={p.id} className="col-12 col-md-6 col-lg-4">
                <div 
                  className="card h-100 border-0 shadow-sm p-4 stat-card-custom" 
                  style={{cursor: 'pointer', borderRadius: 12}}
                  onClick={() => setView(`project-${p.id}`)}
                >
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <h5 className="fw-bold text-dark mb-0 text-truncate" style={{maxWidth: '80%'}}>{p.name}</h5>
                    <span className={`badge ${p.role === 'admin' ? 'bg-primary' : 'bg-secondary'}`}>
                      {p.role === 'admin' ? 'Admin' : 'Member'}
                    </span>
                  </div>
                  <p className="text-secondary small text-truncate-2 mb-4" style={{minHeight: '40px'}}>
                    {p.description || 'No description provided'}
                  </p>
                  <div className="d-flex justify-content-between align-items-center mt-auto border-top pt-3 text-secondary" style={{fontSize: '0.8rem'}}>
                    <div className="d-flex gap-3">
                      <span><strong>{p.task_count||0}</strong> tasks</span>
                      <span><strong>{p.member_count||0}</strong> members</span>
                    </div>
                    <span>{new Date(p.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal show d-block" tabIndex="-1" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0" style={{borderRadius: 12}}>
              <div className="modal-header bg-light border-0 py-3">
                <h5 className="modal-title fw-bold">New Project</h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)} aria-label="Close"></button>
              </div>
              <form onSubmit={createProject}>
                <div className="modal-body p-4">
                  {error && <div className="alert alert-danger py-2 small">{error}</div>}
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Project Name *</label>
                    <input 
                      className="form-control" 
                      placeholder="e.g. Platform Redesign" 
                      value={form.name}
                      onChange={e => setForm({...form, name: e.target.value})} 
                      required 
                      autoFocus 
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Description</label>
                    <textarea 
                      className="form-control" 
                      placeholder="Brief description of this project..." 
                      value={form.description}
                      onChange={e => setForm({...form, description: e.target.value})} 
                      rows={3}
                    />
                  </div>
                </div>
                <div className="modal-footer bg-light border-0 py-3">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={creating}>
                    {creating ? 'Creating...' : 'Create Project'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

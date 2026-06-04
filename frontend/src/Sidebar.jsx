import { useAuth } from './AuthContext';

const initials = (name) => name ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2) : '?';

export default function Sidebar({ view, setView, projects, onNewProject }) {
  const { user, logout } = useAuth();

  return (
    <div className="sidebar text-white vh-100 d-none d-md-flex">
      <div className="sidebar-logo d-flex align-items-center gap-2">
        <span className="d-flex align-items-center justify-content-center bg-primary text-white rounded-circle fs-5" style={{width: 32, height: 32}}>⚡</span>
        <h5 className="mb-0 fw-bold">Task<span className="text-primary">Flow</span></h5>
      </div>

      <div className="p-3 flex-grow-1 overflow-auto">
        <div className="text-secondary small fw-bold text-uppercase mb-2 px-2" style={{letterSpacing: '0.05em'}}>Main</div>
        <ul className="nav nav-pills flex-column mb-4">
          <li className="nav-item">
            <button className={`nav-link w-100 text-start border-0 bg-transparent text-light px-3 py-2 d-flex align-items-center gap-2 ${view === 'dashboard' ? 'active bg-primary' : ''}`} onClick={() => setView('dashboard')}>
              <span>📊</span> Dashboard
            </button>
          </li>
          <li className="nav-item">
            <button className={`nav-link w-100 text-start border-0 bg-transparent text-light px-3 py-2 d-flex align-items-center gap-2 ${view === 'projects' ? 'active bg-primary' : ''}`} onClick={() => setView('projects')}>
              <span>📁</span> Projects
            </button>
          </li>
          <li className="nav-item">
            <button className={`nav-link w-100 text-start border-0 bg-transparent text-light px-3 py-2 d-flex align-items-center gap-2 ${view === 'my-tasks' ? 'active bg-primary' : ''}`} onClick={() => setView('my-tasks')}>
              <span>✅</span> My Tasks
            </button>
          </li>
        </ul>

        {projects.length > 0 && (
          <div>
            <div className="text-secondary small fw-bold text-uppercase mb-2 px-2 d-flex justify-content-between align-items-center" style={{letterSpacing: '0.05em'}}>
              <span>Projects</span>
              <button onClick={onNewProject} className="btn btn-sm text-secondary p-0 border-0" style={{fontSize: '1.25rem', lineHeight: 1}}>+</button>
            </div>
            <ul className="nav nav-pills flex-column">
              {projects.slice(0, 8).map(p => (
                <li className="nav-item" key={p.id}>
                  <button 
                    className={`nav-link w-100 text-start border-0 bg-transparent text-light px-3 py-2 d-flex align-items-center gap-2 text-truncate ${view === `project-${p.id}` ? 'active bg-primary' : ''}`}
                    onClick={() => setView(`project-${p.id}`)}
                    style={{fontSize: '0.85rem'}}
                  >
                    <span className="rounded-circle bg-secondary d-inline-block" style={{width: 6, height: 6, flexShrink: 0}}></span>
                    <span className="text-truncate">{p.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="sidebar-footer">
        <div className="d-flex align-items-center gap-2 mb-3">
          <div className="avatar-circle">{initials(user?.name)}</div>
          <div className="text-truncate" style={{lineHeight: 1.2}}>
            <div className="fw-bold text-light text-truncate" style={{fontSize: '0.85rem'}}>{user?.name}</div>
            <div className="text-secondary text-truncate" style={{fontSize: '0.75rem'}}>{user?.email}</div>
          </div>
        </div>
        <button className="btn btn-outline-danger btn-sm w-100 fw-medium" onClick={logout}>Sign out</button>
      </div>
    </div>
  );
}

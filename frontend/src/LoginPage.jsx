import { useState } from 'react';
import { useAuth } from './AuthContext';
import { API_BASE } from './api';

export default function LoginPage({ onNavigate }) {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.email, form.password);
    } catch (err) {
      const status = err.response?.status;
      let msg = 'Login failed';
      if (!err.response) {
        msg = `Cannot reach server (${API_BASE}). Check backend/CORS and API URL.`;
      } else if (status === 401) {
        msg = err.response?.data?.error || 'Wrong email or password.';
      } else if (status >= 500) {
        msg = 'Server error. Please try again in a moment.';
      } else {
        msg = err.response?.data?.error || err.message || 'Login failed';
      }
      setError(msg);
      if (!err.response) {
        console.error('Login failed: no response (network or CORS)', err);
      } else if (status >= 500) {
        console.error('Login failed: server error', err);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper bg-light">
      <div className="auth-card-custom shadow-sm bg-white p-4 p-md-5">
        <div className="text-center mb-4">
          <div className="d-inline-flex align-items-center justify-content-center bg-primary text-white rounded-circle mb-3" style={{width: 54, height: 54, fontSize: '1.5rem'}}>
            ⚡
          </div>
          <h2 className="fw-bold mb-1">
            Task<span className="text-primary">Flow</span>
          </h2>
          <p className="text-muted small">Sign in to your workspace</p>
        </div>

        <form onSubmit={handle}>
          <div className="mb-3">
            <label className="form-label small fw-semibold text-secondary">Email Address</label>
            <input 
              className="form-control form-control-lg" 
              type="email" 
              placeholder="you@company.com"
              value={form.email} 
              onChange={e => setForm({...form, email: e.target.value})} 
              required 
            />
          </div>
          <div className="mb-4">
            <label className="form-label small fw-semibold text-secondary">Password</label>
            <input 
              className="form-control form-control-lg" 
              type="password" 
              placeholder="••••••••"
              value={form.password} 
              onChange={e => setForm({...form, password: e.target.value})} 
              required 
            />
          </div>

          {error && (
            <div className="alert alert-danger py-2 small mb-3" role="alert">
              {error}
            </div>
          )}

          <button className="btn btn-primary btn-lg w-100 fw-medium" type="submit" disabled={loading}>
            {loading ? (
              <span className="d-flex align-items-center justify-content-center gap-2">
                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                Signing in...
              </span>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div className="text-center mt-4 small">
          No account? <a href="#" className="text-decoration-none fw-semibold" onClick={e => { e.preventDefault(); onNavigate('signup'); }}>Create one</a>
        </div>
        <div className="text-center mt-3 text-secondary" style={{fontSize: 12}}>
          Demo Creds: <strong>demo@taskflow.app</strong> / <strong>demo123</strong>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useAuth } from './AuthContext';

export default function SignupPage({ onNavigate }) {
  const { signup } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) { 
      setError('Password must be at least 6 characters'); 
      return; 
    }
    setLoading(true);
    try {
      await signup(form.name, form.email, form.password);
    } catch (err) {
      setError(err.response?.data?.error || 'Signup failed');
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
          <p className="text-muted small">Start managing your team tasks</p>
        </div>

        <form onSubmit={handle}>
          <div className="mb-3">
            <label className="form-label small fw-semibold text-secondary">Full Name</label>
            <input 
              className="form-control form-control-lg" 
              type="text" 
              placeholder="Arjun Kumar"
              value={form.name} 
              onChange={e => setForm({...form, name: e.target.value})} 
              required 
            />
          </div>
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
              placeholder="Min. 6 characters"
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
                Creating account...
              </span>
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        <div className="text-center mt-4 small">
          Already have an account? <a href="#" className="text-decoration-none fw-semibold" onClick={e => { e.preventDefault(); onNavigate('login'); }}>Sign in</a>
        </div>
      </div>
    </div>
  );
}

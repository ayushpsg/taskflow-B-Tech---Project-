import axios from 'axios';

// Always use /api — Vite proxy forwards it to http://localhost:3001 in dev
const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({ baseURL: API_BASE });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    const isAuthEntry =
      url.includes('/auth/login') ||
      url.includes('/auth/signup');
    if (err.response?.status === 401 && !isAuthEntry) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.reload();
    }
    return Promise.reject(err);
  }
);

export default api;
export { API_BASE };

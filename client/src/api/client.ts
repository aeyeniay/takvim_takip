import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Her istekte token ekle
api.interceptors.request.use((config) => {
  const raw = localStorage.getItem('takvim-auth');
  if (raw) {
    try {
      const { state } = JSON.parse(raw);
      if (state?.token) {
        config.headers.Authorization = `Bearer ${state.token}`;
      }
    } catch {}
  }
  return config;
});

// 401 alınca logout (auth endpoint'leri hariç)
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    if (err.response?.status === 401 && !url.startsWith('/auth/')) {
      localStorage.removeItem('takvim-auth');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

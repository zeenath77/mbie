import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('mbie_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Global error handling
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('mbie_token');
      window.location.href = '/login';
    }
    return Promise.reject(err.response?.data || err);
  }
);

// ─── Auth ──────────────────────────────────────────────────────
export const authAPI = {
  login:    (email, password) => api.post('/auth/login', { email, password }),
  register: (data)            => api.post('/auth/register', data),
  me:       ()                => api.get('/auth/me'),
  logout:   ()                => api.post('/auth/logout'),
};

// ─── Candidates ───────────────────────────────────────────────
export const candidatesAPI = {
  list:   (params)    => api.get('/candidates', { params }),
  get:    (id)        => api.get(`/candidates/${id}`),
  create: (data)      => api.post('/candidates', data),
  update: (id, data)  => api.put(`/candidates/${id}`, data),
  delete: (id)        => api.delete(`/candidates/${id}`),
};

// ─── Sessions ─────────────────────────────────────────────────
export const sessionsAPI = {
  list:            (params)         => api.get('/sessions', { params }),
  get:             (id)             => api.get(`/sessions/${id}`),
  create:          (data)           => api.post('/sessions', data),
  update:          (id, data)       => api.put(`/sessions/${id}`, data),
  delete:          (id)             => api.delete(`/sessions/${id}`),
  start:           (id)             => api.post(`/sessions/${id}/start`),
  end:             (id)             => api.post(`/sessions/${id}/end`),
  getSignals:      (id)             => api.get(`/sessions/${id}/signals`),
  postSignal:      (id, data)       => api.post(`/sessions/${id}/signals`, data),
  addResponse:     (id, data)       => api.post(`/sessions/${id}/responses`, data),
};

// ─── Analysis ─────────────────────────────────────────────────
export const analysisAPI = {
  analyzeFrame:     (data)          => api.post('/analysis/frame', data),
  analyzeAudio:     (data)          => api.post('/analysis/audio-chunk', data),
  analyzeTranscript:(data)          => api.post('/analysis/transcript', data),
  computeScores:    (sessionId)     => api.post(`/analysis/session/${sessionId}/compute-scores`),
  uploadRecording:  (sessionId, formData) =>
    api.post(`/analysis/upload-recording/${sessionId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

// ─── Reports ──────────────────────────────────────────────────
export const reportsAPI = {
  session: (sessionId) => api.get(`/reports/session/${sessionId}`),
  cohort:  ()          => api.get('/reports/cohort'),
};

export default api;

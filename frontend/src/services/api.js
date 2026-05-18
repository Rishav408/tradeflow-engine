import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

export const ordersAPI = {
  getAll:    ()           => api.get('/orders'),
  create:    (data)       => api.post('/orders', data),
  update:    (id, data)   => api.put(`/orders/${id}`, data),
  delete:    (id)         => api.delete(`/orders/${id}`),
};

export const auditAPI = {
  getAll:        ()    => api.get('/audit-logs'),
  getByOrderId:  (id)  => api.get(`/audit-logs/${id}`),
};

export default api;

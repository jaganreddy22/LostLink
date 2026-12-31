import api from './api';

export const itemService = {
  getItems: async (params = {}) => {
    const { data } = await api.get('/items', { params });
    return data;
  },
  getStats: async () => {
    const { data } = await api.get('/items/stats');
    return data;
  },
  getItemById: async (id) => {
    const { data } = await api.get(`/items/${id}`);
    return data;
  },
  getMyItems: async (params = {}) => {
    const { data } = await api.get('/items/my', { params });
    return data;
  },
  getDashboardSummary: async () => {
    const { data } = await api.get('/items/dashboard-summary');
    return data;
  },
  createItem: async (formData) => {
    const { data } = await api.post('/items', formData);
    return data;
  },
  updateItem: async (id, formData) => {
    const { data } = await api.put(`/items/${id}`, formData);
    return data;
  },
  deleteItem: async (id) => {
    const { data } = await api.delete(`/items/${id}`);
    return data;
  },
  getMatches: async (itemId, params = {}) => {
    const { data } = await api.get(`/matches/${itemId}`, { params });
    return data;
  },
};

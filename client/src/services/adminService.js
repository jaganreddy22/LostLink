import api from './api';

export const adminService = {
  getDashboard: async () => {
    const { data } = await api.get('/admin/dashboard');
    return data;
  },
  getUsers: async () => {
    const { data } = await api.get('/admin/users');
    return data;
  },
  getReports: async (params = {}) => {
    const { data } = await api.get('/admin/reports', { params });
    return data;
  },
  getClaims: async (params = {}) => {
    const { data } = await api.get('/admin/claims', { params });
    return data;
  },
  updateReportStatus: async (id, payload) => {
    const { data } = await api.patch(`/admin/reports/${id}/status`, payload);
    return data;
  },
};

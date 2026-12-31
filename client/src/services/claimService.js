import api from './api';

export const claimService = {
  submitClaim: async (payload) => {
    const { data } = await api.post('/claims', payload);
    return data;
  },
  getMyClaims: async () => {
    const { data } = await api.get('/claims/my');
    return data;
  },
  updateClaimStatus: async (id, payload) => {
    const { data } = await api.patch(`/claims/${id}/status`, payload);
    return data;
  },
  sendMessage: async (claimId, text) => {
    const { data } = await api.post(`/claims/${claimId}/messages`, { text });
    return data;
  },
};

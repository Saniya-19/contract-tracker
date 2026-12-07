import api from './axios';

export const contractsApi = {
  create: async (payload) => {
    const { data } = await api.post('/contracts', payload);
    return data;
  },

  list: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null)
    );
    const { data } = await api.get('/contracts', { params: cleanParams });
    return data;
  },

  getById: async (id) => {
    const { data } = await api.get(`/contracts/${id}`);
    return data;
  },

  update: async (id, payload) => {
    const { data } = await api.patch(`/contracts/${id}`, payload);
    return data;
  },

  remove: async (id) => {
    const { data } = await api.delete(`/contracts/${id}`);
    return data;
  },

  send: async (id) => {
    const { data } = await api.post(`/contracts/${id}/send`);
    return data;
  },

  accept: async (id) => {
    const { data } = await api.post(`/contracts/${id}/accept`);
    return data;
  },

  reject: async (id, payload = {}) => {
    const { data } = await api.post(`/contracts/${id}/reject`, payload);
    return data;
  },

  cancel: async (id) => {
    const { data } = await api.post(`/contracts/${id}/cancel`);
    return data;
  },
};

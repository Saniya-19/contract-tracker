import api from './axios';

export const milestonesApi = {
  list: async (contractId) => {
    const { data } = await api.get(`/contracts/${contractId}/milestones`);
    return data;
  },

  create: async (contractId, payload) => {
    const { data } = await api.post(`/contracts/${contractId}/milestones`, payload);
    return data;
  },

  update: async (contractId, milestoneId, payload) => {
    const { data } = await api.patch(
      `/contracts/${contractId}/milestones/${milestoneId}`,
      payload
    );
    return data;
  },

  remove: async (contractId, milestoneId) => {
    const { data } = await api.delete(
      `/contracts/${contractId}/milestones/${milestoneId}`
    );
    return data;
  },

  reorder: async (contractId, order) => {
    const { data } = await api.put(`/contracts/${contractId}/milestones/reorder`, {
      order,
    });
    return data;
  },

  start: async (contractId, milestoneId) => {
    const { data } = await api.post(
      `/contracts/${contractId}/milestones/${milestoneId}/start`
    );
    return data;
  },

  submit: async (contractId, milestoneId, payload = {}) => {
    const { data } = await api.post(
      `/contracts/${contractId}/milestones/${milestoneId}/submit`,
      payload
    );
    return data;
  },

  approve: async (contractId, milestoneId) => {
    const { data } = await api.post(
      `/contracts/${contractId}/milestones/${milestoneId}/approve`
    );
    return data;
  },

  requestRevision: async (contractId, milestoneId, payload) => {
    const { data } = await api.post(
      `/contracts/${contractId}/milestones/${milestoneId}/request-revision`,
      payload
    );
    return data;
  },

  markPaid: async (contractId, milestoneId, payload = {}) => {
    const { data } = await api.post(
      `/contracts/${contractId}/milestones/${milestoneId}/mark-paid`,
      payload
    );
    return data;
  },
};

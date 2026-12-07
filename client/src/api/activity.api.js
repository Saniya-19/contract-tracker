import api from './axios';

export const activityApi = {
  list: async (contractId, params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null)
    );
    const { data } = await api.get(`/contracts/${contractId}/activity`, {
      params: cleanParams,
    });
    return data;
  },
};

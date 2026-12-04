import api, { refreshAccessToken } from './axios';

export const authApi = {
  register: async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },

  login: async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    return data;
  },

  refresh: async () => {
    const accessToken = await refreshAccessToken();
    return { accessToken };
  },

  logout: async () => {
    const { data } = await api.post('/auth/logout');
    return data;
  },

  getMe: async () => {
    const { data } = await api.get('/auth/me');
    return data;
  },
};

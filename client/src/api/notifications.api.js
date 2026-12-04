import api from './axios';

export const notificationsApi = {
  list: async (params = {}) => {
    const { data } = await api.get('/notifications', { params });
    return data;
  },

  getUnreadCount: async () => {
    const { data } = await api.get('/notifications/unread-count');
    return data?.data?.unreadCount ?? 0;
  },

  markAsRead: async (id) => {
    const { data } = await api.patch(`/notifications/${id}/read`);
    return data;
  },

  markAllAsRead: async () => {
    const { data } = await api.post('/notifications/read-all');
    return data;
  },
};

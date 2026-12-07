import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { notificationsApi } from '../api/notifications.api';
import { getErrorMessage } from '../api/axios';
import { useAuth } from './useAuth';

export const NOTIFICATION_KEYS = {
  all: ['notifications'],
  unreadCount: ['notifications', 'unread-count'],
  recent: ['notifications', 'recent'],
  list: (params) => ['notifications', 'list', params],
};

export function useUnreadNotificationCount() {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: NOTIFICATION_KEYS.unreadCount,
    queryFn: notificationsApi.getUnreadCount,
    enabled: isAuthenticated,
    refetchInterval: 30000,
    staleTime: 10000,
  });
}

export function useRecentNotifications(enabled = true) {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: NOTIFICATION_KEYS.recent,
    queryFn: () => notificationsApi.list({ limit: 5 }),
    enabled: isAuthenticated && enabled,
  });
}

export function useNotificationsList(params = {}) {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: NOTIFICATION_KEYS.list(params),
    queryFn: () => notificationsApi.list(params),
    enabled: isAuthenticated,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => notificationsApi.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NOTIFICATION_KEYS.all });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Could not mark notification as read'));
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => notificationsApi.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NOTIFICATION_KEYS.all });
      toast.success('All notifications marked as read');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Could not mark all notifications as read'));
    },
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => notificationsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NOTIFICATION_KEYS.all });
      toast.success('Notification deleted');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Could not delete notification'));
    },
  });
}

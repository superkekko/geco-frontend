import { http } from './http.js';

export const notificationsApi = {
  list(limit = 100) {
    return http.get('/notifications', { limit });
  },
  unreadCount() {
    return http.get('/notifications/unread-count'); // { unread: number }
  },
  markRead(id) {
    return http.post(`/notifications/${id}/read`);
  },
  markAllRead() {
    return http.post('/notifications/read-all'); // { marked: number }
  },
};

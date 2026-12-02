import { http } from './http.js';

// Pannello Cron (solo SuperAdmin) — vedi CronController nel BE.
export const cronApi = {
  list() {
    return http.get('/cron');
  },
  setEnabled(key, enabled) {
    return http.put(`/cron/${key}`, { enabled });
  },
  run(key) {
    return http.post(`/cron/${key}/run`);
  },
};

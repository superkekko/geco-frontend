import { http } from './http.js';

export const dashboardApi = {
  // { available: string[], default: string|null }
  available() {
    return http.get('/dashboard');
  },
  // type: operation | project | prjSummary | sell | sellSummary | hr | accounting | admin | superadmin
  byType(type) {
    return http.get(`/dashboard/${type}`);
  },
};

import { http } from './http.js';

// Sedi della company con festività dedicate (patrono, chiusure aziendali, regionali).
export const sitesApi = {
  list() {
    return http.get('/sites');
  },
  create(data) {
    return http.post('/sites', data);
  },
  update(id, data) {
    return http.put(`/sites/${id}`, data);
  },
  remove(id) {
    return http.delete(`/sites/${id}`);
  },
};

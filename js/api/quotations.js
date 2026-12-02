import { http } from './http.js';

// Client API — preventivi. Le rotte corrispondono a config/routes.php del backend.
export const quotationsApi = {
  list(filters = {}) {
    return http.get('/quotations', filters); // filtri: stato, client_id
  },

  get(id) {
    return http.get(`/quotations/${id}`);
  },

  create(data) {
    return http.post('/quotations', data);
  },

  update(id, data) {
    return http.put(`/quotations/${id}`, { action: 'quotation', ...data });
  },

  changeStatus(id, stato) {
    return http.put(`/quotations/${id}`, { action: 'stato', stato });
  },

  addActivity(id, activity) {
    return http.put(`/quotations/${id}`, { action: 'add-activity', ...activity });
  },

  editActivity(id, activityId, activity) {
    return http.put(`/quotations/${id}`, { action: 'edit-activity', activity_id: activityId, ...activity });
  },

  deleteActivity(id, activityId) {
    return http.put(`/quotations/${id}`, { action: 'delete-activity', activity_id: activityId });
  },

  addNote(id, nota) {
    return http.put(`/quotations/${id}`, { action: 'add-note', nota });
  },

  editNote(id, noteId, nota) {
    return http.put(`/quotations/${id}`, { action: 'edit-note', note_id: noteId, nota });
  },

  deleteNote(id, noteId) {
    return http.put(`/quotations/${id}`, { action: 'delete-note', note_id: noteId });
  },

  remove(id) {
    return http.delete(`/quotations/${id}`);
  },
};

// Stati di default (allineati a QuotationService::STATUS_LIST lato BE)
export const QUOTATION_STATUSES = ['Aperta', 'In negoziazione', 'Vinta', 'Persa'];

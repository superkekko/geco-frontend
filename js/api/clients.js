import { http } from './http.js';

// Client API — clienti. Le rotte corrispondono a config/routes.php del backend.
export const clientsApi = {
  list(filters = {}) {
    return http.get('/clients', filters); // filtri: status, q, page, per_page
  },

  // Elenco completo (non paginato), usato per popolare le select nei form/filtri.
  async listAll(filters = {}) {
    const res = await this.list({ ...filters, per_page: 'all' });
    return res?.data || [];
  },

  get(id) {
    return http.get(`/clients/${id}`);
  },

  create(data) {
    return http.post('/clients', data);
  },

  update(id, data) {
    return http.put(`/clients/${id}`, { action: 'client', ...data });
  },

  changeStatus(id, status) {
    return http.put(`/clients/${id}`, { action: 'stato', status });
  },

  addPerson(id, person) {
    return http.put(`/clients/${id}`, { action: 'add-person', ...person });
  },

  editPerson(id, personId, person) {
    return http.put(`/clients/${id}`, { action: 'edit-person', person_id: personId, ...person });
  },

  deletePerson(id, personId) {
    return http.put(`/clients/${id}`, { action: 'delete-person', person_id: personId });
  },

  addNote(id, nota) {
    return http.put(`/clients/${id}`, { action: 'add-note', nota });
  },

  editNote(id, noteId, nota) {
    return http.put(`/clients/${id}`, { action: 'edit-note', note_id: noteId, nota });
  },

  deleteNote(id, noteId) {
    return http.put(`/clients/${id}`, { action: 'delete-note', note_id: noteId });
  },

  remove(id) {
    return http.delete(`/clients/${id}`);
  },
};

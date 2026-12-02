import { http } from './http.js';

// Client API — segnalazioni (issue). Le rotte corrispondono a config/routes.php del backend.
export const issuesApi = {
  list(filters = {}) {
    return http.get('/issues', filters); // filtri: stato, assegnatario, id_progetto, id_task, page, per_page, q
  },

  // Elenco completo (non paginato), usato per popolare le select nei form/filtri.
  async listAll(filters = {}) {
    const res = await this.list({ ...filters, per_page: 'all' });
    return res?.data || [];
  },

  get(id) {
    return http.get(`/issues/${id}`);
  },

  create(data) {
    return http.post('/issues', data);
  },

  update(id, data) {
    return http.put(`/issues/${id}`, { action: 'issue', ...data });
  },

  changeStatus(id, stato) {
    return http.put(`/issues/${id}`, { action: 'stato', stato });
  },

  addNote(id, nota) {
    return http.put(`/issues/${id}`, { action: 'add-note', nota });
  },

  editNote(id, noteId, nota) {
    return http.put(`/issues/${id}`, { action: 'edit-note', note_id: noteId, nota });
  },

  deleteNote(id, noteId) {
    return http.put(`/issues/${id}`, { action: 'delete-note', note_id: noteId });
  },

  addWatcher(id, username) {
    return http.put(`/issues/${id}`, { action: 'add-watcher', username });
  },

  removeWatcher(id, username) {
    return http.put(`/issues/${id}`, { action: 'remove-watcher', username });
  },

  remove(id) {
    return http.delete(`/issues/${id}`);
  },
};

// Stati di default usati nell'app (coerenti con IssueService: default 'Aperta')
export const ISSUE_STATUSES = ['Aperta', 'In corso', 'Chiusa'];

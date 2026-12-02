import { http } from './http.js';

// Client API — task. Le rotte corrispondono a config/routes.php del backend.
export const tasksApi = {
  list(filters = {}) {
    return http.get('/tasks', filters); // filtri: stato, assegnatario, id_progetto
  },

  get(id) {
    return http.get(`/tasks/${id}`);
  },

  create(data) {
    return http.post('/tasks', data);
  },

  update(id, data) {
    return http.put(`/tasks/${id}`, { action: 'task', ...data });
  },

  changeStatus(id, stato) {
    return http.put(`/tasks/${id}`, { action: 'stato', stato });
  },

  addNote(id, nota) {
    return http.put(`/tasks/${id}`, { action: 'add-note', nota });
  },

  editNote(id, noteId, nota) {
    return http.put(`/tasks/${id}`, { action: 'edit-note', note_id: noteId, nota });
  },

  deleteNote(id, noteId) {
    return http.put(`/tasks/${id}`, { action: 'delete-note', note_id: noteId });
  },

  addWatcher(id, username) {
    return http.put(`/tasks/${id}`, { action: 'add-watcher', username });
  },

  removeWatcher(id, username) {
    return http.put(`/tasks/${id}`, { action: 'remove-watcher', username });
  },

  remove(id) {
    return http.delete(`/tasks/${id}`);
  },
};

// Stati di default usati nell'app (coerenti con TaskService: default 'Da fare')
export const TASK_STATUSES = ['Da fare', 'In corso', 'Completato'];

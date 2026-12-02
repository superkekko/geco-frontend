import { http } from './http.js';

// Client API — dipendenti. Le rotte corrispondono a config/routes.php del backend.
export const employeesApi = {
  list(filters = {}) {
    return http.get('/employees', filters); // filtri: page, per_page, q
  },

  get(id) {
    return http.get(`/employees/${id}`);
  },

  create(data) {
    return http.post('/employees', data);
  },

  update(id, data) {
    return http.put(`/employees/${id}`, { action: 'employee', ...data });
  },

  // Aggiorna i dati dell'account utente collegato (sede, scheduler, costo, ore_lav, gruppo)
  updateLinkedUser(employeeId, userId, data) {
    return http.put(`/employees/${employeeId}`, { action: 'user', user_id: userId, ...data });
  },

  changeStatus(id, status) {
    return http.put(`/employees/${id}`, { action: 'stato', status });
  },

  addNote(id, nota) {
    return http.put(`/employees/${id}`, { action: 'add-note', nota });
  },

  editNote(id, noteId, nota) {
    return http.put(`/employees/${id}`, { action: 'edit-note', note_id: noteId, nota });
  },

  deleteNote(id, noteId) {
    return http.put(`/employees/${id}`, { action: 'delete-note', note_id: noteId });
  },

  remove(id) {
    return http.delete(`/employees/${id}`);
  },
};

// Stati di default (coerenti con EmployeeService::STATUS_LIST lato BE)
export const EMPLOYEE_STATUSES = ['In prova', 'Attivo', 'Cessato'];

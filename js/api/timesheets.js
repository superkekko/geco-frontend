import { http, triggerBlobDownload } from './http.js';

// Client API — timesheet. Le rotte corrispondono a config/routes.php del backend.
export const timesheetsApi = {
  list(filters = {}) {
    return http.get('/timesheets', filters); // filtri: page, per_page, q
  },

  get(id) {
    return http.get(`/timesheets/${id}`);
  },

  generate(period, userId) {
    const body = { period };
    if (userId) body.user_id = userId;
    return http.post('/timesheets', body);
  },

  addEntry(id, entry) {
    return http.put(`/timesheets/${id}`, { action: 'add-entry', ...entry });
  },

  editEntry(id, entryId, entry) {
    return http.put(`/timesheets/${id}`, { action: 'edit-entry', entry_id: entryId, ...entry });
  },

  deleteEntry(id, entryId) {
    return http.put(`/timesheets/${id}`, { action: 'delete-entry', entry_id: entryId });
  },

  changeStatus(id, status) {
    return http.put(`/timesheets/${id}`, { action: 'change-status', status });
  },

  // Contatori ferie/permessi: { own, all } — 'all' presente solo per chi ha
  // visibilità piena sulle persone (Admin/HR/Accounting)
  getCounters() {
    return http.get('/timesheets/counters');
  },

  addExpense(id, detailId, expense) {
    return http.put(`/timesheets/${id}`, { action: 'add-expense', detail_id: detailId, ...expense });
  },

  editExpense(id, expenseId, expense) {
    return http.put(`/timesheets/${id}`, { action: 'edit-expense', expense_id: expenseId, ...expense });
  },

  // Export Excel: dettaglio di un singolo timesheet e riepilogo (stessi filtri dell'elenco)
  async downloadXlsx(id) {
    const { blob, filename } = await http.download(`/timesheets/${id}/xlsx`);
    triggerBlobDownload(blob, filename);
  },

  async downloadSummaryXlsx(filters = {}) {
    const qs = new URLSearchParams(
      Object.entries(filters).filter(([, v]) => v !== undefined && v !== null && v !== '')
    ).toString();
    const { blob, filename } = await http.download('/timesheets/export' + (qs ? `?${qs}` : ''));
    triggerBlobDownload(blob, filename);
  },

  deleteExpense(id, expenseId) {
    return http.put(`/timesheets/${id}`, { action: 'delete-expense', expense_id: expenseId });
  },
};

// Stati previsti dal BE (TimesheetService::submitTimesheet/approveTimesheet/reopenTimesheet)
export const TIMESHEET_STATUSES = ['aperto', 'inviato', 'approvato'];

// Tipologie di spesa più comuni — il BE accetta qualunque stringa in expense_type
export const EXPENSE_TYPES = ['Vitto', 'Alloggio', 'Trasporto', 'Carburante', 'Altro'];

// Voci "attività" comuni non legate a un progetto (ferie, permessi, attività
// interne...). Non sono progetti: sono solo un default rapido per il campo
// libero 'attivita' quando la voce di timesheet non è relativa a un
// progetto (id_project resta vuoto in questi casi).
export const NON_PROJECT_ACTIVITIES = ['Ferie', 'Permesso', 'Malattia', 'Overhead', 'Formazione', 'Trasferta'];
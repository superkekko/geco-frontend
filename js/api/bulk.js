import { http } from './http.js';

// Client API — operazioni massive (export/import). Le rotte corrispondono a config/routes.php del backend.
export const bulkApi = {
  export(type) {
    return http.get(`/export/${type}`);
  },

  import(type, rows) {
    return http.post(`/import/${type}`, { rows });
  },
};

// Tipi di export disponibili (coerenti con ExportService::TYPES lato BE)
export const EXPORT_TYPES = [
  { value: 'utenti', label: 'Utenti' },
  { value: 'persone', label: 'Dipendenti' },
  { value: 'clienti', label: 'Clienti' },
  { value: 'offerte', label: 'Preventivi' },
  { value: 'fatture', label: 'Fatture' },
  { value: 'timesheet', label: 'Timesheet' },
  { value: 'schedule', label: 'Pianificazione' },
  { value: 'progetti', label: 'Progetti' },
  { value: 'attivita', label: 'Task' },
  { value: 'segnalazioni', label: 'Issue' },
];

// Unico tipo di import realmente supportato lato BE (vedi ImportService)
export const IMPORT_TYPES = [
  { value: 'utenti', label: 'Utenti' },
];

import { http } from './http.js';

// Client API — company (tenant). Le rotte corrispondono a config/routes.php del backend.
export const companyApi = {
  list(filters = {}) {
    return http.get('/companies', filters); // filtri: page, per_page, q
  },

  // Elenco completo (non paginato), usato per popolare le select nei form/filtri.
  async listAll(filters = {}) {
    const res = await this.list({ ...filters, per_page: 'all' });
    return res?.data || [];
  },

  get(id) {
    return http.get(`/companies/${id}`);
  },

  create(data) {
    return http.post('/companies', data);
  },

  update(id, data) {
    return http.put(`/companies/${id}`, data);
  },

  // Storico fatture di abbonamento SaaS (sola lettura) — Admin vede solo la
  // propria company, SuperAdmin qualunque.
  invoices(id) {
    return http.get(`/companies/${id}/invoices`);
  },
};

// Stati di default (coerenti con CompanyService::STATUS_LIST lato BE)
export const COMPANY_STATUSES = ['In prova', 'Attiva', 'Sospesa', 'Cessata'];

// Regimi fiscali più comuni (codici SDI) — il BE accetta qualunque stringa
export const REGIMI_FISCALI = [
  { value: 'RF01', label: 'RF01 — Ordinario' },
  { value: 'RF19', label: 'RF19 — Forfettario' },
];

// Modalità di pagamento più comuni (codici SDI) — il BE accetta qualunque stringa
export const TIPI_PAGAMENTO = [
  { value: 'MP05', label: 'MP05 — Bonifico' },
  { value: 'MP08', label: 'MP08 — Carta di pagamento' },
  { value: 'MP12', label: 'MP12 — RIBA' },
];

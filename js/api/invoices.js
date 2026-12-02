import { http, triggerBlobDownload } from './http.js';

// Client API — fatture. Le rotte corrispondono a config/routes.php del backend.
export const invoicesApi = {
  list(filters = {}) {
    return http.get('/invoices', filters); // filtri: status, tipo_doc, client_id, year, project_id
  },

  async listAll(filters = {}) {
    const res = await this.list({ ...filters, per_page: 'all' });
    return res?.data || [];
  },

  get(id) {
    return http.get(`/invoices/${id}`);
  },

  create(data) {
    return http.post('/invoices', data);
  },

  update(id, data) {
    return http.put(`/invoices/${id}`, { action: 'invoice', ...data });
  },

  changeStatus(id, status) {
    return http.put(`/invoices/${id}`, { action: 'stato', status });
  },

  addRow(id, row) {
    return http.put(`/invoices/${id}`, { action: 'add-row', ...row });
  },

  editRow(id, rowId, row) {
    return http.put(`/invoices/${id}`, { action: 'edit-row', row_id: rowId, ...row });
  },

  deleteRow(id, rowId) {
    return http.put(`/invoices/${id}`, { action: 'delete-row', row_id: rowId });
  },

  remove(id) {
    return http.delete(`/invoices/${id}`);
  },

  // Scaricano il documento e avviano il download nel browser (fetch+blob,
  // come per gli allegati: serve per allegare l'header Authorization,
  // impossibile da fare con un semplice <a href>).
  async downloadPdf(id) {
    const { blob, filename } = await http.download(`/invoices/${id}/pdf`);
    triggerBlobDownload(blob, filename);
  },

  async downloadXml(id) {
    const { blob, filename } = await http.download(`/invoices/${id}/xml`);
    triggerBlobDownload(blob, filename);
  },
};

// Il documento determina se la riga è ricavo positivo o negativo per il progetto
// (vedi InvoiceService::bookRevenueOnProjects lato BE — le stringhe devono combaciare esattamente).
export const INVOICE_TIPO_DOC = {'TD01':'Fattura', 'TD05':'Nota debito', 'TD04':'Nota di credito'};

// NB: le condizioni di pagamento (invoice.cond_pagamento) usano i codici
// modalità di pagamento SDI (MP05/MP08/...), gli stessi definiti in
// company.js/TIPI_PAGAMENTO — non un elenco separato.

// Stati previsti dal BE (InvoiceService::changeStatus)
export const INVOICE_STATUSES = ['bozza', 'confermata', 'inviata', 'pagata', 'annullata'];

// Transizioni di stato consentite (mirror di InvoiceService::STATUS_TRANSITIONS):
// sequenza lineare bozza -> confermata -> inviata -> pagata, annullamento
// possibile fino a prima del pagamento, nessun salto né ritorno indietro.
export const INVOICE_STATUS_TRANSITIONS = {
  bozza: ['confermata', 'annullata'],
  confermata: ['inviata', 'annullata'],
  inviata: ['pagata', 'annullata'],
  pagata: [],
  annullata: [],
};

// Aliquote IVA italiane più comuni — il BE accetta qualunque numero in aliquota_iva
export const IVA_RATES = [22, 10, 5, 4, 0];
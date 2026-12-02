import { http } from './http.js';

// Client API — utenti. Le rotte corrispondono a config/routes.php del backend.
export const usersApi = {
  // Pagina di risultati grezza, così com'è dal BE: { data, meta, available_seat }
  list(filters = {}) {
    return http.get('/users', filters); // filtri: page, per_page, q
  },

  // Elenco completo (non paginato), usato per popolare le select nei form/filtri.
  async listAll(filters = {}) {
    const res = await this.list({ ...filters, per_page: 'all' });
    return res?.data || [];
  },

  // Stessa chiamata di list(), usata dalla vista amministrativa Utenti.
  listFull(filters = {}) {
    return http.get('/users', filters); // { data, meta, available_seat }
  },

  me() {
    return http.get('/users/me');
  },

  create(data) {
    return http.post('/users', data);
  },

  // Aggiornamento amministrativo (richiede permesso user-edit)
  update(id, data) {
    return http.put(`/users/${id}`, { action: 'user', ...data });
  },

  // Aggiornamento del proprio profilo (qualunque utente autenticato, solo su se stesso)
  updateMe(id, data) {
    return http.put(`/users/${id}`, { action: 'me', ...data });
  },

  remove(id) {
    return http.delete(`/users/${id}`);
  },

  // --- "Il mio profilo": Studi/Certificazioni/Competenze e avatar ---
  mySkills() {
    return http.get('/users/me/skills');
  },
  // tipologia: 'studi' | 'cert' | 'skill'
  createSkill(tipologia, data) {
    return http.post('/users/me/skills', { tipologia, ...data });
  },
  updateSkill(id, tipologia, data) {
    return http.put(`/users/me/skills/${id}`, { tipologia, ...data });
  },
  removeSkill(id) {
    return http.delete(`/users/me/skills/${id}`);
  },
  uploadAvatar(file) {
    const formData = new FormData();
    formData.append('avatar', file);
    return http.upload('/users/me/avatar', formData);
  },
};

// Ruoli assegnabili (coerenti con AccessService::$rolePermissions lato BE).
// SuperAdmin non è incluso: è assegnabile solo da un altro SuperAdmin e non è
// un ruolo gestito dall'anagrafica utenti di company.
export const USER_ROLES = [
  'Admin', 'Project Manager', 'Tech Leader', 'Project Supervisor',
  'Seller', 'Seller Supervisor', 'Accounting', 'Human Resource', 'User',
];

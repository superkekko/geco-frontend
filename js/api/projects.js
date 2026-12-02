import { http } from './http.js';

// Client API — progetti. Le rotte corrispondono a config/routes.php del backend.
export const projectsApi = {
  list(filters = {}) {
    return http.get('/projects', filters);
  },

  // Elenco completo (non paginato), usato per popolare le select nei form/filtri.
  // Di default nasconde i progetti chiusi: sono liste di selezione, non serve
  // proporre progetti chiusi tra le opzioni. Passare { exclude_closed: 0 }
  // per includerli comunque quando serve davvero l'elenco completo.
  async listAll(filters = {}) {
    const res = await this.list({ exclude_closed: 1, ...filters, per_page: 'all' });
    return res?.data || [];
  },

  get(id) {
    return http.get(`/projects/${id}`);
  },

  create(data) {
    return http.post('/projects', data);
  },

  update(id, data) {
    return http.put(`/projects/${id}`, data);
  },

  remove(id) {
    return http.delete(`/projects/${id}`);
  },

  economics(id) {
    return http.get(`/projects/${id}/economics`);
  },

  // Voci previsionali (costi/ricavi futuri, SOLO data futura) — vivono
  // dentro project_avanzamento (non una tabella a parte), vedi
  // ProjectForecastService nel BE. Vengono ripulite automaticamente quando
  // il mese a cui si riferiscono è passato, il giorno del mese impostato
  // dalla company in Impostazioni > Fatturazione (forecast_purge_day).
  forecastList(id) {
    return http.get(`/projects/${id}/forecast`);
  },
  forecastCreate(id, data) {
    return http.post(`/projects/${id}/forecast`, data);
  },
  forecastDelete(id, forecastId) {
    return http.delete(`/projects/${id}/forecast/${forecastId}`);
  },

  tasks(id) {
    return http.get(`/projects/${id}/tasks`);
  },
};

// Elenco suggerito per la UI (select filtro/stato) — il BE non impone un enum fisso
// per 'stato' (ProjectService::validate() non lo controlla), usa solo 'Aperto' come default.
export const PROJECT_STATUSES = ['Aperto', 'In corso', 'Sospeso', 'Chiuso'];
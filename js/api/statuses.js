import { reactive } from 'vue';
import { http } from './http.js';

// Stati personalizzabili di task e issue (per company).
// TASK_STATUSES / ISSUE_STATUSES sono array reattivi aggiornati sul posto da loadStatuses():
// le viste li usano come prima (v-for, map...) e si aggiornano da sole.
// I valori iniziali sono i default; quelli reali arrivano dal backend dopo il login.
export const TASK_STATUSES = reactive(['Da fare', 'In corso', 'Completato']);
export const ISSUE_STATUSES = reactive(['Aperta', 'In corso', 'Chiusa']);

const TARGET = { task: TASK_STATUSES, issue: ISSUE_STATUSES };

function apply(entity, items) {
  TARGET[entity].splice(0, TARGET[entity].length, ...items.map((s) => s.nome));
}

export const statusesApi = {
  list(entity) {
    return http.get(`/statuses/${entity}`);
  },

  // items: [{ id?, nome, finale }] nell'ordine voluto
  async update(entity, items) {
    const res = await http.put(`/statuses/${entity}`, { items });
    apply(entity, res);
    return res;
  },
};

export async function loadStatuses() {
  try {
    for (const entity of Object.keys(TARGET)) {
      const items = await statusesApi.list(entity);
      if (Array.isArray(items) && items.length) apply(entity, items);
    }
  } catch {
    /* si restano i default: l'app funziona comunque */
  }
}

import { ref, onMounted, watch, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { projectsApi } from '../../api/projects.js';
import { issuesApi } from '../../api/issues.js';
import { invoicesApi } from '../../api/invoices.js';
import { TASK_STATUSES } from '../../api/tasks.js';
import { ISSUE_STATUSES } from '../../api/issues.js';
import { authStore } from '../../auth/authStore.js';
import { PROJECT_FORECAST_EDIT } from '../../utils/roles.js';
import StatusBadge from '../../components/StatusBadge.js';
import ConfirmDialog from '../../components/ConfirmDialog.js';
import FileList from '../../components/FileList.js';
import DataTable from '../../components/DataTable.js';
import SearchInput from '../../components/SearchInput.js';
import BarChart from '../../components/dashboard/BarChart.js';
import LineChart from '../../components/dashboard/LineChart.js';
import KpiCard from '../../components/dashboard/KpiCard.js';
import ProjectFormModal from './ProjectFormModal.js';
import ForecastEntryModal from './ForecastEntryModal.js';
import { ApiError } from '../../api/http.js';
import { localeTag } from '../../i18n/index.js';

const TABS = [
  { key: 'info', label: 'Informazioni' },
  { key: 'economics', label: 'Economics' },
  { key: 'tasks', label: 'Task' },
  { key: 'issues', label: 'Issue' },
  { key: 'invoices', label: 'Fatture' },
  { key: 'files', label: 'Allegati' },
];

const FORECAST_COLUMNS = [
  { key: 'tipologia', label: 'Tipo' },
  { key: 'importo', label: 'Importo', class: 'text-right tabular-nums' },
  { key: 'voce', label: 'Descrizione' },
  { key: 'data', label: 'Data', mono: true },
  { key: 'azioni', label: '', class: 'text-right' },
];

export default {
  name: 'ProjectDetailView',
  components: { StatusBadge, ConfirmDialog, ProjectFormModal, ForecastEntryModal, FileList, DataTable, SearchInput, BarChart, LineChart, KpiCard },
  props: {
    id: { type: Number, required: true },
  },
  setup(props) {
    const router = useRouter();
    const route = useRoute();

    const project = ref(null);
    const economics = ref(null);
    const projectTasks = ref(null);
    const projectIssues = ref(null);
    const projectInvoices = ref(null);
    const loading = ref(true);
    const loadingEconomics = ref(false);
    const loadingTasksIssues = ref(false);
    const loadingInvoices = ref(false);
    const validTabs = TABS.map((t) => t.key);
    const activeTab = ref(validTabs.includes(route.query.tab) ? route.query.tab : 'info');

    const showEdit = ref(false);
    const showDelete = ref(false);
    const deleting = ref(false);
    const deleteError = ref('');

    async function load() {
      loading.value = true;
      try {
        project.value = await projectsApi.get(props.id);
      } finally {
        loading.value = false;
      }
    }

    async function loadEconomics() {
      if (economics.value) return;
      loadingEconomics.value = true;
      try {
        economics.value = await projectsApi.economics(props.id);
      } finally {
        loadingEconomics.value = false;
      }
    }

    // Previsionale: costi/ricavi futuri inseriti a mano, SOLO data futura
    // (vive dentro project_avanzamento, non una tabella a parte — vedi
    // ProjectForecastService nel BE). Non è uno storico stabile: il mese in
    // cui una voce ricade viene ripulito in automatico una volta passato
    // (giorno del mese configurabile per company), quindi ricaricato ad ogni
    // ingresso in tab, niente cache "if già presente" come per
    // loadEconomics/loadTasksAndIssues.
    const forecastEntries = ref([]);
    const loadingForecast = ref(false);
    const showForecastModal = ref(false);
    const canEditForecast = computed(() => authStore.hasRole(...PROJECT_FORECAST_EDIT));

    async function loadForecast() {
      loadingForecast.value = true;
      try {
        forecastEntries.value = await projectsApi.forecastList(props.id);
      } finally {
        loadingForecast.value = false;
      }
    }

    // Chiamato da ForecastEntryModal dopo il salvataggio: la modale ritorna
    // già l'elenco aggiornato (stessa risposta di forecastCreate/forecastDelete).
    async function onForecastSaved(entries) {
      forecastEntries.value = entries;
      showForecastModal.value = false;
      economics.value = null; // i totali (forecast_ricavo/costo, margine_previsionale) vanno ricalcolati
      await loadEconomics();
    }

    async function deleteForecast(id) {
      forecastEntries.value = await projectsApi.forecastDelete(props.id, id);
      economics.value = null;
      await loadEconomics();
    }

    // Ricerca/ordinamento sono locali (tutte le voci del progetto sono già
    // caricate in forecastEntries, niente da chiedere al BE) — servono a
    // tenere leggibile la tabella quando le voci sono tante (20-30+).
    const forecastSearch = ref('');
    const forecastSort = ref('data_asc');
    const SORTERS = {
      data_asc: (a, b) => a.data.localeCompare(b.data),
      data_desc: (a, b) => b.data.localeCompare(a.data),
      importo_desc: (a, b) => Math.abs(b.importo) - Math.abs(a.importo),
      importo_asc: (a, b) => Math.abs(a.importo) - Math.abs(b.importo),
    };
    const filteredForecast = computed(() => {
      const q = forecastSearch.value.trim().toLowerCase();
      const rows = !q
        ? forecastEntries.value
        : forecastEntries.value.filter((f) => (f.voce || '').toLowerCase().includes(q) || f.data.includes(q));
      return [...rows].sort(SORTERS[forecastSort.value]);
    });

    async function loadTasksAndIssues() {
      if (projectTasks.value && projectIssues.value) return;
      loadingTasksIssues.value = true;
      try {
        const [tasks, issues] = await Promise.all([
          projectsApi.tasks(props.id),
          issuesApi.listAll({ id_progetto: props.id }),
        ]);
        projectTasks.value = tasks;
        projectIssues.value = issues;
      } finally {
        loadingTasksIssues.value = false;
      }
    }

    async function loadInvoices() {
      if (projectInvoices.value) return;
      loadingInvoices.value = true;
      try {
        projectInvoices.value = await invoicesApi.listAll({ project_id: props.id });
      } finally {
        loadingInvoices.value = false;
      }
    }

    onMounted(load);
    watch(() => props.id, load);
    watch(activeTab, (tab) => {
      if (tab === 'economics') { loadEconomics(); loadForecast(); }
      if (tab === 'tasks' || tab === 'issues') loadTasksAndIssues();
      if (tab === 'invoices') loadInvoices();
    }, { immediate: true });
    // Se si arriva da un link con ?tab=... mentre questa view è già montata
    // (es. click su un altro progetto dalla dashboard), aggiorna la tab attiva.
    watch(() => route.query.tab, (tab) => {
      if (validTabs.includes(tab)) activeTab.value = tab;
    });

    function onEdited(updated) {
      project.value = { ...project.value, ...updated };
      showEdit.value = false;
    }

    async function onDelete() {
      deleting.value = true;
      deleteError.value = '';
      try {
        await projectsApi.remove(props.id);
        router.push({ name: 'projects-list' });
      } catch (e) {
        deleteError.value = e instanceof ApiError ? e.message : 'Errore imprevisto, riprova.';
      } finally {
        deleting.value = false;
      }
    }

    function formatCurrency(value) {
      if (value === null || value === undefined || value === '') return '—';
      return Number(value).toLocaleString(localeTag(), { style: 'currency', currency: 'EUR' });
    }

    function formatMese(mese) {
      const [y, m] = mese.split('-');
      return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString(localeTag(), { month: 'short', year: '2-digit' });
    }

    const taskStatusSeries = computed(() => {
      if (!projectTasks.value) return [];
      const counts = TASK_STATUSES.map((s) => projectTasks.value.filter((t) => t.stato === s).length);
      return [{ name: 'Task', data: counts }];
    });

    const issueStatusSeries = computed(() => {
      if (!projectIssues.value) return [];
      const counts = ISSUE_STATUSES.map((s) => projectIssues.value.filter((i) => i.stato === s).length);
      return [{ name: 'Issue', data: counts }];
    });

    const andamentoLabels = computed(() => (economics.value?.andamento || []).map((r) => formatMese(r.mese)));
    const andamentoSeries = computed(() => {
      const rows = economics.value?.andamento || [];
      if (!rows.length) return [];
      return [
        { name: 'Ricavi cumulati', data: rows.map((r) => r.ricavi) },
        { name: 'Costi cumulati', data: rows.map((r) => r.costi) },
        { name: 'Margine cumulato', data: rows.map((r) => r.margine) },
      ];
    });
    // Indice dell'ultimo punto "reale" (non previsionale): da lì in poi
    // LineChart disegna la prosecuzione tratteggiata — vedi 'forecast' per
    // riga in ProjectService::getEconomics(). null = nessun previsionale in
    // andamento, tutto solido.
    const andamentoSplitIndex = computed(() => {
      const rows = economics.value?.andamento || [];
      const lastRealIdx = rows.reduce((acc, r, i) => (r.forecast ? acc : i), -1);
      return rows.some((r) => r.forecast) ? lastRealIdx : null;
    });
    // Margine di budget (bc_ricavo - bc_costo): target fisso, non varia nel
    // tempo, mostrato come riferimento tratteggiato per confrontare l'andamento reale.
    const andamentoReferenceLines = computed(() => {
      if (!economics.value || !andamentoSeries.value.length) return [];
      return [{
        name: 'Margine budget',
        value: economics.value.bc_ricavo - economics.value.bc_costo,
        color: '#E8A33D',
      }];
    });

    return {
      TABS, project, economics, projectTasks, projectIssues, projectInvoices, loading, loadingEconomics, loadingTasksIssues, loadingInvoices, activeTab,
      TASK_STATUSES, ISSUE_STATUSES, taskStatusSeries, issueStatusSeries, andamentoLabels, andamentoSeries, andamentoSplitIndex, andamentoReferenceLines,
      showEdit, showDelete, deleting, deleteError,
      onEdited, onDelete, formatCurrency,
      forecastEntries, loadingForecast, showForecastModal, canEditForecast, onForecastSaved, deleteForecast,
      forecastSearch, forecastSort, filteredForecast, FORECAST_COLUMNS,
    };
  },
  template: /* html */ `
    <div v-if="loading" class="text-sm text-inksoft">Caricamento…</div>

    <div v-else-if="project">
      <div class="flex items-start justify-between mb-6">
        <div>
          <router-link to="/projects" class="text-sm text-inksoft hover:text-brand">← Progetti</router-link>
          <div class="flex items-center gap-3 mt-1">
            <span class="color-rail pl-2" :style="{ borderColor: project.colore || '#E2E6EA' }">
              <h1 class="font-display font-semibold text-xl text-ink inline">{{ project.nome }}</h1>
            </span>
            <StatusBadge :status="project.stato" />
          </div>
          <p class="text-sm text-inksoft mt-0.5"><span class="code-chip">{{ project.codice }}</span></p>
        </div>

        <div class="flex items-center gap-2">
          <button class="btn btn-secondary" @click="showEdit = true">Modifica</button>
          <button class="btn btn-danger" @click="showDelete = true">Elimina</button>
        </div>
      </div>

      <div class="border-b border-border mb-5 flex gap-5">
        <button
          v-for="tab in TABS" :key="tab.key"
          class="pb-2.5 text-sm font-medium border-b-2 -mb-px transition-colors"
          :class="activeTab === tab.key ? 'border-brand text-brand' : 'border-transparent text-inksoft hover:text-ink'"
          @click="activeTab = tab.key"
        >{{ tab.label }}</button>
      </div>

      <!-- Tab: Informazioni -->
      <div v-if="activeTab === 'info'" class="card p-5 max-w-xl">
        <dl class="grid grid-cols-2 gap-y-3 text-sm">
          <dt class="text-inksoft">Tipologia</dt><dd>{{ project.tipologia || '—' }}</dd>
          <dt class="text-inksoft">Manager</dt><dd>{{ project.manager_nome || project.manager || '—' }}</dd>
          <dt class="text-inksoft">Supervisor</dt><dd>{{ project.supervisor_nome || project.supervisor || '—' }}</dd>
          <dt class="text-inksoft">PMO</dt><dd>{{ project.pmo_nome || project.pmo || '—' }}</dd>
          <dt class="text-inksoft">Venditore</dt><dd>{{ project.venditore_nome || project.venditore || '—' }}</dd>
          <dt class="text-inksoft">Team leader tecnico</dt><dd>{{ project.tecnico_nome || project.tecnico || '—' }}</dd>
          <dt class="text-inksoft">Data apertura</dt><dd>{{ project.data_apertura || '—' }}</dd>
          <dt class="text-inksoft">Data chiusura</dt><dd>{{ project.data_chiusura || '—' }}</dd>
          <dt class="text-inksoft">Avanzamento</dt><dd>{{ project.avanzamento || 0 }}%</dd>
        </dl>
        <div v-if="project.dettagli" class="mt-4 pt-4 border-t border-border">
          <p class="text-xs text-inksoft mb-1">Dettagli</p>
          <p class="text-sm whitespace-pre-wrap">{{ project.dettagli }}</p>
        </div>
      </div>

      <!-- Tab: Economics -->
      <div v-else-if="activeTab === 'economics'">
        <p v-if="loadingEconomics" class="text-sm text-inksoft">Caricamento…</p>
        <template v-else-if="economics">
          <div class="card p-5 mb-4">
            <p class="text-xs text-brand font-semibold mb-3 uppercase tracking-wide">Andamento economico cumulato</p>
            <LineChart
              :labels="andamentoLabels" :series="andamentoSeries" :reference-lines="andamentoReferenceLines"
              :dashed-from="andamentoSplitIndex" :value-formatter="formatCurrency" :height="320"
            />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            <KpiCard label="Ricavi previsionali" :value="formatCurrency(economics.forecast_ricavo)" />
            <KpiCard label="Costi previsionali" :value="formatCurrency(economics.forecast_costo)" />
            <KpiCard label="Margine con previsionale" :value="formatCurrency(economics.margine_previsionale)" />
          </div>

          <div class="card p-5">
            <div class="flex flex-wrap items-start justify-between gap-3 mb-1">
              <div>
                <h2 class="text-sm font-medium text-ink">Voci previsionali <span class="text-inksoft font-normal">({{ forecastEntries.length }})</span></h2>
                <p class="text-xs text-inksoft mt-1 max-w-md">
                  Costi e ricavi futuri inseriti a mano — le voci di un mese vengono ripulite in automatico una volta
                  che quel mese è passato, il giorno esatto è impostato per company in Impostazioni &gt; Fatturazione.
                </p>
              </div>
              <button v-if="canEditForecast" class="btn btn-primary shrink-0" @click="showForecastModal = true">+ Aggiungi voce</button>
            </div>

            <div class="flex flex-wrap gap-2 justify-end mt-3 mb-3">
              <SearchInput v-model="forecastSearch" placeholder="Cerca per descrizione o data…" />
              <select v-model="forecastSort" class="field-input">
                <option value="data_asc">Data (crescente)</option>
                <option value="data_desc">Data (decrescente)</option>
                <option value="importo_desc">Importo (dal più alto)</option>
                <option value="importo_asc">Importo (dal più basso)</option>
              </select>
            </div>

            <p v-if="loadingForecast" class="text-xs text-inksoft">Caricamento…</p>
            <DataTable v-else :columns="FORECAST_COLUMNS" :rows="filteredForecast" :clickable-rows="false" empty-message="Nessuna voce previsionale inserita.">
              <template #cell-tipologia="{ row }">
                <span :class="row.tipologia === 'ricavi' ? 'text-success' : 'text-danger'">
                  {{ row.tipologia === 'ricavi' ? 'Ricavo' : 'Costo' }}
                </span>
              </template>
              <template #cell-importo="{ row }">
                <span :class="row.tipologia === 'ricavi' ? 'text-success' : 'text-danger'">
                  {{ row.tipologia === 'ricavi' ? '+' : '−' }}{{ formatCurrency(Math.abs(row.importo)) }}
                </span>
              </template>
              <template #cell-voce="{ row }">
                {{ row.voce || (row.tipologia === 'ricavi' ? 'Ricavo previsto' : 'Costo previsto') }}
              </template>
              <template #cell-azioni="{ row }">
                <button v-if="canEditForecast" class="text-xs text-danger hover:underline" @click="deleteForecast(row.id)">Rimuovi</button>
              </template>
            </DataTable>
          </div>
        </template>
      </div>

      <!-- Tab: Task -->
      <div v-else-if="activeTab === 'tasks'">
        <p v-if="loadingTasksIssues || !projectTasks" class="text-sm text-inksoft">Caricamento…</p>
        <template v-else>
          <div v-if="projectTasks.length" class="card p-5 mb-4">
            <p class="text-xs text-brand font-semibold mb-3 uppercase tracking-wide">Task per stato</p>
            <BarChart :labels="TASK_STATUSES" :series="taskStatusSeries" />
          </div>
          <p v-if="!projectTasks.length" class="text-sm text-inksoft">Nessun task collegato.</p>
          <ul class="space-y-2">
            <router-link
              v-for="t in projectTasks" :key="t.id" :to="'/tasks/' + t.id"
              class="card p-3.5 flex items-center justify-between hover:border-brand/40 transition-colors"
            >
              <div>
                <p class="text-sm font-medium text-ink">{{ t.nome }}</p>
                <p class="text-xs text-inksoft font-mono">{{ t.codice }}</p>
              </div>
              <StatusBadge :status="t.stato" />
            </router-link>
          </ul>
        </template>
      </div>

      <!-- Tab: Issue -->
      <div v-else-if="activeTab === 'issues'">
        <p v-if="loadingTasksIssues || !projectIssues" class="text-sm text-inksoft">Caricamento…</p>
        <template v-else>
          <div v-if="projectIssues.length" class="card p-5 mb-4">
            <p class="text-xs text-brand font-semibold mb-3 uppercase tracking-wide">Issue per stato</p>
            <BarChart :labels="ISSUE_STATUSES" :series="issueStatusSeries" />
          </div>
          <p v-if="!projectIssues.length" class="text-sm text-inksoft">Nessuna issue collegata.</p>
          <ul class="space-y-2">
            <router-link
              v-for="i in projectIssues" :key="i.id" :to="'/issues/' + i.id"
              class="card p-3.5 flex items-center justify-between hover:border-brand/40 transition-colors"
            >
              <div>
                <p class="text-sm font-medium text-ink">{{ i.nome }}</p>
                <p class="text-xs text-inksoft font-mono">{{ i.codice }}</p>
              </div>
              <StatusBadge :status="i.stato" />
            </router-link>
          </ul>
        </template>
      </div>

      <!-- Tab: Fatture -->
      <div v-else-if="activeTab === 'invoices'">
        <p v-if="loadingInvoices || !projectInvoices" class="text-sm text-inksoft">Caricamento…</p>
        <template v-else>
          <p v-if="!projectInvoices.length" class="text-sm text-inksoft">Nessuna fattura collegata.</p>
          <ul class="space-y-2">
            <router-link
              v-for="inv in projectInvoices" :key="inv.id" :to="'/invoices/' + inv.id"
              class="card p-3.5 flex items-center justify-between hover:border-brand/40 transition-colors"
            >
              <div>
                <p class="text-sm font-medium text-ink">{{ inv.numero }}</p>
                <p class="text-xs text-inksoft">{{ inv.data_emissione }}</p>
              </div>
              <div class="flex items-center gap-3">
                <span class="text-sm text-ink">{{ formatCurrency(inv.imponibile_totale) }}</span>
                <StatusBadge :status="inv.status" />
              </div>
            </router-link>
          </ul>
        </template>
      </div>

      <!-- Tab: Allegati -->
      <div v-else-if="activeTab === 'files'" class="max-w-2xl">
        <FileList reference="project" :id-reference="id" />
      </div>

      <ProjectFormModal :open="showEdit" :project="project" @close="showEdit = false" @saved="onEdited" />

      <ForecastEntryModal :open="showForecastModal" :project-id="id" @close="showForecastModal = false" @saved="onForecastSaved" />

      <ConfirmDialog
        :open="showDelete"
        title="Eliminare il progetto?"
        :message="deleteError || 'L\\'operazione non è reversibile.'"
        confirm-label="Elimina"
        danger
        :loading="deleting"
        @confirm="onDelete"
        @close="showDelete = false; deleteError = ''"
      />
    </div>
  `,
};
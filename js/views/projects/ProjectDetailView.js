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
import { formatMoney } from '../../utils/format.js';
import { localeTag, statusLabel } from '../../i18n/index.js';
import { t } from '../../i18n/index.js';

const TABS = [
  { key: 'info', labelKey: 'common.info' },
  { key: 'economics', labelKey: 'projects.economics' },
  { key: 'tasks', labelKey: 'tasks.title' },
  { key: 'issues', labelKey: 'projects.issues' },
  { key: 'invoices', labelKey: 'clients.invoices' },
  { key: 'files', labelKey: 'common.files' },
];

const FORECAST_COLUMNS = [
  { key: 'tipologia', labelKey: 'common.type' },
  { key: 'importo', labelKey: 'common.amount', class: 'text-right tabular-nums' },
  { key: 'voce', labelKey: 'common.description' },
  { key: 'data', labelKey: 'common.date', mono: true },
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
        deleteError.value = e instanceof ApiError ? e.message : t('common.unexpectedError');
      } finally {
        deleting.value = false;
      }
    }

    function formatCurrency(value) {
      if (value === null || value === undefined || value === '') return '—';
      return formatMoney(value);
    }

    function formatMese(mese) {
      const [y, m] = mese.split('-');
      return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString(localeTag(), { month: 'short', year: '2-digit' });
    }

    const taskStatusSeries = computed(() => {
      if (!projectTasks.value) return [];
      const counts = TASK_STATUSES.map((s) => projectTasks.value.filter((t) => t.stato === s).length);
      return [{ name: t('tasks.title'), data: counts }];
    });

    const issueStatusSeries = computed(() => {
      if (!projectIssues.value) return [];
      const counts = ISSUE_STATUSES.map((s) => projectIssues.value.filter((i) => i.stato === s).length);
      return [{ name: t('projects.issues'), data: counts }];
    });

    const taskStatusLabels = computed(() => TASK_STATUSES.map(statusLabel));
    const issueStatusLabels = computed(() => ISSUE_STATUSES.map(statusLabel));

    const andamentoLabels = computed(() => (economics.value?.andamento || []).map((r) => formatMese(r.mese)));
    const andamentoSeries = computed(() => {
      const rows = economics.value?.andamento || [];
      if (!rows.length) return [];
      return [
        { name: t('projects.seriesRevenue'), color: '#3F8F5F', data: rows.map((r) => r.ricavi) },
        { name: t('projects.seriesCost'), color: '#C1473A', data: rows.map((r) => r.costi) },
        { name: t('projects.seriesMargin'), color: '#4F86C6', data: rows.map((r) => r.margine) },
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
        name: t('projects.budgetMargin'),
        value: economics.value.bc_ricavo - economics.value.bc_costo,
        color: '#E8A33D',
      }];
    });

    return {
      TABS, project, economics, projectTasks, projectIssues, projectInvoices, loading, loadingEconomics, loadingTasksIssues, loadingInvoices, activeTab,
      TASK_STATUSES, ISSUE_STATUSES, taskStatusLabels, issueStatusLabels, taskStatusSeries, issueStatusSeries, andamentoLabels, andamentoSeries, andamentoSplitIndex, andamentoReferenceLines,
      showEdit, showDelete, deleting, deleteError,
      onEdited, onDelete, formatCurrency,
      forecastEntries, loadingForecast, showForecastModal, canEditForecast, onForecastSaved, deleteForecast,
      forecastSearch, forecastSort, filteredForecast, FORECAST_COLUMNS,
    };
  },
  template: /* html */ `
    <div v-if="loading" class="text-sm text-inksoft">{{ $t('common.loading') }}</div>

    <div v-else-if="project">
      <div class="flex items-start justify-between mb-6">
        <div>
          <router-link to="/projects" class="text-sm text-inksoft hover:text-brand">{{ $t('projects.back') }}</router-link>
          <div class="flex items-center gap-3 mt-1">
            <span class="color-rail pl-2" :style="{ borderColor: project.colore || '#E2E6EA' }">
              <h1 class="font-display font-semibold text-xl text-ink inline">{{ project.nome }}</h1>
            </span>
            <StatusBadge :status="project.stato" />
          </div>
          <p class="text-sm text-inksoft mt-0.5"><span class="code-chip">{{ project.codice }}</span></p>
        </div>

        <div class="flex items-center gap-2">
          <button class="btn btn-secondary" @click="showEdit = true">{{ $t('common.edit') }}</button>
          <button class="btn btn-danger" @click="showDelete = true">{{ $t('common.delete') }}</button>
        </div>
      </div>

      <div class="border-b border-border mb-5 flex gap-5">
        <button
          v-for="tab in TABS" :key="tab.key"
          class="pb-2.5 text-sm font-medium border-b-2 -mb-px transition-colors"
          :class="activeTab === tab.key ? 'border-brand text-brand' : 'border-transparent text-inksoft hover:text-ink'"
          @click="activeTab = tab.key"
        >{{ $t(tab.labelKey) }}</button>
      </div>

      <!-- Tab: Informazioni -->
      <div v-if="activeTab === 'info'" class="card p-5 max-w-xl">
        <dl class="grid grid-cols-2 gap-y-3 text-sm">
          <dt class="text-inksoft">{{ $t('projects.kind') }}</dt><dd>{{ project.tipologia || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('projects.managerShort') }}</dt><dd>{{ project.manager_nome || project.manager || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('clients.supervisorShort') }}</dt><dd>{{ project.supervisor_nome || project.supervisor || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('projects.pmo') }}</dt><dd>{{ project.pmo_nome || project.pmo || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('projects.sellerShort') }}</dt><dd>{{ project.venditore_nome || project.venditore || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('projects.techLead') }}</dt><dd>{{ project.tecnico_nome || project.tecnico || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('projects.openDate') }}</dt><dd>{{ project.data_apertura || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('projects.closeDate') }}</dt><dd>{{ project.data_chiusura || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('common.progress') }}</dt><dd>{{ project.avanzamento || 0 }}%</dd>
        </dl>
        <div v-if="project.dettagli" class="mt-4 pt-4 border-t border-border">
          <p class="text-xs text-inksoft mb-1">{{ $t('common.details') }}</p>
          <p class="text-sm whitespace-pre-wrap">{{ project.dettagli }}</p>
        </div>
      </div>

      <!-- Tab: Economics -->
      <div v-else-if="activeTab === 'economics'">
        <p v-if="loadingEconomics" class="text-sm text-inksoft">{{ $t('common.loading') }}</p>
        <template v-else-if="economics">
          <div class="card p-5 mb-4">
            <p class="text-xs text-brand font-semibold mb-3 uppercase tracking-wide">{{ $t('projects.trendTitle') }}</p>
            <LineChart
              :labels="andamentoLabels" :series="andamentoSeries" :reference-lines="andamentoReferenceLines"
              :dashed-from="andamentoSplitIndex" :value-formatter="formatCurrency" :height="320"
            />
          </div>

          <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <KpiCard :label="$t('projects.marginBudget')" :value="formatCurrency(economics.margine_budget)" />
            <KpiCard :label="$t('projects.marginConsolidated')" :value="formatCurrency(economics.margine_consolidato)" />
            <KpiCard :label="$t('projects.marginEoy')" :value="formatCurrency(economics.margine_eoy)" />
            <KpiCard :label="$t('projects.marginEop')" :value="formatCurrency(economics.margine_eop)" />
          </div>
          <p class="text-xs text-inksoft mb-4">{{ $t('projects.marginsHint') }}</p>

          <div class="card p-5">
            <div class="flex flex-wrap items-start justify-between gap-3 mb-1">
              <div>
                <h2 class="text-sm font-medium text-ink">{{ $t('projects.forecastEntries') }} <span class="text-inksoft font-normal">({{ forecastEntries.length }})</span></h2>
                <p class="text-xs text-inksoft mt-1 max-w-md">
                  {{ $t('projects.forecastHelp') }}
                </p>
              </div>
              <button v-if="canEditForecast" class="btn btn-primary shrink-0" @click="showForecastModal = true">{{ $t('projects.addEntry') }}</button>
            </div>

            <div class="flex flex-wrap gap-2 justify-end mt-3 mb-3">
              <SearchInput v-model="forecastSearch" :placeholder="$t('projects.searchForecast')" />
              <select v-model="forecastSort" class="field-input">
                <option value="data_asc">{{ $t('projects.sortDateAsc') }}</option>
                <option value="data_desc">{{ $t('projects.sortDateDesc') }}</option>
                <option value="importo_desc">{{ $t('projects.sortAmountDesc') }}</option>
                <option value="importo_asc">{{ $t('projects.sortAmountAsc') }}</option>
              </select>
            </div>

            <p v-if="loadingForecast" class="text-xs text-inksoft">{{ $t('common.loading') }}</p>
            <DataTable v-else :columns="FORECAST_COLUMNS" :rows="filteredForecast" :clickable-rows="false" :empty-message="$t('projects.noForecast')">
              <template #cell-tipologia="{ row }">
                <span :class="row.tipologia === 'ricavi' ? 'text-success' : 'text-danger'">
                  {{ row.tipologia === 'ricavi' ? $t('projects.revenue') : $t('projects.cost') }}
                </span>
              </template>
              <template #cell-importo="{ row }">
                <span :class="row.tipologia === 'ricavi' ? 'text-success' : 'text-danger'">
                  {{ row.tipologia === 'ricavi' ? '+' : '−' }}{{ formatCurrency(Math.abs(row.importo)) }}
                </span>
              </template>
              <template #cell-voce="{ row }">
                {{ row.voce || (row.tipologia === 'ricavi' ? $t('projects.plannedRevenue') : $t('projects.plannedCost')) }}
              </template>
              <template #cell-azioni="{ row }">
                <button v-if="canEditForecast" class="text-xs text-danger hover:underline" @click="deleteForecast(row.id)">{{ $t('projects.remove') }}</button>
              </template>
            </DataTable>
          </div>
        </template>
      </div>

      <!-- Tab: Task -->
      <div v-else-if="activeTab === 'tasks'">
        <p v-if="loadingTasksIssues || !projectTasks" class="text-sm text-inksoft">{{ $t('common.loading') }}</p>
        <template v-else>
          <div v-if="projectTasks.length" class="card p-5 mb-4">
            <p class="text-xs text-brand font-semibold mb-3 uppercase tracking-wide">{{ $t('projects.tasksByStatus') }}</p>
            <BarChart :labels="taskStatusLabels" :series="taskStatusSeries" />
          </div>
          <p v-if="!projectTasks.length" class="text-sm text-inksoft">{{ $t('projects.noTasks') }}</p>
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
        <p v-if="loadingTasksIssues || !projectIssues" class="text-sm text-inksoft">{{ $t('common.loading') }}</p>
        <template v-else>
          <div v-if="projectIssues.length" class="card p-5 mb-4">
            <p class="text-xs text-brand font-semibold mb-3 uppercase tracking-wide">{{ $t('projects.issuesByStatus') }}</p>
            <BarChart :labels="issueStatusLabels" :series="issueStatusSeries" />
          </div>
          <p v-if="!projectIssues.length" class="text-sm text-inksoft">{{ $t('projects.noIssues') }}</p>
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
        <p v-if="loadingInvoices || !projectInvoices" class="text-sm text-inksoft">{{ $t('common.loading') }}</p>
        <template v-else>
          <p v-if="!projectInvoices.length" class="text-sm text-inksoft">{{ $t('clients.noInvoices') }}</p>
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
        :title="$t('projects.deleteTitle')"
        :message="deleteError || $t('common.irreversible')"
        :confirm-label="$t('common.delete')"
        danger
        :loading="deleting"
        @confirm="onDelete"
        @close="showDelete = false; deleteError = ''"
      />
    </div>
  `,
};
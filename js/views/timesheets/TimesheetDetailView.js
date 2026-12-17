import { ref, onMounted, watch, computed } from 'vue';
import { timesheetsApi, TIMESHEET_STATUSES, NON_PROJECT_ACTIVITIES } from '../../api/timesheets.js';
import { projectsApi } from '../../api/projects.js';
import { authStore } from '../../auth/authStore.js';
import StatusBadge from '../../components/StatusBadge.js';
import AddEntryModal from './AddEntryModal.js';
import ExpenseModal from './ExpenseModal.js';
import DefaultRowModal from './DefaultRowModal.js';
import FileList from '../../components/FileList.js';
import { ApiError } from '../../api/http.js';
import { formatMoney } from '../../utils/format.js';
import { t } from '../../i18n/index.js';

const STATUS_TONES = { aperto: 'accent', inviato: 'info', approvato: 'success' };

export default {
  name: 'TimesheetDetailView',
  components: { StatusBadge, AddEntryModal, ExpenseModal, DefaultRowModal, FileList },
  props: {
    id: { type: Number, required: true },
  },
  setup(props) {
    const timesheet = ref(null);
    const projects = ref([]);
    const loading = ref(true);
    const statusErrors = ref([]);
    const changingStatus = ref(false);
    const showAddEntry = ref(false);
    const showDefaultRow = ref(false);
    const exporting = ref(false);
    const expenseModal = ref({ open: false, detailId: null, expense: null });

    // Il BE puo restituire attivita = null (riga non ancora compilata): la
    // select "Attività" usa '' per rappresentare "Progetto" (il default), quindi
    // normalizziamo qui per far combaciare il v-model con le sue <option>.
    function setTimesheet(data) {
      if (data?.detail) {
        data.detail = data.detail.map((d) => ({ ...d, attivita: d.attivita ?? '' }));
      }
      timesheet.value = data;
    }

    async function load() {
      loading.value = true;
      try {
        const [ts, prj] = await Promise.all([
          timesheetsApi.get(props.id),
          projectsApi.listAll(),
        ]);
        setTimesheet(ts);
        projects.value = prj;
      } finally {
        loading.value = false;
      }
    }

    onMounted(load);
    watch(() => props.id, load);

    function expensesFor(entryId) {
      return (timesheet.value.expenses || []).filter((e) => e.timesh_detail_id === entryId);
    }

    async function saveEntry(entry) {
      setTimesheet(await timesheetsApi.editEntry(props.id, entry.id, {
        attivita: entry.attivita, dettagli: entry.dettagli, id_project: entry.id_project, ore: entry.ore,
      }));
    }

    // Passando a una voce non di progetto, il progetto selezionato non ha più senso
    function onAttivitaChange(entry) {
      if (entry.attivita !== '') entry.id_project = null;
      saveEntry(entry);
    }

    async function deleteEntry(entryId) {
      setTimesheet(await timesheetsApi.deleteEntry(props.id, entryId));
    }

    async function onChangeStatus(status) {
      statusErrors.value = [];
      changingStatus.value = true;
      try {
        setTimesheet(await timesheetsApi.changeStatus(props.id, status));
      } catch (e) {
        statusErrors.value = e instanceof ApiError
          ? (e.validation?.length ? e.validation : [e.message])
          : [t('common.unexpectedError')];
        // Anche in caso di fallimento il BE salva error_message sul timesheet: ricarichiamo per mostrarlo
        await load();
      } finally {
        changingStatus.value = false;
      }
    }

    async function onDefaultApplied(data) {
      showDefaultRow.value = false;
      if (data) setTimesheet(data); else await load();
    }

    async function exportXlsx() {
      exporting.value = true;
      try { await timesheetsApi.downloadXlsx(props.id); } finally { exporting.value = false; }
    }

    function onEntrySaved(data) {
      setTimesheet(data);
      showAddEntry.value = false;
    }

    function openAddExpense(detailId) {
      expenseModal.value = { open: true, detailId, expense: null };
    }
    function openEditExpense(expense) {
      expenseModal.value = { open: true, detailId: null, expense };
    }
    function onExpenseSaved(data) {
      setTimesheet(data);
      expenseModal.value.open = false;
    }

    function totalHours() {
      return (timesheet.value?.detail || []).reduce((sum, e) => sum + (Number(e.ore) || 0), 0);
    }

    // Il BE (MeekroDB/mysqli) puo restituire la colonna 'holiday' come
    // stringa ('0'/'1') invece che come numero/booleano: un truthy check
    // diretto su entry.holiday tratterebbe '0' come vero. Confronto numerico
    // esplicito per essere indipendenti dal tipo restituito.
    function isHoliday(entry) {
      return Number(entry.holiday) === 1;
    }

    // Solo chi ha davvero il permesso di approvare (vedi AccessService::rolePermissions)
    // vede l'opzione 'approvato' nel select: evita un 403 inutile a chi non può usarla.
    const canApprove = authStore.hasRole('Admin', 'SuperAdmin', 'Accounting', 'Human Resource');
    const selectableStatuses = computed(() =>
      canApprove || timesheet.value?.status === 'approvato'
        ? TIMESHEET_STATUSES
        : TIMESHEET_STATUSES.filter((s) => s !== 'approvato')
    );
    
    function formatCurrency(value) {
      if (value === null || value === undefined || value === '') return '—';
      return formatMoney(value);
    }

    return {
      timesheet, projects, loading, statusErrors, changingStatus, showAddEntry, showDefaultRow, exporting, expenseModal,
      onDefaultApplied, exportXlsx,
      TIMESHEET_STATUSES, STATUS_TONES, selectableStatuses, NON_PROJECT_ACTIVITIES,
      expensesFor, saveEntry, onAttivitaChange, deleteEntry, onChangeStatus, onEntrySaved,
      openAddExpense, openEditExpense, onExpenseSaved, totalHours, isHoliday, formatCurrency
    };
  },
  template: /* html */ `
    <div v-if="loading" class="text-sm text-inksoft">{{ $t('common.loading') }}</div>

    <div v-else-if="timesheet">
      <div class="flex items-start justify-between mb-4">
        <div>
          <router-link to="/timesheets" class="text-sm text-inksoft hover:text-brand">{{ $t('timesheets.back') }}</router-link>
          <div class="flex items-center gap-3 mt-1">
            <h1 class="font-display font-semibold text-xl text-ink">
              <span class="code-chip">{{ timesheet.period }}</span> {{ timesheet.user_name }}
            </h1>
            <StatusBadge :status="timesheet.status" :tone-map="STATUS_TONES" />
          </div>
          <p class="text-sm text-inksoft mt-0.5">
            {{ $t('timesheets.headerInfo', { hours: timesheet.ore_lav, cost: formatCurrency(timesheet.cost), total: totalHours() }) }}
          </p>
        </div>

        <div class="flex items-center gap-2">
          <select
            class="field-input w-auto text-sm"
            :value="timesheet.status"
            :disabled="changingStatus"
            @change="onChangeStatus($event.target.value)"
          >
            <option v-for="s in selectableStatuses" :key="s" :value="s">{{ $status(s) }}</option>
          </select>
          <button class="btn btn-secondary" :disabled="exporting" @click="exportXlsx">{{ $t('timesheets.exportExcel') }}</button>
          <button v-if="timesheet.status === 'aperto'" class="btn btn-secondary" @click="showDefaultRow = true">{{ $t('timesheets.defaultRow') }}</button>
          <button class="btn btn-secondary" @click="showAddEntry = true">{{ $t('timesheets.addEntry') }}</button>
        </div>
      </div>

      <div v-if="timesheet.error_message || statusErrors.length" class="card border-danger/40 bg-danger-light p-3.5 mb-4">
        <p class="text-sm font-medium text-danger mb-1">{{ $t('timesheets.validationFailed') }}</p>
        <ul class="text-sm text-danger list-disc list-inside">
          <li v-for="(err, i) in (statusErrors.length ? statusErrors : [timesheet.error_message])" :key="i">{{ err }}</li>
        </ul>
      </div>

      <div class="card overflow-hidden">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-border bg-paper/70 text-left">
              <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide">{{ $t('common.date') }}</th>
              <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide w-32">{{ $t('timesheets.activity') }}</th>
              <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide w-48">{{ $t('projects.one') }}</th>
              <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide">{{ $t('common.details') }}</th>
              <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide w-20">{{ $t('timesheets.hours') }}</th>
              <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide">{{ $t('timesheets.expenses') }}</th>
              <th class="px-3 py-2.5 w-10"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="entry in timesheet.detail" :key="entry.id" class="border-b border-border last:border-0 align-top" :class="isHoliday(entry) ? 'bg-paper/60' : ''">
              <td class="px-3 py-2 whitespace-nowrap">
                <span class="font-mono text-xs" :class="isHoliday(entry) ? 'text-inksoft/70 font-medium' : 'text-inksoft'">{{ entry.data }}</span>
                <span v-if="isHoliday(entry)" class="ml-1.5 text-[0.65rem] uppercase tracking-wide text-inksoft/60">{{ $t('timesheets.holiday') }}</span>
              </td>
              <td class="px-3 py-2">
                <select v-model="entry.attivita" class="field-input py-1 text-xs" @change="onAttivitaChange(entry)">
                  <option value="">{{ $t('projects.one') }}</option>
                  <option v-for="na in NON_PROJECT_ACTIVITIES" :key="na" :value="na">{{ $status(na) }}</option>
                  <option v-if="entry.attivita && !NON_PROJECT_ACTIVITIES.includes(entry.attivita)" :value="entry.attivita">{{ entry.attivita }}</option>
                </select>
              </td>
              <td class="px-3 py-2">
                <select v-if="!entry.attivita" v-model="entry.id_project" class="field-input py-1 text-xs" @change="saveEntry(entry)">
                  <option :value="null">—</option>
                  <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.codice }} — {{ p.nome }}</option>
                </select>
                <span v-else class="text-inksoft/50 text-sm">—</span>
              </td>
              <td class="px-3 py-2">
                <input v-model="entry.dettagli" type="text" class="field-input py-1 text-xs" :placeholder="$t('timesheets.notePlaceholder')" @blur="saveEntry(entry)" />
              </td>
              <td class="px-3 py-2">
                <NumericInput v-model="entry.ore" decimals="0" placeholder="0" class="py-1 text-xs" @blur="saveEntry(entry)" />
              </td>
              <td class="px-3 py-2">
                <div class="flex flex-wrap gap-1 items-center">
                  <button
                    v-for="exp in expensesFor(entry.id)" :key="exp.id"
                    class="code-chip hover:bg-danger-light hover:text-danger"
                    :title="exp.note || ''"
                    @click="openEditExpense(exp)"
                  >{{ $status(exp.expense_type) }}: {{ formatCurrency(exp.value) }}</button>
                  <button class="text-xs text-brand hover:underline" @click="openAddExpense(entry.id)">{{ $t('timesheets.addExpense') }}</button>
                </div>
              </td>
              <td class="px-3 py-2 text-right">
                <button class="text-xs text-inksoft hover:text-danger" @click="deleteEntry(entry.id)">✕</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="card p-5 mt-5 max-w-2xl">
        <h2 class="text-sm font-medium text-ink mb-3">{{ $t('timesheets.attachments') }}</h2>
        <FileList reference="timesheet" :id-reference="id" />
      </div>

      <AddEntryModal
        :open="showAddEntry"
        :timesheet-id="id"
        :start-of-month="timesheet.start_of_month"
        :end-of-month="timesheet.end_of_month"
        @close="showAddEntry = false"
        @saved="onEntrySaved"
      />

      <DefaultRowModal
        :open="showDefaultRow"
        :timesheet="timesheet"
        @close="showDefaultRow = false"
        @applied="onDefaultApplied"
      />

      <ExpenseModal
        :open="expenseModal.open"
        :timesheet-id="id"
        :detail-id="expenseModal.detailId"
        :expense="expenseModal.expense"
        @close="expenseModal.open = false"
        @saved="onExpenseSaved"
      />
    </div>
  `,
};
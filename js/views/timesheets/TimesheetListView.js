import { ref, computed, watch, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { timesheetsApi } from '../../api/timesheets.js';
import DataTable from '../../components/DataTable.js';
import SearchInput from '../../components/SearchInput.js';
import PaginationBar from '../../components/PaginationBar.js';
import StatusBadge from '../../components/StatusBadge.js';
import GenerateTimesheetModal from './GenerateTimesheetModal.js';
import { usePaginatedList } from '../../utils/usePaginatedList.js';
import { formatCurrency } from '../../utils/format.js';

const COLUMNS = [
  { key: 'period', labelKey: 'timesheets.period', mono: true },
  { key: 'user_name', labelKey: 'common.user' },
  { key: 'ore_ferie', labelKey: 'timesheets.leave', class: 'text-right tabular-nums' },
  { key: 'ore_permesso', labelKey: 'timesheets.permits', class: 'text-right tabular-nums' },
  { key: 'spese_totali', labelKey: 'timesheets.totalExpenses', class: 'text-right tabular-nums' },
  { key: 'ore_straordinario', labelKey: 'timesheets.overtime', class: 'text-right tabular-nums' },
  { key: 'status', labelKey: 'common.status' },
];

const COUNTER_COLUMNS = [
  { key: 'name', labelKey: 'common.user' },
  { key: 'ferie_disponibili', labelKey: 'timesheets.leaveAvailable', class: 'text-right tabular-nums' },
  { key: 'ferie_consumate', labelKey: 'timesheets.leaveUsed', class: 'text-right tabular-nums' },
  { key: 'ferie_totali', labelKey: 'timesheets.leaveTotal', class: 'text-right tabular-nums' },
  { key: 'permessi_disponibili', labelKey: 'timesheets.permitsAvailable', class: 'text-right tabular-nums' },
  { key: 'permessi_consumate', labelKey: 'timesheets.permitsUsed', class: 'text-right tabular-nums' },
  { key: 'permessi_totali', labelKey: 'timesheets.permitsTotal', class: 'text-right tabular-nums' },
];

const STATUS_TONES = { aperto: 'accent', inviato: 'info', approvato: 'success' };
const TABS = [
  { key: 'elenco', labelKey: 'timesheets.list' },
  { key: 'contatori', labelKey: 'timesheets.counters' },
];

export default {
  name: 'TimesheetListView',
  components: { DataTable, SearchInput, PaginationBar, StatusBadge, GenerateTimesheetModal },
  setup() {
    const router = useRouter();

    const showGenerate = ref(false);
    const hideClosed = ref(true);
    const activeFilters = computed(() => (hideClosed.value ? { exclude_closed: 1 } : {}));

    const {
      rows: timesheets, loading, search, page, total, totalPages, perPage, load, goToPage,
    } = usePaginatedList((f) => timesheetsApi.list(f), { extraFilters: activeFilters });

    onMounted(load);

    const exporting = ref(false);
    async function exportSummary() {
      exporting.value = true;
      try {
        await timesheetsApi.downloadSummaryXlsx({ ...activeFilters.value, q: search.value });
      } finally {
        exporting.value = false;
      }
    }

    function openTimesheet(row) {
      router.push({ name: 'timesheets-detail', params: { id: row.id } });
    }

    function onGenerated(timesheet) {
      showGenerate.value = false;
      router.push({ name: 'timesheets-detail', params: { id: timesheet.id } });
    }

    // Tab "Ferie e permessi": propri contatori per tutti, elenco completo
    // solo per chi ha visibilità piena sulle persone (Admin/HR/Accounting —
    // vedi TimesheetService::getLeaveCounters()). Caricati al primo
    // passaggio sulla tab, non al mount, per non fare una chiamata inutile
    // a chi resta sull'elenco.
    const activeTab = ref('elenco');
    const counters = ref(null);
    const loadingCounters = ref(false);

    async function loadCounters() {
      loadingCounters.value = true;
      try {
        counters.value = await timesheetsApi.getCounters();
      } finally {
        loadingCounters.value = false;
      }
    }

    watch(activeTab, (tab) => {
      if (tab === 'contatori' && !counters.value) loadCounters();
    });

    return {
      timesheets, loading, search, page, total, totalPages, perPage, goToPage,
      showGenerate, hideClosed, exporting, exportSummary, COLUMNS, STATUS_TONES, openTimesheet, onGenerated, formatCurrency,
      TABS, activeTab, COUNTER_COLUMNS, counters, loadingCounters,
    };
  },
  template: /* html */ `
    <div>
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h1 class="font-display font-semibold text-xl text-ink">{{ $t('timesheets.title') }}</h1>
        <div v-if="activeTab === 'elenco'" class="flex items-center gap-2">
          <button class="btn btn-secondary" :disabled="exporting" @click="exportSummary">{{ $t('timesheets.exportExcel') }}</button>
          <button class="btn btn-primary" @click="showGenerate = true">{{ $t('timesheets.generateNew') }}</button>
        </div>
      </div>

      <div class="flex gap-1 border-b border-border mb-4">
        <button
          v-for="t in TABS" :key="t.key"
          class="px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors"
          :class="activeTab === t.key ? 'border-accent text-accent' : 'border-transparent text-inksoft hover:text-ink'"
          @click="activeTab = t.key"
        >{{ $t(t.labelKey) }}</button>
      </div>

      <div v-if="activeTab === 'elenco'">
        <div class="flex flex-wrap gap-3 mb-4">
          <SearchInput v-model="search" :placeholder="$t('timesheets.searchPlaceholder')" />
          <label class="flex items-center gap-2 text-sm text-inksoft select-none">
            <input type="checkbox" v-model="hideClosed" class="rounded border-border" />
            {{ $t('timesheets.hideApproved') }}
          </label>
        </div>

        <DataTable
          :columns="COLUMNS"
          :rows="timesheets"
          :loading="loading"
          :empty-message="$t('timesheets.empty')"
          @row-click="openTimesheet"
        >
          <template #cell-ore_ferie="{ row }">{{ row.ore_ferie }}h</template>
          <template #cell-ore_permesso="{ row }">{{ row.ore_permesso }}h</template>
          <template #cell-spese_totali="{ row }">{{ formatCurrency(row.spese_totali) }}</template>
          <template #cell-ore_straordinario="{ row }">{{ row.ore_straordinario }}h</template>
          <template #cell-status="{ row }"><StatusBadge :status="row.status" :tone-map="STATUS_TONES" /></template>
        </DataTable>
        <PaginationBar :page="page" :total-pages="totalPages" :total="total" :per-page="perPage" @change="goToPage" />
      </div>

      <div v-else>
        <div v-if="loadingCounters" class="text-sm text-inksoft py-6 text-center">{{ $t('common.loading') }}</div>
        <template v-else-if="counters">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6" v-if="counters.own">
            <div class="card p-4">
              <h2 class="text-sm font-medium text-ink mb-3">{{ $t('timesheets.leave') }}</h2>
              <div class="text-2xl font-display font-semibold text-ink">{{ counters.own.ferie.disponibili }} {{ $t('units.daysShort') }} <span class="text-sm font-normal text-inksoft">{{ $t('timesheets.available') }}</span></div>
              <div class="text-xs text-inksoft mt-1">{{ $t('timesheets.usedOfTotalDays', { used: counters.own.ferie.consumate, total: counters.own.ferie.totali }) }}</div>
            </div>
            <div class="card p-4">
              <h2 class="text-sm font-medium text-ink mb-3">{{ $t('timesheets.permits') }}</h2>
              <div class="text-2xl font-display font-semibold text-ink">{{ counters.own.permessi.disponibili }} h <span class="text-sm font-normal text-inksoft">{{ $t('timesheets.available') }}</span></div>
              <div class="text-xs text-inksoft mt-1">{{ $t('timesheets.usedOfTotalHours', { used: counters.own.permessi.consumate, total: counters.own.permessi.totali }) }}</div>
            </div>
          </div>

          <template v-if="counters.all">
            <h2 class="text-sm font-medium text-ink mb-3">{{ $t('timesheets.everyone') }}</h2>
            <DataTable :columns="COUNTER_COLUMNS" :rows="counters.all" :empty-message="$t('timesheets.noPeople')">
              <template #cell-ferie_disponibili="{ row }">{{ row.ferie.disponibili }} {{ $t('units.daysShort') }}</template>
              <template #cell-ferie_consumate="{ row }">{{ row.ferie.consumate }} {{ $t('units.daysShort') }}</template>
              <template #cell-ferie_totali="{ row }">{{ row.ferie.totali }} {{ $t('units.daysShort') }}</template>
              <template #cell-permessi_disponibili="{ row }">{{ row.permessi.disponibili }} h</template>
              <template #cell-permessi_consumate="{ row }">{{ row.permessi.consumate }} h</template>
              <template #cell-permessi_totali="{ row }">{{ row.permessi.totali }} h</template>
            </DataTable>
          </template>
        </template>
      </div>

      <GenerateTimesheetModal :open="showGenerate" @close="showGenerate = false" @generated="onGenerated" />
    </div>
  `,
};
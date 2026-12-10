import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { quotationsApi, QUOTATION_STATUSES } from '../../api/quotations.js';
import DataTable from '../../components/DataTable.js';
import SearchInput from '../../components/SearchInput.js';
import PaginationBar from '../../components/PaginationBar.js';
import StatusBadge from '../../components/StatusBadge.js';
import QuotationFormModal from './QuotationFormModal.js';
import { usePaginatedList } from '../../utils/usePaginatedList.js';
import { localeTag } from '../../i18n/index.js';

const COLUMNS = [
  { key: 'codice', label: 'Codice', mono: true },
  { key: 'nome', label: 'Preventivo' },
  { key: 'intestazione', label: 'Cliente' },
  { key: 'assegnatario', label: 'Assegnatario' },
  { key: 'importo', label: 'Importo', class: 'text-right' },
  { key: 'stato', label: 'Stato' },
];

export default {
  name: 'QuotationListView',
  components: { DataTable, SearchInput, PaginationBar, StatusBadge, QuotationFormModal },
  setup() {
    const router = useRouter();

    const showCreate = ref(false);
    const filters = reactive({ stato: '' });
    const hideClosed = ref(true);
    const activeFilters = computed(() => ({
      ...filters,
      ...(hideClosed.value ? { exclude_closed: 1 } : {}),
    }));

    const {
      rows: quotations, loading, search, page, total, totalPages, perPage, load, goToPage,
    } = usePaginatedList((f) => quotationsApi.list(f), { extraFilters: activeFilters });

    onMounted(load);

    function openQuotation(row) {
      router.push({ name: 'quotations-detail', params: { id: row.id } });
    }

    function onCreated(quotation) {
      showCreate.value = false;
      router.push({ name: 'quotations-detail', params: { id: quotation.id } });
    }

    function formatCurrency(value) {
      if (value === null || value === undefined || value === '') return '—';
      return Number(value).toLocaleString(localeTag(), { style: 'currency', currency: 'EUR' });
    }

    return {
      quotations, loading, search, page, total, totalPages, perPage, goToPage,
      showCreate, filters, hideClosed, COLUMNS, QUOTATION_STATUSES, openQuotation, onCreated, formatCurrency,
    };
  },
  template: /* html */ `
    <div>
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h1 class="font-display font-semibold text-xl text-ink">Preventivi</h1>
        <button class="btn btn-primary" @click="showCreate = true">+ Nuovo preventivo</button>
      </div>

      <div class="flex flex-wrap gap-3 mb-4">
        <SearchInput v-model="search" placeholder="Cerca per codice o cliente…" />
        <select v-model="filters.stato" class="field-input max-w-[12rem]">
          <option value="">Tutti gli stati</option>
          <option v-for="s in QUOTATION_STATUSES" :key="s" :value="s">{{ s }}</option>
        </select>
        <label class="flex items-center gap-2 text-sm text-inksoft select-none">
          <input type="checkbox" v-model="hideClosed" class="rounded border-border" />
          Nascondi chiusi (vinti/persi)
        </label>
      </div>

      <DataTable
        :columns="COLUMNS"
        :rows="quotations"
        :loading="loading"
        empty-message="Nessun preventivo trovato."
        @row-click="openQuotation"
      >
        <template #cell-importo="{ row }">{{ formatCurrency(row.importo) }}</template>
        <template #cell-stato="{ row }"><StatusBadge :status="row.stato" /></template>
      </DataTable>
      <PaginationBar :page="page" :total-pages="totalPages" :total="total" :per-page="perPage" @change="goToPage" />

      <QuotationFormModal :open="showCreate" @close="showCreate = false" @saved="onCreated" />
    </div>
  `,
};
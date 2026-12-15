import { ref, reactive, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { clientsApi } from '../../api/clients.js';
import DataTable from '../../components/DataTable.js';
import SearchInput from '../../components/SearchInput.js';
import PaginationBar from '../../components/PaginationBar.js';
import StatusBadge from '../../components/StatusBadge.js';
import ClientFormModal from './ClientFormModal.js';
import { usePaginatedList } from '../../utils/usePaginatedList.js';

const COLUMNS = [
  { key: 'intestazione', labelKey: 'common.client' },
  { key: 'piva', labelKey: 'clients.vat', mono: true },
  { key: 'mail', labelKey: 'common.email' },
  { key: 'assegnatario_nome', labelKey: 'common.assignee' },
  { key: 'status', labelKey: 'common.status' },
];

export default {
  name: 'ClientListView',
  components: { DataTable, SearchInput, PaginationBar, StatusBadge, ClientFormModal },
  setup() {
    const router = useRouter();

    const showCreate = ref(false);
    const filters = reactive({ status: '' });

    const {
      rows: clients, loading, search, page, total, totalPages, perPage, load, goToPage,
    } = usePaginatedList((f) => clientsApi.list(f), { extraFilters: filters });

    onMounted(load);

    function openClient(row) {
      router.push({ name: 'clients-detail', params: { id: row.id } });
    }

    async function onCreated(client) {
      showCreate.value = false;
      router.push({ name: 'clients-detail', params: { id: client.id } });
    }

    return { clients, loading, search, page, total, totalPages, perPage, goToPage, filters, showCreate, COLUMNS, openClient, onCreated };
  },
  template: /* html */ `
    <div>
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h1 class="font-display font-semibold text-xl text-ink">{{ $t('clients.title') }}</h1>
        <button class="btn btn-primary" @click="showCreate = true">{{ $t('clients.new') }}</button>
      </div>

      <div class="flex flex-wrap gap-3 mb-4">
        <SearchInput v-model="search" :placeholder="$t('clients.searchPlaceholder')" />
        <select v-model="filters.status" class="field-input max-w-[10rem]">
          <option value="">{{ $t('common.allStatuses') }}</option>
          <option value="attivo">{{ $status('attivo') }}</option>
          <option value="sospeso">{{ $status('sospeso') }}</option>
        </select>
      </div>

      <DataTable
        :columns="COLUMNS"
        :rows="clients"
        :loading="loading"
        :empty-message="$t('clients.empty')"
        @row-click="openClient"
      >
        <template #cell-assegnatario_nome="{ row }">{{ row.assegnatario_nome || row.assegnatario || '—' }}</template>
        <template #cell-status="{ row }">
          <StatusBadge :status="row.status" />
        </template>
      </DataTable>
      <PaginationBar :page="page" :total-pages="totalPages" :total="total" :per-page="perPage" @change="goToPage" />

      <ClientFormModal :open="showCreate" @close="showCreate = false" @saved="onCreated" />
    </div>
  `,
};

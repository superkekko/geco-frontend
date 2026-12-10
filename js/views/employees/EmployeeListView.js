import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { employeesApi } from '../../api/employees.js';
import DataTable from '../../components/DataTable.js';
import SearchInput from '../../components/SearchInput.js';
import PaginationBar from '../../components/PaginationBar.js';
import StatusBadge from '../../components/StatusBadge.js';
import EmployeeFormModal from './EmployeeFormModal.js';
import { usePaginatedList } from '../../utils/usePaginatedList.js';

const COLUMNS = [
  { key: 'nominativo', labelKey: 'clients.personName' },
  { key: 'mail', labelKey: 'common.email' },
  { key: 'user_name', labelKey: 'employees.account' },
  { key: 'data_inizio', labelKey: 'employees.start' },
  { key: 'status', labelKey: 'common.status' },
];

export default {
  name: 'EmployeeListView',
  components: { DataTable, SearchInput, PaginationBar, StatusBadge, EmployeeFormModal },
  setup() {
    const router = useRouter();

    const showCreate = ref(false);
    const hideClosed = ref(true);
    const activeFilters = computed(() => (hideClosed.value ? { exclude_closed: 1 } : {}));

    const {
      rows: employees, loading, search, page, total, totalPages, perPage, load, goToPage,
    } = usePaginatedList((f) => employeesApi.list(f), { extraFilters: activeFilters });

    onMounted(load);

    function openEmployee(row) {
      router.push({ name: 'employees-detail', params: { id: row.id } });
    }

    function onCreated(employee) {
      showCreate.value = false;
      router.push({ name: 'employees-detail', params: { id: employee.id } });
    }

    return {
      employees, loading, search, page, total, totalPages, perPage, goToPage,
      showCreate, hideClosed, COLUMNS, openEmployee, onCreated,
    };
  },
  template: /* html */ `
    <div>
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h1 class="font-display font-semibold text-xl text-ink">{{ $t('employees.title') }}</h1>
        <button class="btn btn-primary" @click="showCreate = true">{{ $t('employees.new') }}</button>
      </div>

      <div class="flex flex-wrap gap-3 mb-4">
        <SearchInput v-model="search" :placeholder="$t('employees.searchPlaceholder')" />
        <label class="flex items-center gap-2 text-sm text-inksoft select-none">
          <input type="checkbox" v-model="hideClosed" class="rounded border-border" />
          {{ $t('employees.hideTerminated') }}
        </label>
      </div>

      <DataTable
        :columns="COLUMNS"
        :rows="employees"
        :loading="loading"
        :empty-message="$t('employees.empty')"
        @row-click="openEmployee"
      >
        <template #cell-user_name="{ row }">{{ row.user_name || '—' }}</template>
        <template #cell-status="{ row }"><StatusBadge :status="row.status" /></template>
      </DataTable>
      <PaginationBar :page="page" :total-pages="totalPages" :total="total" :per-page="perPage" @change="goToPage" />

      <EmployeeFormModal :open="showCreate" @close="showCreate = false" @saved="onCreated" />
    </div>
  `,
};
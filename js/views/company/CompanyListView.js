import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { companyApi } from '../../api/company.js';
import { authStore } from '../../auth/authStore.js';
import DataTable from '../../components/DataTable.js';
import SearchInput from '../../components/SearchInput.js';
import PaginationBar from '../../components/PaginationBar.js';
import StatusBadge from '../../components/StatusBadge.js';
import CompanyFormModal from './CompanyFormModal.js';
import { usePaginatedList } from '../../utils/usePaginatedList.js';

const COLUMNS_FULL = [
  { key: 'name', label: 'Ragione sociale' },
  { key: 'piva', label: 'P.IVA', mono: true },
  { key: 'occupied_seats', label: 'Utenti', class: 'text-right' },
  { key: 'seats', label: 'Posti', class: 'text-right' },
  { key: 'stato', label: 'Stato' },
];

export default {
  name: 'CompanyListView',
  components: { DataTable, SearchInput, PaginationBar, StatusBadge, CompanyFormModal },
  setup() {
    const router = useRouter();

    const showCreate = ref(false);
    const isSuperAdmin = authStore.hasRole('SuperAdmin');
    const COLUMNS = isSuperAdmin ? COLUMNS_FULL : COLUMNS_FULL.filter((c) => c.key !== 'seats');

    const {
      rows: companies, loading, search, page, total, totalPages, perPage, load, goToPage,
    } = usePaginatedList((f) => companyApi.list(f));

    onMounted(async () => {
      await load();
      // Un Admin (non SuperAdmin) vede sempre e solo la propria company:
      // saltiamo direttamente al dettaglio invece di mostrare una lista di una riga.
      if (!isSuperAdmin && companies.value.length === 1) {
        router.replace({ name: 'company-detail', params: { id: companies.value[0].id } });
      }
    });

    function openCompany(row) {
      router.push({ name: 'company-detail', params: { id: row.id } });
    }

    function onCreated(company) {
      showCreate.value = false;
      router.push({ name: 'company-detail', params: { id: company.id } });
    }

    return {
      companies, loading, search, page, total, totalPages, perPage, goToPage,
      showCreate, isSuperAdmin, COLUMNS, openCompany, onCreated,
    };
  },
  template: /* html */ `
    <div>
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h1 class="font-display font-semibold text-xl text-ink">Company</h1>
        <button v-if="isSuperAdmin" class="btn btn-primary" @click="showCreate = true">+ Nuova company</button>
      </div>

      <div v-if="isSuperAdmin" class="flex flex-wrap gap-3 mb-4">
        <SearchInput v-model="search" placeholder="Cerca per ragione sociale o P.IVA…" />
      </div>

      <DataTable
        :columns="COLUMNS"
        :rows="companies"
        :loading="loading"
        empty-message="Nessuna company trovata."
        @row-click="openCompany"
      >
        <template #cell-occupied_seats="{ row }">{{ row.occupied_seats }}</template>
        <template #cell-stato="{ row }"><StatusBadge :status="row.stato" /></template>
      </DataTable>
      <PaginationBar v-if="isSuperAdmin" :page="page" :total-pages="totalPages" :total="total" :per-page="perPage" @change="goToPage" />

      <CompanyFormModal :open="showCreate" @close="showCreate = false" @saved="onCreated" />
    </div>
  `,
};

import { ref, onMounted } from 'vue';
import { usersApi } from '../../api/users.js';
import DataTable from '../../components/DataTable.js';
import SearchInput from '../../components/SearchInput.js';
import PaginationBar from '../../components/PaginationBar.js';
import UserFormModal from './UserFormModal.js';
import { usePaginatedList } from '../../utils/usePaginatedList.js';

const COLUMNS = [
  { key: 'usr_id', label: 'Username', mono: true },
  { key: 'name', label: 'Nome' },
  { key: 'email', label: 'Email' },
  { key: 'gruppo', label: 'Ruoli' },
  { key: 'valid', label: 'Attivo' },
];

export default {
  name: 'UserListView',
  components: { DataTable, SearchInput, PaginationBar, UserFormModal },
  setup() {
    const availableSeat = ref(true);
    const modal = ref({ open: false, user: null });

    const {
      rows: users, loading, search, page, total, totalPages, perPage, load, reload, goToPage,
    } = usePaginatedList(async (f) => {
      const res = await usersApi.listFull(f);
      availableSeat.value = res.available_seat;
      return res;
    });

    onMounted(load);

    function openCreate() {
      modal.value = { open: true, user: null };
    }
    function openEdit(row) {
      modal.value = { open: true, user: row };
    }
    async function onSaved() {
      modal.value.open = false;
      await reload();
    }
    async function onDeleted() {
      modal.value.open = false;
      await reload();
    }

    return {
      users, availableSeat, total, loading, search, page, totalPages, perPage, goToPage,
      modal, COLUMNS, openCreate, openEdit, onSaved, onDeleted,
    };
  },
  template: /* html */ `
    <div>
      <div class="flex items-center justify-between mb-2">
        <h1 class="font-display font-semibold text-xl text-ink">Utenti</h1>
        <button class="btn btn-primary" :disabled="!availableSeat" :title="availableSeat ? '' : 'Nessun posto disponibile nel piano'" @click="openCreate">
          + Nuovo utente
        </button>
      </div>
      <p class="text-sm text-inksoft mb-4">
        {{ total }} utenti totali<span v-if="!availableSeat"> · nessun posto disponibile nel piano attuale</span>
      </p>

      <div class="flex flex-wrap gap-3 mb-4">
        <SearchInput v-model="search" placeholder="Cerca per nome, email o username…" />
      </div>

      <DataTable
        :columns="COLUMNS"
        :rows="users"
        :loading="loading"
        empty-message="Nessun utente trovato."
        @row-click="openEdit"
      >
        <template #cell-valid="{ row }">
          <span
            class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
            :class="row.valid ? 'bg-success-light text-success' : 'bg-paper text-inksoft border border-border'"
          >{{ row.valid ? 'Attivo' : 'Disattivo' }}</span>
        </template>
      </DataTable>
      <PaginationBar :page="page" :total-pages="totalPages" :total="total" :per-page="perPage" @change="goToPage" />

      <UserFormModal :open="modal.open" :user="modal.user" @close="modal.open = false" @saved="onSaved" @deleted="onDeleted" />
    </div>
  `,
};

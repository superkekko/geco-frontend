import { ref, onMounted } from 'vue';
import { usersApi } from '../../api/users.js';
import DataTable from '../../components/DataTable.js';
import SearchInput from '../../components/SearchInput.js';
import PaginationBar from '../../components/PaginationBar.js';
import UserFormModal from './UserFormModal.js';
import { usePaginatedList } from '../../utils/usePaginatedList.js';

const COLUMNS = [
  { key: 'usr_id', labelKey: 'users.username', mono: true },
  { key: 'name', labelKey: 'projects.name' },
  { key: 'email', labelKey: 'common.email' },
  { key: 'gruppo', labelKey: 'employees.roles' },
  { key: 'valid', labelKey: 'users.active' },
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
        <h1 class="font-display font-semibold text-xl text-ink">{{ $t('users.title') }}</h1>
        <button class="btn btn-primary" :disabled="!availableSeat" :title="availableSeat ? '' : $t('users.noSeat')" @click="openCreate">
          {{ $t('users.new') }}
        </button>
      </div>
      <p class="text-sm text-inksoft mb-4">
        {{ $t('users.total', { n: total }) }}<span v-if="!availableSeat"> · {{ $t('users.noSeatNow') }}</span>
      </p>

      <div class="flex flex-wrap gap-3 mb-4">
        <SearchInput v-model="search" :placeholder="$t('users.searchPlaceholder')" />
      </div>

      <DataTable
        :columns="COLUMNS"
        :rows="users"
        :loading="loading"
        :empty-message="$t('users.empty')"
        @row-click="openEdit"
      >
        <template #cell-valid="{ row }">
          <span
            class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
            :class="row.valid ? 'bg-success-light text-success' : 'bg-paper text-inksoft border border-border'"
          >{{ row.valid ? $t('users.active') : $t('users.inactive') }}</span>
        </template>
      </DataTable>
      <PaginationBar :page="page" :total-pages="totalPages" :total="total" :per-page="perPage" @change="goToPage" />

      <UserFormModal :open="modal.open" :user="modal.user" @close="modal.open = false" @saved="onSaved" @deleted="onDeleted" />
    </div>
  `,
};

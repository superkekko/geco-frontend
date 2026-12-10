import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { projectsApi, PROJECT_STATUSES } from '../../api/projects.js';
import DataTable from '../../components/DataTable.js';
import SearchInput from '../../components/SearchInput.js';
import PaginationBar from '../../components/PaginationBar.js';
import StatusBadge from '../../components/StatusBadge.js';
import ProjectFormModal from './ProjectFormModal.js';
import { usePaginatedList } from '../../utils/usePaginatedList.js';

const COLUMNS = [
  { key: 'codice', labelKey: 'common.code', mono: true },
  { key: 'nome', labelKey: 'projects.one' },
  { key: 'cliente', labelKey: 'common.client' },
  { key: 'avanzamento', labelKey: 'common.progress', class: 'w-40' },
  { key: 'stato', labelKey: 'common.status' },
];

export default {
  name: 'ProjectListView',
  components: { DataTable, SearchInput, PaginationBar, StatusBadge, ProjectFormModal },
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
      rows: projects, loading, search, page, total, totalPages, perPage, load, reload, goToPage,
    } = usePaginatedList((f) => projectsApi.list(f), { extraFilters: activeFilters });

    onMounted(load);

    function openProject(row) {
      router.push({ name: 'projects-detail', params: { id: row.id } });
    }

    function onCreated(project) {
      showCreate.value = false;
      router.push({ name: 'projects-detail', params: { id: project.id } });
    }

    return {
      projects, loading, search, page, total, totalPages, perPage, goToPage,
      showCreate, filters, hideClosed, COLUMNS, PROJECT_STATUSES, openProject, onCreated,
    };
  },
  template: /* html */ `
    <div>
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h1 class="font-display font-semibold text-xl text-ink">{{ $t('projects.title') }}</h1>
        <button class="btn btn-primary" @click="showCreate = true">{{ $t('projects.new') }}</button>
      </div>

      <div class="flex flex-wrap gap-3 mb-4">
        <SearchInput v-model="search" :placeholder="$t('projects.searchPlaceholder')" />
        <select v-model="filters.stato" class="field-input max-w-[12rem]">
          <option value="">{{ $t('common.allStatuses') }}</option>
          <option v-for="s in PROJECT_STATUSES" :key="s" :value="s">{{ $status(s) }}</option>
        </select>
        <label class="flex items-center gap-2 text-sm text-inksoft select-none">
          <input type="checkbox" v-model="hideClosed" class="rounded border-border" />
          {{ $t('projects.hideClosed') }}
        </label>
      </div>

      <DataTable
        :columns="COLUMNS"
        :rows="projects"
        :loading="loading"
        :empty-message="$t('projects.empty')"
        @row-click="openProject"
      >
        <template #cell-codice="{ row }">
          <span class="color-rail pl-2" :style="{ borderColor: row.colore || '#E2E6EA' }">
            <span class="code-chip">{{ row.codice }}</span>
          </span>
        </template>
        <template #cell-avanzamento="{ row }">
          <div class="flex items-center gap-2">
            <div class="flex-1 h-1.5 rounded-full bg-paper overflow-hidden">
              <div class="h-full bg-brand rounded-full" :style="{ width: (row.avanzamento || 0) + '%' }"></div>
            </div>
            <span class="text-xs text-inksoft w-8 text-right">{{ row.avanzamento || 0 }}%</span>
          </div>
        </template>
        <template #cell-stato="{ row }"><StatusBadge :status="row.stato" /></template>
      </DataTable>
      <PaginationBar :page="page" :total-pages="totalPages" :total="total" :per-page="perPage" @change="goToPage" />

      <ProjectFormModal :open="showCreate" @close="showCreate = false" @saved="onCreated" />
    </div>
  `,
};
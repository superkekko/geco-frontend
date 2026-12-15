import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { tasksApi, TASK_STATUSES } from '../../api/tasks.js';
import { projectsApi } from '../../api/projects.js';
import { usersApi } from '../../api/users.js';
import DataTable from '../../components/DataTable.js';
import SearchInput from '../../components/SearchInput.js';
import PaginationBar from '../../components/PaginationBar.js';
import StatusBadge from '../../components/StatusBadge.js';
import TaskFormModal from './TaskFormModal.js';
import { usePaginatedList } from '../../utils/usePaginatedList.js';

const COLUMNS = [
  { key: 'codice', labelKey: 'common.code', mono: true },
  { key: 'nome', labelKey: 'tasks.one' },
  { key: 'prj_nome', labelKey: 'projects.one' },
  { key: 'assegnatario_nome', labelKey: 'common.assignee' },
  { key: 'avanzamento', labelKey: 'common.progress', class: 'w-40' },
  { key: 'stato', labelKey: 'common.status' },
];

export default {
  name: 'TaskListView',
  components: { DataTable, SearchInput, PaginationBar, StatusBadge, TaskFormModal },
  setup() {
    const router = useRouter();

    const showCreate = ref(false);
    const filters = reactive({ stato: '', id_progetto: '', assegnatario: '' });
    const hideClosed = ref(true);
    const activeFilters = computed(() => ({
      ...filters,
      ...(hideClosed.value ? { exclude_closed: 1 } : {}),
    }));
    const projects = ref([]);
    const users = ref([]);

    const {
      rows: tasks, loading, search, page, total, totalPages, perPage, load, goToPage,
    } = usePaginatedList((f) => tasksApi.list(f), { extraFilters: activeFilters });

    onMounted(async () => {
      const [p, u] = await Promise.all([projectsApi.listAll(), usersApi.listAll()]);
      projects.value = p;
      users.value = u;
      await load();
    });

    function openTask(row) {
      router.push({ name: 'tasks-detail', params: { id: row.id } });
    }

    function onCreated(task) {
      showCreate.value = false;
      router.push({ name: 'tasks-detail', params: { id: task.id } });
    }

    return {
      tasks, loading, search, page, total, totalPages, perPage, goToPage,
      showCreate, filters, hideClosed, projects, users, COLUMNS, TASK_STATUSES, openTask, onCreated,
    };
  },
  template: /* html */ `
    <div>
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h1 class="font-display font-semibold text-xl text-ink">{{ $t('tasks.title') }}</h1>
        <button class="btn btn-primary" @click="showCreate = true">{{ $t('tasks.new') }}</button>
      </div>

      <div class="flex gap-3 mb-4 flex-wrap">
        <SearchInput v-model="search" :placeholder="$t('tasks.searchPlaceholder')" />
        <select v-model="filters.stato" class="field-input max-w-[10rem]">
          <option value="">{{ $t('common.allStatuses') }}</option>
          <option v-for="s in TASK_STATUSES" :key="s" :value="s">{{ $status(s) }}</option>
        </select>
        <select v-model="filters.id_progetto" class="field-input max-w-[14rem]">
          <option value="">{{ $t('tasks.allProjects') }}</option>
          <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.codice }} — {{ p.nome }}</option>
        </select>
        <select v-model="filters.assegnatario" class="field-input max-w-[12rem]">
          <option value="">{{ $t('tasks.allAssignees') }}</option>
          <option v-for="u in users" :key="u.usr_id" :value="u.usr_id">{{ u.name }}</option>
        </select>
        <label class="flex items-center gap-2 text-sm text-inksoft select-none">
          <input type="checkbox" v-model="hideClosed" class="rounded border-border" />
          {{ $t('tasks.hideCompleted') }}
        </label>
      </div>

      <DataTable
        :columns="COLUMNS"
        :rows="tasks"
        :loading="loading"
        :empty-message="$t('tasks.empty')"
        @row-click="openTask"
      >
        <template #cell-avanzamento="{ row }">
          <div class="flex items-center gap-2">
            <div class="flex-1 h-1.5 rounded-full bg-paper overflow-hidden">
              <div class="h-full bg-brand rounded-full" :style="{ width: (row.avanzamento || 0) + '%' }"></div>
            </div>
            <span class="text-xs text-inksoft w-8 text-right">{{ row.avanzamento || 0 }}%</span>
          </div>
        </template>
        <template #cell-assegnatario_nome="{ row }">{{ row.assegnatario_nome || row.assegnatario || '—' }}</template>
        <template #cell-stato="{ row }"><StatusBadge :status="row.stato" /></template>
      </DataTable>
      <PaginationBar :page="page" :total-pages="totalPages" :total="total" :per-page="perPage" @change="goToPage" />

      <TaskFormModal :open="showCreate" @close="showCreate = false" @saved="onCreated" />
    </div>
  `,
};
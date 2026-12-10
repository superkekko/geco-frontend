import { ref, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { tasksApi, TASK_STATUSES } from '../../api/tasks.js';
import { usersApi } from '../../api/users.js';
import StatusBadge from '../../components/StatusBadge.js';
import NoteList from '../../components/NoteList.js';
import FileList from '../../components/FileList.js';
import WatcherList from '../../components/WatcherList.js';
import ConfirmDialog from '../../components/ConfirmDialog.js';
import TaskFormModal from './TaskFormModal.js';

const TABS = [
  { key: 'info', labelKey: 'common.info' },
  { key: 'children', labelKey: 'tasks.children' },
  { key: 'issues', labelKey: 'tasks.linkedIssues' },
  { key: 'notes', labelKey: 'common.notes' },
  { key: 'files', labelKey: 'common.files' },
  { key: 'watchers', labelKey: 'tasks.watchers' },
];

export default {
  name: 'TaskDetailView',
  components: { StatusBadge, NoteList, FileList, WatcherList, ConfirmDialog, TaskFormModal },
  props: {
    id: { type: Number, required: true },
  },
  setup(props) {
    const router = useRouter();

    const task = ref(null);
    const users = ref([]);
    const loading = ref(true);
    const activeTab = ref('info');

    const showEdit = ref(false);
    const showDelete = ref(false);
    const deleting = ref(false);
    const savingNote = ref(false);
    const savingWatcher = ref(false);

    async function load() {
      loading.value = true;
      try {
        [task.value, users.value] = await Promise.all([tasksApi.get(props.id), usersApi.listAll()]);
      } finally {
        loading.value = false;
      }
    }

    onMounted(load);
    watch(() => props.id, load);

    function onEdited(updated) {
      task.value = { ...task.value, ...updated };
      showEdit.value = false;
    }

    async function onDelete() {
      deleting.value = true;
      try {
        await tasksApi.remove(props.id);
        router.push({ name: 'tasks-list' });
      } finally {
        deleting.value = false;
        showDelete.value = false;
      }
    }

    async function onChangeStatus(stato) {
      task.value = await tasksApi.changeStatus(props.id, stato);
    }

    async function onAddNote(text) {
      savingNote.value = true;
      try {
        const note = await tasksApi.addNote(props.id, text);
        task.value.notes.unshift(note);
      } finally {
        savingNote.value = false;
      }
    }
    async function onEditNote({ noteId, nota }) {
      await tasksApi.editNote(props.id, noteId, nota);
      const n = task.value.notes.find((x) => x.id === noteId);
      if (n) n.nota = nota;
    }
    async function onDeleteNote(noteId) {
      await tasksApi.deleteNote(props.id, noteId);
      task.value.notes = task.value.notes.filter((x) => x.id !== noteId);
    }

    async function onAddWatcher(username) {
      savingWatcher.value = true;
      try {
        await tasksApi.addWatcher(props.id, username);
        task.value.watchers.push(username);
      } finally {
        savingWatcher.value = false;
      }
    }
    async function onRemoveWatcher(username) {
      savingWatcher.value = true;
      try {
        await tasksApi.removeWatcher(props.id, username);
        task.value.watchers = task.value.watchers.filter((u) => u !== username);
      } finally {
        savingWatcher.value = false;
      }
    }

    return {
      TABS, task, users, loading, activeTab, TASK_STATUSES,
      showEdit, showDelete, deleting, savingNote, savingWatcher,
      onEdited, onDelete, onChangeStatus,
      onAddNote, onEditNote, onDeleteNote, onAddWatcher, onRemoveWatcher,
    };
  },
  template: /* html */ `
    <div v-if="loading" class="text-sm text-inksoft">{{ $t('common.loading') }}</div>

    <div v-else-if="task">
      <div class="flex items-start justify-between mb-6">
        <div>
          <router-link to="/tasks" class="text-sm text-inksoft hover:text-brand">{{ $t('tasks.back') }}</router-link>
          <div class="flex items-center gap-3 mt-1">
            <h1 class="font-display font-semibold text-xl text-ink">{{ task.nome }}</h1>
            <StatusBadge :status="task.stato" />
            <span v-if="task.milestone" class="code-chip">{{ $t('tasks.milestone') }}</span>
          </div>
          <p class="text-sm text-inksoft mt-0.5">
            <span class="code-chip">{{ task.codice }}</span>
            <span v-if="task.project"> · {{ task.project.codice }} — {{ task.project.nome }}</span>
          </p>
        </div>

        <div class="flex items-center gap-2">
          <select
            class="field-input w-auto text-sm"
            :value="task.stato"
            @change="onChangeStatus($event.target.value)"
          >
            <option v-for="s in TASK_STATUSES" :key="s" :value="s">{{ $status(s) }}</option>
          </select>
          <button class="btn btn-secondary" @click="showEdit = true">{{ $t('common.edit') }}</button>
          <button class="btn btn-danger" @click="showDelete = true">{{ $t('common.delete') }}</button>
        </div>
      </div>

      <div class="border-b border-border mb-5 flex gap-5">
        <button
          v-for="tab in TABS" :key="tab.key"
          class="pb-2.5 text-sm font-medium border-b-2 -mb-px transition-colors"
          :class="activeTab === tab.key ? 'border-brand text-brand' : 'border-transparent text-inksoft hover:text-ink'"
          @click="activeTab = tab.key"
        >{{ $t(tab.labelKey) }}</button>
      </div>

      <!-- Tab: Informazioni -->
      <div v-if="activeTab === 'info'" class="card p-5 max-w-xl">
        <dl class="grid grid-cols-2 gap-y-3 text-sm">
          <dt class="text-inksoft">{{ $t('common.assignee') }}</dt><dd>{{ task.assegnatario_nome || task.assegnatario || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('tasks.startDate') }}</dt><dd>{{ task.data_inizio || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('tasks.endDate') }}</dt><dd>{{ task.data_fine || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('tasks.completedOn') }}</dt><dd>{{ task.data_completamento || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('common.progress') }}</dt><dd>{{ task.avanzamento || 0 }}%</dd>
        </dl>
        <div v-if="task.dettagli" class="mt-4 pt-4 border-t border-border">
          <p class="text-xs text-inksoft mb-1">{{ $t('common.details') }}</p>
          <p class="text-sm whitespace-pre-wrap">{{ task.dettagli }}</p>
        </div>
      </div>

      <!-- Tab: Task figlie -->
      <div v-else-if="activeTab === 'children'">
        <p v-if="!task.subtasks?.length" class="text-sm text-inksoft">{{ $t('tasks.noChildren') }}</p>
        <ul class="space-y-2">
          <router-link
            v-for="s in task.subtasks" :key="s.id" :to="'/tasks/' + s.id"
            class="card p-3.5 flex items-center justify-between hover:border-brand/40 transition-colors"
          >
            <div>
              <p class="text-sm font-medium text-ink">{{ s.nome }}</p>
              <p class="text-xs text-inksoft font-mono">{{ s.codice }}</p>
            </div>
            <StatusBadge :status="s.stato" />
          </router-link>
        </ul>
      </div>

      <!-- Tab: Issue collegate -->
      <div v-else-if="activeTab === 'issues'">
        <p v-if="!task.issues?.length" class="text-sm text-inksoft">{{ $t('projects.noIssues') }}</p>
        <ul class="space-y-2">
          <router-link
            v-for="i in task.issues" :key="i.id" :to="'/issues/' + i.id"
            class="card p-3.5 flex items-center justify-between hover:border-brand/40 transition-colors"
          >
            <div>
              <p class="text-sm font-medium text-ink">{{ i.nome }}</p>
              <p class="text-xs text-inksoft font-mono">{{ i.codice }}</p>
            </div>
            <StatusBadge :status="i.stato" />
          </router-link>
        </ul>
      </div>

      <!-- Tab: Note -->
      <div v-else-if="activeTab === 'notes'" class="max-w-2xl">
        <NoteList :notes="task.notes" :busy="savingNote" @add="onAddNote" @edit="onEditNote" @delete="onDeleteNote" />
      </div>

      <!-- Tab: Allegati -->
      <div v-else-if="activeTab === 'files'" class="max-w-2xl">
        <FileList reference="task" :id-reference="id" />
      </div>

      <!-- Tab: Osservatori -->
      <div v-else-if="activeTab === 'watchers'" class="max-w-md">
        <WatcherList
          :watchers="task.watchers"
          :users="users"
          :busy="savingWatcher"
          @add="onAddWatcher"
          @remove="onRemoveWatcher"
        />
      </div>

      <TaskFormModal :open="showEdit" :task="task" @close="showEdit = false" @saved="onEdited" />

      <ConfirmDialog
        :open="showDelete"
        :title="$t('tasks.deleteTitle')"
        :message="$t('common.irreversible')"
        :confirm-label="$t('common.delete')"
        danger
        :loading="deleting"
        @confirm="onDelete"
        @close="showDelete = false"
      />
    </div>
  `,
};
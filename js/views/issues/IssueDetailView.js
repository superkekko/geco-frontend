import { ref, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { issuesApi, ISSUE_STATUSES } from '../../api/issues.js';
import { usersApi } from '../../api/users.js';
import StatusBadge from '../../components/StatusBadge.js';
import NoteList from '../../components/NoteList.js';
import FileList from '../../components/FileList.js';
import WatcherList from '../../components/WatcherList.js';
import ConfirmDialog from '../../components/ConfirmDialog.js';
import IssueFormModal from './IssueFormModal.js';
import { ApiError } from '../../api/http.js';
import { t } from '../../i18n/index.js';

const TABS = [
  { key: 'info', labelKey: 'common.info' },
  { key: 'children', labelKey: 'issues.children' },
  { key: 'notes', labelKey: 'common.notes' },
  { key: 'files', labelKey: 'common.files' },
  { key: 'watchers', labelKey: 'tasks.watchers' },
];

export default {
  name: 'IssueDetailView',
  components: { StatusBadge, NoteList, FileList, WatcherList, ConfirmDialog, IssueFormModal },
  props: {
    id: { type: Number, required: true },
  },
  setup(props) {
    const router = useRouter();

    const issue = ref(null);
    const users = ref([]);
    const loading = ref(true);
    const activeTab = ref('info');

    const showEdit = ref(false);
    const showDelete = ref(false);
    const deleting = ref(false);
    const deleteError = ref('');
    const savingNote = ref(false);
    const savingWatcher = ref(false);

    async function load() {
      loading.value = true;
      try {
        [issue.value, users.value] = await Promise.all([issuesApi.get(props.id), usersApi.listAll()]);
      } finally {
        loading.value = false;
      }
    }

    onMounted(load);
    watch(() => props.id, load);

    function onEdited(updated) {
      issue.value = { ...issue.value, ...updated };
      showEdit.value = false;
    }

    async function onDelete() {
      deleting.value = true;
      deleteError.value = '';
      try {
        await issuesApi.remove(props.id);
        router.push({ name: 'issues-list' });
      } catch (e) {
        // Il BE risponde 400 se la issue ha sub-issue collegate
        deleteError.value = e instanceof ApiError ? e.message : t('common.unexpectedError');
      } finally {
        deleting.value = false;
      }
    }

    async function onChangeStatus(stato) {
      issue.value = await issuesApi.changeStatus(props.id, stato);
    }

    async function onAddNote(text) {
      savingNote.value = true;
      try {
        const note = await issuesApi.addNote(props.id, text);
        issue.value.notes.unshift(note);
      } finally {
        savingNote.value = false;
      }
    }
    async function onEditNote({ noteId, nota }) {
      await issuesApi.editNote(props.id, noteId, nota);
      const n = issue.value.notes.find((x) => x.id === noteId);
      if (n) n.nota = nota;
    }
    async function onDeleteNote(noteId) {
      await issuesApi.deleteNote(props.id, noteId);
      issue.value.notes = issue.value.notes.filter((x) => x.id !== noteId);
    }

    async function onAddWatcher(username) {
      savingWatcher.value = true;
      try {
        await issuesApi.addWatcher(props.id, username);
        issue.value.watchers.push(username);
      } finally {
        savingWatcher.value = false;
      }
    }
    async function onRemoveWatcher(username) {
      savingWatcher.value = true;
      try {
        await issuesApi.removeWatcher(props.id, username);
        issue.value.watchers = issue.value.watchers.filter((u) => u !== username);
      } finally {
        savingWatcher.value = false;
      }
    }

    return {
      TABS, issue, users, loading, activeTab, ISSUE_STATUSES,
      showEdit, showDelete, deleting, deleteError, savingNote, savingWatcher,
      onEdited, onDelete, onChangeStatus,
      onAddNote, onEditNote, onDeleteNote, onAddWatcher, onRemoveWatcher,
    };
  },
  template: /* html */ `
    <div v-if="loading" class="text-sm text-inksoft">{{ $t('common.loading') }}</div>

    <div v-else-if="issue">
      <div class="flex items-start justify-between mb-6">
        <div>
          <router-link to="/issues" class="text-sm text-inksoft hover:text-brand">{{ $t('issues.back') }}</router-link>
          <div class="flex items-center gap-3 mt-1">
            <h1 class="font-display font-semibold text-xl text-ink">{{ issue.nome }}</h1>
            <StatusBadge :status="issue.stato" />
          </div>
          <p class="text-sm text-inksoft mt-0.5">
            <span class="code-chip">{{ issue.codice }}</span>
            <span v-if="issue.project"> · {{ issue.project.codice }} — {{ issue.project.nome }}</span>
            <span v-if="issue.task"> · task {{ issue.task.codice }}</span>
          </p>
        </div>

        <div class="flex items-center gap-2">
          <select
            class="field-input w-auto text-sm"
            :value="issue.stato"
            @change="onChangeStatus($event.target.value)"
          >
            <option v-for="s in ISSUE_STATUSES" :key="s" :value="s">{{ $status(s) }}</option>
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
          <dt class="text-inksoft">{{ $t('common.assignee') }}</dt><dd>{{ issue.assegnatario_nome || issue.assegnatario || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('issues.dueDate') }}</dt><dd>{{ issue.data_scadenza || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('tasks.completedOn') }}</dt><dd>{{ issue.data_completamento || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('issues.linkedTask') }}</dt>
          <dd>
            <router-link v-if="issue.task" :to="'/tasks/' + issue.task.id" class="text-brand hover:underline">
              {{ issue.task.codice }} — {{ issue.task.nome }}
            </router-link>
            <span v-else>—</span>
          </dd>
          <dt class="text-inksoft">{{ $t('issues.parent') }}</dt>
          <dd>
            <router-link v-if="issue.padre" :to="'/issues/' + issue.padre.id" class="text-brand hover:underline">
              {{ issue.padre.codice }} — {{ issue.padre.nome }}
            </router-link>
            <span v-else>—</span>
          </dd>
        </dl>
        <div v-if="issue.dettagli" class="mt-4 pt-4 border-t border-border">
          <p class="text-xs text-inksoft mb-1">{{ $t('common.details') }}</p>
          <p class="text-sm whitespace-pre-wrap">{{ issue.dettagli }}</p>
        </div>
      </div>

      <!-- Tab: Issue figlie -->
      <div v-else-if="activeTab === 'children'">
        <p v-if="!issue.subissues?.length" class="text-sm text-inksoft">{{ $t('issues.noSubissues') }}</p>
        <ul class="space-y-2">
          <router-link
            v-for="s in issue.subissues" :key="s.id" :to="'/issues/' + s.id"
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

      <!-- Tab: Note -->
      <div v-else-if="activeTab === 'notes'" class="max-w-2xl">
        <NoteList :notes="issue.notes" :busy="savingNote" @add="onAddNote" @edit="onEditNote" @delete="onDeleteNote" />
      </div>

      <!-- Tab: Allegati -->
      <div v-else-if="activeTab === 'files'" class="max-w-2xl">
        <FileList reference="issue" :id-reference="id" />
      </div>

      <!-- Tab: Osservatori -->
      <div v-else-if="activeTab === 'watchers'" class="max-w-md">
        <WatcherList
          :watchers="issue.watchers"
          :users="users"
          :busy="savingWatcher"
          @add="onAddWatcher"
          @remove="onRemoveWatcher"
        />
      </div>

      <IssueFormModal :open="showEdit" :issue="issue" @close="showEdit = false" @saved="onEdited" />

      <ConfirmDialog
        :open="showDelete"
        :title="$t('issues.deleteTitle')"
        :message="deleteError || $t('common.irreversible')"
        :confirm-label="$t('common.delete')"
        danger
        :loading="deleting"
        @confirm="onDelete"
        @close="showDelete = false; deleteError = ''"
      />
    </div>
  `,
};
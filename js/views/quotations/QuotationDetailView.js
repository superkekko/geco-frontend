import { ref, reactive, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { quotationsApi, QUOTATION_STATUSES } from '../../api/quotations.js';
import StatusBadge from '../../components/StatusBadge.js';
import NoteList from '../../components/NoteList.js';
import FileList from '../../components/FileList.js';
import ConfirmDialog from '../../components/ConfirmDialog.js';
import QuotationFormModal from './QuotationFormModal.js';
import ProjectFormModal from '../projects/ProjectFormModal.js';
import { formatMoney } from '../../utils/format.js';

const TABS = [
  { key: 'info', labelKey: 'common.info' },
  { key: 'activities', labelKey: 'quotations.activities' },
  { key: 'notes', labelKey: 'common.notes' },
  { key: 'files', labelKey: 'common.files' },
];

export default {
  name: 'QuotationDetailView',
  components: { StatusBadge, NoteList, FileList, ConfirmDialog, QuotationFormModal, ProjectFormModal },
  props: {
    id: { type: Number, required: true },
  },
  setup(props) {
    const router = useRouter();

    const quotation = ref(null);
    const loading = ref(true);
    const activeTab = ref('info');

    const showEdit = ref(false);
    const showDelete = ref(false);
    const deleting = ref(false);
    const savingNote = ref(false);

    const newActivity = reactive({ descrizione: '', data_scadenza: '' });

    async function load() {
      loading.value = true;
      try {
        quotation.value = await quotationsApi.get(props.id);
      } finally {
        loading.value = false;
      }
    }

    onMounted(load);
    watch(() => props.id, load);

    function onEdited(updated) {
      quotation.value = { ...quotation.value, ...updated };
      showEdit.value = false;
    }

    async function onDelete() {
      deleting.value = true;
      try {
        await quotationsApi.remove(props.id);
        router.push({ name: 'quotations-list' });
      } finally {
        deleting.value = false;
        showDelete.value = false;
      }
    }

    async function onChangeStatus(stato) {
      quotation.value = await quotationsApi.changeStatus(props.id, stato);
    }

    async function addActivity() {
      if (!newActivity.descrizione.trim()) return;
      const activity = await quotationsApi.addActivity(props.id, {
        descrizione: newActivity.descrizione,
        data_scadenza: newActivity.data_scadenza || null,
      });
      quotation.value.activities.unshift(activity);
      newActivity.descrizione = '';
      newActivity.data_scadenza = '';
    }

    async function toggleActivity(activity) {
      const updated = await quotationsApi.editActivity(props.id, activity.id, {
        completata: activity.completata ? 0 : 1,
      });
      Object.assign(activity, updated);
    }

    async function deleteActivity(activityId) {
      await quotationsApi.deleteActivity(props.id, activityId);
      quotation.value.activities = quotation.value.activities.filter((a) => a.id !== activityId);
    }

    async function onAddNote(text) {
      savingNote.value = true;
      try {
        const note = await quotationsApi.addNote(props.id, text);
        quotation.value.notes.unshift(note);
      } finally {
        savingNote.value = false;
      }
    }
    async function onEditNote({ noteId, nota }) {
      await quotationsApi.editNote(props.id, noteId, nota);
      const n = quotation.value.notes.find((x) => x.id === noteId);
      if (n) n.nota = nota;
    }
    async function onDeleteNote(noteId) {
      await quotationsApi.deleteNote(props.id, noteId);
      quotation.value.notes = quotation.value.notes.filter((x) => x.id !== noteId);
    }

    function formatCurrency(value) {
      if (value === null || value === undefined || value === '') return '—';
      return formatMoney(value);
    }
    
    function formatPercent(value, decimals = 0) {
	  if (value === null || value === undefined) return '—';
	  const n = Number(value);
	  return `${n.toFixed(decimals)}%`;
	}

    const isClosed = computed(() => ['Vinta', 'Persa'].includes(quotation.value?.stato));
    const isWon = computed(() => quotation.value?.stato === 'Vinta');

    const showCreateProject = ref(false);

    // Pre-valorizza il nuovo progetto con i dati già disponibili dal preventivo
    // vinto; il resto (codice, manager, stato...) va comunque scelto dall'utente.
    const projectPrefill = computed(() => {
      if (!quotation.value) return null;
      return {
        nome: quotation.value.nome,
        client_id: quotation.value.client_id,
        dettagli: quotation.value.dettagli || '',
        data_apertura: new Date().toISOString().slice(0, 10),
        bc_ricavo: quotation.value.importo ?? '',
        venditore: quotation.value.assegnatario || '',
      };
    });

    function onProjectCreated(project) {
      showCreateProject.value = false;
      router.push('/projects/' + project.id);
    }

    return {
      TABS, quotation, loading, activeTab, QUOTATION_STATUSES, isClosed, isWon,
      showEdit, showDelete, deleting, savingNote, newActivity,
      showCreateProject, projectPrefill, onProjectCreated,
      onEdited, onDelete, onChangeStatus,
      addActivity, toggleActivity, deleteActivity,
      onAddNote, onEditNote, onDeleteNote, formatCurrency, formatPercent
    };
  },
  template: /* html */ `
    <div v-if="loading" class="text-sm text-inksoft">{{ $t('common.loading') }}</div>

    <div v-else-if="quotation">
      <div class="flex items-start justify-between mb-6">
        <div>
          <router-link to="/quotations" class="text-sm text-inksoft hover:text-brand">{{ $t('quotations.back') }}</router-link>
          <div class="flex items-center gap-3 mt-1">
            <h1 class="font-display font-semibold text-xl text-ink">{{ quotation.nome }}</h1>
            <StatusBadge :status="quotation.stato" />
          </div>
          <p class="text-sm text-inksoft mt-0.5">
            <span class="code-chip">{{ quotation.codice }}</span>
            · {{ quotation.intestazione }}
          </p>
        </div>

        <div class="flex items-center gap-2">
          <select
            class="field-input w-auto text-sm"
            :value="quotation.stato"
            @change="onChangeStatus($event.target.value)"
          >
            <option v-for="s in QUOTATION_STATUSES" :key="s" :value="s">{{ $status(s) }}</option>
          </select>
          <button v-if="isWon" class="btn btn-primary" @click="showCreateProject = true">{{ $t('quotations.createProject') }}</button>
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
          <dt class="text-inksoft">{{ $t('common.client') }}</dt><dd>{{ quotation.intestazione }}</dd>
          <dt class="text-inksoft">{{ $t('common.assignee') }}</dt><dd>{{ quotation.assegnatario_nome || quotation.assegnatario || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('common.amount') }}</dt><dd>{{ formatCurrency(quotation.importo) }}</dd>
          <dt class="text-inksoft">{{ $t('quotations.reliability') }}</dt><dd>{{ formatPercent(quotation.affidabilita) }}</dd>
          <dt class="text-inksoft">{{ $t('quotations.expectedClose') }}</dt><dd>{{ quotation.data_chiusura || '—' }}</dd>
        </dl>
        <div v-if="quotation.dettagli" class="mt-4 pt-4 border-t border-border">
          <p class="text-xs text-inksoft mb-1">{{ $t('common.details') }}</p>
          <p class="text-sm whitespace-pre-wrap">{{ quotation.dettagli }}</p>
        </div>
      </div>

      <!-- Tab: Attività -->
      <div v-else-if="activeTab === 'activities'" class="max-w-2xl space-y-4">
        <div class="flex gap-2">
          <input v-model="newActivity.descrizione" type="text" :placeholder="$t('quotations.newActivity')" class="field-input" @keydown.enter="addActivity" />
          <input v-model="newActivity.data_scadenza" type="date" class="field-input max-w-[10rem]" />
          <button class="btn btn-primary" :disabled="!newActivity.descrizione.trim()" @click="addActivity">{{ $t('common.add') }}</button>
        </div>

        <p v-if="!quotation.activities.length" class="text-sm text-inksoft">{{ $t('quotations.noActivities') }}</p>

        <ul class="space-y-2">
          <li
            v-for="a in quotation.activities" :key="a.id"
            class="card p-3 flex items-center gap-3"
            :class="a.scaduta && !a.completata ? 'border-danger/40' : ''"
          >
            <input type="checkbox" :checked="!!a.completata" class="accent-brand w-4 h-4" @change="toggleActivity(a)" />
            <div class="flex-1 min-w-0">
              <p class="text-sm" :class="a.completata ? 'line-through text-inksoft' : 'text-ink'">{{ a.descrizione }}</p>
              <p v-if="a.data_scadenza" class="text-xs" :class="a.scaduta && !a.completata ? 'text-danger' : 'text-inksoft'">
                {{ $t('quotations.due') }}: {{ a.data_scadenza }}
              </p>
            </div>
            <button class="text-xs text-inksoft hover:text-danger" @click="deleteActivity(a.id)">{{ $t('common.delete') }}</button>
          </li>
        </ul>
      </div>

      <!-- Tab: Note -->
      <div v-else-if="activeTab === 'notes'" class="max-w-2xl">
        <NoteList :notes="quotation.notes" :busy="savingNote" @add="onAddNote" @edit="onEditNote" @delete="onDeleteNote" />
      </div>

      <!-- Tab: Allegati -->
      <div v-else-if="activeTab === 'files'" class="max-w-2xl">
        <FileList reference="quotation" :id-reference="id" />
      </div>

      <QuotationFormModal :open="showEdit" :quotation="quotation" @close="showEdit = false" @saved="onEdited" />

      <ProjectFormModal
        :open="showCreateProject"
        :initial="projectPrefill"
        @close="showCreateProject = false"
        @saved="onProjectCreated"
      />

      <ConfirmDialog
        :open="showDelete"
        :title="$t('quotations.deleteTitle')"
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
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { clientsApi } from '../../api/clients.js';
import StatusBadge from '../../components/StatusBadge.js';
import NoteList from '../../components/NoteList.js';
import FileList from '../../components/FileList.js';
import ConfirmDialog from '../../components/ConfirmDialog.js';
import ClientFormModal from './ClientFormModal.js';
import ClientPersonModal from './ClientPersonModal.js';
import { formatCurrency } from '../../utils/format.js';

const TABS = [
  { key: 'info', labelKey: 'common.info' },
  { key: 'persons', labelKey: 'clients.persons' },
  { key: 'notes', labelKey: 'common.notes' },
  { key: 'files', labelKey: 'common.files' },
  { key: 'projects', labelKey: 'projects.title' },
  { key: 'invoices', labelKey: 'clients.invoices' },
];

export default {
  name: 'ClientDetailView',
  components: { StatusBadge, NoteList, FileList, ConfirmDialog, ClientFormModal, ClientPersonModal },
  props: {
    id: { type: Number, required: true },
  },
  setup(props) {
    const router = useRouter();

    const client = ref(null);
    const loading = ref(true);
    const activeTab = ref('info');

    const showEdit = ref(false);
    const showDelete = ref(false);
    const deleting = ref(false);

    const personModal = ref({ open: false, person: null });
    const savingNote = ref(false);

    async function load() {
      loading.value = true;
      try {
        client.value = await clientsApi.get(props.id);
      } finally {
        loading.value = false;
      }
    }

    onMounted(load);
    watch(() => props.id, load);

    function onEdited(updated) {
      client.value = { ...client.value, ...updated };
      showEdit.value = false;
    }

    async function onDelete() {
      deleting.value = true;
      try {
        await clientsApi.remove(props.id);
        router.push({ name: 'clients-list' });
      } finally {
        deleting.value = false;
        showDelete.value = false;
      }
    }

    async function onChangeStatus(status) {
      client.value = await clientsApi.changeStatus(props.id, status);
    }

    function openNewPerson() {
      personModal.value = { open: true, person: null };
    }
    function openEditPerson(person) {
      personModal.value = { open: true, person };
    }
    async function onPersonSaved() {
      personModal.value.open = false;
      await load();
    }
    async function onDeletePerson(personId) {
      await clientsApi.deletePerson(props.id, personId);
      await load();
    }

    async function onAddNote(text) {
      savingNote.value = true;
      try {
        const note = await clientsApi.addNote(props.id, text);
        client.value.notes.unshift(note);
      } finally {
        savingNote.value = false;
      }
    }
    async function onEditNote({ noteId, nota }) {
      await clientsApi.editNote(props.id, noteId, nota);
      const n = client.value.notes.find((x) => x.id === noteId);
      if (n) n.nota = nota;
    }
    async function onDeleteNote(noteId) {
      await clientsApi.deleteNote(props.id, noteId);
      client.value.notes = client.value.notes.filter((x) => x.id !== noteId);
    }

    const canDelete = computed(() => client.value?.can_delete);

    return {
      TABS, client, loading, activeTab,
      showEdit, showDelete, deleting, personModal, savingNote, canDelete,
      onEdited, onDelete, onChangeStatus,
      openNewPerson, openEditPerson, onPersonSaved, onDeletePerson,
      onAddNote, onEditNote, onDeleteNote, formatCurrency,
    };
  },
  template: /* html */ `
    <div v-if="loading" class="text-sm text-inksoft">{{ $t('common.loading') }}</div>

    <div v-else-if="client">
      <!-- Header -->
      <div class="flex items-start justify-between mb-6">
        <div>
          <div class="flex items-center gap-2 mb-1">
            <router-link to="/clients" class="text-sm text-inksoft hover:text-brand">{{ $t('clients.back') }}</router-link>
          </div>
          <div class="flex items-center gap-3">
            <h1 class="font-display font-semibold text-xl text-ink">{{ client.intestazione }}</h1>
            <StatusBadge :status="client.status" />
          </div>
          <p class="text-sm text-inksoft mt-0.5 font-mono">{{ client.piva }}</p>
        </div>

        <div class="flex items-center gap-2">
          <select
            class="field-input w-auto text-sm"
            :value="client.status"
            @change="onChangeStatus($event.target.value)"
          >
            <option value="attivo">{{ $status('attivo') }}</option>
            <option value="sospeso">{{ $status('sospeso') }}</option>
          </select>
          <button class="btn btn-secondary" @click="showEdit = true">{{ $t('common.edit') }}</button>
          <button
            class="btn btn-danger"
            :disabled="!canDelete"
            :title="canDelete ? '' : $t('clients.deleteBlocked')"
            @click="showDelete = true"
          >{{ $t('common.delete') }}</button>
        </div>
      </div>

      <!-- Tabs -->
      <div class="border-b border-border mb-5 flex gap-5">
        <button
          v-for="tab in TABS" :key="tab.key"
          class="pb-2.5 text-sm font-medium border-b-2 -mb-px transition-colors"
          :class="activeTab === tab.key ? 'border-brand text-brand' : 'border-transparent text-inksoft hover:text-ink'"
          @click="activeTab = tab.key"
        >{{ $t(tab.labelKey) }}</button>
      </div>

      <!-- Tab: Informazioni -->
      <div v-if="activeTab === 'info'" class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div class="card p-5">
          <p class="text-xs text-brand font-semibold mb-2 uppercase tracking-wide">{{ $t('clients.registry') }}</p>
          <dl class="grid grid-cols-[auto_1fr] gap-y-3 gap-x-3 text-sm">
            <dt class="text-inksoft">{{ $t('clients.taxCode') }}</dt><dd>{{ client.cf || '—' }}</dd>
            <dt class="text-inksoft">{{ $t('clients.seat') }}</dt><dd>{{ client.sede || '—' }}</dd>
            <dt class="text-inksoft">{{ $t('common.phone') }}</dt><dd>{{ client.telefono || '—' }}</dd>
            <dt class="text-inksoft">{{ $t('common.email') }}</dt><dd class="break-all">{{ client.mail || '—' }}</dd>
            <dt class="text-inksoft">{{ $t('clients.pec') }}</dt><dd class="break-all">{{ client.pec || '—' }}</dd>
          </dl>
        </div>

        <div class="card p-5">
          <p class="text-xs text-brand font-semibold mb-2 uppercase tracking-wide">{{ $t('clients.management') }}</p>
          <dl class="grid grid-cols-[auto_1fr] gap-y-3 gap-x-3 text-sm">
            <dt class="text-inksoft">{{ $t('common.assignee') }}</dt><dd>{{ client.assegnatario_nome || client.assegnatario || '—' }}</dd>
            <dt class="text-inksoft">{{ $t('clients.supervisorShort') }}</dt><dd>{{ client.supervisor_nome || client.supervisor || '—' }}</dd>
          </dl>
          <div v-if="client.dettagli" class="mt-4 pt-4 border-t border-border">
            <p class="text-xs text-inksoft mb-1">{{ $t('clients.registryNotes') }}</p>
            <p class="text-sm whitespace-pre-wrap">{{ client.dettagli }}</p>
          </div>
        </div>

        <div class="card p-5 bg-brand-dark text-white">
          <p class="text-xs text-brand-light font-semibold mb-3 uppercase tracking-wide">{{ $t('clients.summary') }}</p>
          <div class="grid grid-cols-3 gap-3">
            <button class="text-left rounded-lg bg-white/10 hover:bg-white/15 transition-colors p-3" @click="activeTab = 'projects'">
              <div class="text-2xl font-display font-semibold text-accent">{{ client.projects.length }}</div>
              <div class="text-xs text-brand-light mt-0.5">{{ $t('projects.title') }}</div>
            </button>
            <button class="text-left rounded-lg bg-white/10 hover:bg-white/15 transition-colors p-3" @click="activeTab = 'invoices'">
              <div class="text-2xl font-display font-semibold text-accent">{{ client.invoices.length }}</div>
              <div class="text-xs text-brand-light mt-0.5">{{ $t('clients.invoices') }}</div>
            </button>
            <button class="text-left rounded-lg bg-white/10 hover:bg-white/15 transition-colors p-3" @click="activeTab = 'persons'">
              <div class="text-2xl font-display font-semibold text-accent">{{ client.persons.length }}</div>
              <div class="text-xs text-brand-light mt-0.5">{{ $t('clients.persons') }}</div>
            </button>
            <button class="text-left rounded-lg bg-white/10 hover:bg-white/15 transition-colors p-3" @click="activeTab = 'notes'">
              <div class="text-2xl font-display font-semibold text-accent">{{ client.notes.length }}</div>
              <div class="text-xs text-brand-light mt-0.5">{{ $t('common.notes') }}</div>
            </button>
            <button class="text-left rounded-lg bg-white/10 hover:bg-white/15 transition-colors p-3" @click="activeTab = 'files'">
              <div class="text-2xl font-display font-semibold text-accent">{{ client.files.length }}</div>
              <div class="text-xs text-brand-light mt-0.5">{{ $t('common.files') }}</div>
            </button>
          </div>
        </div>
      </div>

      <!-- Tab: Contatti -->
      <div v-else-if="activeTab === 'persons'">
        <div class="flex justify-end mb-3">
          <button class="btn btn-primary btn-sm" @click="openNewPerson">{{ $t('clients.newPerson') }}</button>
        </div>
        <p v-if="!client.persons.length" class="text-sm text-inksoft">{{ $t('clients.noPersons') }}</p>
        <ul class="space-y-2">
          <li v-for="p in client.persons" :key="p.id" class="card p-3.5 flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-ink">{{ p.nominativo }} <span v-if="p.posizione" class="text-inksoft font-normal">— {{ p.posizione }}</span></p>
              <p class="text-xs text-inksoft">{{ [p.telefono, p.mail].filter(Boolean).join(' · ') || '—' }}</p>
            </div>
            <div class="flex gap-3">
              <button class="text-xs text-inksoft hover:text-brand" @click="openEditPerson(p)">{{ $t('common.edit') }}</button>
              <button class="text-xs text-inksoft hover:text-danger" @click="onDeletePerson(p.id)">{{ $t('common.delete') }}</button>
            </div>
          </li>
        </ul>
      </div>

      <!-- Tab: Note -->
      <div v-else-if="activeTab === 'notes'" class="max-w-2xl">
        <NoteList :notes="client.notes" :busy="savingNote" @add="onAddNote" @edit="onEditNote" @delete="onDeleteNote" />
      </div>

      <!-- Tab: Allegati -->
      <div v-else-if="activeTab === 'files'" class="max-w-2xl">
        <FileList reference="client" :id-reference="id" />
      </div>

      <!-- Tab: Progetti -->
      <div v-else-if="activeTab === 'projects'">
        <p v-if="!client.projects.length" class="text-sm text-inksoft">{{ $t('clients.noProjects') }}</p>
        <ul class="space-y-2">
          <li v-for="p in client.projects" :key="p.id">
            <router-link :to="{ name: 'projects-detail', params: { id: p.id } }"
              class="card p-3.5 flex items-center justify-between hover:border-brand transition-colors">
              <div>
                <p class="text-sm font-medium text-ink">{{ p.nome }}</p>
                <p class="text-xs text-inksoft font-mono">{{ p.codice }}</p>
              </div>
              <StatusBadge :status="p.stato" />
            </router-link>
          </li>
        </ul>
      </div>

      <!-- Tab: Fatture -->
      <div v-else-if="activeTab === 'invoices'">
        <p v-if="!client.invoices.length" class="text-sm text-inksoft">{{ $t('clients.noInvoices') }}</p>
        <ul class="space-y-2">
          <router-link
            v-for="inv in client.invoices" :key="inv.id" :to="'/invoices/' + inv.id"
            class="card p-3.5 flex items-center justify-between hover:border-brand/40 transition-colors"
          >
            <div>
              <p class="text-sm font-medium text-ink">{{ inv.numero }}</p>
              <p class="text-xs text-inksoft">{{ inv.data_emissione }}</p>
            </div>
            <div class="flex items-center gap-3">
              <span class="text-sm text-ink">{{ formatCurrency(inv.imponibile_totale) }}</span>
              <StatusBadge :status="inv.status" />
            </div>
          </router-link>
        </ul>
      </div>

      <!-- Modali -->
      <ClientFormModal :open="showEdit" :client="client" @close="showEdit = false" @saved="onEdited" />

      <ClientPersonModal
        :open="personModal.open"
        :client-id="id"
        :person="personModal.person"
        @close="personModal.open = false"
        @saved="onPersonSaved"
      />

      <ConfirmDialog
        :open="showDelete"
        :title="$t('clients.deleteTitle')"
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
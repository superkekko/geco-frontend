import { ref, reactive, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { employeesApi, EMPLOYEE_STATUSES } from '../../api/employees.js';
import { usersApi, USER_ROLES } from '../../api/users.js';
import { ROLE_GROUPS, usersInRoles } from '../../utils/roles.js';
import StatusBadge from '../../components/StatusBadge.js';
import NoteList from '../../components/NoteList.js';
import FileList from '../../components/FileList.js';
import ConfirmDialog from '../../components/ConfirmDialog.js';
import EmployeeFormModal from './EmployeeFormModal.js';
import { ApiError } from '../../api/http.js';
import { formatMoney } from '../../utils/format.js';
import { t } from '../../i18n/index.js';

const TABS = [
  { key: 'info', labelKey: 'common.info' },
  { key: 'account', labelKey: 'employees.account' },
  { key: 'studi', labelKey: 'employees.studies' },
  { key: 'certifications', labelKey: 'employees.certifications' },
  { key: 'skills', labelKey: 'employees.skills' },
  { key: 'notes', labelKey: 'common.notes' },
  { key: 'files', labelKey: 'common.files' },
];

export default {
  name: 'EmployeeDetailView',
  components: { StatusBadge, NoteList, FileList, ConfirmDialog, EmployeeFormModal },
  props: {
    id: { type: Number, required: true },
  },
  setup(props) {
    const router = useRouter();

    const employee = ref(null);
    const loading = ref(true);
    const activeTab = ref('info');

    const showEdit = ref(false);
    const showDelete = ref(false);
    const deleting = ref(false);
    const deleteError = ref('');
    const savingNote = ref(false);

    const accountForm = reactive({
      sede: '', scheduler: '', costo: '', ore_lav: '', ferie_annuali: '', permessi_annuali: '', gruppo: [],
    });
    const savingAccount = ref(false);
    const accountErrors = ref([]);
    const users = ref([]);
    const loadingUsers = ref(false);

    // Ripopola il form dell'account collegato a partire dai dati impiegato
    // correnti — usata sia al primo caricamento sia dopo un salvataggio che
    // può aver collegato/scollegato l'account (altrimenti la tab "Account
    // collegato" resta vuota finché non si ricarica la pagina).
    function syncAccountForm(emp) {
      if (!emp?.user_id) return;
      Object.assign(accountForm, {
        sede: emp.sede || '',
        scheduler: emp.scheduler || '',
        costo: emp.costo ?? '',
        ore_lav: emp.ore_lav ?? '',
        ferie_annuali: emp.ferie_annuali ?? '',
        permessi_annuali: emp.permessi_annuali ?? '',
        gruppo: (emp.gruppo || '').split(',').map((g) => g.trim()).filter(Boolean),
      });
    }

    async function load() {
      loading.value = true;
      loadingUsers.value = true;
      try {
        [employee.value, users.value] = await Promise.all([employeesApi.get(props.id), usersApi.listAll()]);
        syncAccountForm(employee.value);
      } finally {
        loading.value = false;
        loadingUsers.value = false;
      }
    }

    onMounted(load);
    watch(() => props.id, load);

    function onEdited(updated) {
      employee.value = { ...employee.value, ...updated };
      syncAccountForm(employee.value);
      showEdit.value = false;
    }

    async function onDelete() {
      deleting.value = true;
      deleteError.value = '';
      try {
        await employeesApi.remove(props.id);
        router.push({ name: 'employees-list' });
      } catch (e) {
        deleteError.value = e instanceof ApiError ? e.message : t('common.unexpectedError');
      } finally {
        deleting.value = false;
      }
    }

    async function onChangeStatus(status) {
      employee.value = await employeesApi.changeStatus(props.id, status);
    }
    
    function formatCurrency(value) {
      if (value === null || value === undefined || value === '') return '—';
      return formatMoney(value);
    }

    async function saveAccount() {
      accountErrors.value = [];
      savingAccount.value = true;
      try {
        employee.value = await employeesApi.updateLinkedUser(props.id, employee.value.user_id, accountForm);
      } catch (e) {
        accountErrors.value = e instanceof ApiError ? [e.message] : [t('common.unexpectedError')];
      } finally {
        savingAccount.value = false;
      }
    }

    async function onAddNote(text) {
      savingNote.value = true;
      try {
        const note = await employeesApi.addNote(props.id, text);
        employee.value.notes.unshift(note);
      } finally {
        savingNote.value = false;
      }
    }
    async function onEditNote({ noteId, nota }) {
      await employeesApi.editNote(props.id, noteId, nota);
      const n = employee.value.notes.find((x) => x.id === noteId);
      if (n) n.nota = nota;
    }
    async function onDeleteNote(noteId) {
      await employeesApi.deleteNote(props.id, noteId);
      employee.value.notes = employee.value.notes.filter((x) => x.id !== noteId);
    }

    const canDelete = computed(() => employee.value?.can_delete);
    const schedulerOptions = computed(() => usersInRoles(users.value, ROLE_GROUPS.PROJECT_SUPERVISOR));

    return {
      TABS, employee, loading, activeTab, EMPLOYEE_STATUSES, USER_ROLES, canDelete,
      showEdit, showDelete, deleting, deleteError, savingNote,
      accountForm, savingAccount, accountErrors, loadingUsers, schedulerOptions,
      onEdited, onDelete, onChangeStatus, saveAccount,
      onAddNote, onEditNote, onDeleteNote, formatCurrency
    };
  },
  template: /* html */ `
    <div v-if="loading" class="text-sm text-inksoft">{{ $t('common.loading') }}</div>

    <div v-else-if="employee">
      <div class="flex items-start justify-between mb-6">
        <div>
          <router-link to="/employees" class="text-sm text-inksoft hover:text-brand">{{ $t('employees.back') }}</router-link>
          <div class="flex items-center gap-3 mt-1">
            <h1 class="font-display font-semibold text-xl text-ink">{{ employee.nominativo }}</h1>
            <StatusBadge :status="employee.status" />
          </div>
          <p class="text-sm text-inksoft mt-0.5">{{ employee.mail || employee.telefono || '' }}</p>
        </div>

        <div class="flex items-center gap-2">
          <select
            class="field-input w-auto text-sm"
            :value="employee.status"
            @change="onChangeStatus($event.target.value)"
          >
            <option v-for="s in EMPLOYEE_STATUSES" :key="s" :value="s">{{ $status(s) }}</option>
          </select>
          <button class="btn btn-secondary" @click="showEdit = true">{{ $t('common.edit') }}</button>
          <button
            class="btn btn-danger"
            :disabled="!canDelete"
            :title="canDelete ? '' : $t('employees.deleteBlocked')"
            @click="showDelete = true"
          >{{ $t('common.delete') }}</button>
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
          <dt class="text-inksoft">{{ $t('clients.taxCode') }}</dt><dd>{{ employee.cf || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('clients.vat') }}</dt><dd>{{ employee.piva || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('employees.address') }}</dt><dd>{{ employee.indirizzo || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('common.phone') }}</dt><dd>{{ employee.telefono || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('tasks.startDate') }}</dt><dd>{{ employee.data_inizio || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('tasks.endDate') }}</dt><dd>{{ employee.data_fine || '—' }}</dd>
          <dt class="text-inksoft">{{ $t('employees.ral') }}</dt><dd>{{ formatCurrency(employee.ral) }}</dd>
        </dl>
        <div v-if="employee.dettagli" class="mt-4 pt-4 border-t border-border">
          <p class="text-xs text-inksoft mb-1">{{ $t('common.details') }}</p>
          <p class="text-sm whitespace-pre-wrap">{{ employee.dettagli }}</p>
        </div>
      </div>

      <!-- Tab: Studi -->
      <div v-else-if="activeTab === 'studi'" class="card p-5 max-w-xl">
        <p v-if="!employee.studi?.length" class="text-sm text-inksoft">{{ $t('employees.noStudies') }}</p>
        <ul v-else class="divide-y divide-border">
          <li v-for="s in employee.studi" :key="s.id" class="py-2.5">
            <p class="text-sm text-ink">{{ s.nome }}</p>
            <p v-if="s.descrizione" class="text-xs text-inksoft">{{ s.descrizione }}</p>
            <p v-if="s.data_inizio" class="text-xs text-inksoft">{{ s.data_inizio }}</p>
          </li>
        </ul>
      </div>

      <!-- Tab: Certificazioni -->
      <div v-else-if="activeTab === 'certifications'" class="card p-5 max-w-xl">
        <p v-if="!employee.certificazioni?.length" class="text-sm text-inksoft">{{ $t('employees.noCertifications') }}</p>
        <ul v-else class="divide-y divide-border">
          <li v-for="c in employee.certificazioni" :key="c.id" class="py-2.5">
            <p class="text-sm text-ink">{{ c.nome }}</p>
            <p class="text-xs text-inksoft">
              {{ c.data_inizio || '—' }} <template v-if="c.data_scadenza"> — {{ $t('employees.expiresOn') }} {{ c.data_scadenza }}</template>
            </p>
          </li>
        </ul>
      </div>

      <!-- Tab: Competenze -->
      <div v-else-if="activeTab === 'skills'" class="card p-5 max-w-xl">
        <p v-if="!employee.competenze?.length" class="text-sm text-inksoft">{{ $t('employees.noSkills') }}</p>
        <ul v-else class="divide-y divide-border">
          <li v-for="c in employee.competenze" :key="c.id" class="py-2.5 flex items-center justify-between">
            <p class="text-sm text-ink">{{ c.nome }}</p>
            <span v-if="c.livello" class="code-chip">{{ $t('skillLevels.' + c.livello) }}</span>
          </li>
        </ul>
      </div>

      <!-- Tab: Account collegato -->
      <div v-else-if="activeTab === 'account'" class="card p-5 max-w-xl">
        <div v-if="!employee.user_id" class="text-sm text-inksoft">
          {{ $t('employees.noAccount') }}
        </div>
        <div v-else class="space-y-3">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="field-label">{{ $t('employees.site') }}</label>
              <input v-model="accountForm.sede" type="text" class="field-input" />
            </div>
            <div>
              <label class="field-label">{{ $t('employees.scheduler') }}</label>
              <select v-model="accountForm.scheduler" class="field-input" :disabled="loadingUsers">
                <option value="">{{ loadingUsers ? $t('common.loading') : $t('common.none') }}</option>
                <option v-for="u in schedulerOptions" :key="u.usr_id" :value="u.usr_id">{{ u.name }}</option>
              </select>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="field-label">{{ $t('employees.hourlyCost') }}</label>
              <NumericInput v-model="accountForm.costo" :decimals="2" placeholder="0" />
            </div>
            <div>
              <label class="field-label">{{ $t('employees.dailyHours') }}</label>
              <NumericInput v-model="accountForm.ore_lav" :decimals="2" placeholder="0" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="field-label">{{ $t('employees.annualLeave') }}</label>
              <NumericInput v-model="accountForm.ferie_annuali" :decimals="0" placeholder="0" />
            </div>
            <div>
              <label class="field-label">{{ $t('employees.annualPermits') }}</label>
              <NumericInput v-model="accountForm.permessi_annuali" :decimals="2" placeholder="0" />
            </div>
          </div>
          <div>
            <label class="field-label">{{ $t('employees.roles') }}</label>
            <select v-model="accountForm.gruppo" multiple class="field-input h-32">
              <option v-for="r in USER_ROLES" :key="r" :value="r">{{ r }}</option>
            </select>
          </div>

          <ul v-if="accountErrors.length" class="space-y-0.5">
            <li v-for="(err, i) in accountErrors" :key="i" class="field-error">{{ err }}</li>
          </ul>

          <div class="flex justify-end">
            <button class="btn btn-primary" :disabled="savingAccount" @click="saveAccount">
              {{ savingAccount ? $t('common.saving') : $t('employees.saveAccount') }}
            </button>
          </div>
        </div>
      </div>

      <!-- Tab: Note -->
      <div v-else-if="activeTab === 'notes'" class="max-w-2xl">
        <NoteList :notes="employee.notes" :busy="savingNote" @add="onAddNote" @edit="onEditNote" @delete="onDeleteNote" />
      </div>

      <!-- Tab: Allegati -->
      <div v-else-if="activeTab === 'files'" class="max-w-2xl">
        <FileList reference="employee" :id-reference="id" />
      </div>

      <EmployeeFormModal :open="showEdit" :employee="employee" @close="showEdit = false" @saved="onEdited" />

      <ConfirmDialog
        :open="showDelete"
        :title="$t('employees.deleteTitle')"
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
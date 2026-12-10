import { reactive, watch, ref, computed } from 'vue';
import Modal from '../../components/Modal.js';
import { projectsApi, PROJECT_STATUSES } from '../../api/projects.js';
import { clientsApi } from '../../api/clients.js';
import { usersApi } from '../../api/users.js';
import { ApiError } from '../../api/http.js';
import { ROLE_GROUPS, usersInRoles } from '../../utils/roles.js';
import { t } from '../../i18n/index.js';

const EMPTY_FORM = () => ({
  codice: '', nome: '', client_id: '', tipologia: '', stato: '', dettagli: '',
  data_apertura: '', data_chiusura: '',
  manager: '', supervisor: '', pmo: '', tecnico: '', venditore: '',
  avanzamento: 0, bc_ricavo: '', bc_costo: '',
});

// Campi che non vanno mai inviati vuoti al BE (stringa vuota != assenza campo,
// e per date/numerici il BE può rifiutarli o interpretarli male).
const OPTIONAL_FIELDS = [
  'tipologia', 'stato', 'dettagli', 'data_apertura', 'data_chiusura',
  'manager', 'supervisor', 'pmo', 'tecnico', 'venditore', 'bc_ricavo', 'bc_costo',
];

function buildPayload(form, isEdit) {
  const payload = { nome: form.nome.trim(), avanzamento: Number(form.avanzamento) || 0 };

  if (!isEdit) payload.codice = form.codice.trim();
  if (form.client_id) payload.client_id = Number(form.client_id);

  for (const key of OPTIONAL_FIELDS) {
    const value = form[key];
    if (value !== '' && value !== null && value !== undefined) {
      payload[key] = value;
    }
  }

  return payload;
}

export default {
  name: 'ProjectFormModal',
  components: { Modal },
  props: {
    open: { type: Boolean, default: false },
    project: { type: Object, default: null }, // se presente => modalità modifica
    // Valori di partenza in modalità creazione (es. da un preventivo vinto):
    // ignorato se "project" è presente.
    initial: { type: Object, default: null },
  },
  emits: ['close', 'saved'],
  setup(props, { emit }) {
    const form = reactive(EMPTY_FORM());
    const errors = ref([]);
    const saving = ref(false);
    const isEdit = ref(false);
    const clients = ref([]);
    const users = ref([]);
    const loadingOptions = ref(false);

    watch(() => props.open, async (open) => {
      if (!open) return;
      errors.value = [];
      isEdit.value = !!props.project;
      Object.assign(form, EMPTY_FORM(), props.project ? {
        codice: props.project.codice,
        nome: props.project.nome,
        client_id: props.project.client_id,
        tipologia: props.project.tipologia || '',
        stato: props.project.stato || '',
        dettagli: props.project.dettagli || '',
        data_apertura: props.project.data_apertura || '',
        data_chiusura: props.project.data_chiusura || '',
        manager: props.project.manager || '',
        supervisor: props.project.supervisor || '',
        pmo: props.project.pmo || '',
        tecnico: props.project.tecnico || '',
        venditore: props.project.venditore || '',
        avanzamento: props.project.avanzamento ?? 0,
        bc_ricavo: props.project.bc_ricavo ?? '',
        bc_costo: props.project.bc_costo ?? '',
      } : (props.initial || {}));

      loadingOptions.value = true;
      try {
        [clients.value, users.value] = await Promise.all([clientsApi.listAll(), usersApi.listAll()]);
      } finally {
        loadingOptions.value = false;
      }
    });

    async function save() {
      errors.value = [];
      if (!isEdit.value && !form.codice.trim()) { errors.value = [t('projects.errCode')]; return; }
      if (!form.nome.trim()) { errors.value = [t('projects.errName')]; return; }
      if (!isEdit.value && !form.stato) { errors.value = [t('projects.errStatus')]; return; }
      if (!isEdit.value && !form.client_id) { errors.value = [t('projects.errClient')]; return; }
      if (!isEdit.value && !form.manager) { errors.value = [t('projects.errManager')]; return; }
      if (!isEdit.value && !form.venditore) { errors.value = [t('projects.errSeller')]; return; }

      saving.value = true;
      try {
        const payload = buildPayload(form, isEdit.value);
        const result = isEdit.value
          ? await projectsApi.update(props.project.id, payload)
          : await projectsApi.create(payload);
        emit('saved', result);
      } catch (e) {
        errors.value = e instanceof ApiError ? (e.validation.length ? e.validation : [e.message]) : [t('common.unexpectedError')];
      } finally {
        saving.value = false;
      }
    }

    const managerOptions    = computed(() => usersInRoles(users.value, ROLE_GROUPS.PROJECT_MANAGER));
    const supervisorOptions = computed(() => usersInRoles(users.value, ROLE_GROUPS.PROJECT_SUPERVISOR));
    const pmoOptions        = computed(() => usersInRoles(users.value, ROLE_GROUPS.PROJECT_PMO));
    const venditoreOptions  = computed(() => usersInRoles(users.value, ROLE_GROUPS.PROJECT_SELLER));
    const tecnicoOptions    = computed(() => usersInRoles(users.value, ROLE_GROUPS.PROJECT_TECH));

    return {
      form, errors, saving, isEdit, clients, users, loadingOptions, PROJECT_STATUSES, save,
      managerOptions, supervisorOptions, pmoOptions, venditoreOptions, tecnicoOptions,
    };
  },
  template: /* html */ `
    <Modal :open="open" :title="isEdit ? $t('projects.editTitle') : $t('projects.newTitle')" size="lg" @close="$emit('close')">
      <div class="space-y-3">
        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="field-label">{{ $t('common.code') }} *</label>
            <input v-model="form.codice" type="text" class="field-input font-mono" :disabled="isEdit" placeholder="PRJ-001" />
          </div>
          <div class="col-span-2">
            <label class="field-label">{{ $t('projects.name') }} *</label>
            <input v-model="form.nome" type="text" class="field-input" />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">{{ $t('common.client') }} *</label>
            <select v-model="form.client_id" class="field-input" :disabled="loadingOptions">
              <option value="" disabled>{{ loadingOptions ? $t('common.loading') : $t('projects.selectClient') }}</option>
              <option v-for="c in clients" :key="c.id" :value="c.id">{{ c.intestazione }}</option>
            </select>
          </div>
          <div>
            <label class="field-label">{{ $t('projects.kind') }}</label>
            <input v-model="form.tipologia" type="text" class="field-input" />
          </div>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="field-label">{{ $t('common.status') }} *</label>
            <select v-model="form.stato" class="field-input">
              <option v-for="s in PROJECT_STATUSES" :key="s" :value="s">{{ $status(s) }}</option>
            </select>
          </div>
          <div>
            <label class="field-label">{{ $t('projects.openDate') }}</label>
            <input v-model="form.data_apertura" type="date" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('projects.closeDate') }}</label>
            <input v-model="form.data_chiusura" type="date" class="field-input" />
          </div>
        </div>

        <!-- Team di progetto: sempre selezionati da un utente esistente, mai testo libero -->
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">{{ $t('projects.manager') }} *</label>
            <select v-model="form.manager" class="field-input" :disabled="loadingOptions">
              <option value="">{{ loadingOptions ? $t('common.loading') : $t('common.selectUser') }}</option>
              <option v-for="u in managerOptions" :key="u.usr_id" :value="u.usr_id">{{ u.name }}</option>
            </select>
          </div>
          <div>
            <label class="field-label">{{ $t('clients.supervisorShort') }}</label>
            <select v-model="form.supervisor" class="field-input" :disabled="loadingOptions">
              <option value="">{{ $t('common.none') }}</option>
              <option v-for="u in supervisorOptions" :key="u.usr_id" :value="u.usr_id">{{ u.name }}</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="field-label">{{ $t('projects.pmo') }}</label>
            <select v-model="form.pmo" class="field-input" :disabled="loadingOptions">
              <option value="">{{ $t('common.none') }}</option>
              <option v-for="u in pmoOptions" :key="u.usr_id" :value="u.usr_id">{{ u.name }}</option>
            </select>
          </div>
          <div>
            <label class="field-label">{{ $t('projects.seller') }} *</label>
            <select v-model="form.venditore" class="field-input" :disabled="loadingOptions">
              <option value="">{{ loadingOptions ? $t('common.loading') : $t('common.selectUser') }}</option>
              <option v-for="u in venditoreOptions" :key="u.usr_id" :value="u.usr_id">{{ u.name }}</option>
            </select>
          </div>
          <div>
            <label class="field-label">{{ $t('projects.techLead') }}</label>
            <select v-model="form.tecnico" class="field-input" :disabled="loadingOptions">
              <option value="">{{ $t('common.none') }}</option>
              <option v-for="u in tecnicoOptions" :key="u.usr_id" :value="u.usr_id">{{ u.name }}</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-3">
         <div>
           <label class="field-label">{{ $t('common.progressPct') }}</label>
           <NumericInput v-model="form.avanzamento" :decimals="0" placeholder="0" />
         </div>
          <div>
            <label class="field-label">{{ $t('projects.budgetRevenue') }}</label>
            <NumericInput v-model="form.bc_ricavo" :decimals="2" placeholder="0" />
          </div>
          <div>
            <label class="field-label">{{ $t('projects.budgetCost') }}</label>
            <NumericInput v-model="form.bc_costo" :decimals="2" placeholder="0" />
          </div>
        </div>

        <div>
          <label class="field-label">{{ $t('common.details') }}</label>
          <textarea v-model="form.dettagli" rows="2" maxlength="500" class="field-input resize-none"></textarea>
        </div>

        <ul v-if="errors.length" class="space-y-0.5">
          <li v-for="(err, i) in errors" :key="i" class="field-error">{{ err }}</li>
        </ul>
      </div>

      <template #footer>
        <button class="btn btn-secondary" @click="$emit('close')" :disabled="saving">{{ $t('common.cancel') }}</button>
        <button class="btn btn-primary" @click="save" :disabled="saving">
          {{ saving ? $t('common.saving') : $t('common.save') }}
        </button>
      </template>
    </Modal>
  `,
};
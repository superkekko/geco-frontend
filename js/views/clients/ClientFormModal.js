import { reactive, watch, ref, computed } from 'vue';
import Modal from '../../components/Modal.js';
import { clientsApi } from '../../api/clients.js';
import { usersApi } from '../../api/users.js';
import { ApiError } from '../../api/http.js';
import { ROLE_GROUPS, usersInRoles } from '../../utils/roles.js';
import { t } from '../../i18n/index.js';
import { authStore } from '../../auth/authStore.js';

const EMPTY_FORM = () => ({
  intestazione: '', piva: '', cf: '', pec: '', sede: '', telefono: '', mail: '', dettagli: '',
  assegnatario: '', supervisor: '',
});

// Campi opzionali: se vuoti non vanno inviati al BE (stringa vuota != assenza campo).
const OPTIONAL_FIELDS = ['cf', 'telefono', 'mail', 'dettagli', 'assegnatario', 'supervisor'];

function buildPayload(form) {
  const payload = {
    intestazione: form.intestazione.trim(),
    piva: form.piva.trim(),
    pec: form.pec.trim(),
    sede: form.sede.trim(),
  };
  for (const key of OPTIONAL_FIELDS) {
    if (form[key] !== '' && form[key] !== null && form[key] !== undefined) {
      payload[key] = form[key];
    }
  }
  return payload;
}

export default {
  name: 'ClientFormModal',
  components: { Modal },
  props: {
    open: { type: Boolean, default: false },
    client: { type: Object, default: null }, // se presente => modalità modifica
  },
  emits: ['close', 'saved'],
  setup(props, { emit }) {
    const form = reactive(EMPTY_FORM());
    const errors = ref([]);
    const saving = ref(false);
    const isEdit = ref(false);
    // P.IVA e PEC servono alla fatturazione elettronica SDI: obbligatorie solo per le company con profilo italiano
    const vatPecRequired = computed(() => (authStore.state.user?.company_lang || 'it') === 'it');
    const users = ref([]);
    const loadingUsers = ref(false);

    watch(() => props.open, async (open) => {
      if (!open) return;
      errors.value = [];
      isEdit.value = !!props.client;
      Object.assign(form, EMPTY_FORM(), props.client || {});

      loadingUsers.value = true;
      try {
        users.value = await usersApi.listAll();
      } finally {
        loadingUsers.value = false;
      }
    });

    async function save() {
      errors.value = [];
      if (!isEdit.value) {
        if (!form.intestazione.trim()) { errors.value = [t('clients.errHeading')]; return; }
        if (vatPecRequired.value && !form.piva.trim()) { errors.value = [t('clients.errVat')]; return; }
        if (vatPecRequired.value && !form.pec.trim()) { errors.value = [t('clients.errPec')]; return; }
        if (!form.sede.trim()) { errors.value = [t('clients.errSeat')]; return; }
        if (!form.assegnatario) { errors.value = [t('clients.errAssignee')]; return; }
        if (!form.supervisor) { errors.value = [t('clients.errSupervisor')]; return; }
      }

      saving.value = true;
      try {
        const payload = buildPayload(form);
        const result = isEdit.value
          ? await clientsApi.update(props.client.id, payload)
          : await clientsApi.create(payload);
        emit('saved', result);
      } catch (e) {
        errors.value = e instanceof ApiError ? (e.validation.length ? e.validation : [e.message]) : [t('common.unexpectedError')];
      } finally {
        saving.value = false;
      }
    }

    const assigneeOptions = computed(() => usersInRoles(users.value, ROLE_GROUPS.CLIENT_ASSIGNEE));
    const supervisorOptions = computed(() => usersInRoles(users.value, ROLE_GROUPS.CLIENT_SUPERVISOR));

    return { form, errors, saving, isEdit, vatPecRequired, users, loadingUsers, assigneeOptions, supervisorOptions, save };
  },
  template: /* html */ `
    <Modal :open="open" :title="isEdit ? $t('clients.editTitle') : $t('clients.newTitle')" size="md" @close="$emit('close')">
      <div class="space-y-3">
        <div>
          <label class="field-label">{{ $t('clients.heading') }} *</label>
          <input v-model="form.intestazione" type="text" class="field-input" />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">{{ $t('clients.vat') }}{{ vatPecRequired ? ' *' : '' }}</label>
            <input v-model="form.piva" type="text" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('clients.taxCode') }}</label>
            <input v-model="form.cf" type="text" class="field-input" />
          </div>
        </div>

        <div>
          <label class="field-label">{{ $t('clients.seat') }} *</label>
          <input v-model="form.sede" type="text" :placeholder="$t('clients.seatHint')" class="field-input" />
        </div>

        <!-- Assegnatario/Supervisor: sempre selezionati da un utente esistente, mai testo libero -->
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">{{ $t('common.assignee') }} *</label>
            <select v-model="form.assegnatario" class="field-input" :disabled="loadingUsers">
              <option value="">{{ loadingUsers ? $t('common.loading') : $t('common.selectUser') }}</option>
              <option v-for="u in assigneeOptions" :key="u.usr_id" :value="u.usr_id">{{ u.name }}</option>
            </select>
          </div>
          <div>
            <label class="field-label">{{ $t('clients.supervisor') }} *</label>
            <select v-model="form.supervisor" class="field-input" :disabled="loadingUsers">
              <option value="">{{ loadingUsers ? $t('common.loading') : $t('common.selectUser') }}</option>
              <option v-for="u in supervisorOptions" :key="u.usr_id" :value="u.usr_id">{{ u.name }}</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">{{ $t('common.email') }}</label>
            <input v-model="form.mail" type="email" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('clients.pec') }}{{ vatPecRequired ? ' *' : '' }}</label>
            <input v-model="form.pec" type="email" class="field-input" />
          </div>
        </div>

        <div>
          <label class="field-label">{{ $t('common.phone') }}</label>
          <input v-model="form.telefono" type="text" class="field-input" />
        </div>

        <div>
          <label class="field-label">{{ $t('common.notes') }}</label>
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

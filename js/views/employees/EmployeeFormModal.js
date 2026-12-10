import { reactive, watch, ref } from 'vue';
import Modal from '../../components/Modal.js';
import { employeesApi } from '../../api/employees.js';
import { usersApi } from '../../api/users.js';
import { ApiError } from '../../api/http.js';
import { t } from '../../i18n/index.js';

const EMPTY_FORM = () => ({
  nominativo: '', cf: '', piva: '', indirizzo: '', telefono: '', mail: '',
  usr_id: '', data_inizio: '', data_fine: '', ral: '', dettagli: '',
});

const OPTIONAL_FIELDS = ['cf', 'piva', 'indirizzo', 'telefono', 'mail', 'usr_id', 'data_inizio', 'data_fine', 'ral', 'dettagli'];

function buildPayload(form) {
  const payload = { nominativo: form.nominativo.trim() };
  for (const key of OPTIONAL_FIELDS) {
    if (form[key] !== '' && form[key] !== null && form[key] !== undefined) {
      payload[key] = form[key];
    }
  }
  return payload;
}

export default {
  name: 'EmployeeFormModal',
  components: { Modal },
  props: {
    open: { type: Boolean, default: false },
    employee: { type: Object, default: null }, // se presente => modalità modifica
  },
  emits: ['close', 'saved'],
  setup(props, { emit }) {
    const form = reactive(EMPTY_FORM());
    const errors = ref([]);
    const saving = ref(false);
    const isEdit = ref(false);
    const users = ref([]);
    const loadingUsers = ref(false);

    watch(() => props.open, async (open) => {
      if (!open) return;
      errors.value = [];
      isEdit.value = !!props.employee;
      Object.assign(form, EMPTY_FORM(), props.employee ? {
        nominativo: props.employee.nominativo,
        cf: props.employee.cf || '',
        piva: props.employee.piva || '',
        indirizzo: props.employee.indirizzo || '',
        telefono: props.employee.telefono || '',
        mail: props.employee.mail || '',
        usr_id: props.employee.usr_id || '',
        data_inizio: props.employee.data_inizio || '',
        data_fine: props.employee.data_fine || '',
        ral: props.employee.ral ?? '',
        dettagli: props.employee.dettagli || '',
      } : {});

      loadingUsers.value = true;
      try {
        users.value = await usersApi.listAll();
      } finally {
        loadingUsers.value = false;
      }
    });

    async function save() {
      errors.value = [];
      if (!form.nominativo.trim()) { errors.value = [t('clients.errPersonName')]; return; }

      saving.value = true;
      try {
        const payload = buildPayload(form);
        const result = isEdit.value
          ? await employeesApi.update(props.employee.id, payload)
          : await employeesApi.create(payload);
        emit('saved', result);
      } catch (e) {
        errors.value = e instanceof ApiError ? (e.validation.length ? e.validation : [e.message]) : [t('common.unexpectedError')];
      } finally {
        saving.value = false;
      }
    }

    return { form, errors, saving, isEdit, users, loadingUsers, save };
  },
  template: /* html */ `
    <Modal :open="open" :title="isEdit ? $t('employees.editTitle') : $t('employees.newTitle')" size="lg" @close="$emit('close')">
      <div class="space-y-3">
        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="field-label">{{ $t('employees.fullName') }} *</label>
            <input v-model="form.nominativo" type="text" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('clients.taxCode') }}</label>
            <input v-model="form.cf" type="text" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('clients.vat') }}</label>
            <input v-model="form.piva" type="text" class="field-input" />
          </div>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div class="col-span-2">
            <label class="field-label">{{ $t('employees.address') }}</label>
            <input v-model="form.indirizzo" type="text" :placeholder="$t('clients.seatHint')" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('common.phone') }}</label>
            <input v-model="form.telefono" type="text" class="field-input" />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">{{ $t('employees.personalEmail') }}</label>
            <input v-model="form.mail" type="email" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('employees.linkedUser') }}</label>
            <select v-model="form.usr_id" class="field-input" :disabled="loadingUsers">
              <option value="">{{ $t('common.none') }}</option>
              <option v-for="u in users" :key="u.usr_id" :value="u.usr_id">{{ u.name }}</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="field-label">{{ $t('tasks.startDate') }}</label>
            <input v-model="form.data_inizio" type="date" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('tasks.endDate') }}</label>
            <input v-model="form.data_fine" type="date" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('employees.ral') }}</label>
            <NumericInput v-model="form.ral" :decimals="2" placeholder="0" />
          </div>
        </div>

        <div>
          <label class="field-label">{{ $t('common.details') }}</label>
          <textarea v-model="form.dettagli" rows="3" maxlength="500" class="field-input resize-none"></textarea>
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

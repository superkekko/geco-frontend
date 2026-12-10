import { reactive, watch, ref, computed } from 'vue';
import Modal from '../../components/Modal.js';
import { quotationsApi } from '../../api/quotations.js';
import { clientsApi } from '../../api/clients.js';
import { usersApi } from '../../api/users.js';
import { ApiError } from '../../api/http.js';
import { ROLE_GROUPS, usersInRoles } from '../../utils/roles.js';
import { t } from '../../i18n/index.js';

const EMPTY_FORM = () => ({
  nome: '', client_id: '', assegnatario: '', importo: '', affidabilita: '', data_chiusura: '', dettagli: '',
});

// Campi opzionali: se vuoti non vanno inviati al BE (stringa vuota != assenza campo,
// e per data_chiusura in particolare il BE la scriverebbe così com'è su una colonna DATE).
const OPTIONAL_FIELDS = ['assegnatario', 'importo', 'affidabilita', 'data_chiusura', 'dettagli'];

function buildPayload(form) {
  const payload = { nome: form.nome.trim(), client_id: Number(form.client_id) };
  for (const key of OPTIONAL_FIELDS) {
    if (form[key] !== '' && form[key] !== null && form[key] !== undefined) {
      payload[key] = form[key];
    }
  }
  return payload;
}

export default {
  name: 'QuotationFormModal',
  components: { Modal },
  props: {
    open: { type: Boolean, default: false },
    quotation: { type: Object, default: null }, // se presente => modalità modifica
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
      isEdit.value = !!props.quotation;
      Object.assign(form, EMPTY_FORM(), props.quotation ? {
        nome: props.quotation.nome,
        client_id: props.quotation.client_id,
        assegnatario: props.quotation.assegnatario || '',
        importo: props.quotation.importo ?? '',
        affidabilita: props.quotation.affidabilita ?? '',
        data_chiusura: props.quotation.data_chiusura || '',
        dettagli: props.quotation.dettagli || '',
      } : {});

      loadingOptions.value = true;
      try {
        [clients.value, users.value] = await Promise.all([clientsApi.listAll(), usersApi.listAll()]);
      } finally {
        loadingOptions.value = false;
      }
    });

    async function save() {
      errors.value = [];
      if (!form.nome.trim()) { errors.value = [t('quotations.errName')]; return; }
      if (!form.client_id) { errors.value = [t('projects.errClient')]; return; }

      saving.value = true;
      try {
        const payload = buildPayload(form);
        const result = isEdit.value
          ? await quotationsApi.update(props.quotation.id, payload)
          : await quotationsApi.create(payload);
        emit('saved', result);
      } catch (e) {
        errors.value = e instanceof ApiError ? (e.validation.length ? e.validation : [e.message]) : [t('common.unexpectedError')];
      } finally {
        saving.value = false;
      }
    }

    const assigneeOptions = computed(() => usersInRoles(users.value, ROLE_GROUPS.QUOTATION_ASSIGNEE));

    return { form, errors, saving, isEdit, clients, users, assigneeOptions, loadingOptions, save };
  },
  template: /* html */ `
    <Modal :open="open" :title="isEdit ? $t('quotations.editTitle') : $t('quotations.newTitle')" size="md" @close="$emit('close')">
      <div class="space-y-3">
        <div>
          <label class="field-label">{{ $t('projects.name') }} *</label>
          <input v-model="form.nome" type="text" class="field-input" />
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
            <label class="field-label">{{ $t('common.assignee') }}</label>
            <select v-model="form.assegnatario" class="field-input" :disabled="loadingOptions">
              <option value="">{{ $t('common.none') }}</option>
              <option v-for="u in assigneeOptions" :key="u.usr_id" :value="u.usr_id">{{ u.name }}</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="field-label">{{ $t('common.amount') }}</label>
            <NumericInput v-model="form.importo" :decimals="2" placeholder="0" />
          </div>
          <div>
            <label class="field-label">{{ $t('quotations.reliabilityPct') }}</label>
            <NumericInput v-model="form.affidabilita" :decimals="0" placeholder="0" />
          </div>
          <div>
            <label class="field-label">{{ $t('quotations.expectedClose') }}</label>
            <input v-model="form.data_chiusura" type="date" class="field-input" />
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

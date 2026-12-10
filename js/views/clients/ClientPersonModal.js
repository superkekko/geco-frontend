import { reactive, watch, ref } from 'vue';
import Modal from '../../components/Modal.js';
import { clientsApi } from '../../api/clients.js';
import { ApiError } from '../../api/http.js';
import { t } from '../../i18n/index.js';

const EMPTY_FORM = () => ({ nominativo: '', telefono: '', mail: '', posizione: '' });

export default {
  name: 'ClientPersonModal',
  components: { Modal },
  props: {
    open: { type: Boolean, default: false },
    clientId: { type: Number, required: true },
    person: { type: Object, default: null }, // se presente => modalità modifica
  },
  emits: ['close', 'saved'],
  setup(props, { emit }) {
    const form = reactive(EMPTY_FORM());
    const errors = ref([]);
    const saving = ref(false);
    const isEdit = ref(false);

    watch(() => props.open, (open) => {
      if (!open) return;
      errors.value = [];
      isEdit.value = !!props.person;
      Object.assign(form, EMPTY_FORM(), props.person || {});
    });

    async function save() {
      if (!form.nominativo.trim()) {
        errors.value = [t('clients.errPersonName')];
        return;
      }
      errors.value = [];
      saving.value = true;
      try {
        const result = isEdit.value
          ? await clientsApi.editPerson(props.clientId, props.person.id, form)
          : await clientsApi.addPerson(props.clientId, form);
        emit('saved', result);
      } catch (e) {
        errors.value = e instanceof ApiError ? [e.message] : [t('common.unexpectedError')];
      } finally {
        saving.value = false;
      }
    }

    return { form, errors, saving, isEdit, save };
  },
  template: /* html */ `
    <Modal :open="open" :title="isEdit ? $t('clients.editPerson') : $t('clients.newPerson')" size="sm" @close="$emit('close')">
      <div class="space-y-3">
        <div>
          <label class="field-label">{{ $t('clients.personName') }} *</label>
          <input v-model="form.nominativo" type="text" class="field-input" />
        </div>
        <div>
          <label class="field-label">{{ $t('clients.position') }}</label>
          <input v-model="form.posizione" type="text" :placeholder="$t('clients.positionHint')" class="field-input" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">{{ $t('common.phone') }}</label>
            <input v-model="form.telefono" type="text" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('common.email') }}</label>
            <input v-model="form.mail" type="email" class="field-input" />
          </div>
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

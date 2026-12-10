import { reactive, ref, watch } from 'vue';
import Modal from '../../components/Modal.js';
import { projectsApi } from '../../api/projects.js';
import { ApiError } from '../../api/http.js';
import { t } from '../../i18n/index.js';

const EMPTY_FORM = () => ({ tipologia: 'ricavo', importo: '', descrizione: '', data: '' });

export default {
  name: 'ForecastEntryModal',
  components: { Modal },
  props: {
    open: { type: Boolean, default: false },
    projectId: { type: Number, required: true },
  },
  emits: ['close', 'saved'],
  setup(props, { emit }) {
    const form = reactive(EMPTY_FORM());
    const errors = ref([]);
    const saving = ref(false);
    // Un previsionale può avere solo data futura (il BE lo valida comunque,
    // qui solo per impostare il min= del date picker).
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

    watch(() => props.open, (open) => {
      if (!open) return;
      errors.value = [];
      Object.assign(form, EMPTY_FORM());
    });

    async function save() {
      errors.value = [];
      if (!form.importo || Number(form.importo) <= 0) {
        errors.value = [t('projects.errAmount')];
        return;
      }
      if (!form.data) {
        errors.value = [t('projects.errForecastDate')];
        return;
      }

      saving.value = true;
      try {
        const entries = await projectsApi.forecastCreate(props.projectId, form);
        emit('saved', entries);
      } catch (e) {
        errors.value = e instanceof ApiError ? [e.message] : [t('common.unexpectedError')];
      } finally {
        saving.value = false;
      }
    }

    return { form, errors, saving, tomorrow, save };
  },
  template: /* html */ `
    <Modal :open="open" :title="$t('projects.forecastNew')" size="sm" @close="$emit('close')">
      <div class="space-y-3">
        <div>
          <label class="field-label">{{ $t('common.type') }} *</label>
          <select v-model="form.tipologia" class="field-input">
            <option value="ricavo">{{ $t('projects.futureRevenue') }}</option>
            <option value="costo">{{ $t('projects.futureCost') }}</option>
          </select>
        </div>
        <div>
          <label class="field-label">{{ $t('common.amount') }} *</label>
          <NumericInput v-model="form.importo" :decimals="2" />
        </div>
        <div>
          <label class="field-label">{{ $t('common.description') }}</label>
          <input v-model="form.descrizione" type="text" class="field-input" :placeholder="$t('common.optional')" />
        </div>
        <div>
          <label class="field-label">{{ $t('projects.forecastDate') }} *</label>
          <input v-model="form.data" type="date" :min="tomorrow" class="field-input" />
          <p class="text-xs text-inksoft mt-1">{{ $t('projects.futureOnly') }}</p>
        </div>

        <ul v-if="errors.length" class="space-y-0.5">
          <li v-for="(err, i) in errors" :key="i" class="field-error">{{ err }}</li>
        </ul>
      </div>

      <template #footer>
        <button class="btn btn-secondary" @click="$emit('close')" :disabled="saving">{{ $t('common.cancel') }}</button>
        <button class="btn btn-primary" @click="save" :disabled="saving">
          {{ saving ? $t('common.saving') : '+ ' + $t('common.add') }}
        </button>
      </template>
    </Modal>
  `,
};
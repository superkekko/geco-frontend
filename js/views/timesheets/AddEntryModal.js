import { reactive, watch, ref, computed } from 'vue';
import Modal from '../../components/Modal.js';
import { timesheetsApi, NON_PROJECT_ACTIVITIES } from '../../api/timesheets.js';
import { projectsApi } from '../../api/projects.js';
import { ApiError } from '../../api/http.js';
import { t } from '../../i18n/index.js';

const EMPTY_FORM = () => ({ data: '', attivita: '', id_project: '', ore: '', dettagli: '' });

export default {
  name: 'AddEntryModal',
  components: { Modal },
  props: {
    open: { type: Boolean, default: false },
    timesheetId: { type: Number, required: true },
    startOfMonth: { type: String, default: '' },
    endOfMonth: { type: String, default: '' },
  },
  emits: ['close', 'saved'],
  setup(props, { emit }) {
    const form = reactive(EMPTY_FORM());
    const errors = ref([]);
    const saving = ref(false);
    const projects = ref([]);
    // form.attivita === '' => voce di lavoro su progetto (default);
    // form.attivita === una delle NON_PROJECT_ACTIVITIES => voce non legata a un progetto.
    const isProjectEntry = computed(() => form.attivita === '');

    watch(() => props.open, async (open) => {
      if (!open) return;
      errors.value = [];
      Object.assign(form, EMPTY_FORM(), { data: props.startOfMonth });
      projects.value = await projectsApi.listAll();
    });

    // Se si passa a una voce non di progetto, il progetto selezionato non ha più senso
    watch(() => form.attivita, (val) => {
      if (val !== '') form.id_project = '';
    });

    async function save() {
      errors.value = [];
      if (!form.data) { errors.value = [t('timesheets.errDate')]; return; }

      saving.value = true;
      try {
        const payload = { data: form.data, attivita: form.attivita };
        if (form.id_project) payload.id_project = Number(form.id_project);
        if (form.ore !== '') payload.ore = form.ore;
        if (form.dettagli) payload.dettagli = form.dettagli;

        const timesheet = await timesheetsApi.addEntry(props.timesheetId, payload);
        emit('saved', timesheet);
      } catch (e) {
        errors.value = e instanceof ApiError ? [e.message] : [t('common.unexpectedError')];
      } finally {
        saving.value = false;
      }
    }

    return { form, errors, saving, projects, isProjectEntry, save, NON_PROJECT_ACTIVITIES };
  },
  template: /* html */ `
    <Modal :open="open" :title="$t('timesheets.newEntry')" size="sm" @close="$emit('close')">
      <div class="space-y-3">
        <div>
          <label class="field-label">{{ $t('common.date') }} *</label>
          <input v-model="form.data" type="date" :min="startOfMonth" :max="endOfMonth" class="field-input" />
        </div>
        <div>
          <label class="field-label">{{ $t('timesheets.activity') }}</label>
          <select v-model="form.attivita" class="field-input">
            <option value="">{{ $t('projects.one') }}</option>
            <option v-for="na in NON_PROJECT_ACTIVITIES" :key="na" :value="na">{{ $status(na) }}</option>
          </select>
        </div>
        <div v-if="isProjectEntry">
          <label class="field-label">{{ $t('projects.one') }}</label>
          <select v-model="form.id_project" class="field-input">
            <option value="">{{ $t('common.none') }}</option>
            <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.codice }} — {{ p.nome }}</option>
          </select>
        </div>
        <div>
          <label class="field-label">{{ $t('timesheets.hours') }}</label>
          <input v-model="form.ore" type="number" step="0.5" class="field-input" />
        </div>
        <div>
          <label class="field-label">{{ $t('common.details') }}</label>
          <textarea v-model="form.dettagli" rows="2" class="field-input resize-none"></textarea>
        </div>

        <ul v-if="errors.length" class="space-y-0.5">
          <li v-for="(err, i) in errors" :key="i" class="field-error">{{ err }}</li>
        </ul>
      </div>

      <template #footer>
        <button class="btn btn-secondary" @click="$emit('close')" :disabled="saving">{{ $t('common.cancel') }}</button>
        <button class="btn btn-primary" @click="save" :disabled="saving">
          {{ saving ? $t('common.saving') : $t('common.add') }}
        </button>
      </template>
    </Modal>
  `,
};
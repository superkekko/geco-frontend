import { reactive, watch, ref, computed } from 'vue';
import Modal from '../../components/Modal.js';
import { timesheetsApi, NON_PROJECT_ACTIVITIES } from '../../api/timesheets.js';
import { projectsApi } from '../../api/projects.js';
import { ApiError } from '../../api/http.js';
import { t } from '../../i18n/index.js';

const STORAGE_KEY = 'geco.timesheet.defaultRow';

function loadSaved() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') || {}; } catch { return {}; }
}
function saveDefaults(v) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(v)); } catch { /* storage non disponibile */ }
}

// Riga "di default": applica gli stessi dati (attività/progetto/ore/dettagli) a tutti i
// giorni lavorativi del rapportino, esclusi i festivi. Per default non tocca i giorni già
// compilati. I valori scelti vengono ricordati sul browser per i rapportini successivi.
export default {
  name: 'DefaultRowModal',
  components: { Modal },
  props: {
    open: { type: Boolean, default: false },
    timesheet: { type: Object, required: true },
  },
  emits: ['close', 'applied'],
  setup(props, { emit }) {
    const form = reactive({ attivita: '', id_project: '', ore: '', dettagli: '', overwrite: false });
    const errors = ref([]);
    const saving = ref(false);
    const progress = ref(0);
    const projects = ref([]);
    const isProjectEntry = computed(() => form.attivita === '');

    const isHoliday = (e) => Number(e.holiday) === 1;
    const isFilled = (e) => !!(e.attivita || e.id_project || Number(e.ore) > 0);
    const targets = computed(() =>
      (props.timesheet.detail || []).filter((e) => !isHoliday(e) && (form.overwrite || !isFilled(e)))
    );

    watch(() => props.open, async (open) => {
      if (!open) return;
      errors.value = [];
      progress.value = 0;
      const s = loadSaved();
      Object.assign(form, {
        attivita: s.attivita || '', id_project: s.id_project || '',
        ore: s.ore ?? props.timesheet.ore_lav ?? '', dettagli: s.dettagli || '', overwrite: false,
      });
      projects.value = await projectsApi.listAll();
    });

    watch(() => form.attivita, (val) => { if (val !== '') form.id_project = ''; });

    async function apply() {
      errors.value = [];
      if (isProjectEntry.value && !form.id_project) { errors.value = [t('timesheets.errDefaultProject')]; return; }
      if (form.ore === '' || Number(form.ore) <= 0) { errors.value = [t('timesheets.errDefaultHours')]; return; }
      if (!targets.value.length) { errors.value = [t('timesheets.errDefaultNoRows')]; return; }

      saving.value = true;
      progress.value = 0;
      try {
        let last = null;
        for (const e of targets.value) {
          last = await timesheetsApi.editEntry(props.timesheet.id, e.id, {
            attivita: form.attivita,
            id_project: form.attivita === '' ? Number(form.id_project) : null,
            ore: form.ore,
            dettagli: form.dettagli,
          });
          progress.value++;
        }
        saveDefaults({ attivita: form.attivita, id_project: form.id_project, ore: form.ore, dettagli: form.dettagli });
        emit('applied', last);
      } catch (e) {
        errors.value = e instanceof ApiError ? [e.message] : [t('common.unexpectedError')];
        // Alcune righe potrebbero essere già state aggiornate: il chiamante ricarica
        emit('applied', null);
      } finally {
        saving.value = false;
      }
    }

    return { form, errors, saving, progress, projects, isProjectEntry, targets, apply, NON_PROJECT_ACTIVITIES };
  },
  template: /* html */ `
    <Modal :open="open" :title="$t('timesheets.defaultRowTitle')" size="sm" @close="$emit('close')">
      <div class="space-y-3">
        <p class="text-sm text-inksoft">{{ $t('timesheets.defaultRowHelp') }}</p>
        <div>
          <label class="field-label">{{ $t('timesheets.activity') }}</label>
          <select v-model="form.attivita" class="field-input">
            <option value="">{{ $t('projects.one') }}</option>
            <option v-for="na in NON_PROJECT_ACTIVITIES" :key="na" :value="na">{{ $status(na) }}</option>
          </select>
        </div>
        <div v-if="isProjectEntry">
          <label class="field-label">{{ $t('projects.one') }} *</label>
          <select v-model="form.id_project" class="field-input">
            <option value="" disabled>{{ $t('tasks.selectProject') }}</option>
            <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.codice }} — {{ p.nome }}</option>
          </select>
        </div>
        <div>
          <label class="field-label">{{ $t('timesheets.hours') }} *</label>
          <input v-model="form.ore" type="number" step="0.5" min="0" class="field-input" />
        </div>
        <div>
          <label class="field-label">{{ $t('common.details') }}</label>
          <textarea v-model="form.dettagli" rows="2" class="field-input resize-none"></textarea>
        </div>
        <label class="flex items-center gap-2 text-sm text-inksoft select-none">
          <input type="checkbox" v-model="form.overwrite" class="rounded border-border" />
          {{ $t('timesheets.defaultRowOverwrite') }}
        </label>
        <p class="text-xs text-inksoft">{{ $t('timesheets.defaultRowCount', { n: targets.length }) }}</p>

        <ul v-if="errors.length" class="space-y-0.5">
          <li v-for="(err, i) in errors" :key="i" class="field-error">{{ err }}</li>
        </ul>
      </div>

      <template #footer>
        <button class="btn btn-secondary" @click="$emit('close')" :disabled="saving">{{ $t('common.cancel') }}</button>
        <button class="btn btn-primary" @click="apply" :disabled="saving">
          {{ saving ? progress + ' / ' + targets.length : $t('timesheets.defaultRowApply') }}
        </button>
      </template>
    </Modal>
  `,
};

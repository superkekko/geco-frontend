import { reactive, watch, ref, computed } from 'vue';
import Modal from '../../components/Modal.js';
import { tasksApi } from '../../api/tasks.js';
import { projectsApi } from '../../api/projects.js';
import { usersApi } from '../../api/users.js';
import { ApiError } from '../../api/http.js';
import { ROLE_GROUPS, usersInRoles } from '../../utils/roles.js';
import { t } from '../../i18n/index.js';

const EMPTY_FORM = () => ({
  nome: '', id_progetto: '', assegnatario: '', dettagli: '',
  data_inizio: '', data_fine: '', avanzamento: 0, milestone: 0,
  id_padre: '', depend: '',
});

// Campi opzionali: se vuoti non vanno inviati al BE.
const OPTIONAL_FIELDS = ['dettagli', 'data_inizio', 'data_fine', 'id_padre', 'depend'];

function buildPayload(form) {
  const payload = {
    nome: form.nome.trim(),
    id_progetto: Number(form.id_progetto),
    assegnatario: form.assegnatario,
    avanzamento: Number(form.avanzamento) || 0,
    milestone: Number(form.milestone) || 0,
  };
  for (const key of OPTIONAL_FIELDS) {
    if (form[key] !== '' && form[key] !== null && form[key] !== undefined) {
      payload[key] = form[key];
    }
  }
  return payload;
}

export default {
  name: 'TaskFormModal',
  components: { Modal },
  props: {
    open: { type: Boolean, default: false },
    task: { type: Object, default: null }, // se presente => modalità modifica
    // Se aperta dal contesto di un progetto (es. tab task del progetto), lo preseleziona e blocca.
    projectId: { type: [Number, String], default: null },
  },
  emits: ['close', 'saved'],
  setup(props, { emit }) {
    const form = reactive(EMPTY_FORM());
    const errors = ref([]);
    const saving = ref(false);
    const isEdit = ref(false);
    const projects = ref([]);
    const users = ref([]);
    const projectTasks = ref([]);
    const loadingOptions = ref(false);

    async function loadProjectTasks(projectId) {
      if (!projectId) { projectTasks.value = []; return; }
      projectTasks.value = await projectsApi.tasks(Number(projectId));
    }

    watch(() => props.open, async (open) => {
      if (!open) return;
      errors.value = [];
      isEdit.value = !!props.task;
      Object.assign(form, EMPTY_FORM(), props.task ? {
        nome: props.task.nome,
        id_progetto: props.task.id_progetto,
        assegnatario: props.task.assegnatario || '',
        dettagli: props.task.dettagli || '',
        data_inizio: props.task.data_inizio || '',
        data_fine: props.task.data_fine || '',
        avanzamento: props.task.avanzamento ?? 0,
        milestone: props.task.milestone ?? 0,
        id_padre: props.task.id_padre || '',
        depend: props.task.depend || '',
      } : (props.projectId ? { id_progetto: props.projectId } : {}));

      loadingOptions.value = true;
      try {
        [projects.value, users.value] = await Promise.all([projectsApi.listAll(), usersApi.listAll()]);
        await loadProjectTasks(form.id_progetto);
      } finally {
        loadingOptions.value = false;
      }
    });

    watch(() => form.id_progetto, (id) => loadProjectTasks(id));

    async function save() {
      errors.value = [];
      if (!form.nome.trim()) { errors.value = [t('tasks.errName')]; return; }
      if (!form.id_progetto) { errors.value = [t('tasks.errProject')]; return; }
      if (!form.assegnatario) { errors.value = [t('tasks.errAssignee')]; return; }

      saving.value = true;
      try {
        const payload = buildPayload(form);
        const result = isEdit.value
          ? await tasksApi.update(props.task.id, payload)
          : await tasksApi.create(payload);
        emit('saved', result);
      } catch (e) {
        errors.value = e instanceof ApiError ? (e.validation.length ? e.validation : [e.message]) : [t('common.unexpectedError')];
      } finally {
        saving.value = false;
      }
    }

    const assigneeOptions = computed(() => usersInRoles(users.value, ROLE_GROUPS.TASK_ASSIGNEE));

    return { form, errors, saving, isEdit, projects, users, assigneeOptions, projectTasks, loadingOptions, save };
  },
  template: /* html */ `
    <Modal :open="open" :title="isEdit ? $t('tasks.editTitle') : $t('tasks.newTitle')" size="lg" @close="$emit('close')">
      <div class="space-y-3">
        <div>
          <label class="field-label">{{ $t('projects.name') }} *</label>
          <input v-model="form.nome" type="text" class="field-input" />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">{{ $t('projects.one') }} *</label>
            <select v-model="form.id_progetto" class="field-input" :disabled="loadingOptions || isEdit || !!projectId">
              <option value="" disabled>{{ loadingOptions ? $t('common.loading') : $t('tasks.selectProject') }}</option>
              <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.codice }} — {{ p.nome }}</option>
            </select>
          </div>
          <div>
            <label class="field-label">{{ $t('common.assignee') }} *</label>
            <select v-model="form.assegnatario" class="field-input" :disabled="loadingOptions">
              <option value="">{{ loadingOptions ? $t('common.loading') : $t('common.selectUser') }}</option>
              <option v-for="u in assigneeOptions" :key="u.usr_id" :value="u.usr_id">{{ u.name }}</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-4 gap-3">
          <div>
            <label class="field-label">{{ $t('tasks.startDate') }}</label>
            <input v-model="form.data_inizio" type="date" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('tasks.endDate') }}</label>
            <input v-model="form.data_fine" type="date" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('common.progressPct') }}</label>
            <NumericInput v-model="form.avanzamento" :decimals="0" placeholder="0" />
          </div>
          <div>
            <label class="field-label">{{ $t('tasks.milestone') }}</label>
            <select v-model.number="form.milestone" class="field-input">
              <option :value="0">{{ $t('common.no') }}</option>
              <option :value="1">{{ $t('common.yes') }}</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">{{ $t('tasks.parent') }}</label>
            <select v-model="form.id_padre" class="field-input" :disabled="!form.id_progetto">
              <option value="">{{ $t('common.none') }}</option>
              <option v-for="t in projectTasks" :key="t.id" :value="t.id" :disabled="isEdit && t.id === task?.id">
                {{ t.codice }} — {{ t.nome }}
              </option>
            </select>
          </div>
          <div>
            <label class="field-label">{{ $t('tasks.predecessor') }}</label>
            <select v-model="form.depend" class="field-input" :disabled="!form.id_progetto">
              <option value="">{{ $t('common.none') }}</option>
              <option v-for="t in projectTasks" :key="t.id" :value="t.id" :disabled="isEdit && t.id === task?.id">
                {{ t.codice }} — {{ t.nome }}
              </option>
            </select>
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

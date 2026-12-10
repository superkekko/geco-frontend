import { reactive, watch, ref, computed } from 'vue';
import Modal from '../../components/Modal.js';
import { issuesApi } from '../../api/issues.js';
import { projectsApi } from '../../api/projects.js';
import { usersApi } from '../../api/users.js';
import { ApiError } from '../../api/http.js';
import { ROLE_GROUPS, usersInRoles } from '../../utils/roles.js';
import { t } from '../../i18n/index.js';

const EMPTY_FORM = () => ({
  nome: '', id_progetto: '', assegnatario: '', dettagli: '', data_scadenza: '',
  id_task: '', id_padre: '',
});

const OPTIONAL_FIELDS = ['dettagli', 'data_scadenza', 'id_task', 'id_padre'];

function buildPayload(form) {
  const payload = {
    nome: form.nome.trim(),
    id_progetto: Number(form.id_progetto),
    assegnatario: form.assegnatario,
  };
  for (const key of OPTIONAL_FIELDS) {
    if (form[key] !== '' && form[key] !== null && form[key] !== undefined) {
      payload[key] = form[key];
    }
  }
  return payload;
}

export default {
  name: 'IssueFormModal',
  components: { Modal },
  props: {
    open: { type: Boolean, default: false },
    issue: { type: Object, default: null }, // se presente => modalità modifica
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
    const projectIssues = ref([]);
    const loadingOptions = ref(false);

    async function loadProjectRelated(projectId) {
      if (!projectId) { projectTasks.value = []; projectIssues.value = []; return; }
      [projectTasks.value, projectIssues.value] = await Promise.all([
        projectsApi.tasks(Number(projectId)),
        issuesApi.listAll({ id_progetto: Number(projectId) }),
      ]);
    }

    watch(() => props.open, async (open) => {
      if (!open) return;
      errors.value = [];
      isEdit.value = !!props.issue;
      Object.assign(form, EMPTY_FORM(), props.issue ? {
        nome: props.issue.nome,
        id_progetto: props.issue.id_progetto,
        assegnatario: props.issue.assegnatario || '',
        dettagli: props.issue.dettagli || '',
        data_scadenza: props.issue.data_scadenza || '',
        id_task: props.issue.id_task || '',
        id_padre: props.issue.id_padre || '',
      } : (props.projectId ? { id_progetto: props.projectId } : {}));

      loadingOptions.value = true;
      try {
        [projects.value, users.value] = await Promise.all([projectsApi.listAll(), usersApi.listAll()]);
        await loadProjectRelated(form.id_progetto);
      } finally {
        loadingOptions.value = false;
      }
    });

    watch(() => form.id_progetto, (id) => loadProjectRelated(id));

    async function save() {
      errors.value = [];
      if (!form.nome.trim()) { errors.value = [t('tasks.errName')]; return; }
      if (!form.id_progetto) { errors.value = [t('tasks.errProject')]; return; }
      if (!form.assegnatario) { errors.value = [t('tasks.errAssignee')]; return; }

      saving.value = true;
      try {
        const payload = buildPayload(form);
        const result = isEdit.value
          ? await issuesApi.update(props.issue.id, payload)
          : await issuesApi.create(payload);
        emit('saved', result);
      } catch (e) {
        errors.value = e instanceof ApiError ? (e.validation.length ? e.validation : [e.message]) : [t('common.unexpectedError')];
      } finally {
        saving.value = false;
      }
    }

    const assigneeOptions = computed(() => usersInRoles(users.value, ROLE_GROUPS.ISSUE_ASSIGNEE));

    return { form, errors, saving, isEdit, projects, users, assigneeOptions, projectTasks, projectIssues, loadingOptions, save };
  },
  template: /* html */ `
    <Modal :open="open" :title="isEdit ? $t('issues.editTitle') : $t('issues.newTitle')" size="lg" @close="$emit('close')">
      <div class="space-y-3">
        <div class="grid grid-cols-3 gap-3">
          <div class="col-span-2">
            <label class="field-label">{{ $t('projects.name') }} *</label>
            <input v-model="form.nome" type="text" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('issues.dueDate') }}</label>
            <input v-model="form.data_scadenza" type="date" class="field-input" />
          </div>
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

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">{{ $t('issues.linkedTask') }}</label>
            <select v-model="form.id_task" class="field-input" :disabled="!form.id_progetto">
              <option value="">{{ $t('common.none') }}</option>
              <option v-for="t in projectTasks" :key="t.id" :value="t.id">{{ t.codice }} — {{ t.nome }}</option>
            </select>
          </div>
          <div>
            <label class="field-label">{{ $t('issues.parent') }}</label>
            <select v-model="form.id_padre" class="field-input" :disabled="!form.id_progetto">
              <option value="">{{ $t('issues.noParent') }}</option>
              <option v-for="i in projectIssues" :key="i.id" :value="i.id" :disabled="isEdit && i.id === issue?.id">
                {{ i.codice }} — {{ i.nome }}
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

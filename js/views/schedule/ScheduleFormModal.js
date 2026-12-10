import { reactive, watch, ref } from 'vue';
import Modal from '../../components/Modal.js';
import ConfirmDialog from '../../components/ConfirmDialog.js';
import { scheduleApi } from '../../api/schedule.js';
import { ApiError } from '../../api/http.js';
import { t } from '../../i18n/index.js';

const EMPTY_FORM = () => ({ resource: '', data_inizio: '', data_fine: '', project: '' });

export default {
  name: 'ScheduleFormModal',
  components: { Modal, ConfirmDialog },
  props: {
    open: { type: Boolean, default: false },
    entry: { type: Object, default: null }, // se presente => modalità modifica
    resourceOptions: { type: Array, default: () => [] }, // [{ id, usr_id, name }]
    projectOptions: { type: Array, default: () => [] },  // [{ id, codice, nome, cliente }]
  },
  emits: ['close', 'saved', 'deleted'],
  setup(props, { emit }) {
    const form = reactive(EMPTY_FORM());
    const errors = ref([]);
    const saving = ref(false);
    const isEdit = ref(false);
    const showDelete = ref(false);
    const deleting = ref(false);

    watch(() => props.open, (open) => {
      if (!open) return;
      errors.value = [];
      isEdit.value = !!props.entry;
      Object.assign(form, EMPTY_FORM(), props.entry ? {
        resource: props.entry.resource,
        data_inizio: props.entry.data_inizio,
        data_fine: props.entry.data_fine,
        project: props.entry.project,
      } : {});
    });

    async function save() {
      errors.value = [];
      if (!form.resource) { errors.value = [t('schedule.errResource')]; return; }
      if (!form.data_inizio || !form.data_fine) { errors.value = [t('schedule.errDates')]; return; }
      if (!form.project) { errors.value = [t('tasks.errProject')]; return; }

      saving.value = true;
      try {
        const payload = { ...form, project: Number(form.project) };
        const result = isEdit.value
          ? await scheduleApi.update(props.entry.id, payload)
          : await scheduleApi.create(payload);
        emit('saved', result);
      } catch (e) {
        errors.value = e instanceof ApiError ? (e.validation.length ? e.validation : [e.message]) : [t('common.unexpectedError')];
      } finally {
        saving.value = false;
      }
    }

    async function confirmDelete() {
      deleting.value = true;
      try {
        await scheduleApi.remove(props.entry.id);
        showDelete.value = false;
        emit('deleted');
      } catch (e) {
        errors.value = e instanceof ApiError ? [e.message] : [t('common.unexpectedError')];
        showDelete.value = false;
      } finally {
        deleting.value = false;
      }
    }

    return { form, errors, saving, isEdit, showDelete, deleting, save, confirmDelete };
  },
  template: /* html */ `
    <Modal :open="open" :title="isEdit ? $t('schedule.editTitle') : $t('schedule.newTitle')" size="md" @close="$emit('close')">
      <div class="space-y-3">
        <div>
          <label class="field-label">{{ $t('schedule.resource') }} *</label>
          <select v-model="form.resource" class="field-input">
            <option value="" disabled>{{ $t('schedule.selectResource') }}</option>
            <option v-for="r in resourceOptions" :key="r.id" :value="r.name">{{ r.name }}</option>
          </select>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">{{ $t('tasks.startDate') }} *</label>
            <input v-model="form.data_inizio" type="date" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('tasks.endDate') }} *</label>
            <input v-model="form.data_fine" type="date" class="field-input" />
          </div>
        </div>

        <div>
          <label class="field-label">{{ $t('projects.one') }} *</label>
          <select v-model="form.project" class="field-input">
            <option value="" disabled>{{ $t('tasks.selectProject') }}</option>
            <option v-for="p in projectOptions" :key="p.id" :value="p.id">
              {{ p.codice }} — {{ p.nome }}<span v-if="p.cliente"> ({{ p.cliente }})</span>
            </option>
          </select>
        </div>

        <ul v-if="errors.length" class="space-y-0.5">
          <li v-for="(err, i) in errors" :key="i" class="field-error">{{ err }}</li>
        </ul>
      </div>

      <template #footer>
        <button v-if="isEdit" class="btn btn-danger mr-auto" @click="showDelete = true">{{ $t('common.delete') }}</button>
        <button class="btn btn-secondary" @click="$emit('close')" :disabled="saving">{{ $t('common.cancel') }}</button>
        <button class="btn btn-primary" @click="save" :disabled="saving">
          {{ saving ? $t('common.saving') : $t('common.save') }}
        </button>
      </template>
    </Modal>

    <ConfirmDialog
      :open="showDelete"
      :title="$t('schedule.deleteTitle')"
      :message="$t('common.irreversible')"
      :confirm-label="$t('common.delete')"
      danger
      :loading="deleting"
      @confirm="confirmDelete"
      @close="showDelete = false"
    />
  `,
};

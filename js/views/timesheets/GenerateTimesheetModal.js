import { reactive, watch, ref, computed } from 'vue';
import Modal from '../../components/Modal.js';
import { timesheetsApi } from '../../api/timesheets.js';
import { usersApi } from '../../api/users.js';
import { authStore } from '../../auth/authStore.js';
import { ApiError } from '../../api/http.js';
import { hasRole, TIMESHEET_GENERATE_FOR_OTHERS } from '../../utils/roles.js';
import { t } from '../../i18n/index.js';

function currentPeriod() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export default {
  name: 'GenerateTimesheetModal',
  components: { Modal },
  props: {
    open: { type: Boolean, default: false },
  },
  emits: ['close', 'generated'],
  setup(props, { emit }) {
    const form = reactive({ period: currentPeriod(), forOther: false, user_id: '' });
    const users = ref([]);
    const errors = ref([]);
    const saving = ref(false);

    // "Conto terzi": solo HR/Accounting (e Admin/SuperAdmin) possono generare
    // il timesheet di un altro utente — vedi TimesheetService::generate()
    // nel BE, che applica lo stesso controllo lato server.
    const canGenerateForOthers = computed(() => hasRole(authStore.state.user?.group, TIMESHEET_GENERATE_FOR_OTHERS));

    watch(() => props.open, async (open) => {
      if (!open) return;
      errors.value = [];
      form.period = currentPeriod();
      form.forOther = false;
      form.user_id = '';
      if (canGenerateForOthers.value) {
        users.value = await usersApi.listAll();
      }
    });

    async function save() {
      errors.value = [];
      saving.value = true;
      try {
        const timesheet = await timesheetsApi.generate(form.period, form.forOther ? form.user_id : null);
        emit('generated', timesheet);
      } catch (e) {
        errors.value = e instanceof ApiError ? [e.message] : [t('common.unexpectedError')];
      } finally {
        saving.value = false;
      }
    }

    return { form, users, errors, saving, authStore, canGenerateForOthers, save };
  },
  template: /* html */ `
    <Modal :open="open" :title="$t('timesheets.generate')" size="sm" @close="$emit('close')">
      <div class="space-y-3">
        <div>
          <label class="field-label">{{ $t('timesheets.month') }} *</label>
          <input v-model="form.period" type="month" class="field-input" />
        </div>

        <label v-if="canGenerateForOthers" class="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" v-model="form.forOther" class="accent-brand w-4 h-4" />
          {{ $t('timesheets.forOther') }}
        </label>

        <div v-if="canGenerateForOthers && form.forOther">
          <label class="field-label">{{ $t('common.user') }}</label>
          <select v-model="form.user_id" class="field-input">
            <option value="">{{ $t('common.selectUser') }}</option>
            <option v-for="u in users" :key="u.usr_id" :value="u.usr_id">{{ u.name }}</option>
          </select>
        </div>

        <ul v-if="errors.length" class="space-y-0.5">
          <li v-for="(err, i) in errors" :key="i" class="field-error">{{ err }}</li>
        </ul>
      </div>

      <template #footer>
        <button class="btn btn-secondary" @click="$emit('close')" :disabled="saving">{{ $t('common.cancel') }}</button>
        <button class="btn btn-primary" @click="save" :disabled="saving">
          {{ saving ? $t('timesheets.generating') : $t('timesheets.generateShort') }}
        </button>
      </template>
    </Modal>
  `,
};
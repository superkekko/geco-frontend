import { reactive, watch, ref } from 'vue';
import Modal from '../../components/Modal.js';
import { timesheetsApi, EXPENSE_TYPES } from '../../api/timesheets.js';
import { ApiError } from '../../api/http.js';
import { currencySymbol } from '../../utils/format.js';
import { t } from '../../i18n/index.js';

const EMPTY_FORM = () => ({ expense_type: '', value: '', note: '' });

export default {
  name: 'ExpenseModal',
  components: { Modal },
  props: {
    open: { type: Boolean, default: false },
    timesheetId: { type: Number, required: true },
    detailId: { type: Number, default: null },   // per una nuova spesa
    expense: { type: Object, default: null },     // se presente => modalità modifica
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
      isEdit.value = !!props.expense;
      Object.assign(form, EMPTY_FORM(), props.expense ? {
        expense_type: props.expense.expense_type,
        value: props.expense.value,
        note: props.expense.note || '',
      } : {});
    });

    async function save() {
      errors.value = [];
      if (!form.expense_type.trim()) { errors.value = [t('timesheets.errExpenseType')]; return; }
      if (form.value === '' || isNaN(Number(form.value))) { errors.value = [t('timesheets.errExpenseValue')]; return; }

      saving.value = true;
      try {
        const timesheet = isEdit.value
          ? await timesheetsApi.editExpense(props.timesheetId, props.expense.id, form)
          : await timesheetsApi.addExpense(props.timesheetId, props.detailId, form);
        emit('saved', timesheet);
      } catch (e) {
        errors.value = e instanceof ApiError ? [e.message] : [t('common.unexpectedError')];
      } finally {
        saving.value = false;
      }
    }

    async function remove() {
      saving.value = true;
      try {
        const timesheet = await timesheetsApi.deleteExpense(props.timesheetId, props.expense.id);
        emit('saved', timesheet);
      } catch (e) {
        errors.value = e instanceof ApiError ? [e.message] : [t('common.unexpectedError')];
      } finally {
        saving.value = false;
      }
    }

    return { form, errors, saving, isEdit, EXPENSE_TYPES, save, remove, currencySymbol };
  },
  template: /* html */ `
    <Modal :open="open" :title="isEdit ? $t('timesheets.editExpense') : $t('timesheets.newExpense')" size="sm" @close="$emit('close')">
      <div class="space-y-3">
        <div>
          <label class="field-label">{{ $t('projects.kind') }} *</label>
          <select v-model="form.expense_type" class="field-input">
            <option value="" disabled>{{ $t('common.select') }}</option>
            <option v-for="t in EXPENSE_TYPES" :key="t" :value="t">{{ $status(t) }}</option>
          </select>
        </div>
        <div>
          <label class="field-label">{{ $t('common.amount') }} ({{ currencySymbol() }}) *</label>
          <NumericInput v-model="form.value" class="field-input" />
        </div>
        <div>
          <label class="field-label">{{ $t('common.notes') }}</label>
          <textarea v-model="form.note" rows="2" class="field-input resize-none"></textarea>
        </div>

        <ul v-if="errors.length" class="space-y-0.5">
          <li v-for="(err, i) in errors" :key="i" class="field-error">{{ err }}</li>
        </ul>
      </div>

      <template #footer>
        <button v-if="isEdit" class="btn btn-danger mr-auto" :disabled="saving" @click="remove">{{ $t('common.delete') }}</button>
        <button class="btn btn-secondary" @click="$emit('close')" :disabled="saving">{{ $t('common.cancel') }}</button>
        <button class="btn btn-primary" @click="save" :disabled="saving">
          {{ saving ? $t('common.saving') : $t('common.save') }}
        </button>
      </template>
    </Modal>
  `,
};
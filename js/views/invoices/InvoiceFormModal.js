import { reactive, watch, ref } from 'vue';
import Modal from '../../components/Modal.js';
import { invoicesApi, INVOICE_TIPO_DOC } from '../../api/invoices.js';
import { TIPI_PAGAMENTO } from '../../api/company.js';
import { clientsApi } from '../../api/clients.js';
import { ApiError } from '../../api/http.js';
import { t } from '../../i18n/index.js';

const EMPTY_FORM = () => ({
  descrizione: '', client_id: '', tipo_doc: '', cond_pagamento: '',
  data_emissione: '', data_scadenza: '', note: '', with_cassa: false,
});

function buildPayload(form) {
  const payload = {
    descrizione: form.descrizione || null,
    client_id: Number(form.client_id),
    tipo_doc: form.tipo_doc,
    cond_pagamento: form.cond_pagamento,
    data_emissione: form.data_emissione,
    data_scadenza: form.data_scadenza,
  };
  if (form.note) payload.note = form.note;
  return payload;
}

export default {
  name: 'InvoiceFormModal',
  components: { Modal },
  props: {
    open: { type: Boolean, default: false },
    invoice: { type: Object, default: null }, // se presente => modalità modifica
  },
  emits: ['close', 'saved'],
  setup(props, { emit }) {
    const form = reactive(EMPTY_FORM());
    const errors = ref([]);
    const saving = ref(false);
    const isEdit = ref(false);
    const clients = ref([]);
    const loadingClients = ref(false);

    watch(() => props.open, async (open) => {
      if (!open) return;
      errors.value = [];
      isEdit.value = !!props.invoice;
      Object.assign(form, EMPTY_FORM(), props.invoice ? {
        descrizione: props.invoice.descrizione || '',
        client_id: props.invoice.client_id,
        tipo_doc: props.invoice.tipo_doc,
        cond_pagamento: props.invoice.cond_pagamento,
        data_emissione: props.invoice.data_emissione,
        data_scadenza: props.invoice.data_scadenza,
        note: props.invoice.note || '',
      } : { data_emissione: new Date().toISOString().slice(0, 10) });

      loadingClients.value = true;
      try {
        clients.value = await clientsApi.listAll();
      } finally {
        loadingClients.value = false;
      }
    });

    async function save() {
      errors.value = [];
      if (!isEdit.value) {
        if (!form.client_id) { errors.value = [t('projects.errClient')]; return; }
        if (!form.tipo_doc) { errors.value = [t('invoices.errDocType')]; return; }
        if (!form.cond_pagamento.trim()) { errors.value = [t('invoices.errPayment')]; return; }
        if (!form.data_emissione) { errors.value = [t('invoices.errIssueDate')]; return; }
        if (!form.data_scadenza) { errors.value = [t('invoices.errDueDate')]; return; }
      }

      saving.value = true;
      try {
        const payload = buildPayload(form);
        if (!isEdit.value) payload.with_cassa = form.with_cassa ? 1 : 0;
        const result = isEdit.value
          ? await invoicesApi.update(props.invoice.id, payload)
          : await invoicesApi.create(payload);
        emit('saved', result);
      } catch (e) {
        errors.value = e instanceof ApiError ? (e.validation.length ? e.validation : [e.message]) : [t('common.unexpectedError')];
      } finally {
        saving.value = false;
      }
    }

    return { form, errors, saving, isEdit, clients, loadingClients, INVOICE_TIPO_DOC, TIPI_PAGAMENTO, save };
  },
  template: /* html */ `
    <Modal :open="open" :title="isEdit ? $t('invoices.editTitle') : $t('invoices.newTitle')" size="lg" @close="$emit('close')">
      <div class="space-y-3">
        <div>
          <label class="field-label">{{ $t('common.description') }}</label>
          <input v-model="form.descrizione" type="text" class="field-input" />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">{{ $t('common.client') }} *</label>
            <select v-model="form.client_id" class="field-input" :disabled="loadingClients">
              <option value="" disabled>{{ loadingClients ? $t('common.loading') : $t('projects.selectClient') }}</option>
              <option v-for="c in clients" :key="c.id" :value="c.id">{{ c.intestazione }} — {{ c.piva }}</option>
            </select>
          </div>
          <div>
            <label class="field-label">{{ $t('invoices.docType') }} *</label>
            <select v-model="form.tipo_doc" class="field-input">
              <option value="" disabled>{{ $t('common.select') }}</option>
              <option v-for="(label, code) in INVOICE_TIPO_DOC" :key="code" :value="code">{{ $code('docTypes', code) }}</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="field-label">{{ $t('invoices.paymentCondition') }} *</label>
            <select v-model="form.cond_pagamento" class="field-input">
              <option value="" disabled>{{ $t('common.select') }}</option>
              <option v-for="t in TIPI_PAGAMENTO" :key="t.value" :value="t.value">{{ $code('paymentMethods', t.value) }}</option>
            </select>
          </div>
          <div>
            <label class="field-label">{{ $t('invoices.issueDate') }} *</label>
            <input v-model="form.data_emissione" type="date" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('issues.dueDate') }} *</label>
            <input v-model="form.data_scadenza" type="date" class="field-input" />
          </div>
        </div>

        <label v-if="!isEdit" class="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" v-model="form.with_cassa" class="accent-brand w-4 h-4" />
          {{ $t('invoices.applyPensionFund') }}
        </label>

        <div>
          <label class="field-label">{{ $t('common.notes') }}</label>
          <textarea v-model="form.note" rows="3" maxlength="500" class="field-input resize-none"></textarea>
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
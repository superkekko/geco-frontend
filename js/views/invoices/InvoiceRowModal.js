import { reactive, watch, ref } from 'vue';
import Modal from '../../components/Modal.js';
import ConfirmDialog from '../../components/ConfirmDialog.js';
import { invoicesApi, IVA_RATES } from '../../api/invoices.js';
import { projectsApi } from '../../api/projects.js';
import { ApiError } from '../../api/http.js';
import { t } from '../../i18n/index.js';

const EMPTY_FORM = () => ({
  id_progetto: '', codice: '', descrizione: '', quantita: '', importo_unitario: '',
  aliquota_iva: 22, imponibile: '', sconto: '', imposta: '',
});

function toNumber(v) {
  if (v === '' || v === null || v === undefined) return null;
  const n = parseFloat(String(v).replace(',', '.'));
  return isNaN(n) ? null : n;
}

export default {
  name: 'InvoiceRowModal',
  components: { Modal, ConfirmDialog },
  props: {
    open: { type: Boolean, default: false },
    invoiceId: { type: Number, required: true },
    clientId: { type: [Number, String], default: null }, // solo i progetti di questo cliente
    row: { type: Object, default: null }, // se presente => modalità modifica
  },
  emits: ['close', 'saved', 'deleted'],
  setup(props, { emit }) {
    const form = reactive(EMPTY_FORM());
    const errors = ref([]);
    const saving = ref(false);
    const isEdit = ref(false);
    const projects = ref([]);
    const showDelete = ref(false);
    const deleting = ref(false);

    watch(() => props.open, async (open) => {
      if (!open) return;
      errors.value = [];
      isEdit.value = !!props.row;
      Object.assign(form, EMPTY_FORM(), props.row ? {
        id_progetto: props.row.id_progetto || '',
        codice: props.row.codice || '',
        descrizione: props.row.descrizione,
        quantita: props.row.quantita ?? '',
        importo_unitario: props.row.importo_unitario ?? '',
        aliquota_iva: props.row.aliquota_iva ?? 22,
        imponibile: props.row.imponibile ?? '',
        sconto: props.row.sconto ?? '',
        imposta: props.row.imposta ?? '',
      } : {});
      const all = await projectsApi.listAll();
      projects.value = props.clientId
        ? all.filter((p) => String(p.client_id) === String(props.clientId))
        : all;
    });

    // Auto-calcolo imponibile da quantità × unitario (stessa logica della vecchia modale)
    watch([() => form.quantita, () => form.importo_unitario], () => {
      const q = toNumber(form.quantita);
      const u = toNumber(form.importo_unitario);
      if (q !== null && u !== null) {
        form.imponibile = (q * u).toFixed(2);
      }
    });

    // Auto-calcolo imposta da (imponibile - sconto) × aliquota%
    watch([() => form.imponibile, () => form.sconto, () => form.aliquota_iva], () => {
      const imp = toNumber(form.imponibile);
      if (imp === null) return;
      const sconto = toNumber(form.sconto) || 0;
      form.imposta = (((imp - sconto) * Number(form.aliquota_iva)) / 100).toFixed(2);
    });

    async function save() {
      errors.value = [];
      if (!form.id_progetto) { errors.value = [t('invoices.errJobProject')]; return; }
      if (!form.descrizione.trim()) { errors.value = [t('invoices.errDescription')]; return; }
      if (toNumber(form.imponibile) === null) { errors.value = [t('invoices.errTaxable')]; return; }

      saving.value = true;
      try {
        const payload = {
          id_progetto: Number(form.id_progetto),
          descrizione: form.descrizione,
          aliquota_iva: Number(form.aliquota_iva),
          imponibile: form.imponibile,
        };
        if (form.codice) payload.codice = form.codice;
        if (form.quantita !== '') payload.quantita = form.quantita;
        if (form.importo_unitario !== '') payload.importo_unitario = form.importo_unitario;
        if (form.sconto !== '') payload.sconto = form.sconto;
        if (form.imposta !== '') payload.imposta = form.imposta;

        const result = isEdit.value
          ? await invoicesApi.editRow(props.invoiceId, props.row.id, payload)
          : await invoicesApi.addRow(props.invoiceId, payload);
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
        const result = await invoicesApi.deleteRow(props.invoiceId, props.row.id);
        showDelete.value = false;
        emit('deleted', result);
      } catch (e) {
        errors.value = e instanceof ApiError ? [e.message] : [t('common.unexpectedError')];
        showDelete.value = false;
      } finally {
        deleting.value = false;
      }
    }

    return { form, errors, saving, isEdit, projects, IVA_RATES, showDelete, deleting, save, confirmDelete };
  },
  template: /* html */ `
    <Modal :open="open" :title="isEdit ? $t('invoices.editRow') : $t('invoices.newRow')" size="lg" @close="$emit('close')">
      <div class="space-y-3">
        <div class="grid grid-cols-3 gap-3">
          <div class="col-span-2">
            <label class="field-label">{{ $t('invoices.jobProject') }} *</label>
            <select v-model="form.id_progetto" class="field-input">
              <option value="" disabled>{{ $t('tasks.selectProject') }}</option>
              <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.codice }} — {{ p.nome }}</option>
            </select>
          </div>
          <div>
            <label class="field-label">{{ $t('common.code') }}</label>
            <input v-model="form.codice" type="text" maxlength="4" class="field-input font-mono" placeholder="0000" />
          </div>
        </div>

        <div>
          <label class="field-label">{{ $t('common.description') }} *</label>
          <input v-model="form.descrizione" type="text" class="field-input" />
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="field-label">{{ $t('invoices.quantity') }}</label>
            <NumericInput v-model="form.quantita" :decimals="0" placeholder="0" />
          </div>
          <div>
            <label class="field-label">{{ $t('invoices.unitAmount') }}</label>
            <NumericInput v-model="form.importo_unitario" :decimals="2" placeholder="0" />
          </div>
          <div>
            <label class="field-label">{{ $t('invoices.taxable') }} * <span class="text-inksoft font-normal">({{ $t('invoices.autoTaxable') }})</span></label>
            <NumericInput v-model="form.imponibile" :decimals="2" placeholder="0" />
          </div>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="field-label">{{ $t('invoices.discount') }}</label>
            <NumericInput v-model="form.sconto" :decimals="2" placeholder="0" />
          </div>
          <div>
            <label class="field-label">{{ $t('invoices.vatRate') }}</label>
            <select v-model.number="form.aliquota_iva" class="field-input">
              <option v-for="r in IVA_RATES" :key="r" :value="r">{{ r }}%</option>
            </select>
          </div>
          <div>
            <label class="field-label">{{ $t('invoices.tax') }} <span class="text-inksoft font-normal">({{ $t('invoices.autoTax') }})</span></label>
            <NumericInput v-model="form.imposta" :decimals="2" placeholder="0" />
          </div>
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
      :title="$t('invoices.deleteRowTitle')"
      :message="$t('common.irreversible')"
      :confirm-label="$t('common.delete')"
      danger
      :loading="deleting"
      @confirm="confirmDelete"
      @close="showDelete = false"
    />
  `,
};

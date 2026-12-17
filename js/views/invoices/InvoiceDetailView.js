import { ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { invoicesApi, INVOICE_STATUSES, INVOICE_STATUS_TRANSITIONS, INVOICE_TIPO_DOC } from '../../api/invoices.js';
import { TIPI_PAGAMENTO } from '../../api/company.js';
import StatusBadge from '../../components/StatusBadge.js';
import ConfirmDialog from '../../components/ConfirmDialog.js';
import InvoiceFormModal from './InvoiceFormModal.js';
import InvoiceRowModal from './InvoiceRowModal.js';
import { ApiError } from '../../api/http.js';
import { formatMoney } from '../../utils/format.js';
import { codeLabel } from '../../i18n/index.js';
import { t } from '../../i18n/index.js';

const TABS = [
  { key: 'info', labelKey: 'common.info' },
  { key: 'rows', labelKey: 'invoices.rows' },
];

const STATUS_TONES = { bozza: 'accent', confermata: 'success', inviata: 'info', pagata: 'success', annullata: 'danger' };
// invoice.cond_pagamento contiene i codici modalità di pagamento SDI
// (MP05/MP08/...), gli stessi definiti in company.js/TIPI_PAGAMENTO.
const TIPI_PAGAMENTO_LABELS = Object.fromEntries(TIPI_PAGAMENTO.map((t) => [t.value, t.label]));

export default {
  name: 'InvoiceDetailView',
  components: { StatusBadge, ConfirmDialog, InvoiceFormModal, InvoiceRowModal },
  props: {
    id: { type: Number, required: true },
  },
  setup(props) {
    const router = useRouter();

    const invoice = ref(null);
    const loading = ref(true);
    const activeTab = ref('info');

    const showEdit = ref(false);
    const showDelete = ref(false);
    const deleting = ref(false);
    const deleteError = ref('');
    const statusError = ref('');
    const changingStatus = ref(false);
    const rowModal = ref({ open: false, row: null });
    const downloadingPdf = ref(false);
    const downloadingXml = ref(false);
    const downloadError = ref('');

    async function load() {
      loading.value = true;
      try {
        invoice.value = await invoicesApi.get(props.id);
      } finally {
        loading.value = false;
      }
    }

    onMounted(load);
    watch(() => props.id, load);

    function onEdited(updated) {
      invoice.value = { ...invoice.value, ...updated };
      showEdit.value = false;
    }

    async function onDelete() {
      deleting.value = true;
      deleteError.value = '';
      try {
        await invoicesApi.remove(props.id);
        router.push({ name: 'invoices-list' });
      } catch (e) {
        deleteError.value = e instanceof ApiError ? e.message : t('common.unexpectedError');
      } finally {
        deleting.value = false;
      }
    }

    async function onChangeStatus(status) {
      statusError.value = '';
      changingStatus.value = true;
      try {
        invoice.value = await invoicesApi.changeStatus(props.id, status);
      } catch (e) {
        // 400 (transizione non permessa, es. solo le bozze si confermano) o 403 (manca invoice-superadmin)
        statusError.value = e instanceof ApiError ? e.message : t('common.unexpectedError');
      } finally {
        changingStatus.value = false;
      }
    }

    async function downloadPdf() {
      downloadError.value = '';
      downloadingPdf.value = true;
      try {
        await invoicesApi.downloadPdf(props.id);
      } catch (e) {
        downloadError.value = e instanceof ApiError ? e.message : t('invoices.pdfFailed');
      } finally {
        downloadingPdf.value = false;
      }
    }

    async function downloadXml() {
      downloadError.value = '';
      downloadingXml.value = true;
      try {
        await invoicesApi.downloadXml(props.id);
      } catch (e) {
        downloadError.value = e instanceof ApiError ? e.message : t('invoices.xmlFailed');
      } finally {
        downloadingXml.value = false;
      }
    }

    function openAddRow() {
      rowModal.value = { open: true, row: null };
    }
    function openEditRow(row) {
      rowModal.value = { open: true, row };
    }
    function onRowSaved(updated) {
      invoice.value = updated;
      rowModal.value.open = false;
    }
    function onRowDeleted(updated) {
      invoice.value = updated;
      rowModal.value.open = false;
    }

    function formatCurrency(value) {
      if (value === null || value === undefined || value === '') return '—';
      return formatMoney(value, invoice.value?.valuta);
    }
    
    // Funzioni helper per la formattazione dei codici in etichette descrittive
    function formatTipoDoc(code) {
      return codeLabel('docTypes', code) || '—';
    }

    function formatCondPagamento(code) {
      return codeLabel('paymentMethods', code) || '—';
    }

    const canDelete = computed(() => invoice.value?.can_delete);
    const canEdit = computed(() => invoice.value?.can_edit);
    // La sequenza di stato è lineare e non ammette salti né ritorni
    // indietro (vedi InvoiceService::STATUS_TRANSITIONS): il select mostra
    // solo lo stato attuale (per tenerlo selezionato) e i prossimi stati
    // effettivamente raggiungibili da lì.
    const availableStatuses = computed(() => {
      const current = invoice.value?.status;
      if (!current) return INVOICE_STATUSES;
      return [current, ...(INVOICE_STATUS_TRANSITIONS[current] || [])];
    });

    return {
      TABS, invoice, loading, activeTab, INVOICE_STATUSES, STATUS_TONES, formatTipoDoc, formatCondPagamento, canDelete, canEdit, availableStatuses,
      showEdit, showDelete, deleting, deleteError, statusError, changingStatus, rowModal,
      downloadingPdf, downloadingXml, downloadError, downloadPdf, downloadXml,
      onEdited, onDelete, onChangeStatus, openAddRow, openEditRow, onRowSaved, onRowDeleted, formatCurrency,
    };
  },
  template: /* html */ `
    <div v-if="loading" class="text-sm text-inksoft">{{ $t('common.loading') }}</div>

    <div v-else-if="invoice">
      <div class="flex items-start justify-between mb-6">
        <div>
          <router-link to="/invoices" class="text-sm text-inksoft hover:text-brand">{{ $t('invoices.back') }}</router-link>
          <div class="flex items-center gap-3 mt-1">
            <h1 class="font-display font-semibold text-xl text-ink">
              <span class="code-chip">{{ invoice.numero }}</span> {{ formatTipoDoc(invoice.tipo_doc) }}
            </h1>
            <StatusBadge :status="invoice.status" :tone-map="STATUS_TONES" />
          </div>
          <p class="text-sm text-inksoft mt-0.5">{{ invoice.cli_intestazione }}</p>
        </div>

        <div class="flex items-center gap-2">
          <select
            class="field-input w-auto text-sm"
            :value="invoice.status"
            :disabled="changingStatus"
            @change="onChangeStatus($event.target.value)"
          >
            <option v-for="s in availableStatuses" :key="s" :value="s">{{ $status(s) }}</option>
          </select>
          <button
            class="btn btn-secondary"
            :disabled="downloadingPdf"
            @click="downloadPdf"
          >{{ downloadingPdf ? $t('invoices.downloading') : 'PDF' }}</button>
          <!-- XML SDI: solo per le fatture emesse in profilo italiano (le company en hanno solo il PDF) -->
          <button
            v-if="(invoice.lingua || 'it') === 'it'"
            class="btn btn-secondary"
            :disabled="downloadingXml"
            @click="downloadXml"
          >{{ downloadingXml ? $t('invoices.downloading') : 'XML' }}</button>
          <button
            class="btn btn-secondary"
            :disabled="!canEdit"
            :title="canEdit ? '' : $t('invoices.onlyDraftEdit')"
            @click="showEdit = true"
          >{{ $t('common.edit') }}</button>
          <button
            class="btn btn-danger"
            :disabled="!canDelete"
            :title="canDelete ? '' : $t('invoices.onlyDraftDelete')"
            @click="showDelete = true"
          >{{ $t('common.delete') }}</button>
        </div>
      </div>

      <div v-if="downloadError" class="card border-danger/40 bg-danger-light p-3.5 mb-4">
        <p class="text-sm text-danger">{{ downloadError }}</p>
      </div>

      <div v-if="!canEdit" class="card border-border bg-paper/60 p-3.5 mb-4">
        <p class="text-sm text-inksoft">{{ $t('invoices.notDraft') }}</p>
      </div>

      <div v-if="statusError" class="card border-danger/40 bg-danger-light p-3.5 mb-4">
        <p class="text-sm text-danger">{{ statusError }}</p>
      </div>

      <div class="border-b border-border mb-5 flex gap-5">
        <button
          v-for="tab in TABS" :key="tab.key"
          class="pb-2.5 text-sm font-medium border-b-2 -mb-px transition-colors"
          :class="activeTab === tab.key ? 'border-brand text-brand' : 'border-transparent text-inksoft hover:text-ink'"
          @click="activeTab = tab.key"
        >{{ $t(tab.labelKey) }}</button>
      </div>

      <!-- Tab: Informazioni -->
      <div v-if="activeTab === 'info'" class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div class="card p-5">
          <p class="text-xs text-brand font-semibold mb-2 uppercase tracking-wide">{{ $t('invoices.invoiceData') }}</p>
          <dl class="grid grid-cols-[auto_1fr] gap-y-3 gap-x-3 text-sm">
            <dt class="text-inksoft">{{ $t('invoices.issueDate') }}</dt><dd>{{ invoice.data_emissione }}</dd>
            <dt class="text-inksoft">{{ $t('issues.dueDate') }}</dt><dd>{{ invoice.data_scadenza }}</dd>
            <dt class="text-inksoft">{{ $t('invoices.paymentShort') }}</dt><dd>{{ formatCondPagamento(invoice.cond_pagamento) }}</dd>
            <dt class="text-inksoft">{{ $t('common.description') }}</dt><dd>{{ invoice.descrizione || '—' }}</dd>
          </dl>
          <div v-if="invoice.note" class="mt-4 pt-4 border-t border-border">
            <p class="text-xs text-inksoft mb-1">{{ $t('common.notes') }}</p>
            <p class="text-sm whitespace-pre-wrap">{{ invoice.note }}</p>
          </div>
        </div>

        <div class="card p-5">
          <p class="text-xs text-brand font-semibold mb-2 uppercase tracking-wide">{{ $t('common.client') }}</p>
          <dl class="grid grid-cols-[auto_1fr] gap-y-3 gap-x-3 text-sm">
            <dt class="text-inksoft">{{ $t('clients.heading') }}</dt><dd>{{ invoice.cli_intestazione }}</dd>
            <dt class="text-inksoft">{{ $t('clients.vat') }}</dt><dd class="font-mono text-xs">{{ invoice.cli_piva }}</dd>
            <dt class="text-inksoft">{{ $t('clients.seat') }}</dt><dd>{{ invoice.cli_sede || '—' }}</dd>
            <dt class="text-inksoft">{{ $t('clients.pec') }}</dt><dd class="break-all">{{ invoice.cli_pec || '—' }}</dd>
          </dl>
        </div>

        <div class="card p-5 bg-brand-dark text-white flex flex-col justify-between">
          <div>
            <p class="text-xs text-brand-light font-semibold mb-2 uppercase tracking-wide">{{ $t('invoices.totals') }}</p>
            <dl class="grid grid-cols-[auto_1fr] gap-y-3 gap-x-3 text-sm">
              <dt class="text-brand-light">{{ $t('invoices.taxable') }}</dt><dd class="text-right">{{ formatCurrency(invoice.totals.imponibile) }}</dd>
              <dt class="text-brand-light">{{ $t('invoices.discount') }}</dt><dd class="text-right">{{ formatCurrency(invoice.totals.sconto) }}</dd>
              <dt class="text-brand-light">{{ $t('invoices.tax') }}</dt><dd class="text-right">{{ formatCurrency(invoice.totals.imposta) }}</dd>
            </dl>
          </div>
          <div class="mt-4 pt-3 border-t border-white/20 flex items-baseline justify-between">
            <span class="text-xs text-brand-light">{{ $t('invoices.total') }}</span>
            <span class="text-2xl font-display font-semibold text-accent">{{ formatCurrency(invoice.totals.totale) }}</span>
          </div>
        </div>
      </div>

      <!-- Tab: Righe -->
      <div v-else-if="activeTab === 'rows'">
        <div class="flex justify-end mb-3">
          <button v-if="canEdit" class="btn btn-primary btn-sm" @click="openAddRow">{{ $t('invoices.addRow') }}</button>
        </div>

        <div class="card overflow-hidden">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-border bg-paper/70 text-left">
                <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide">{{ $t('invoices.job') }}</th>
                <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide">{{ $t('common.description') }}</th>
                <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide text-right">{{ $t('invoices.taxable') }}</th>
                <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide text-right">{{ $t('invoices.discount') }}</th>
                <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide text-right">{{ $t('invoices.vat') }}</th>
                <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide text-right">{{ $t('invoices.tax') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!invoice.rows.length">
                <td colspan="6" class="px-3 py-8 text-center text-sm text-inksoft">{{ $t('invoices.noRows') }}</td>
              </tr>
              <tr
                v-for="row in invoice.rows" :key="row.id"
                class="border-b border-border last:border-0 data-row"
                :class="canEdit ? 'cursor-pointer' : ''"
                @click="canEdit && openEditRow(row)"
              >
                <td class="px-3 py-2 text-xs text-inksoft">{{ row.desc_commessa }}</td>
                <td class="px-3 py-2">{{ row.descrizione }}</td>
                <td class="px-3 py-2 text-right">{{ formatCurrency(row.imponibile) }}</td>
                <td class="px-3 py-2 text-right">{{ formatCurrency(row.sconto) }}</td>
                <td class="px-3 py-2 text-right">{{ row.aliquota_iva }}%</td>
                <td class="px-3 py-2 text-right">{{ formatCurrency(row.imposta) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <InvoiceFormModal :open="showEdit" :invoice="invoice" @close="showEdit = false" @saved="onEdited" />

      <InvoiceRowModal
        :open="rowModal.open"
        :invoice-id="id"
        :client-id="invoice?.client_id"
        :row="rowModal.row"
        @close="rowModal.open = false"
        @saved="onRowSaved"
        @deleted="onRowDeleted"
      />

      <ConfirmDialog
        :open="showDelete"
        :title="$t('invoices.deleteTitle')"
        :message="deleteError || $t('common.irreversible')"
        :confirm-label="$t('common.delete')"
        danger
        :loading="deleting"
        @confirm="onDelete"
        @close="showDelete = false; deleteError = ''"
      />
    </div>
  `,
};
import { ref, reactive, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { invoicesApi, INVOICE_STATUSES, INVOICE_TIPO_DOC } from '../../api/invoices.js';
import { companyApi } from '../../api/company.js';
import { authStore } from '../../auth/authStore.js';
import DataTable from '../../components/DataTable.js';
import SearchInput from '../../components/SearchInput.js';
import PaginationBar from '../../components/PaginationBar.js';
import StatusBadge from '../../components/StatusBadge.js';
import InvoiceFormModal from './InvoiceFormModal.js';
import { usePaginatedList } from '../../utils/usePaginatedList.js';
import { localeTag } from '../../i18n/index.js';

const COLUMNS_BASE = [
  { key: 'numero', label: 'Numero', mono: true },
  { key: 'cli_intestazione', label: 'Cliente' },
  { key: 'tipo_doc', label: 'Tipo' },
  { key: 'data_emissione', label: 'Emissione' },
  { key: 'imponibile_totale', label: 'Imponibile', class: 'text-right' },
  { key: 'status', label: 'Stato' },
];

const STATUS_TONES = { bozza: 'accent', confermata: 'success', inviata: 'info', pagata: 'success', annullata: 'danger' };

export default {
  name: 'InvoiceListView',
  components: { DataTable, SearchInput, PaginationBar, StatusBadge, InvoiceFormModal },
  setup() {
    const router = useRouter();
    const isSuperAdmin = authStore.hasRole('SuperAdmin');

    const companies = ref([]);
    const showCreate = ref(false);
    const filters = reactive({ status: '', tipo_doc: '', ...(isSuperAdmin ? { client_id: '' } : {}) });

    // SuperAdmin gestisce le fatture di tutte le company (vedi
    // InvoiceService::listForUser) — colonna e filtro azienda in più
    // rispetto alla vista "normale" di un singolo tenant.
    const COLUMNS = isSuperAdmin
      ? [COLUMNS_BASE[0], { key: 'company_name', label: 'Azienda' }, ...COLUMNS_BASE.slice(1)]
      : COLUMNS_BASE;

    const {
      rows: invoices, loading, search, page, total, totalPages, perPage, load, goToPage,
    } = usePaginatedList((f) => invoicesApi.list(f), { extraFilters: filters });

    onMounted(async () => {
      if (isSuperAdmin) {
        companies.value = await companyApi.listAll();
      }
      load();
    });

    function openInvoice(row) {
      router.push({ name: 'invoices-detail', params: { id: row.id } });
    }

    function onCreated(invoice) {
      showCreate.value = false;
      router.push({ name: 'invoices-detail', params: { id: invoice.id } });
    }

    function formatCurrency(value) {
      if (value === null || value === undefined || value === '') return '—';
      return Number(value).toLocaleString(localeTag(), { style: 'currency', currency: 'EUR' });
    }
    
    function formatTipoDoc(code) {
      return INVOICE_TIPO_DOC[code] || code || '—';
    }

    return {
      invoices, companies, loading, search, page, total, totalPages, perPage, goToPage,
      showCreate, filters, isSuperAdmin,
      COLUMNS, INVOICE_STATUSES, INVOICE_TIPO_DOC, STATUS_TONES, formatTipoDoc,
      openInvoice, onCreated, formatCurrency,
    };
  },
  template: /* html */ `
    <div>
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 class="font-display font-semibold text-xl text-ink">{{ isSuperAdmin ? 'Fatture di abbonamento' : 'Fatture' }}</h1>
          <p v-if="isSuperAdmin" class="text-xs text-inksoft mt-0.5">
            Fatturazione SaaS verso i tenant — generate automaticamente in base al piano di ciascuna company.
          </p>
        </div>
        <button v-if="!isSuperAdmin" class="btn btn-primary" @click="showCreate = true">+ Nuova fattura</button>
      </div>

      <div class="flex gap-3 mb-4 flex-wrap">
        <SearchInput v-model="search" placeholder="Cerca per numero o azienda…" />
        <select v-if="isSuperAdmin" v-model="filters.client_id" class="field-input max-w-[14rem]">
          <option value="">Tutte le aziende</option>
          <option v-for="c in companies" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
        <select v-model="filters.status" class="field-input max-w-[10rem]">
          <option value="">Tutti gli stati</option>
          <option v-for="s in INVOICE_STATUSES" :key="s" :value="s">{{ s }}</option>
        </select>
        <select v-model="filters.tipo_doc" class="field-input max-w-[12rem]">
          <option value="">Tutti i tipi</option>
          <option v-for="(label, code) in INVOICE_TIPO_DOC" :key="code" :value="code">{{ label }}</option>
        </select>
      </div>

      <DataTable
        :columns="COLUMNS"
        :rows="invoices"
        :loading="loading"
        empty-message="Nessuna fattura trovata."
        @row-click="openInvoice"
      >
    	<template #cell-tipo_doc="{ row }">{{ formatTipoDoc(row.tipo_doc) }}</template>
        <template #cell-imponibile_totale="{ row }">{{ formatCurrency(row.imponibile_totale) }}</template>
        <template #cell-status="{ row }"><StatusBadge :status="row.status" :tone-map="STATUS_TONES" /></template>
      </DataTable>
      <PaginationBar :page="page" :total-pages="totalPages" :total="total" :per-page="perPage" @change="goToPage" />

      <InvoiceFormModal :open="showCreate" @close="showCreate = false" @saved="onCreated" />
    </div>
  `,
};
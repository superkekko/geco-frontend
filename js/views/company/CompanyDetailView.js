import { ref, reactive, onMounted, watch } from 'vue';
import { companyApi, COMPANY_STATUSES, REGIMI_FISCALI, TIPI_PAGAMENTO } from '../../api/company.js';
import { authStore } from '../../auth/authStore.js';
import StatusBadge from '../../components/StatusBadge.js';
import StatusEditor from './StatusEditor.js';
import SiteEditor from './SiteEditor.js';
import { ApiError } from '../../api/http.js';
import { formatCurrency } from '../../utils/format.js';
import { t } from '../../i18n/index.js';

// Tab "Stati" (task e issue): solo per l'Admin della propria company
const STATUSES_TAB = { key: 'statuses', labelKey: 'company.statuses' };
const SITES_TAB = { key: 'sites', labelKey: 'company.sites' }; // sedi con festività, solo Admin della propria company
const TABS_BASE = [
  { key: 'info', labelKey: 'common.info' },
  { key: 'billing', labelKey: 'company.billing' },
  { key: 'invoices', labelKey: 'clients.invoices' },
];

export default {
  name: 'CompanyDetailView',
  components: { StatusBadge, StatusEditor, SiteEditor },
  props: {
    id: { type: Number, required: true },
  },
  setup(props) {
    const company = ref(null);
    const loading = ref(true);
    const activeTab = ref('info');
    const isSuperAdmin = authStore.hasRole('SuperAdmin');
    const standalone = authStore.isStandalone();
    // Anagrafica modificabile da SuperAdmin (SaaS) o dall'Admin (standalone); piano/fatture SaaS solo in SaaS
    const canEditInfo = authStore.canManagePlatform();
    const canEditStatuses = authStore.hasRole('Admin') && Number(authStore.state.user?.company_id) === Number(props.id);
    const BASE = standalone ? TABS_BASE.filter((x) => x.key !== 'invoices') : TABS_BASE;
    const TABS = canEditStatuses ? [...BASE, SITES_TAB, STATUSES_TAB] : BASE;

    const infoForm = reactive({
      name: '', piva: '', cf: '', pec: '', telefono: '', sede: '', nazione: '', stato: '',
    });
    const infoErrors = ref([]);
    const savingInfo = ref(false);

    const billingForm = reactive({
      bill_type: 'month', importo: '', sconto: '', spazio: '', seats: 1,
      lingua: 'it', regime_fiscale: 'RF01', valuta: 'EUR', iban: '', bic: '', banca: '', tipo_pagamento: 'MP05',
      cassaprevidenziale: '', aliquotacassa: '', ivacassa: '',
      forecast_purge_day: 10,
    });
    const billingErrors = ref([]);
    const savingBilling = ref(false);

    const saasInvoices = ref([]);
    const loadingInvoices = ref(false);
    let invoicesLoaded = false;

    async function loadInvoices() {
      if (invoicesLoaded) return;
      loadingInvoices.value = true;
      try {
        saasInvoices.value = await companyApi.invoices(props.id);
        invoicesLoaded = true;
      } finally {
        loadingInvoices.value = false;
      }
    }

    watch(activeTab, (tab) => {
      if (tab === 'invoices') loadInvoices();
    });

    function fillForms(data) {
      Object.assign(infoForm, {
        name: data.name, piva: data.piva, cf: data.cf || '', pec: data.pec,
        telefono: data.telefono || '', sede: data.sede || '', nazione: data.nazione || '', stato: data.stato,
      });
      Object.assign(billingForm, {
        bill_type: data.bill_type || 'month',
        importo: data.importo ?? '', sconto: data.sconto ?? '', spazio: data.spazio ?? '', seats: data.seats ?? 1,
        lingua: data.lingua || 'it', regime_fiscale: data.regime_fiscale || 'RF01', valuta: data.valuta || 'EUR',
        iban: data.iban || '', bic: data.bic || '', banca: data.banca || '', tipo_pagamento: data.tipo_pagamento || 'MP05',
        cassaprevidenziale: data.cassaprevidenziale || '',
        aliquotacassa: data.aliquotacassa ?? '', ivacassa: data.ivacassa ?? '',
        forecast_purge_day: data.forecast_purge_day ?? 10,
      });
    }

    async function load() {
      loading.value = true;
      invoicesLoaded = false;
      saasInvoices.value = [];
      try {
        company.value = await companyApi.get(props.id);
        fillForms(company.value);
      } finally {
        loading.value = false;
      }
    }

    onMounted(load);
    watch(() => props.id, load);

    async function saveInfo() {
      infoErrors.value = [];
      if (!infoForm.name.trim()) { infoErrors.value = [t('tasks.errName')]; return; }
      // P.IVA e PEC servono alla fatturazione elettronica SDI: obbligatorie solo per le company italiane
      const isIt = (company.value?.lingua || 'it') === 'it';
      if (isIt && !infoForm.piva.trim()) { infoErrors.value = [t('clients.errVat')]; return; }
      if (isIt && !infoForm.pec.trim())  { infoErrors.value = [t('clients.errPec')]; return; }

      savingInfo.value = true;
      try {
        company.value = await companyApi.update(props.id, { ...infoForm });
        fillForms(company.value);
      } catch (e) {
        infoErrors.value = e instanceof ApiError ? (e.validation.length ? e.validation : [e.message]) : [t('common.unexpectedError')];
      } finally {
        savingInfo.value = false;
      }
    }

    async function saveBilling() {
      billingErrors.value = [];
      savingBilling.value = true;
      try {
        const payload = { ...billingForm };
        if (payload.lingua === 'it') payload.valuta = 'EUR'; // SDI: solo euro
        if (!isSuperAdmin) {
          delete payload.spazio;
          delete payload.bill_type;
          delete payload.importo;
          delete payload.sconto;
          delete payload.seats;
        }
        // Campi opzionali: stringa vuota non va inviata come valore (es. cassaprevidenziale nullo)
        for (const key of ['cassaprevidenziale', 'aliquotacassa', 'ivacassa', 'importo', 'sconto', 'spazio', 'forecast_purge_day']) {
          if (payload[key] === '') delete payload[key];
        }
        company.value = await companyApi.update(props.id, payload);
        fillForms(company.value);
        if (Number(authStore.state.user?.company_id) === Number(props.id)) {
          authStore.setCompanyProfile(company.value.lingua || 'it', company.value.valuta || 'EUR');
        }
      } catch (e) {
        billingErrors.value = e instanceof ApiError ? (e.validation.length ? e.validation : [e.message]) : [t('common.unexpectedError')];
      } finally {
        savingBilling.value = false;
      }
    }

    return {
      TABS, canEditStatuses, company, loading, activeTab, isSuperAdmin, standalone, canEditInfo, COMPANY_STATUSES, REGIMI_FISCALI, TIPI_PAGAMENTO,
      infoForm, infoErrors, savingInfo, saveInfo,
      billingForm, billingErrors, savingBilling, saveBilling,
      saasInvoices, loadingInvoices, formatCurrency,
    };
  },
  template: /* html */ `
    <div v-if="loading" class="text-sm text-inksoft">{{ $t('common.loading') }}</div>

    <div v-else-if="company">
      <div class="flex items-start justify-between mb-6">
        <div>
          <router-link v-if="isSuperAdmin" to="/company" class="text-sm text-inksoft hover:text-brand">{{ $t('company.back') }}</router-link>
          <div class="flex items-center gap-3 mt-1">
            <h1 class="font-display font-semibold text-xl text-ink">{{ company.name }}</h1>
            <StatusBadge :status="company.stato" />
          </div>
          <p class="text-sm text-inksoft mt-0.5 font-mono">{{ company.piva }}</p>
        </div>
        <div class="text-right text-sm text-inksoft">
          <div v-if="isSuperAdmin && !standalone">{{ $t('company.seatsOccupied', { used: company.occupied_seats, total: company.seats }) }}</div>
          <div v-else>{{ $t('company.activeUsers', { n: company.occupied_seats }) }}</div>
        </div>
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
      <!-- Dati anagrafici (nome, P.IVA, sede, ...): modificabili solo da SuperAdmin.
           Un Admin li vede in sola lettura — può intervenire solo sulle impostazioni
           fiscali, nel tab Fatturazione. -->
      <div v-if="activeTab === 'info' && canEditInfo" class="card p-5 max-w-xl space-y-3">
        <div>
          <label class="field-label">{{ $t('company.legalName') }} *</label>
          <input v-model="infoForm.name" type="text" class="field-input" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">{{ $t('clients.vat') }} *</label>
            <input v-model="infoForm.piva" type="text" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('clients.taxCode') }}</label>
            <input v-model="infoForm.cf" type="text" class="field-input" />
          </div>
        </div>
        <div>
          <label class="field-label">{{ $t('clients.seat') }}</label>
          <input v-model="infoForm.sede" type="text" :placeholder="$t('clients.seatHint')" class="field-input" />
        </div>
        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="field-label">{{ $t('clients.pec') }} *</label>
            <input v-model="infoForm.pec" type="email" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('common.phone') }}</label>
            <input v-model="infoForm.telefono" type="text" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('company.country') }}</label>
            <input v-model="infoForm.nazione" type="text" class="field-input" />
          </div>
        </div>
        <div v-if="!standalone">
          <label class="field-label">{{ $t('common.status') }}</label>
          <select v-model="infoForm.stato" class="field-input max-w-[10rem]">
            <option v-for="s in COMPANY_STATUSES" :key="s" :value="s">{{ $status(s) }}</option>
          </select>
        </div>

        <ul v-if="infoErrors.length" class="space-y-0.5">
          <li v-for="(err, i) in infoErrors" :key="i" class="field-error">{{ err }}</li>
        </ul>

        <div class="flex justify-end pt-2">
          <button class="btn btn-primary" :disabled="savingInfo" @click="saveInfo">
            {{ savingInfo ? $t('common.saving') : $t('common.save') }}
          </button>
        </div>
      </div>

      <div v-else-if="activeTab === 'info'" class="card p-5 max-w-xl space-y-3">
        <p class="text-xs text-inksoft mb-1">
          {{ $t('company.managedByPlatform') }}
        </p>
        <div class="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <div><span class="text-inksoft">{{ $t('company.legalName') }}</span><br />{{ company.name }}</div>
          <div><span class="text-inksoft">{{ $t('clients.vat') }}</span><br />{{ company.piva }}</div>
          <div><span class="text-inksoft">{{ $t('clients.taxCode') }}</span><br />{{ company.cf || '—' }}</div>
          <div><span class="text-inksoft">{{ $t('clients.pec') }}</span><br />{{ company.pec }}</div>
          <div><span class="text-inksoft">{{ $t('common.phone') }}</span><br />{{ company.telefono || '—' }}</div>
          <div><span class="text-inksoft">{{ $t('company.country') }}</span><br />{{ company.nazione || '—' }}</div>
          <div class="col-span-2"><span class="text-inksoft">{{ $t('clients.seat') }}</span><br />{{ company.sede || '—' }}</div>
        </div>
      </div>

      <!-- Tab: Fatturazione -->
      <div v-else-if="activeTab === 'billing'" class="max-w-xl space-y-4">
        <div v-if="!standalone" class="card p-5 space-y-3">
          <p class="text-xs font-medium text-inksoft uppercase tracking-wide">{{ $t('company.plan') }}</p>
          <template v-if="isSuperAdmin">
            <div class="grid grid-cols-4 gap-3">
              <div>
                <label class="field-label">{{ $t('company.billing') }}</label>
                <select v-model="billingForm.bill_type" class="field-input">
                  <option value="month">{{ $t('company.monthly') }}</option>
                  <option value="year">{{ $t('company.yearly') }}</option>
                </select>
              </div>
              <div>
                <label class="field-label">{{ $t('common.amount') }}</label>
                <NumericInput v-model="billingForm.importo" class="field-input" />
              </div>
              <div>
                <label class="field-label">{{ $t('invoices.discount') }}</label>
                <NumericInput v-model="billingForm.sconto" class="field-input" />
              </div>
              <div>
                <label class="field-label">{{ $t('company.seatsLabel') }}</label>
                <NumericInput v-model.number="billingForm.seats" decimals="0" placeholder="0"  class="field-input" />
              </div>
              <div>
                <label class="field-label">{{ $t('company.space') }}</label>
                <NumericInput v-model.number="billingForm.spazio" decimals="0" placeholder="0" class="field-input" />
              </div>
            </div>
          </template>
          <p v-else class="text-xs text-inksoft">
            {{ $t('company.planManaged') }}
          </p>
        </div>

        <div class="card p-5 space-y-3">
          <p class="text-xs font-medium text-inksoft uppercase tracking-wide">{{ $t('company.profileTitle') }}</p>
          <p class="text-xs text-inksoft">{{ $t('company.profileHelp') }}</p>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="field-label">{{ $t('company.language') }}</label>
              <select v-model="billingForm.lingua" class="field-input" @change="billingForm.lingua === 'it' && (billingForm.valuta = 'EUR')">
                <option value="it">{{ $t('company.langIt') }}</option>
                <option value="en">{{ $t('company.langEn') }}</option>
              </select>
            </div>
            <div>
              <label class="field-label">{{ $t('company.currency') }}</label>
              <select v-model="billingForm.valuta" class="field-input">
                <option value="EUR">{{ $t('company.currencyEur') }}</option>
                <option value="USD" :disabled="billingForm.lingua === 'it'">{{ $t('company.currencyUsd') }}</option>
              </select>
              <p v-if="billingForm.lingua === 'it'" class="text-xs text-inksoft mt-1">{{ $t('company.usdNeedsEn') }}</p>
            </div>
          </div>
          <p v-if="billingForm.lingua === 'en'" class="text-xs text-inksoft">{{ $t('company.noSdi') }}</p>
        </div>

        <div class="card p-5 space-y-3">
          <p class="text-xs font-medium text-inksoft uppercase tracking-wide">{{ $t('company.fiscalSettings') }}</p>
          <p class="text-xs text-inksoft">{{ $t('company.fiscalHelp') }}</p>
          <div class="grid grid-cols-2 gap-3">
            <div v-if="billingForm.lingua === 'it'">
              <label class="field-label">{{ $t('company.fiscalRegime') }}</label>
              <select v-model="billingForm.regime_fiscale" class="field-input">
                <option v-for="r in REGIMI_FISCALI" :key="r.value" :value="r.value">{{ $code('fiscalRegimes', r.value) }}</option>
              </select>
            </div>
            <div>
              <label class="field-label">{{ $t('company.paymentMethod') }}</label>
              <select v-model="billingForm.tipo_pagamento" class="field-input">
                <option v-for="t in TIPI_PAGAMENTO" :key="t.value" :value="t.value">{{ $code('paymentMethods', t.value) }}</option>
              </select>
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="sm:col-span-2">
              <label class="field-label">{{ $t('company.iban') }}</label>
              <input v-model="billingForm.iban" type="text" class="field-input font-mono" />
              <p class="text-xs text-inksoft mt-1">{{ $t('company.ibanHint') }}</p>
            </div>
            <div>
              <label class="field-label">{{ $t('company.bic') }}</label>
              <input v-model="billingForm.bic" type="text" maxlength="11" class="field-input font-mono uppercase" />
            </div>
            <div class="sm:col-span-3">
              <label class="field-label">{{ $t('company.bankName') }}</label>
              <input v-model="billingForm.banca" type="text" maxlength="100" class="field-input" />
            </div>
          </div>
          <div v-if="billingForm.lingua === 'it'" class="grid grid-cols-3 gap-3">
            <div>
              <label class="field-label">{{ $t('company.pensionFund') }}</label>
              <input v-model="billingForm.cassaprevidenziale" type="text" :placeholder="$t('company.pensionHint')" class="field-input" />
            </div>
            <div>
              <label class="field-label">{{ $t('company.pensionRate') }}</label>
              <input v-model="billingForm.aliquotacassa" type="number" step="0.01" class="field-input" />
            </div>
            <div>
              <label class="field-label">{{ $t('company.pensionVat') }}</label>
              <input v-model="billingForm.ivacassa" type="number" step="0.01" class="field-input" />
            </div>
          </div>
          <p v-if="billingForm.lingua === 'it'" class="text-xs text-inksoft">{{ $t('company.pensionOptional') }}</p>
        </div>

        <div class="card p-5 space-y-3">
          <p class="text-xs font-medium text-inksoft uppercase tracking-wide">{{ $t('company.forecast') }}</p>
          <p class="text-xs text-inksoft">
            {{ $t('company.forecastHelp') }}
          </p>
          <div class="max-w-[10rem]">
            <label class="field-label">{{ $t('company.dayOfMonth') }}</label>
            <NumericInput v-model.number="billingForm.forecast_purge_day" :decimals="0" placeholder="10" class="field-input" />
          </div>
        </div>

        <ul v-if="billingErrors.length" class="space-y-0.5">
          <li v-for="(err, i) in billingErrors" :key="i" class="field-error">{{ err }}</li>
        </ul>

        <div class="flex justify-end">
          <button class="btn btn-primary" :disabled="savingBilling" @click="saveBilling">
            {{ savingBilling ? $t('common.saving') : $t('common.save') }}
          </button>
        </div>
      </div>

      <!-- Tab: Fatture (storico abbonamento SaaS, sola lettura) -->
      <div v-else-if="activeTab === 'sites' && canEditStatuses">
        <SiteEditor />
      </div>

      <div v-else-if="activeTab === 'statuses' && canEditStatuses">
        <StatusEditor />
      </div>

      <div v-else-if="activeTab === 'invoices'" class="max-w-2xl">
        <p v-if="loadingInvoices" class="text-sm text-inksoft">{{ $t('common.loading') }}</p>
        <p v-else-if="!saasInvoices.length" class="text-sm text-inksoft">{{ $t('company.noInvoices') }}</p>
        <div v-else class="card overflow-hidden">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-border bg-paper/70 text-left">
                <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide">{{ $t('invoices.number') }}</th>
                <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide">{{ $t('common.description') }}</th>
                <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide">{{ $t('invoices.issued') }}</th>
                <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide text-right">{{ $t('invoices.taxable') }}</th>
                <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide">{{ $t('common.status') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="inv in saasInvoices" :key="inv.id" class="border-b border-border last:border-0">
                <td class="px-3 py-2.5 font-mono text-xs">{{ inv.numero }}</td>
                <td class="px-3 py-2.5">{{ inv.descrizione }}</td>
                <td class="px-3 py-2.5">{{ inv.data_emissione }}</td>
                <td class="px-3 py-2.5 text-right">{{ formatCurrency(inv.imponibile_totale) }}</td>
                <td class="px-3 py-2.5"><StatusBadge :status="inv.status" /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
};
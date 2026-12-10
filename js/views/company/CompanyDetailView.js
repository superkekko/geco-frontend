import { ref, reactive, onMounted, watch } from 'vue';
import { companyApi, COMPANY_STATUSES, REGIMI_FISCALI, TIPI_PAGAMENTO } from '../../api/company.js';
import { authStore } from '../../auth/authStore.js';
import StatusBadge from '../../components/StatusBadge.js';
import { ApiError } from '../../api/http.js';
import { formatCurrency } from '../../utils/format.js';

const TABS = [
  { key: 'info', label: 'Informazioni' },
  { key: 'billing', label: 'Fatturazione' },
  { key: 'invoices', label: 'Fatture' },
];

export default {
  name: 'CompanyDetailView',
  components: { StatusBadge },
  props: {
    id: { type: Number, required: true },
  },
  setup(props) {
    const company = ref(null);
    const loading = ref(true);
    const activeTab = ref('info');
    const isSuperAdmin = authStore.hasRole('SuperAdmin');

    const infoForm = reactive({
      name: '', piva: '', cf: '', pec: '', telefono: '', sede: '', nazione: '', stato: '',
    });
    const infoErrors = ref([]);
    const savingInfo = ref(false);

    const billingForm = reactive({
      bill_type: 'month', importo: '', sconto: '', spazio: '', seats: 1,
      lingua: 'it', regime_fiscale: 'RF01', valuta: 'EUR', iban: '', tipo_pagamento: 'MP05',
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
        iban: data.iban || '', tipo_pagamento: data.tipo_pagamento || 'MP05',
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
      if (!infoForm.name.trim()) { infoErrors.value = ['Il nome è obbligatorio']; return; }
      // P.IVA e PEC servono alla fatturazione elettronica SDI: obbligatorie solo per le company italiane
      const isIt = (company.value?.lingua || 'it') === 'it';
      if (isIt && !infoForm.piva.trim()) { infoErrors.value = ['La P.IVA è obbligatoria']; return; }
      if (isIt && !infoForm.pec.trim())  { infoErrors.value = ['La PEC è obbligatoria']; return; }

      savingInfo.value = true;
      try {
        company.value = await companyApi.update(props.id, { ...infoForm });
        fillForms(company.value);
      } catch (e) {
        infoErrors.value = e instanceof ApiError ? (e.validation.length ? e.validation : [e.message]) : ['Errore imprevisto, riprova.'];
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
          delete payload.bill_type;
          delete payload.importo;
          delete payload.sconto;
          delete payload.seats;
        }
        // Campi opzionali: stringa vuota non va inviata come valore (es. cassaprevidenziale nullo)
        for (const key of ['iban', 'cassaprevidenziale', 'aliquotacassa', 'ivacassa', 'importo', 'sconto', 'spazio', 'forecast_purge_day']) {
          if (payload[key] === '') delete payload[key];
        }
        company.value = await companyApi.update(props.id, payload);
        fillForms(company.value);
        if (Number(authStore.state.user?.company_id) === Number(props.id)) {
          authStore.setCompanyProfile(company.value.lingua || 'it', company.value.valuta || 'EUR');
        }
      } catch (e) {
        billingErrors.value = e instanceof ApiError ? (e.validation.length ? e.validation : [e.message]) : ['Errore imprevisto, riprova.'];
      } finally {
        savingBilling.value = false;
      }
    }

    return {
      TABS, company, loading, activeTab, isSuperAdmin, COMPANY_STATUSES, REGIMI_FISCALI, TIPI_PAGAMENTO,
      infoForm, infoErrors, savingInfo, saveInfo,
      billingForm, billingErrors, savingBilling, saveBilling,
      saasInvoices, loadingInvoices, formatCurrency,
    };
  },
  template: /* html */ `
    <div v-if="loading" class="text-sm text-inksoft">Caricamento…</div>

    <div v-else-if="company">
      <div class="flex items-start justify-between mb-6">
        <div>
          <router-link v-if="isSuperAdmin" to="/company" class="text-sm text-inksoft hover:text-brand">← Company</router-link>
          <div class="flex items-center gap-3 mt-1">
            <h1 class="font-display font-semibold text-xl text-ink">{{ company.name }}</h1>
            <StatusBadge :status="company.stato" />
          </div>
          <p class="text-sm text-inksoft mt-0.5 font-mono">{{ company.piva }}</p>
        </div>
        <div class="text-right text-sm text-inksoft">
          <div v-if="isSuperAdmin">{{ company.occupied_seats }} / {{ company.seats }} posti occupati</div>
          <div v-else>{{ company.occupied_seats }} utenti attivi</div>
        </div>
      </div>

      <div class="border-b border-border mb-5 flex gap-5">
        <button
          v-for="tab in TABS" :key="tab.key"
          class="pb-2.5 text-sm font-medium border-b-2 -mb-px transition-colors"
          :class="activeTab === tab.key ? 'border-brand text-brand' : 'border-transparent text-inksoft hover:text-ink'"
          @click="activeTab = tab.key"
        >{{ tab.label }}</button>
      </div>

      <!-- Tab: Informazioni -->
      <!-- Dati anagrafici (nome, P.IVA, sede, ...): modificabili solo da SuperAdmin.
           Un Admin li vede in sola lettura — può intervenire solo sulle impostazioni
           fiscali, nel tab Fatturazione. -->
      <div v-if="activeTab === 'info' && isSuperAdmin" class="card p-5 max-w-xl space-y-3">
        <div>
          <label class="field-label">Ragione sociale *</label>
          <input v-model="infoForm.name" type="text" class="field-input" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">P.IVA *</label>
            <input v-model="infoForm.piva" type="text" class="field-input" />
          </div>
          <div>
            <label class="field-label">Codice fiscale</label>
            <input v-model="infoForm.cf" type="text" class="field-input" />
          </div>
        </div>
        <div>
          <label class="field-label">Sede</label>
          <input v-model="infoForm.sede" type="text" placeholder="via, cap, città, provincia, nazione" class="field-input" />
        </div>
        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="field-label">PEC *</label>
            <input v-model="infoForm.pec" type="email" class="field-input" />
          </div>
          <div>
            <label class="field-label">Telefono</label>
            <input v-model="infoForm.telefono" type="text" class="field-input" />
          </div>
          <div>
            <label class="field-label">Nazione</label>
            <input v-model="infoForm.nazione" type="text" class="field-input" />
          </div>
        </div>
        <div>
          <label class="field-label">Stato</label>
          <select v-model="infoForm.stato" class="field-input max-w-[10rem]">
            <option v-for="s in COMPANY_STATUSES" :key="s" :value="s">{{ s }}</option>
          </select>
        </div>

        <ul v-if="infoErrors.length" class="space-y-0.5">
          <li v-for="(err, i) in infoErrors" :key="i" class="field-error">{{ err }}</li>
        </ul>

        <div class="flex justify-end pt-2">
          <button class="btn btn-primary" :disabled="savingInfo" @click="saveInfo">
            {{ savingInfo ? 'Salvataggio…' : 'Salva' }}
          </button>
        </div>
      </div>

      <div v-else-if="activeTab === 'info'" class="card p-5 max-w-xl space-y-3">
        <p class="text-xs text-inksoft mb-1">
          Questi dati sono gestiti dal gestore della piattaforma — per modifiche contattalo direttamente.
        </p>
        <div class="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <div><span class="text-inksoft">Ragione sociale</span><br />{{ company.name }}</div>
          <div><span class="text-inksoft">P.IVA</span><br />{{ company.piva }}</div>
          <div><span class="text-inksoft">Codice fiscale</span><br />{{ company.cf || '—' }}</div>
          <div><span class="text-inksoft">PEC</span><br />{{ company.pec }}</div>
          <div><span class="text-inksoft">Telefono</span><br />{{ company.telefono || '—' }}</div>
          <div><span class="text-inksoft">Nazione</span><br />{{ company.nazione || '—' }}</div>
          <div class="col-span-2"><span class="text-inksoft">Sede</span><br />{{ company.sede || '—' }}</div>
        </div>
      </div>

      <!-- Tab: Fatturazione -->
      <div v-else-if="activeTab === 'billing'" class="max-w-xl space-y-4">
        <div class="card p-5 space-y-3">
          <p class="text-xs font-medium text-inksoft uppercase tracking-wide">Piano abbonamento</p>
          <template v-if="isSuperAdmin">
            <div class="grid grid-cols-4 gap-3">
              <div>
                <label class="field-label">Fatturazione</label>
                <select v-model="billingForm.bill_type" class="field-input">
                  <option value="month">Mensile</option>
                  <option value="year">Annuale</option>
                </select>
              </div>
              <div>
                <label class="field-label">Importo</label>
                <NumericInput v-model="billingForm.importo" placeholder="0,00" class="field-input" />
              </div>
              <div>
                <label class="field-label">Sconto</label>
                <NumericInput v-model="billingForm.sconto" placeholder="0,00" class="field-input" />
              </div>
              <div>
                <label class="field-label">Posti (seats)</label>
                <NumericInput v-model.number="billingForm.seats" decimals="0" placeholder="0"  class="field-input" />
              </div>
              <div>
                <label class="field-label">Spazio (Mb)</label>
                <NumericInput v-model.number="billingForm.spazio" decimals="0" placeholder="0" class="field-input" />
              </div>
            </div>
          </template>
          <p v-else class="text-xs text-inksoft">
            Piano, costo, sconto e posti dell'abbonamento sono gestiti dal gestore della piattaforma.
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
          <p class="text-xs font-medium text-inksoft uppercase tracking-wide">Impostazioni fiscali</p>
          <p class="text-xs text-inksoft">Usate per generare PDF e XML FatturaPA delle fatture di questa company.</p>
          <div class="grid grid-cols-2 gap-3">
            <div v-if="billingForm.lingua === 'it'">
              <label class="field-label">Regime fiscale</label>
              <select v-model="billingForm.regime_fiscale" class="field-input">
                <option v-for="r in REGIMI_FISCALI" :key="r.value" :value="r.value">{{ r.label }}</option>
              </select>
            </div>
            <div>
              <label class="field-label">Modalità di pagamento</label>
              <select v-model="billingForm.tipo_pagamento" class="field-input">
                <option v-for="t in TIPI_PAGAMENTO" :key="t.value" :value="t.value">{{ t.label }}</option>
              </select>
            </div>
          </div>
          <div>
            <label class="field-label">IBAN</label>
            <input v-model="billingForm.iban" type="text" class="field-input font-mono" />
          </div>
          <div v-if="billingForm.lingua === 'it'" class="grid grid-cols-3 gap-3">
            <div>
              <label class="field-label">Cassa previdenziale</label>
              <input v-model="billingForm.cassaprevidenziale" type="text" placeholder="es. TC02" class="field-input" />
            </div>
            <div>
              <label class="field-label">Aliquota cassa (%)</label>
              <input v-model="billingForm.aliquotacassa" type="number" step="0.01" class="field-input" />
            </div>
            <div>
              <label class="field-label">IVA su cassa (%)</label>
              <input v-model="billingForm.ivacassa" type="number" step="0.01" class="field-input" />
            </div>
          </div>
          <p v-if="billingForm.lingua === 'it'" class="text-xs text-inksoft">Lascia "Cassa previdenziale" vuoto se non applicabile.</p>
        </div>

        <div class="card p-5 space-y-3">
          <p class="text-xs font-medium text-inksoft uppercase tracking-wide">Previsionale progetti</p>
          <p class="text-xs text-inksoft">
            Giorno del mese in cui i costi/ricavi previsionali di progetto ormai riferiti a mesi passati
            vengono ripuliti automaticamente (le fatture/i rapportini reali di quel mese dovrebbero già esserci).
          </p>
          <div class="max-w-[10rem]">
            <label class="field-label">Giorno del mese</label>
            <NumericInput v-model.number="billingForm.forecast_purge_day" :decimals="0" placeholder="10" class="field-input" />
          </div>
        </div>

        <ul v-if="billingErrors.length" class="space-y-0.5">
          <li v-for="(err, i) in billingErrors" :key="i" class="field-error">{{ err }}</li>
        </ul>

        <div class="flex justify-end">
          <button class="btn btn-primary" :disabled="savingBilling" @click="saveBilling">
            {{ savingBilling ? 'Salvataggio…' : 'Salva' }}
          </button>
        </div>
      </div>

      <!-- Tab: Fatture (storico abbonamento SaaS, sola lettura) -->
      <div v-else-if="activeTab === 'invoices'" class="max-w-2xl">
        <p v-if="loadingInvoices" class="text-sm text-inksoft">Caricamento…</p>
        <p v-else-if="!saasInvoices.length" class="text-sm text-inksoft">Nessuna fattura ancora emessa.</p>
        <div v-else class="card overflow-hidden">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-border bg-paper/70 text-left">
                <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide">Numero</th>
                <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide">Descrizione</th>
                <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide">Emissione</th>
                <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide text-right">Imponibile</th>
                <th class="px-3 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide">Stato</th>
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
import { reactive, watch, ref } from 'vue';
import Modal from '../../components/Modal.js';
import { companyApi, COMPANY_STATUSES } from '../../api/company.js';
import { ApiError } from '../../api/http.js';

const EMPTY_FORM = () => ({
  name: '', lingua: 'it', valuta: 'EUR', piva: '', cf: '', pec: '', telefono: '', sede: '', nazione: 'IT',
  reference_mail: '', reference_user: '', reference_name: '',
  stato: 'In prova', bill_type: 'month', importo: '', sconto: '', spazio: '', seats: 1,
});

const OPTIONAL_FIELDS = ['cf', 'piva', 'pec', 'telefono', 'sede', 'nazione', 'stato', 'bill_type', 'importo', 'sconto', 'spazio', 'seats'];

function buildPayload(form) {
  const payload = {
    name: form.name.trim(),
    lingua: form.lingua,
    valuta: form.lingua === 'it' ? 'EUR' : form.valuta,
    reference_mail: form.reference_mail.trim(),
    reference_user: form.reference_user.trim(),
    reference_name: form.reference_name.trim(),
  };
  for (const key of OPTIONAL_FIELDS) {
    if (form[key] !== '' && form[key] !== null && form[key] !== undefined) {
      payload[key] = typeof form[key] === 'string' ? form[key].trim() : form[key];
    }
  }
  return payload;
}

export default {
  name: 'CompanyFormModal',
  components: { Modal },
  props: {
    open: { type: Boolean, default: false },
  },
  emits: ['close', 'saved'],
  setup(props, { emit }) {
    const form = reactive(EMPTY_FORM());
    const errors = ref([]);
    const saving = ref(false);

    watch(() => props.open, (open) => {
      if (!open) return;
      errors.value = [];
      Object.assign(form, EMPTY_FORM());
    });

    async function save() {
      errors.value = [];
      if (!form.name.trim())           { errors.value = ['Il nome è obbligatorio']; return; }
      if (form.lingua === 'it' && !form.piva.trim()) { errors.value = ['La P.IVA è obbligatoria']; return; }
      if (form.lingua === 'it' && !form.pec.trim())  { errors.value = ['La PEC è obbligatoria']; return; }
      if (!form.reference_mail.trim()) { errors.value = ["La mail dell'amministratore è obbligatoria"]; return; }
      if (!form.reference_user.trim()) { errors.value = ["Lo username dell'amministratore è obbligatorio"]; return; }
      if (!form.reference_name.trim()) { errors.value = ["Il nome dell'amministratore è obbligatorio"]; return; }

      saving.value = true;
      try {
        const payload = buildPayload(form);
        const result = await companyApi.create(payload);
        emit('saved', result);
      } catch (e) {
        errors.value = e instanceof ApiError ? (e.validation.length ? e.validation : [e.message]) : ['Errore imprevisto, riprova.'];
      } finally {
        saving.value = false;
      }
    }

    return { form, errors, saving, COMPANY_STATUSES, save };
  },
  template: /* html */ `
    <Modal :open="open" title="Nuova company" size="lg" @close="$emit('close')">
      <div class="space-y-4">
        <div>
          <p class="text-xs font-medium text-inksoft uppercase tracking-wide mb-2">Dati azienda</p>
          <div class="space-y-3">
            <div>
              <label class="field-label">Ragione sociale *</label>
              <input v-model="form.name" type="text" class="field-input" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="field-label">{{ $t('company.language') }}</label>
                <select v-model="form.lingua" class="field-input" @change="form.lingua === 'it' && (form.valuta = 'EUR')">
                  <option value="it">{{ $t('company.langIt') }}</option>
                  <option value="en">{{ $t('company.langEn') }}</option>
                </select>
              </div>
              <div>
                <label class="field-label">{{ $t('company.currency') }}</label>
                <select v-model="form.valuta" class="field-input" :disabled="form.lingua === 'it'">
                  <option value="EUR">{{ $t('company.currencyEur') }}</option>
                  <option value="USD">{{ $t('company.currencyUsd') }}</option>
                </select>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="field-label">{{ $t('company.vatNumber') }}{{ form.lingua === 'it' ? ' *' : '' }}</label>
                <input v-model="form.piva" type="text" class="field-input" />
              </div>
              <div>
                <label class="field-label">Codice fiscale</label>
                <input v-model="form.cf" type="text" class="field-input" />
              </div>
            </div>
            <div>
              <label class="field-label">Sede</label>
              <input v-model="form.sede" type="text" placeholder="via, cap, città, provincia, nazione" class="field-input" />
            </div>
            <div class="grid grid-cols-3 gap-3">
              <div>
                <label class="field-label">{{ $t('company.pecEmail') }}{{ form.lingua === 'it' ? ' *' : '' }}</label>
                <input v-model="form.pec" type="email" class="field-input" />
              </div>
              <div>
                <label class="field-label">Telefono</label>
                <input v-model="form.telefono" type="text" class="field-input" />
              </div>
              <div>
                <label class="field-label">Nazione</label>
                <input v-model="form.nazione" type="text" class="field-input" />
              </div>
            </div>
          </div>
        </div>

        <div class="pt-3 border-t border-border">
          <p class="text-xs font-medium text-inksoft uppercase tracking-wide mb-2">Amministratore iniziale</p>
          <p class="text-xs text-inksoft mb-3">Riceverà un'email con il link per impostare la password.</p>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="field-label">Username *</label>
              <input v-model="form.reference_user" type="text" class="field-input font-mono" />
            </div>
            <div>
              <label class="field-label">Nome *</label>
              <input v-model="form.reference_name" type="text" class="field-input" />
            </div>
          </div>
          <div class="mt-3">
            <label class="field-label">Email *</label>
            <input v-model="form.reference_mail" type="email" class="field-input" />
          </div>
        </div>

        <div class="pt-3 border-t border-border">
          <p class="text-xs font-medium text-inksoft uppercase tracking-wide mb-2">Abbonamento</p>
          <div class="grid grid-cols-4 gap-3">
            <div>
              <label class="field-label">Stato</label>
              <select v-model="form.stato" class="field-input">
                <option v-for="s in COMPANY_STATUSES" :key="s" :value="s">{{ s }}</option>
              </select>
            </div>
            <div>
              <label class="field-label">Fatturazione</label>
              <select v-model="form.bill_type" class="field-input">
                <option value="month">Mensile</option>
                <option value="year">Annuale</option>
              </select>
            </div>
            <div>
              <label class="field-label">Importo</label>
              <input v-model="form.importo" type="number" step="0.01" class="field-input" />
            </div>
            <div>
              <label class="field-label">Posti (seats)</label>
              <input v-model.number="form.seats" type="number" min="1" class="field-input" />
            </div>
          </div>
        </div>

        <ul v-if="errors.length" class="space-y-0.5">
          <li v-for="(err, i) in errors" :key="i" class="field-error">{{ err }}</li>
        </ul>
      </div>

      <template #footer>
        <button class="btn btn-secondary" @click="$emit('close')" :disabled="saving">Annulla</button>
        <button class="btn btn-primary" @click="save" :disabled="saving">
          {{ saving ? 'Creazione…' : 'Crea company' }}
        </button>
      </template>
    </Modal>
  `,
};

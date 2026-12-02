import { reactive, ref, watch } from 'vue';
import Modal from '../../components/Modal.js';
import { projectsApi } from '../../api/projects.js';
import { ApiError } from '../../api/http.js';

const EMPTY_FORM = () => ({ tipologia: 'ricavo', importo: '', descrizione: '', data: '' });

export default {
  name: 'ForecastEntryModal',
  components: { Modal },
  props: {
    open: { type: Boolean, default: false },
    projectId: { type: Number, required: true },
  },
  emits: ['close', 'saved'],
  setup(props, { emit }) {
    const form = reactive(EMPTY_FORM());
    const errors = ref([]);
    const saving = ref(false);
    // Un previsionale può avere solo data futura (il BE lo valida comunque,
    // qui solo per impostare il min= del date picker).
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

    watch(() => props.open, (open) => {
      if (!open) return;
      errors.value = [];
      Object.assign(form, EMPTY_FORM());
    });

    async function save() {
      errors.value = [];
      if (!form.importo || Number(form.importo) <= 0) {
        errors.value = ["L'importo deve essere maggiore di zero"];
        return;
      }
      if (!form.data) {
        errors.value = ['La data prevista è obbligatoria'];
        return;
      }

      saving.value = true;
      try {
        const entries = await projectsApi.forecastCreate(props.projectId, form);
        emit('saved', entries);
      } catch (e) {
        errors.value = e instanceof ApiError ? [e.message] : ['Errore imprevisto, riprova.'];
      } finally {
        saving.value = false;
      }
    }

    return { form, errors, saving, tomorrow, save };
  },
  template: /* html */ `
    <Modal :open="open" title="Nuova voce previsionale" size="sm" @close="$emit('close')">
      <div class="space-y-3">
        <div>
          <label class="field-label">Tipo *</label>
          <select v-model="form.tipologia" class="field-input">
            <option value="ricavo">Ricavo futuro</option>
            <option value="costo">Costo futuro</option>
          </select>
        </div>
        <div>
          <label class="field-label">Importo *</label>
          <NumericInput v-model="form.importo" :decimals="2" placeholder="0,00" />
        </div>
        <div>
          <label class="field-label">Descrizione</label>
          <input v-model="form.descrizione" type="text" class="field-input" placeholder="Opzionale" />
        </div>
        <div>
          <label class="field-label">Data prevista *</label>
          <input v-model="form.data" type="date" :min="tomorrow" class="field-input" />
          <p class="text-xs text-inksoft mt-1">Solo data futura: è quello che distingue un previsionale da una voce reale.</p>
        </div>

        <ul v-if="errors.length" class="space-y-0.5">
          <li v-for="(err, i) in errors" :key="i" class="field-error">{{ err }}</li>
        </ul>
      </div>

      <template #footer>
        <button class="btn btn-secondary" @click="$emit('close')" :disabled="saving">Annulla</button>
        <button class="btn btn-primary" @click="save" :disabled="saving">
          {{ saving ? 'Salvataggio…' : '+ Aggiungi' }}
        </button>
      </template>
    </Modal>
  `,
};
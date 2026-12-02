import { reactive, watch, ref, computed } from 'vue';
import Modal from '../../components/Modal.js';
import { usersApi } from '../../api/users.js';
import { ApiError } from '../../api/http.js';

// Un solo modal per le 3 tipologie di user_skill (vedi UserService::skillFields
// nel BE) — i campi mostrati cambiano in base a `type`.
const EMPTY_FORM = () => ({ nome: '', descrizione: '', data_inizio: '', data_scadenza: '', livello: '' });

const TYPE_META = {
  studi: { title: 'Titolo di studio', nomeLabel: 'Titolo', nomePlaceholder: 'es. Laurea in Ingegneria Informatica' },
  cert:  { title: 'Certificazione',    nomeLabel: 'Nome',   nomePlaceholder: 'es. AWS Certified Solutions Architect' },
  skill: { title: 'Competenza',        nomeLabel: 'Nome',   nomePlaceholder: 'es. PHP, Vue.js, Project Management' },
};

const SKILL_LEVELS = ['Base', 'Intermedio', 'Avanzato', 'Esperto'];

export default {
  name: 'SkillFormModal',
  components: { Modal },
  props: {
    open: { type: Boolean, default: false },
    type: { type: String, required: true }, // 'studi' | 'cert' | 'skill'
    item: { type: Object, default: null },   // presente => modifica
  },
  emits: ['close', 'saved'],
  setup(props, { emit }) {
    const form = reactive(EMPTY_FORM());
    const errors = ref([]);
    const saving = ref(false);
    const isEdit = ref(false);

    const meta = computed(() => TYPE_META[props.type] || TYPE_META.skill);

    watch(() => props.open, (open) => {
      if (!open) return;
      errors.value = [];
      isEdit.value = !!props.item;
      Object.assign(form, EMPTY_FORM(), props.item || {});
    });

    async function save() {
      if (!form.nome.trim()) {
        errors.value = ['Il nome è obbligatorio'];
        return;
      }
      errors.value = [];
      saving.value = true;
      try {
        const result = isEdit.value
          ? await usersApi.updateSkill(props.item.id, props.type, form)
          : await usersApi.createSkill(props.type, form);
        emit('saved', result);
      } catch (e) {
        errors.value = e instanceof ApiError ? [e.message] : ['Errore imprevisto, riprova.'];
      } finally {
        saving.value = false;
      }
    }

    return { form, errors, saving, isEdit, meta, SKILL_LEVELS, save };
  },
  template: /* html */ `
    <Modal :open="open" :title="(isEdit ? 'Modifica — ' : 'Nuovo — ') + meta.title" size="sm" @close="$emit('close')">
      <div class="space-y-3">
        <div>
          <label class="field-label">{{ meta.nomeLabel }} *</label>
          <input v-model="form.nome" type="text" :placeholder="meta.nomePlaceholder" class="field-input" />
        </div>

        <div v-if="type === 'studi'">
          <label class="field-label">Descrizione</label>
          <input v-model="form.descrizione" type="text" placeholder="es. Università di Bologna" class="field-input" />
        </div>

        <div v-if="type === 'skill'">
          <label class="field-label">Livello</label>
          <select v-model="form.livello" class="field-input">
            <option value="">—</option>
            <option v-for="l in SKILL_LEVELS" :key="l" :value="l">{{ l }}</option>
          </select>
        </div>

        <div v-if="type === 'studi' || type === 'cert'" class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">Data conseguimento</label>
            <input v-model="form.data_inizio" type="date" class="field-input" />
          </div>
          <div v-if="type === 'cert'">
            <label class="field-label">Scadenza</label>
            <input v-model="form.data_scadenza" type="date" class="field-input" />
          </div>
        </div>

        <ul v-if="errors.length" class="space-y-0.5">
          <li v-for="(err, i) in errors" :key="i" class="field-error">{{ err }}</li>
        </ul>
      </div>

      <template #footer>
        <button class="btn btn-secondary" @click="$emit('close')" :disabled="saving">Annulla</button>
        <button class="btn btn-primary" @click="save" :disabled="saving">
          {{ saving ? 'Salvataggio…' : 'Salva' }}
        </button>
      </template>
    </Modal>
  `,
};

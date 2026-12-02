import { reactive, watch, ref, computed } from 'vue';
import Modal from '../../components/Modal.js';
import { clientsApi } from '../../api/clients.js';
import { usersApi } from '../../api/users.js';
import { ApiError } from '../../api/http.js';
import { ROLE_GROUPS, usersInRoles } from '../../utils/roles.js';

const EMPTY_FORM = () => ({
  intestazione: '', piva: '', cf: '', pec: '', sede: '', telefono: '', mail: '', dettagli: '',
  assegnatario: '', supervisor: '',
});

// Campi opzionali: se vuoti non vanno inviati al BE (stringa vuota != assenza campo).
const OPTIONAL_FIELDS = ['cf', 'telefono', 'mail', 'dettagli', 'assegnatario', 'supervisor'];

function buildPayload(form) {
  const payload = {
    intestazione: form.intestazione.trim(),
    piva: form.piva.trim(),
    pec: form.pec.trim(),
    sede: form.sede.trim(),
  };
  for (const key of OPTIONAL_FIELDS) {
    if (form[key] !== '' && form[key] !== null && form[key] !== undefined) {
      payload[key] = form[key];
    }
  }
  return payload;
}

export default {
  name: 'ClientFormModal',
  components: { Modal },
  props: {
    open: { type: Boolean, default: false },
    client: { type: Object, default: null }, // se presente => modalità modifica
  },
  emits: ['close', 'saved'],
  setup(props, { emit }) {
    const form = reactive(EMPTY_FORM());
    const errors = ref([]);
    const saving = ref(false);
    const isEdit = ref(false);
    const users = ref([]);
    const loadingUsers = ref(false);

    watch(() => props.open, async (open) => {
      if (!open) return;
      errors.value = [];
      isEdit.value = !!props.client;
      Object.assign(form, EMPTY_FORM(), props.client || {});

      loadingUsers.value = true;
      try {
        users.value = await usersApi.listAll();
      } finally {
        loadingUsers.value = false;
      }
    });

    async function save() {
      errors.value = [];
      if (!isEdit.value) {
        if (!form.intestazione.trim()) { errors.value = ["L'intestazione è obbligatoria"]; return; }
        if (!form.piva.trim()) { errors.value = ['La P.IVA è obbligatoria']; return; }
        if (!form.pec.trim()) { errors.value = ['La PEC è obbligatoria']; return; }
        if (!form.sede.trim()) { errors.value = ['La sede è obbligatoria']; return; }
        if (!form.assegnatario) { errors.value = ["L'assegnatario è obbligatorio"]; return; }
        if (!form.supervisor) { errors.value = ['Il supervisore è obbligatorio']; return; }
      }

      saving.value = true;
      try {
        const payload = buildPayload(form);
        const result = isEdit.value
          ? await clientsApi.update(props.client.id, payload)
          : await clientsApi.create(payload);
        emit('saved', result);
      } catch (e) {
        errors.value = e instanceof ApiError ? (e.validation.length ? e.validation : [e.message]) : ['Errore imprevisto, riprova.'];
      } finally {
        saving.value = false;
      }
    }

    const assigneeOptions = computed(() => usersInRoles(users.value, ROLE_GROUPS.CLIENT_ASSIGNEE));
    const supervisorOptions = computed(() => usersInRoles(users.value, ROLE_GROUPS.CLIENT_SUPERVISOR));

    return { form, errors, saving, isEdit, users, loadingUsers, assigneeOptions, supervisorOptions, save };
  },
  template: /* html */ `
    <Modal :open="open" :title="isEdit ? 'Modifica cliente' : 'Nuovo cliente'" size="md" @close="$emit('close')">
      <div class="space-y-3">
        <div>
          <label class="field-label">Intestazione *</label>
          <input v-model="form.intestazione" type="text" class="field-input" />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">P.IVA *</label>
            <input v-model="form.piva" type="text" class="field-input" />
          </div>
          <div>
            <label class="field-label">Codice fiscale</label>
            <input v-model="form.cf" type="text" class="field-input" />
          </div>
        </div>

        <div>
          <label class="field-label">Sede *</label>
          <input v-model="form.sede" type="text" placeholder="via, cap, città, provincia, nazione" class="field-input" />
        </div>

        <!-- Assegnatario/Supervisor: sempre selezionati da un utente esistente, mai testo libero -->
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">Assegnatario *</label>
            <select v-model="form.assegnatario" class="field-input" :disabled="loadingUsers">
              <option value="">{{ loadingUsers ? 'Caricamento…' : 'Seleziona un utente' }}</option>
              <option v-for="u in assigneeOptions" :key="u.usr_id" :value="u.usr_id">{{ u.name }}</option>
            </select>
          </div>
          <div>
            <label class="field-label">Supervisore *</label>
            <select v-model="form.supervisor" class="field-input" :disabled="loadingUsers">
              <option value="">{{ loadingUsers ? 'Caricamento…' : 'Seleziona un utente' }}</option>
              <option v-for="u in supervisorOptions" :key="u.usr_id" :value="u.usr_id">{{ u.name }}</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">Email</label>
            <input v-model="form.mail" type="email" class="field-input" />
          </div>
          <div>
            <label class="field-label">PEC *</label>
            <input v-model="form.pec" type="email" class="field-input" />
          </div>
        </div>

        <div>
          <label class="field-label">Telefono</label>
          <input v-model="form.telefono" type="text" class="field-input" />
        </div>

        <div>
          <label class="field-label">Note</label>
          <textarea v-model="form.dettagli" rows="2" maxlength="500" class="field-input resize-none"></textarea>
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

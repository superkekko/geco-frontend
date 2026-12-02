import { reactive, watch, ref } from 'vue';
import Modal from '../../components/Modal.js';
import ConfirmDialog from '../../components/ConfirmDialog.js';
import { usersApi, USER_ROLES } from '../../api/users.js';
import { authStore } from '../../auth/authStore.js';
import { ApiError } from '../../api/http.js';

const EMPTY_FORM = () => ({
  usr_id: '', name: '', email: '', costo: 0, ore_lav: 0, ferie_annuali: 0, permessi_annuali: 0,
  sede: '', password: '', gruppo: [], valid: 1, notification_mail: 1,
});

export default {
  name: 'UserFormModal',
  components: { Modal, ConfirmDialog },
  props: {
    open: { type: Boolean, default: false },
    user: { type: Object, default: null }, // se presente => modalità modifica
  },
  emits: ['close', 'saved', 'deleted'],
  setup(props, { emit }) {
    const form = reactive(EMPTY_FORM());
    const errors = ref([]);
    const saving = ref(false);
    const isEdit = ref(false);
    const showDelete = ref(false);
    const deleting = ref(false);

    // Un SuperAdmin può assegnare solo il ruolo SuperAdmin; gli Admin di company assegnano i ruoli operativi standard.
    const availableRoles = authStore.hasRole('SuperAdmin') ? ['SuperAdmin'] : USER_ROLES;

    watch(() => props.open, (open) => {
      if (!open) return;
      errors.value = [];
      isEdit.value = !!props.user;
      Object.assign(form, EMPTY_FORM(), props.user ? {
        usr_id: props.user.usr_id,
        name: props.user.name,
        email: props.user.email,
        costo: props.user.costo ?? '',
        ore_lav: props.user.ore_lav ?? '',
        ferie_annuali: props.user.ferie_annuali ?? '',
        permessi_annuali: props.user.permessi_annuali ?? '',
        sede: props.user.sede || '',
        name: props.user.name,
        gruppo: (props.user.gruppo || '').split(',').map((g) => g.trim()).filter(Boolean),
        valid: props.user.valid ?? 1,
        notification_mail: props.user.notification_mail ?? 1,
      } : {});
    });

    async function save() {
      errors.value = [];
      if (!isEdit.value) {
        if (!form.usr_id.trim()) { errors.value = ['Lo username è obbligatorio']; return; }
        if (!form.name.trim()) { errors.value = ['Il nome è obbligatorio']; return; }
        if (!form.email.trim()) { errors.value = ['La mail è obbligatoria']; return; }
        if (!form.costo) { errors.value = ['Il costo è obbligatorio']; return; }
        if (!form.ore_lav.trim()) { errors.value = ['Le ore lavorative sono obbligatorie']; return; }
      }

      saving.value = true;
      try {
        let result;
        if (isEdit.value) {
          const payload = {
            email: form.email, gruppo: form.gruppo, valid: Number(form.valid),
            notification_mail: Number(form.notification_mail),
            costo: form.costo, ore_lav: form.ore_lav, sede: form.sede,
            ferie_annuali: form.ferie_annuali, permessi_annuali: form.permessi_annuali,
          };
          if (form.password) payload.password = form.password;
          result = await usersApi.update(props.user.id, payload);
        } else {
          result = await usersApi.create(form);
        }
        if (!result.id) {
          errors.value = [result.message];
          return;
        }
        emit('saved', result.data);
      } catch (e) {
        errors.value = e instanceof ApiError ? (e.validation.length ? e.validation : [e.message]) : ['Errore imprevisto, riprova.'];
      } finally {
        saving.value = false;
      }
    }

    async function confirmDelete() {
      deleting.value = true;
      try {
        await usersApi.remove(props.user.id);
        showDelete.value = false;
        emit('deleted');
      } catch (e) {
        errors.value = e instanceof ApiError ? [e.message] : ['Errore imprevisto, riprova.'];
        showDelete.value = false;
      } finally {
        deleting.value = false;
      }
    }

    return { form, errors, saving, isEdit, availableRoles, showDelete, deleting, save, confirmDelete };
  },
  template: /* html */ `
    <Modal :open="open" :title="isEdit ? 'Modifica utente' : 'Nuovo utente'" size="md" @close="$emit('close')">
      <div class="space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">Username *</label>
            <input v-model="form.usr_id" type="text" class="field-input font-mono" :disabled="isEdit" />
          </div>
          <div>
            <label class="field-label">Nome *</label>
            <input v-model="form.name" type="text" class="field-input" />
          </div>
        </div>

        <div>
          <label class="field-label">Email *</label>
          <input v-model="form.email" type="email" class="field-input" />
        </div>

        <div>
          <label class="field-label">Password</label>
          <input v-model="form.password" type="password" class="field-input" placeholder="Lascia vuoto per link di primo accesso via mail" />
        </div>
        
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">Costo *</label>
            <NumericInput v-model="form.costo" :decimals="2" placeholder="0" />
          </div>
          <div>
            <label class="field-label">Ore lavorative *</label>
            <NumericInput v-model="form.ore_lav" :decimals="0" placeholder="0" />
          </div>
          <div>
            <label class="field-label">Ferie annuali (gg)</label>
            <NumericInput v-model="form.ferie_annuali" :decimals="1" placeholder="0" />
          </div>
          <div>
            <label class="field-label">Permessi annuali (h)</label>
            <NumericInput v-model="form.permessi_annuali" :decimals="1" placeholder="0" />
          </div>
          <div>
            <label class="field-label">Sede</label>
            <input v-model="form.sede" type="text" class="field-input" />
          </div>
        </div>

        <div>
          <label class="field-label">Ruoli</label>
          <select v-model="form.gruppo" multiple class="field-input h-28">
            <option v-for="r in availableRoles" :key="r" :value="r">{{ r }}</option>
          </select>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">Attivo</label>
            <select v-model.number="form.valid" class="field-input">
              <option :value="1">Sì</option>
              <option :value="0">No</option>
            </select>
          </div>
          <div>
            <label class="field-label">Notifiche email</label>
            <select v-model.number="form.notification_mail" class="field-input">
              <option :value="1">Sì</option>
              <option :value="0">No</option>
            </select>
          </div>
        </div>

        <ul v-if="errors.length" class="space-y-0.5">
          <li v-for="(err, i) in errors" :key="i" class="field-error">{{ err }}</li>
        </ul>
      </div>

      <template #footer>
        <button v-if="isEdit" class="btn btn-danger mr-auto" @click="showDelete = true">Elimina</button>
        <button class="btn btn-secondary" @click="$emit('close')" :disabled="saving">Annulla</button>
        <button class="btn btn-primary" @click="save" :disabled="saving">
          {{ saving ? 'Salvataggio…' : 'Salva' }}
        </button>
      </template>
    </Modal>

    <ConfirmDialog
      :open="showDelete"
      title="Eliminare l'utente?"
      message="L'operazione non è reversibile."
      confirm-label="Elimina"
      danger
      :loading="deleting"
      @confirm="confirmDelete"
      @close="showDelete = false"
    />
  `,
};
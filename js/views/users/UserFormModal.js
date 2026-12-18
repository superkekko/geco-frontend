import { reactive, watch, ref } from 'vue';
import Modal from '../../components/Modal.js';
import ConfirmDialog from '../../components/ConfirmDialog.js';
import { usersApi, USER_ROLES } from '../../api/users.js';
import { authStore } from '../../auth/authStore.js';
import { ApiError } from '../../api/http.js';
import { t } from '../../i18n/index.js';
import { sitesApi } from '../../api/sites.js';

const EMPTY_FORM = () => ({
  usr_id: '', name: '', email: '', costo: 0, ore_lav: 0, ferie_annuali: 0, permessi_annuali: 0,
  sede: '', site_id: '', password: '', gruppo: [], valid: 1, notification_mail: 1,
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
    const sites = ref([]); // sedi della company (se presenti il campo Sede diventa un menu)
    const errors = ref([]);
    const saving = ref(false);
    const isEdit = ref(false);
    const showDelete = ref(false);
    const deleting = ref(false);

    // Un SuperAdmin può assegnare solo il ruolo SuperAdmin; gli Admin di company assegnano i ruoli operativi standard.
    const availableRoles = authStore.hasRole('SuperAdmin') ? ['SuperAdmin'] : USER_ROLES;

    watch(() => props.open, async (open) => {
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
        site_id: props.user.site_id || '',
        name: props.user.name,
        gruppo: (props.user.gruppo || '').split(',').map((g) => g.trim()).filter(Boolean),
        valid: props.user.valid ?? 1,
        notification_mail: props.user.notification_mail ?? 1,
      } : {});
      try { sites.value = await sitesApi.list(); } catch { sites.value = []; }
    });

    async function save() {
      errors.value = [];
      if (!isEdit.value) {
        if (!form.usr_id.trim()) { errors.value = [t('users.errUsername')]; return; }
        if (!form.name.trim()) { errors.value = [t('tasks.errName')]; return; }
        if (!form.email.trim()) { errors.value = [t('users.errEmail')]; return; }
        if (!form.costo) { errors.value = [t('users.errCost')]; return; }
        if (!form.ore_lav.trim()) { errors.value = [t('users.errWorkHours')]; return; }
      }

      saving.value = true;
      try {
        let result;
        if (isEdit.value) {
          const payload = {
            email: form.email, gruppo: form.gruppo, valid: Number(form.valid),
            notification_mail: Number(form.notification_mail),
            costo: form.costo, ore_lav: form.ore_lav, sede: form.sede, site_id: form.site_id || null,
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
        errors.value = e instanceof ApiError ? (e.validation.length ? e.validation : [e.message]) : [t('common.unexpectedError')];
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
        errors.value = e instanceof ApiError ? [e.message] : [t('common.unexpectedError')];
        showDelete.value = false;
      } finally {
        deleting.value = false;
      }
    }

    return { sites, form, errors, saving, isEdit, availableRoles, showDelete, deleting, save, confirmDelete };
  },
  template: /* html */ `
    <Modal :open="open" :title="isEdit ? $t('users.editTitle') : $t('users.newTitle')" size="md" @close="$emit('close')">
      <div class="space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">{{ $t('users.username') }} *</label>
            <input v-model="form.usr_id" type="text" class="field-input font-mono" :disabled="isEdit" />
          </div>
          <div>
            <label class="field-label">{{ $t('projects.name') }} *</label>
            <input v-model="form.name" type="text" class="field-input" />
          </div>
        </div>

        <div>
          <label class="field-label">{{ $t('common.email') }} *</label>
          <input v-model="form.email" type="email" class="field-input" />
        </div>

        <div>
          <label class="field-label">{{ $t('common.password') }}</label>
          <input v-model="form.password" type="password" class="field-input" :placeholder="$t('users.passwordHint')" />
        </div>
        
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">{{ $t('users.cost') }} *</label>
            <NumericInput v-model="form.costo" :decimals="2" placeholder="0" />
          </div>
          <div>
            <label class="field-label">{{ $t('users.workHours') }} *</label>
            <NumericInput v-model="form.ore_lav" :decimals="0" placeholder="0" />
          </div>
          <div>
            <label class="field-label">{{ $t('employees.annualLeave') }}</label>
            <NumericInput v-model="form.ferie_annuali" :decimals="1" placeholder="0" />
          </div>
          <div>
            <label class="field-label">{{ $t('employees.annualPermits') }}</label>
            <NumericInput v-model="form.permessi_annuali" :decimals="1" placeholder="0" />
          </div>
          <div>
            <label class="field-label">{{ $t('employees.site') }}</label>
            <select v-if="sites.length" v-model="form.site_id" class="field-input">
              <option value="">{{ $t('company.siteNone') }}</option>
              <option v-for="s in sites" :key="s.id" :value="s.id">{{ s.nome }} ({{ s.paese }})</option>
            </select>
            <input v-else v-model="form.sede" type="text" class="field-input" />
          </div>
        </div>

        <div>
          <label class="field-label">{{ $t('employees.roles') }}</label>
          <select v-model="form.gruppo" multiple class="field-input h-28">
            <option v-for="r in availableRoles" :key="r" :value="r">{{ r }}</option>
          </select>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="field-label">{{ $t('users.active') }}</label>
            <select v-model.number="form.valid" class="field-input">
              <option :value="1">{{ $t('common.yes') }}</option>
              <option :value="0">{{ $t('common.no') }}</option>
            </select>
          </div>
          <div>
            <label class="field-label">{{ $t('users.emailNotifications') }}</label>
            <select v-model.number="form.notification_mail" class="field-input">
              <option :value="1">{{ $t('common.yes') }}</option>
              <option :value="0">{{ $t('common.no') }}</option>
            </select>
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
      :title="$t('users.deleteTitle')"
      :message="$t('common.irreversible')"
      :confirm-label="$t('common.delete')"
      danger
      :loading="deleting"
      @confirm="confirmDelete"
      @close="showDelete = false"
    />
  `,
};
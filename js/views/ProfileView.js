import { reactive, ref, computed, onMounted } from 'vue';
import { usersApi } from '../api/users.js';
import { dashboardApi } from '../api/dashboard.js';
import { ApiError } from '../api/http.js';
import { authStore } from '../auth/authStore.js';
import { DASHBOARD_META } from './DashboardView.js';
import ConfirmDialog from '../components/ConfirmDialog.js';
import SkillFormModal from './profile/SkillFormModal.js';

// "Il mio profilo". Sempre e solo self-service:
// nessun {id} in URL, opera sempre sull'utente autenticato (vedi UserService::me/
// updateMe/mySkills — tutte scoperte via usr_id preso dal JWT).
const PASSWORD_RULES = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

const SKILL_SECTIONS = [
  { type: 'studi', title: 'Titoli di studio', emptyLabel: 'Nessun titolo di studio inserito.' },
  { type: 'cert',  title: 'Certificazioni',   emptyLabel: 'Nessuna certificazione inserita.' },
  { type: 'skill', title: 'Competenze',        emptyLabel: 'Nessuna competenza inserita.' },
];

export default {
  name: 'ProfileView',
  components: { ConfirmDialog, SkillFormModal },
  setup() {
    const loading = ref(true);
    const profile = ref(null);
    const skills = ref({ employee_id: null, studi: [], cert: [], skill: [] });

    const avatarInput = ref(null);
    const avatarUploading = ref(false);
    const avatarError = ref('');

    const prefsForm = reactive({ lang: 'it', notification_mail: false, dashboard_default: '' });
    const prefsSaving = ref(false);
    const prefsError = ref('');
    const prefsSuccess = ref(false);

    const pwForm = reactive({ current_password: '', new_password: '', confirm_password: '' });
    const pwSaving = ref(false);
    const pwErrors = ref([]);
    const pwSuccess = ref(false);

    const skillModal = reactive({ open: false, type: 'studi', item: null });
    const deleteTarget = ref(null); // { id, label }

    const dashboardOptions = ref([]);

    async function load() {
      loading.value = true;
      const [p, s, dash] = await Promise.all([usersApi.me(), usersApi.mySkills(), dashboardApi.available()]);
      profile.value = p;
      skills.value = s;
      dashboardOptions.value = (dash.available || []).map(value => ({
        value,
        label: DASHBOARD_META[value]?.label || value,
      }));
      Object.assign(prefsForm, {
        lang: p.lang || 'it',
        notification_mail: !!p.notification_mail,
        dashboard_default: p.dashboard_default || '',
      });
      loading.value = false;
    }

    onMounted(load);

    const initials = computed(() => (profile.value?.name || '?').charAt(0).toUpperCase());

    function pickAvatar() {
      avatarInput.value.click();
    }

    async function onAvatarChange(evt) {
      const file = evt.target.files[0];
      evt.target.value = '';
      if (!file) return;

      if (file.size > 5 * 1024 * 1024) {
        avatarError.value = "L'immagine supera i 5MB consentiti";
        return;
      }

      avatarError.value = '';
      avatarUploading.value = true;
      try {
        profile.value = await usersApi.uploadAvatar(file);
      } catch (e) {
        avatarError.value = e instanceof ApiError ? e.message : 'Caricamento non riuscito';
      } finally {
        avatarUploading.value = false;
      }
    }

    async function savePrefs() {
      prefsError.value = '';
      prefsSuccess.value = false;
      prefsSaving.value = true;
      try {
        profile.value = await usersApi.updateMe(profile.value.id, { ...prefsForm });
        authStore.setUserLang(prefsForm.lang);
        prefsSuccess.value = true;
      } catch (e) {
        prefsError.value = e instanceof ApiError ? e.message : 'Salvataggio non riuscito';
      } finally {
        prefsSaving.value = false;
      }
    }

    async function changePassword() {
      pwErrors.value = [];
      pwSuccess.value = false;

      if (pwForm.new_password !== pwForm.confirm_password) {
        pwErrors.value = ['Le due password non coincidono'];
        return;
      }
      if (!PASSWORD_RULES.test(pwForm.new_password)) {
        pwErrors.value = ['La password deve avere almeno 8 caratteri, una maiuscola, una minuscola, un numero e un carattere speciale'];
        return;
      }

      pwSaving.value = true;
      try {
        await usersApi.updateMe(profile.value.id, {
          current_password: pwForm.current_password,
          new_password: pwForm.new_password,
        });
        pwSuccess.value = true;
        pwForm.current_password = '';
        pwForm.new_password = '';
        pwForm.confirm_password = '';
      } catch (e) {
        pwErrors.value = [e instanceof ApiError ? e.message : 'Cambio password non riuscito'];
      } finally {
        pwSaving.value = false;
      }
    }

    function openNewSkill(type) {
      skillModal.type = type;
      skillModal.item = null;
      skillModal.open = true;
    }

    function openEditSkill(type, item) {
      skillModal.type = type;
      skillModal.item = item;
      skillModal.open = true;
    }

    function onSkillSaved(result) {
      skills.value = result;
      skillModal.open = false;
    }

    async function confirmDeleteSkill() {
      const id = deleteTarget.value.id;
      deleteTarget.value = null;
      skills.value = await usersApi.removeSkill(id);
    }

    return {
      loading, profile, skills, initials,
      avatarInput, avatarUploading, avatarError, pickAvatar, onAvatarChange,
      prefsForm, prefsSaving, prefsError, prefsSuccess, savePrefs, dashboardOptions,
      pwForm, pwSaving, pwErrors, pwSuccess, changePassword,
      SKILL_SECTIONS, skillModal, openNewSkill, openEditSkill, onSkillSaved,
      deleteTarget, confirmDeleteSkill,
    };
  },
  template: /* html */ `
    <div class="max-w-3xl space-y-6">
      <h1 class="font-display font-semibold text-xl text-ink">Il mio profilo</h1>

      <p v-if="loading" class="text-sm text-inksoft">Caricamento…</p>

      <template v-else>
        <!-- Avatar -->
        <div class="card p-5 flex items-center gap-4">
          <div class="relative shrink-0">
            <img v-if="profile.image_name" :src="profile.image_name" class="w-16 h-16 rounded-full object-cover" />
            <div v-else class="w-16 h-16 rounded-full bg-brand-light text-brand-dark flex items-center justify-center text-xl font-semibold">
              {{ initials }}
            </div>
          </div>
          <div>
            <p class="text-sm font-medium text-ink">{{ profile.name }}</p>
            <p class="text-xs text-inksoft mb-2">{{ profile.email }} · {{ profile.gruppo }}</p>
            <input ref="avatarInput" type="file" accept="image/png,image/jpeg,image/gif" class="hidden" @change="onAvatarChange" />
            <button class="btn btn-secondary btn-sm" @click="pickAvatar" :disabled="avatarUploading">
              {{ avatarUploading ? 'Caricamento…' : 'Cambia immagine' }}
            </button>
            <p v-if="avatarError" class="field-error mt-1">{{ avatarError }}</p>
          </div>
        </div>

        <!-- Preferenze -->
        <div class="card p-5">
          <h2 class="text-sm font-medium text-ink mb-3">Preferenze</h2>
          <div class="space-y-3 max-w-sm">
            <div>
              <label class="field-label">Lingua</label>
              <select v-model="prefsForm.lang" class="field-input">
                <option value="it">Italiano</option>
                <option value="en">English</option>
              </select>
            </div>
            <div>
              <label class="field-label">Dashboard di default</label>
              <select v-model="prefsForm.dashboard_default" class="field-input">
                <option value="">— Automatica —</option>
                <option v-for="opt in dashboardOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
              </select>
            </div>
            <label class="flex items-center gap-2 text-sm text-ink">
              <input v-model="prefsForm.notification_mail" type="checkbox" />
              Ricevi notifiche via email
            </label>

            <p v-if="prefsError" class="field-error">{{ prefsError }}</p>
            <p v-if="prefsSuccess" class="text-sm text-success font-medium">Preferenze salvate.</p>

            <button class="btn btn-primary btn-sm" @click="savePrefs" :disabled="prefsSaving">
              {{ prefsSaving ? 'Salvataggio…' : 'Salva preferenze' }}
            </button>
          </div>
        </div>

        <!-- Cambio password -->
        <div class="card p-5">
          <h2 class="text-sm font-medium text-ink mb-3">Cambia password</h2>
          <div class="space-y-3 max-w-sm">
            <div>
              <label class="field-label">Password attuale</label>
              <input v-model="pwForm.current_password" type="password" class="field-input" />
            </div>
            <div>
              <label class="field-label">Nuova password</label>
              <input v-model="pwForm.new_password" type="password" class="field-input" />
              <p class="text-xs text-inksoft mt-1">Almeno 8 caratteri, con maiuscola, minuscola, numero e carattere speciale.</p>
            </div>
            <div>
              <label class="field-label">Conferma nuova password</label>
              <input v-model="pwForm.confirm_password" type="password" class="field-input" />
            </div>

            <ul v-if="pwErrors.length" class="space-y-0.5">
              <li v-for="(err, i) in pwErrors" :key="i" class="field-error">{{ err }}</li>
            </ul>
            <p v-if="pwSuccess" class="text-sm text-success font-medium">Password aggiornata.</p>

            <button class="btn btn-primary btn-sm" @click="changePassword" :disabled="pwSaving">
              {{ pwSaving ? 'Aggiornamento…' : 'Aggiorna password' }}
            </button>
          </div>
        </div>

        <!-- Studi / Certificazioni / Competenze — solo se collegati a una scheda dipendente -->
        <template v-if="skills.employee_id">
          <div v-for="section in SKILL_SECTIONS" :key="section.type" class="card p-5">
            <div class="flex items-center justify-between mb-3">
              <h2 class="text-sm font-medium text-ink">{{ section.title }}</h2>
              <button class="btn btn-secondary btn-sm" @click="openNewSkill(section.type)">+ Aggiungi</button>
            </div>

            <p v-if="!skills[section.type].length" class="text-sm text-inksoft">{{ section.emptyLabel }}</p>

            <ul v-else class="divide-y divide-border">
              <li v-for="item in skills[section.type]" :key="item.id" class="flex items-center justify-between py-2">
                <div>
                  <p class="text-sm text-ink">{{ item.nome }}</p>
                  <p class="text-xs text-inksoft">
                    <template v-if="section.type === 'studi'">{{ item.descrizione }}</template>
                    <template v-else-if="section.type === 'cert'">
                      {{ item.data_inizio }} <template v-if="item.data_scadenza"> — scade {{ item.data_scadenza }}</template>
                    </template>
                    <template v-else-if="section.type === 'skill'">{{ item.livello }}</template>
                  </p>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <button class="text-xs text-inksoft hover:text-brand" @click="openEditSkill(section.type, item)">Modifica</button>
                  <button class="text-xs text-inksoft hover:text-danger" @click="deleteTarget = { id: item.id, label: item.nome }">Elimina</button>
                </div>
              </li>
            </ul>
          </div>
        </template>
        <p v-else class="text-xs text-inksoft">
          Studi, certificazioni e competenze sono disponibili solo per utenti collegati a una scheda dipendente.
        </p>
      </template>

      <SkillFormModal
        :open="skillModal.open"
        :type="skillModal.type"
        :item="skillModal.item"
        @close="skillModal.open = false"
        @saved="onSkillSaved"
      />

      <ConfirmDialog
        :open="deleteTarget !== null"
        title="Eliminare la voce?"
        :message="deleteTarget ? ('Eliminare definitivamente ' + deleteTarget.label + '?') : ''"
        confirm-label="Elimina"
        danger
        @confirm="confirmDeleteSkill"
        @close="deleteTarget = null"
      />
    </div>
  `,
};
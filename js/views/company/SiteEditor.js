import { ref, reactive, onMounted } from 'vue';
import { sitesApi } from '../../api/sites.js';
import { ApiError } from '../../api/http.js';
import { t } from '../../i18n/index.js';

// Sedi della company (solo Admin): ogni sede ha un paese (festività nazionali) e festività
// proprie inserite a mano. Quelle "ricorrenti" valgono ogni anno (stesso giorno e mese).
// Gli utenti si collegano a una sede dal loro profilo (campo "Sede").
export default {
  name: 'SiteEditor',
  setup() {
    const sites = ref([]);
    const loading = ref(true);
    const editing = ref(null); // sede in modifica (copia di lavoro) oppure null
    const errors = ref([]);
    const saving = ref(false);

    async function load() {
      loading.value = true;
      sites.value = await sitesApi.list();
      loading.value = false;
    }
    onMounted(load);

    const blank = () => ({ id: null, nome: '', paese: 'IT', holidays: [] });
    function startNew() { editing.value = blank(); errors.value = []; }
    function startEdit(s) {
      editing.value = { id: s.id, nome: s.nome, paese: s.paese, holidays: s.holidays.map((h) => ({ ...h })) };
      errors.value = [];
    }
    const addHoliday = () => editing.value.holidays.push({ data: '', descrizione: '', ricorrente: false });
    const removeHoliday = (i) => editing.value.holidays.splice(i, 1);

    async function save() {
      errors.value = [];
      saving.value = true;
      try {
        const body = { nome: editing.value.nome, paese: editing.value.paese, holidays: editing.value.holidays };
        if (editing.value.id) await sitesApi.update(editing.value.id, body);
        else await sitesApi.create(body);
        editing.value = null;
        await load();
      } catch (e) {
        errors.value = e instanceof ApiError ? (e.validation?.length ? e.validation : [e.message]) : [t('common.unexpectedError')];
      } finally {
        saving.value = false;
      }
    }

    async function remove(s) {
      const msg = s.utenti ? t('company.siteDeleteConfirmUsers', { n: s.utenti }) : t('company.siteDeleteConfirm');
      if (!window.confirm(msg)) return;
      try {
        await sitesApi.remove(s.id);
        await load();
      } catch (e) {
        window.alert(e instanceof ApiError ? e.message : t('common.unexpectedError'));
      }
    }

    return { sites, loading, editing, errors, saving, startNew, startEdit, addHoliday, removeHoliday, save, remove };
  },
  template: /* html */ `
    <div class="space-y-4 max-w-3xl">
      <p class="text-sm text-inksoft">{{ $t('company.sitesHelp') }}</p>
      <div v-if="loading" class="text-sm text-inksoft">{{ $t('common.loading') }}</div>

      <template v-else-if="!editing">
        <div v-if="!sites.length" class="text-sm text-inksoft">{{ $t('company.sitesEmpty') }}</div>
        <div v-for="s in sites" :key="s.id" class="card p-4 flex items-start justify-between gap-4">
          <div>
            <div class="font-medium text-ink">{{ s.nome }} <span class="text-inksoft font-normal">({{ s.paese }})</span></div>
            <div class="text-xs text-inksoft mt-1">
              {{ $t('company.siteUsers', { n: s.utenti }) }} · {{ $t('company.siteHolidaysCount', { n: s.holidays.length }) }}
            </div>
          </div>
          <div class="flex gap-2 shrink-0">
            <button class="btn btn-secondary btn-sm" @click="startEdit(s)">{{ $t('common.edit') }}</button>
            <button class="btn btn-ghost btn-sm text-danger" @click="remove(s)">{{ $t('common.delete') }}</button>
          </div>
        </div>
        <button class="btn btn-primary btn-sm" @click="startNew">{{ $t('company.siteAdd') }}</button>
      </template>

      <div v-else class="card p-5 space-y-4">
        <div class="grid grid-cols-[1fr_6rem] gap-3">
          <div>
            <label class="field-label">{{ $t('company.siteName') }} *</label>
            <input v-model="editing.nome" maxlength="100" class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('company.siteCountry') }} *</label>
            <input v-model="editing.paese" maxlength="2" class="field-input uppercase" />
          </div>
        </div>

        <div>
          <div class="field-label">{{ $t('company.siteHolidays') }}</div>
          <div class="grid grid-cols-[9rem_1fr_auto_auto] gap-x-3 gap-y-2 items-center">
            <template v-for="(h, i) in editing.holidays" :key="i">
              <input v-model="h.data" type="date" class="field-input" />
              <input v-model="h.descrizione" maxlength="150" class="field-input" :placeholder="$t('company.siteHolidayDesc')" />
              <label class="flex items-center gap-1 text-xs text-inksoft whitespace-nowrap select-none">
                <input type="checkbox" v-model="h.ricorrente" class="rounded border-border" /> {{ $t('company.siteRecurring') }}
              </label>
              <button class="btn btn-ghost btn-sm text-danger" @click="removeHoliday(i)">✕</button>
            </template>
          </div>
          <button class="btn btn-secondary btn-sm mt-2" @click="addHoliday">{{ $t('company.siteHolidayAdd') }}</button>
        </div>

        <ul v-if="errors.length" class="space-y-0.5">
          <li v-for="(m, k) in errors" :key="k" class="field-error">{{ m }}</li>
        </ul>
        <div class="flex gap-2">
          <button class="btn btn-secondary" :disabled="saving" @click="editing = null">{{ $t('common.cancel') }}</button>
          <button class="btn btn-primary" :disabled="saving" @click="save">{{ $t('common.save') }}</button>
        </div>
      </div>
    </div>
  `,
};

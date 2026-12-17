import { ref, reactive, onMounted } from 'vue';
import { statusesApi } from '../../api/statuses.js';
import { ApiError } from '../../api/http.js';
import { t } from '../../i18n/index.js';

// Editor degli stati di task e issue della propria company (solo Admin).
// Ogni entità ha un elenco ordinato con esattamente uno stato finale ("chiude" l'elemento).
// Rinominare uno stato aggiorna anche gli elementi esistenti; eliminarlo è possibile solo se non è in uso.
const ENTITIES = ['task', 'issue'];

export default {
  name: 'StatusEditor',
  setup() {
    const lists = reactive({ task: [], issue: [] });
    const errors = reactive({ task: [], issue: [] });
    const saving = reactive({ task: false, issue: false });
    const saved = reactive({ task: false, issue: false });
    const loading = ref(true);

    async function load() {
      loading.value = true;
      for (const e of ENTITIES) {
        lists[e] = (await statusesApi.list(e)).map((s) => ({ id: s.id, nome: s.nome, finale: !!s.finale }));
      }
      loading.value = false;
    }
    onMounted(load);

    const add = (e) => { lists[e].push({ id: null, nome: '', finale: false }); saved[e] = false; };
    const move = (e, i, d) => {
      const j = i + d;
      if (j < 0 || j >= lists[e].length) return;
      [lists[e][i], lists[e][j]] = [lists[e][j], lists[e][i]];
      saved[e] = false;
    };
    const remove = (e, i) => {
      const wasFinal = lists[e][i].finale;
      lists[e].splice(i, 1);
      if (wasFinal && lists[e].length) lists[e][lists[e].length - 1].finale = true;
      saved[e] = false;
    };
    const setFinal = (e, i) => { lists[e].forEach((s, k) => { s.finale = k === i; }); saved[e] = false; };

    async function save(e) {
      errors[e] = [];
      saved[e] = false;
      saving[e] = true;
      try {
        const res = await statusesApi.update(e, lists[e]);
        lists[e] = res.map((s) => ({ id: s.id, nome: s.nome, finale: !!s.finale }));
        saved[e] = true;
      } catch (err) {
        errors[e] = err instanceof ApiError ? (err.validation?.length ? err.validation : [err.message]) : [t('common.unexpectedError')];
      } finally {
        saving[e] = false;
      }
    }

    return { ENTITIES, lists, errors, saving, saved, loading, add, move, remove, setFinal, save };
  },
  template: /* html */ `
    <div class="space-y-6 max-w-2xl">
      <p class="text-sm text-inksoft">{{ $t('company.statusesHelp') }}</p>
      <div v-if="loading" class="text-sm text-inksoft">{{ $t('common.loading') }}</div>
      <div v-for="e in ENTITIES" :key="e" v-show="!loading" class="card p-5 space-y-3">
        <h3 class="text-sm font-medium text-ink">{{ $t(e === 'task' ? 'company.taskStatuses' : 'company.issueStatuses') }}</h3>
        <div class="grid grid-cols-[1fr_auto_auto] gap-x-3 gap-y-2 items-center">
          <span class="field-label mb-0">{{ $t('company.statusName') }}</span>
          <span class="field-label mb-0 text-center">{{ $t('company.statusFinal') }}</span>
          <span></span>
          <template v-for="(s, i) in lists[e]" :key="i">
            <input v-model="s.nome" maxlength="60" class="field-input" @input="saved[e] = false" />
            <input type="radio" :name="'final-' + e" :checked="s.finale" class="mx-auto" @change="setFinal(e, i)" :title="$t('company.statusFinalHint')" />
            <span class="flex gap-1">
              <button class="btn btn-ghost btn-sm" :disabled="i === 0" @click="move(e, i, -1)">↑</button>
              <button class="btn btn-ghost btn-sm" :disabled="i === lists[e].length - 1" @click="move(e, i, 1)">↓</button>
              <button class="btn btn-ghost btn-sm text-danger" :disabled="lists[e].length <= 2" @click="remove(e, i)">✕</button>
            </span>
          </template>
        </div>
        <p class="text-xs text-inksoft">{{ $t('company.statusFinalHint') }}</p>
        <ul v-if="errors[e].length" class="space-y-0.5">
          <li v-for="(m, k) in errors[e]" :key="k" class="field-error">{{ m }}</li>
        </ul>
        <div class="flex items-center gap-3">
          <button class="btn btn-secondary btn-sm" @click="add(e)">{{ $t('company.statusAdd') }}</button>
          <button class="btn btn-primary btn-sm" :disabled="saving[e]" @click="save(e)">{{ $t('common.save') }}</button>
          <span v-if="saved[e]" class="text-xs text-success">{{ $t('company.statusSaved') }}</span>
        </div>
      </div>
    </div>
  `,
};

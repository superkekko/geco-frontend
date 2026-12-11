import { ref } from 'vue';
import { bulkApi, EXPORT_TYPES } from '../../api/bulk.js';
import { ApiError } from '../../api/http.js';
import { t } from '../../i18n/index.js';

export default {
  name: 'ExportPanel',
  setup() {
    const type = ref('utenti');
    const loading = ref(false);
    const error = ref('');
    const lastCount = ref(null);

    async function download() {
      error.value = '';
      lastCount.value = null;
      loading.value = true;
      try {
        const data = await bulkApi.export(type.value);
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const today = new Date().toISOString().slice(0, 10);
        a.href = url;
        a.download = `geco_${type.value}_${today}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        lastCount.value = data.length;
      } catch (e) {
        error.value = e instanceof ApiError ? e.message : t('common.unexpectedError');
      } finally {
        loading.value = false;
      }
    }

    return { type, loading, error, lastCount, EXPORT_TYPES, download };
  },
  template: /* html */ `
    <div class="card p-5 space-y-3">
      <p class="text-xs font-medium text-inksoft uppercase tracking-wide">{{ $t('tools.export') }}</p>
      <p class="text-sm text-inksoft">{{ $t('tools.exportHelp') }}</p>

      <div class="flex gap-2">
        <select v-model="type" class="field-input max-w-[14rem]">
          <option v-for="t in EXPORT_TYPES" :key="t.value" :value="t.value">{{ $t('tools.types.' + t.value) }}</option>
        </select>
        <button class="btn btn-primary" :disabled="loading" @click="download">
          {{ loading ? $t('tools.exporting') : $t('tools.downloadJson') }}
        </button>
      </div>

      <p v-if="lastCount !== null" class="text-sm text-success">{{ $t('tools.exported', { n: lastCount }) }}</p>
      <p v-if="error" class="field-error">{{ error }}</p>
    </div>
  `,
};

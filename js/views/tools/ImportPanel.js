import { ref } from 'vue';
import { bulkApi, IMPORT_TYPES } from '../../api/bulk.js';
import { ApiError } from '../../api/http.js';
import { t } from '../../i18n/index.js';

export default {
  name: 'ImportPanel',
  setup() {
    const type = ref('utenti');
    const fileName = ref('');
    const rows = ref(null);
    const parseError = ref('');
    const importing = ref(false);
    const result = ref(null); // { imported, errors }
    const apiError = ref('');

    function onFileChange(event) {
      const file = event.target.files[0];
      result.value = null;
      apiError.value = '';
      parseError.value = '';
      rows.value = null;
      fileName.value = '';
      if (!file) return;

      fileName.value = file.name;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          // Accetta sia l'array grezzo (stesso formato dell'export) sia { rows: [...] }
          const extracted = Array.isArray(parsed) ? parsed : parsed.rows;
          if (!Array.isArray(extracted)) {
            parseError.value = t('tools.errArray');
            return;
          }
          rows.value = extracted;
        } catch (e) {
          parseError.value = t('tools.errJson') + ' ' + e.message;
        }
      };
      reader.onerror = () => {
        parseError.value = t('tools.errRead');
      };
      reader.readAsText(file);
    }

    async function runImport() {
      if (!rows.value || !rows.value.length) return;
      apiError.value = '';
      result.value = null;
      importing.value = true;
      try {
        result.value = await bulkApi.import(type.value, rows.value);
      } catch (e) {
        apiError.value = e instanceof ApiError ? e.message : t('common.unexpectedError');
      } finally {
        importing.value = false;
      }
    }

    function reset() {
      fileName.value = '';
      rows.value = null;
      parseError.value = '';
      result.value = null;
      apiError.value = '';
    }

    return { type, fileName, rows, parseError, importing, result, apiError, IMPORT_TYPES, onFileChange, runImport, reset };
  },
  template: /* html */ `
    <div class="card p-5 space-y-3">
      <p class="text-xs font-medium text-inksoft uppercase tracking-wide">{{ $t('tools.import') }}</p>
      <p class="text-sm text-inksoft">
        {{ $t('tools.importHelp') }}
        {{ $t('tools.importLimit') }}
      </p>

      <div class="flex items-center gap-3">
        <select v-model="type" class="field-input max-w-[10rem]">
          <option v-for="t in IMPORT_TYPES" :key="t.value" :value="t.value">{{ $t('tools.types.' + t.value) }}</option>
        </select>
        <label class="btn btn-secondary cursor-pointer">
          {{ $t('tools.chooseFile') }}
          <input type="file" accept=".json,application/json" class="hidden" @change="onFileChange" />
        </label>
        <span v-if="fileName" class="text-sm text-inksoft">{{ fileName }}</span>
      </div>

      <p v-if="parseError" class="field-error">{{ parseError }}</p>
      <p v-if="rows && !parseError" class="text-sm text-ink">
        {{ $t('tools.rowsReady', { n: rows.length }) }}
        <button class="text-xs text-brand hover:underline ml-2" @click="reset">{{ $t('tools.changeFile') }}</button>
      </p>

      <div v-if="rows && !parseError" class="flex justify-end">
        <button class="btn btn-primary" :disabled="importing" @click="runImport">
          {{ importing ? $t('tools.importing') : $t('tools.import') }}
        </button>
      </div>

      <p v-if="apiError" class="field-error">{{ apiError }}</p>

      <div v-if="result" class="pt-3 border-t border-border space-y-2">
        <p class="text-sm text-success font-medium">{{ $t('tools.imported', { n: result.imported }) }}</p>

        <div v-if="result.errors.length">
          <p class="text-sm text-danger font-medium mb-1">{{ $t('tools.rowsWithErrors', { n: result.errors.length }) }}</p>
          <div class="card overflow-hidden">
            <table class="w-full text-sm">
              <thead>
                <tr class="border-b border-border bg-paper/70 text-left">
                  <th class="px-3 py-2 font-medium text-inksoft text-xs uppercase tracking-wide w-16">{{ $t('tools.row') }}</th>
                  <th class="px-3 py-2 font-medium text-inksoft text-xs uppercase tracking-wide">{{ $t('tools.error') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="err in result.errors" :key="err.row" class="border-b border-border last:border-0">
                  <td class="px-3 py-2 font-mono text-xs">{{ err.row }}</td>
                  <td class="px-3 py-2 text-danger">{{ err.message }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `,
};

import { ref, computed, onMounted, watch } from 'vue';
import { filesApi } from '../api/files.js';
import ConfirmDialog from './ConfirmDialog.js';
import { localeTag, t } from '../i18n/index.js';

/**
 * Elenco allegati + upload, riusabile su qualsiasi modulo (client, project,
 * quotation, task, issue, employee, timesheet) tramite l'endpoint generico
 * /api/files. A differenza di NoteList, questo componente gestisce da sé
 * le chiamate API (list/upload/delete) perché reference/id_reference sono
 * gli unici due parametri che cambiano da un modulo all'altro — non c'è
 * bisogno che il genitore intermedi come fa per le note.
 *
 * Uso:
 *   <FileList reference="client" :id-reference="client.id" />
 */
export default {
  name: 'FileList',
  components: { ConfirmDialog },
  props: {
    reference: { type: String, required: true },
    idReference: { type: Number, required: true },
  },
  setup(props) {
    const files = ref([]);
    const loading = ref(true);
    const uploading = ref(false);
    const dragOver = ref(false);
    const deletingId = ref(null);
    const error = ref('');
    const fileInput = ref(null);

    async function load() {
      loading.value = true;
      error.value = '';
      try {
        files.value = await filesApi.list(props.reference, props.idReference);
      } catch (e) {
        error.value = e.message || t('files.loadFailed');
      } finally {
        loading.value = false;
      }
    }

    onMounted(load);
    watch(() => [props.reference, props.idReference], load);

    async function doUpload(fileList) {
      if (!fileList || !fileList.length) return;
      uploading.value = true;
      error.value = '';
      try {
        const result = await filesApi.upload(props.reference, props.idReference, fileList);
        if (result.errors && result.errors.length) {
          error.value = result.errors.join(' — ');
        }
        await load();
      } catch (e) {
        error.value = e.message || t('files.uploadFailed');
      } finally {
        uploading.value = false;
      }
    }

    function onInputChange(evt) {
      doUpload(evt.target.files);
      evt.target.value = ''; // consente di ricaricare subito lo stesso file
    }

    function onDrop(evt) {
      dragOver.value = false;
      doUpload(evt.dataTransfer.files);
    }

    async function confirmDelete() {
      const id = deletingId.value;
      deletingId.value = null;
      try {
        await filesApi.remove(id);
        files.value = files.value.filter((f) => f.id !== id);
      } catch (e) {
        error.value = e.message || t('files.deleteFailed');
      }
    }

    function download(file) {
      filesApi.download(file.id).catch((e) => {
        error.value = e.message || t('files.downloadFailed');
      });
    }

    function extensionOf(name) {
      const parts = (name || '').split('.');
      return parts.length > 1 ? parts.pop().toUpperCase() : '—';
    }

    function formatSize(bytes) {
      const n = Number(bytes) || 0;
      if (n < 1024) return `${n} B`;
      if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
      return `${(n / (1024 * 1024)).toFixed(1)} MB`;
    }

    function formatDate(iso) {
      if (!iso) return '';
      const d = new Date(iso.replace(' ', 'T'));
      return d.toLocaleDateString(localeTag(), { day: '2-digit', month: '2-digit', year: 'numeric' });
    }

    const isEmpty = computed(() => !loading.value && files.value.length === 0);

    return {
      files, loading, uploading, dragOver, deletingId, error, fileInput, isEmpty,
      onInputChange, onDrop, confirmDelete, download, extensionOf, formatSize, formatDate,
    };
  },
  template: /* html */ `
    <div class="space-y-4">
      <div
        class="border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer"
        :class="dragOver ? 'border-brand bg-brand-light/40' : 'border-border hover:border-brand/50'"
        @dragover.prevent="dragOver = true"
        @dragleave.prevent="dragOver = false"
        @drop.prevent="onDrop"
        @click="$refs.fileInput.click()"
      >
        <input ref="fileInput" type="file" multiple class="hidden" @change="onInputChange" />
        <p class="text-sm text-inksoft">
          <span class="text-brand font-medium">{{ $t('files.dropHere') }}</span> {{ $t('files.orClick') }}
        </p>
        <p v-if="uploading" class="text-xs text-brand mt-2">{{ $t('files.uploading') }}</p>
      </div>

      <p v-if="error" class="field-error">{{ error }}</p>

      <p v-if="loading" class="text-sm text-inksoft">{{ $t('common.loading') }}</p>
      <p v-else-if="isEmpty" class="text-sm text-inksoft">{{ $t('files.empty') }}</p>

      <ul v-else class="divide-y divide-border border border-border rounded-lg overflow-hidden">
        <li v-for="file in files" :key="file.id" class="flex items-center gap-3 px-3 py-2.5 bg-surface">
          <span class="code-chip shrink-0">{{ extensionOf(file.name) }}</span>
          <button class="flex-1 min-w-0 text-left text-sm text-ink hover:text-brand truncate" :title="file.name" @click="download(file)">
            {{ file.name }}
          </button>
          <span class="text-xs text-inksoft shrink-0">{{ formatSize(file.dimension) }}</span>
          <span class="text-xs text-inksoft shrink-0 hidden sm:inline">{{ formatDate(file.tms_ins) }}</span>
          <button class="text-xs text-inksoft hover:text-danger shrink-0" @click="deletingId = file.id">
            {{ $t('common.delete') }}
          </button>
        </li>
      </ul>

      <ConfirmDialog
        :open="deletingId !== null"
        :title="$t('files.deleteTitle')"
        :message="$t('common.irreversible')"
        :confirm-label="$t('common.delete')"
        danger
        @confirm="confirmDelete"
        @close="deletingId = null"
      />
    </div>
  `,
};

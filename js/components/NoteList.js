import { ref } from 'vue';
import ConfirmDialog from './ConfirmDialog.js';
import { localeTag } from '../i18n/index.js';
import { authStore } from '../auth/authStore.js';

/**
 * Elenco note con aggiunta/modifica/eliminazione — pattern identico su
 * Client/Task/Issue/Employee/Quotation (stessa forma di action nel BE:
 * add-note / edit-note / delete-note). Il componente non conosce l'API:
 * emette eventi, è il componente padre (che sa qual è il modulo) a chiamarla.
 *
 * Uso:
 *   <NoteList :notes="client.notes" :busy="savingNote"
 *     @add="text => addNote(text)"
 *     @edit="({ noteId, nota }) => editNote(noteId, nota)"
 *     @delete="noteId => deleteNote(noteId)" />
 */
export default {
  name: 'NoteList',
  components: { ConfirmDialog },
  props: {
    notes: { type: Array, default: () => [] },
    busy: { type: Boolean, default: false },
  },
  emits: ['add', 'edit', 'delete'],
  setup(props, { emit }) {
    const newNote = ref('');
    const editingId = ref(null);
    const editingText = ref('');
    const deletingId = ref(null);
    // Solo l'autore può modificare ed eliminare una nota (il backend lo impone comunque)
    const canDelete = (note) => !note.utente_ins || note.utente_ins === authStore.state.user?.usr_id;
    const canEdit = canDelete;

    function submitNew() {
      const text = newNote.value.trim();
      if (!text) return;
      emit('add', text);
      newNote.value = '';
    }

    function startEdit(note) {
      editingId.value = note.id;
      editingText.value = note.nota;
    }

    function cancelEdit() {
      editingId.value = null;
      editingText.value = '';
    }

    function submitEdit(noteId) {
      const text = editingText.value.trim();
      if (!text) return;
      emit('edit', { noteId, nota: text });
      cancelEdit();
    }

    function confirmDelete() {
      emit('delete', deletingId.value);
      deletingId.value = null;
    }

    function formatDate(iso) {
      if (!iso) return '';
      const d = new Date(iso.replace(' ', 'T'));
      return d.toLocaleString(localeTag(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    }

    return {
      newNote, editingId, editingText, deletingId, canDelete, canEdit,
      submitNew, startEdit, cancelEdit, submitEdit, confirmDelete, formatDate,
    };
  },
  template: /* html */ `
    <div class="space-y-4">
      <div class="flex gap-2">
        <textarea
          v-model="newNote"
          rows="2"
          :placeholder="$t('notes.placeholder')"
          class="field-input resize-none"
          @keydown.meta.enter="submitNew"
          @keydown.ctrl.enter="submitNew"
        ></textarea>
        <button class="btn btn-primary self-end" :disabled="busy || !newNote.trim()" @click="submitNew">
          {{ $t('common.add') }}
        </button>
      </div>

      <p v-if="!notes.length" class="text-sm text-inksoft">{{ $t('notes.empty') }}</p>

      <ul class="space-y-3">
        <li v-for="note in notes" :key="note.id" class="border border-border rounded-lg p-3">
          <div class="flex items-center justify-between mb-1.5">
            <span class="text-xs font-medium text-ink">{{ note.user_name }}</span>
            <span class="text-xs text-inksoft">{{ formatDate(note.tms_ins) }}</span>
          </div>

          <template v-if="editingId === note.id">
            <textarea v-model="editingText" rows="2" class="field-input resize-none mb-2"></textarea>
            <div class="flex gap-2 justify-end">
              <button class="btn btn-ghost btn-sm" @click="cancelEdit">{{ $t('common.cancel') }}</button>
              <button class="btn btn-primary btn-sm" @click="submitEdit(note.id)">{{ $t('common.save') }}</button>
            </div>
          </template>
          <template v-else>
            <p class="text-sm text-ink whitespace-pre-wrap">{{ note.nota }}</p>
            <div class="flex gap-3 justify-end mt-1.5">
              <button v-if="canEdit(note)" class="text-xs text-inksoft hover:text-brand" @click="startEdit(note)">{{ $t('common.edit') }}</button>
              <button v-if="canDelete(note)" class="text-xs text-inksoft hover:text-danger" @click="deletingId = note.id">{{ $t('common.delete') }}</button>
            </div>
          </template>
        </li>
      </ul>

      <ConfirmDialog
        :open="deletingId !== null"
        :title="$t('notes.deleteTitle')"
        :message="$t('common.irreversible')"
        :confirm-label="$t('common.delete')"
        danger
        @confirm="confirmDelete"
        @close="deletingId = null"
      />
    </div>
  `,
};

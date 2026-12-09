import { ref } from 'vue';
import ConfirmDialog from './ConfirmDialog.js';
import { localeTag } from '../i18n/index.js';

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
      newNote, editingId, editingText, deletingId,
      submitNew, startEdit, cancelEdit, submitEdit, confirmDelete, formatDate,
    };
  },
  template: /* html */ `
    <div class="space-y-4">
      <div class="flex gap-2">
        <textarea
          v-model="newNote"
          rows="2"
          placeholder="Scrivi una nota…"
          class="field-input resize-none"
          @keydown.meta.enter="submitNew"
          @keydown.ctrl.enter="submitNew"
        ></textarea>
        <button class="btn btn-primary self-end" :disabled="busy || !newNote.trim()" @click="submitNew">
          Aggiungi
        </button>
      </div>

      <p v-if="!notes.length" class="text-sm text-inksoft">Nessuna nota ancora.</p>

      <ul class="space-y-3">
        <li v-for="note in notes" :key="note.id" class="border border-border rounded-lg p-3">
          <div class="flex items-center justify-between mb-1.5">
            <span class="text-xs font-medium text-ink">{{ note.user_name }}</span>
            <span class="text-xs text-inksoft">{{ formatDate(note.tms_ins) }}</span>
          </div>

          <template v-if="editingId === note.id">
            <textarea v-model="editingText" rows="2" class="field-input resize-none mb-2"></textarea>
            <div class="flex gap-2 justify-end">
              <button class="btn btn-ghost btn-sm" @click="cancelEdit">Annulla</button>
              <button class="btn btn-primary btn-sm" @click="submitEdit(note.id)">Salva</button>
            </div>
          </template>
          <template v-else>
            <p class="text-sm text-ink whitespace-pre-wrap">{{ note.nota }}</p>
            <div class="flex gap-3 justify-end mt-1.5">
              <button class="text-xs text-inksoft hover:text-brand" @click="startEdit(note)">Modifica</button>
              <button class="text-xs text-inksoft hover:text-danger" @click="deletingId = note.id">Elimina</button>
            </div>
          </template>
        </li>
      </ul>

      <ConfirmDialog
        :open="deletingId !== null"
        title="Eliminare la nota?"
        message="L'operazione non è reversibile."
        confirm-label="Elimina"
        danger
        @confirm="confirmDelete"
        @close="deletingId = null"
      />
    </div>
  `,
};

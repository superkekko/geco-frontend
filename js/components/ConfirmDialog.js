import Modal from './Modal.js';

/**
 * Dialogo di conferma generico (sostituisce modal_delete.html / modal_delete_yes.html).
 * Uso:
 *   <ConfirmDialog
 *     :open="confirming"
 *     title="Eliminare il cliente?"
 *     message="L'operazione non è reversibile."
 *     danger
 *     @confirm="doDelete"
 *     @close="confirming = false"
 *   />
 */
export default {
  name: 'ConfirmDialog',
  components: { Modal },
  props: {
    open: { type: Boolean, default: false },
    title: { type: String, default: 'Conferma' },
    message: { type: String, default: 'Sei sicuro di voler procedere?' },
    confirmLabel: { type: String, default: 'Conferma' },
    danger: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
  },
  emits: ['confirm', 'close'],
  template: /* html */ `
    <Modal :open="open" :title="title" size="sm" @close="$emit('close')">
      <p class="text-sm text-inksoft">{{ message }}</p>

      <template #footer>
        <button class="btn btn-secondary" @click="$emit('close')" :disabled="loading">Annulla</button>
        <button
          class="btn"
          :class="danger ? 'btn-danger' : 'btn-primary'"
          @click="$emit('confirm')"
          :disabled="loading"
        >
          {{ loading ? 'Attendere…' : confirmLabel }}
        </button>
      </template>
    </Modal>
  `,
};

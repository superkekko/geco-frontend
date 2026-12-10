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
    title: { type: String, default: '' },
    message: { type: String, default: '' },
    confirmLabel: { type: String, default: '' },
    danger: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
  },
  emits: ['confirm', 'close'],
  template: /* html */ `
    <Modal :open="open" :title="title || $t('common.confirm')" size="sm" @close="$emit('close')">
      <p class="text-sm text-inksoft">{{ message || $t('common.areYouSure') }}</p>

      <template #footer>
        <button class="btn btn-secondary" @click="$emit('close')" :disabled="loading">{{ $t('common.cancel') }}</button>
        <button
          class="btn"
          :class="danger ? 'btn-danger' : 'btn-primary'"
          @click="$emit('confirm')"
          :disabled="loading"
        >
          {{ loading ? $t('common.pleaseWait') : (confirmLabel || $t('common.confirm')) }}
        </button>
      </template>
    </Modal>
  `,
};

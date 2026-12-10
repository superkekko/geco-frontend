import { computed } from 'vue';

/**
 * Shell generica per le modali (sostituisce le vecchie modal_*.html).
 * Uso:
 *   <Modal :open="showModal" title="Nuovo cliente" @close="showModal = false">
 *     ...contenuto form...
 *     <template #footer>
 *       <button class="btn btn-secondary" @click="showModal=false">Annulla</button>
 *       <button class="btn btn-primary" @click="save">Salva</button>
 *     </template>
 *   </Modal>
 */
export default {
  name: 'Modal',
  props: {
    open: { type: Boolean, default: false },
    title: { type: String, default: '' },
    size: { type: String, default: 'md' }, // sm | md | lg
  },
  emits: ['close'],
  setup(props, { emit }) {
    const widthClass = computed(() => ({
      sm: 'max-w-md',
      md: 'max-w-xl',
      lg: 'max-w-3xl',
    }[props.size] || 'max-w-xl'));

    function onBackdrop() {
      emit('close');
    }

    function onKeydown(e) {
      if (e.key === 'Escape') emit('close');
    }

    return { widthClass, onBackdrop, onKeydown };
  },
  template: /* html */ `
    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="open"
          class="fixed inset-0 z-40 bg-ink/40 flex items-start sm:items-center justify-center p-4 overflow-y-auto"
          @mousedown.self="onBackdrop"
          @keydown="onKeydown"
        >
          <Transition name="fade-scale" appear>
            <div
              v-if="open"
              class="card w-full my-8"
              :class="widthClass"
              role="dialog"
              aria-modal="true"
            >
              <div class="flex items-center justify-between px-5 py-4 border-b border-border">
                <h2 class="font-display font-semibold text-base text-ink">{{ title }}</h2>
                <button
                  class="btn btn-ghost btn-sm !px-1.5"
                  :aria-label="$t('common.close')"
                  @click="$emit('close')"
                >✕</button>
              </div>

              <div class="px-5 py-4 max-h-[70vh] overflow-y-auto">
                <slot />
              </div>

              <div v-if="$slots.footer" class="flex flex-wrap items-center justify-end gap-2 px-5 py-3.5 border-t border-border bg-paper/60 rounded-b-xl">
                <slot name="footer" />
              </div>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>
  `,
};

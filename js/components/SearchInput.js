/**
 * Campo di ricerca libera, riusato in cima a tutte le viste elenco.
 * Il debounce è gestito dal composable usePaginatedList: qui aggiorniamo
 * solo il v-model ad ogni pressione di tasto.
 *
 * Props:
 *  - modelValue: string
 *  - placeholder: string
 */
export default {
  name: 'SearchInput',
  props: {
    modelValue: { type: String, default: '' },
    placeholder: { type: String, default: '' },
  },
  emits: ['update:modelValue'],
  template: /* html */ `
    <div class="relative w-full sm:max-w-xs">
      <svg class="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-inksoft/60" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
      <input
        type="text"
        class="field-input pl-8"
        :placeholder="placeholder || $t('common.searchPlaceholder')"
        :value="modelValue"
        @input="$emit('update:modelValue', $event.target.value)"
      />
      <button
        v-if="modelValue"
        type="button"
        class="absolute right-2 top-1/2 -translate-y-1/2 text-inksoft/60 hover:text-ink"
        :title="$t('common.clearSearch')"
        @click="$emit('update:modelValue', '')"
      >✕</button>
    </div>
  `,
};

import { ref, watch, computed } from 'vue';
import { currentLocale } from '../i18n/index.js';

export default {
  name: 'NumericInput',
  props: {
    modelValue: { type: [Number, String], default: null },
    decimals: { type: Number, default: 2 },
    placeholder: { type: String, default: '' }, // vuoto = 0 con i decimali nel separatore della lingua
    inputClass: { type: String, default: 'field-input' }, // Rinominata per evitare parole riservate JS
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const displayValue = ref('');

    // Separatore decimale della lingua dell'interfaccia: virgola in italiano, punto in inglese.
    const sep = computed(() => (currentLocale() === 'en' ? '.' : ','));
    const ph = computed(() => props.placeholder || (props.decimals > 0 ? '0' + sep.value + '0'.repeat(props.decimals) : '0'));

    // Formatta il valore numerico in stringa (es. 25.5 -> "25,50" in italiano, "25.50" in inglese)
    function format(val) {
      if (val === null || val === undefined || val === '' || isNaN(val)) return '';
      return Number(val)
        .toFixed(props.decimals)
        .replace('.', sep.value);
    }

    // Sincronizza il valore visualizzato quando la prop (o la lingua) cambia dall'esterno
    watch(
      () => [props.modelValue, sep.value],
      ([newVal]) => {
        displayValue.value = format(newVal);
      },
      { immediate: true }
    );

    // Quando l'utente esce dal campo
    function onBlur() {
      if (!displayValue.value) {
        emit('update:modelValue', null);
        return;
      }
      
      const normalized = String(displayValue.value).replace(',', '.');
      const parsed = parseFloat(normalized);

      if (isNaN(parsed)) {
        displayValue.value = '';
        emit('update:modelValue', null);
      } else {
        const factor = Math.pow(10, props.decimals);
        const rounded = Math.round(parsed * factor) / factor;
        emit('update:modelValue', rounded);
        displayValue.value = format(rounded);
      }
    }

    function onInput(e) {
      displayValue.value = e.target.value;
    }

    return { displayValue, onInput, onBlur, ph };
  },
  template: /* html */ `
    <input
      type="text"
      inputmode="decimal"
      :class="inputClass"
      :placeholder="ph"
      :value="displayValue"
      @input="onInput"
      @blur="onBlur"
    />
  `,
};
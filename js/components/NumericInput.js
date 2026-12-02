import { ref, watch } from 'vue';

export default {
  name: 'NumericInput',
  props: {
    modelValue: { type: [Number, String], default: null },
    decimals: { type: Number, default: 2 },
    placeholder: { type: String, default: '0,00' },
    inputClass: { type: String, default: 'field-input' }, // Rinominata per evitare parole riservate JS
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const displayValue = ref('');

    // Formatta il valore numerico in stringa con la virgola (es. 25.5 -> "25,50")
    function format(val) {
      if (val === null || val === undefined || val === '' || isNaN(val)) return '';
      return Number(val)
        .toFixed(props.decimals)
        .replace('.', ',');
    }

    // Sincronizza il valore visualizzato quando la prop cambia dall'esterno
    watch(
      () => props.modelValue,
      (newVal) => {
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

    return { displayValue, onInput, onBlur };
  },
  template: /* html */ `
    <input
      type="text"
      inputmode="decimal"
      :class="inputClass"
      :placeholder="placeholder"
      :value="displayValue"
      @input="onInput"
      @blur="onBlur"
    />
  `,
};
import { computed } from 'vue';
import { statusLabel } from '../i18n/index.js';

// Mappatura di default in base a parole ricorrenti negli stati dei vari moduli
// (client.status, quotation.stato, employee.status, project.stato, invoice.status, ...).
// Puo' essere estesa/sovrascritta per singolo modulo via prop `toneMap`.
const DEFAULT_TONE_RULES = [
  { test: /attiv|aperto|aperta|vinta|approvato|confermata|inviato/i, tone: 'success' },
  { test: /sospes|persa|cessat|annullat|bloccat|chius/i, tone: 'danger' },
  { test: /prova|negoziazione|bozza|attesa|da fare/i, tone: 'accent' },
];

const TONE_CLASSES = {
  success: 'bg-success-light text-success',
  danger:  'bg-danger-light text-danger',
  accent:  'bg-accent-light text-accent-dark',
  info:    'bg-info-light text-info',
  neutral: 'bg-paper text-inksoft border border-border',
};

export default {
  name: 'StatusBadge',
  props: {
    status: { type: String, default: '' },
    // Sovrascrive/estende le regole di default: { 'Mio Stato': 'danger', ... }
    toneMap: { type: Object, default: () => ({}) },
  },
  setup(props) {
    const tone = computed(() => {
      if (props.toneMap[props.status]) return props.toneMap[props.status];
      const match = DEFAULT_TONE_RULES.find((r) => r.test.test(props.status || ''));
      return match ? match.tone : 'neutral';
    });

    const classes = computed(() => TONE_CLASSES[tone.value] || TONE_CLASSES.neutral);

    const label = computed(() => statusLabel(props.status));

    return { classes, label };
  },
  template: /* html */ `
    <span
      class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap"
      :class="classes"
    >{{ label }}</span>
  `,
};

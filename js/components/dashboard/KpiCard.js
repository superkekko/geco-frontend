/**
 * Riquadro KPI per le dashboard: valore grande + etichetta + variazione
 * opzionale (YoY, %). Uso:
 *   <KpiCard label="Fatturato CY" :value="fmt.formatCurrency(kpi.invoice_cy)" :trend="kpi.invoice_yoy" />
 */
export default {
  name: 'KpiCard',
  props: {
    label: { type: String, required: true },
    value: { type: [String, Number], required: true },
    // variazione percentuale opzionale (positiva=verde, negativa=rossa, null=nessun badge)
    trend: { type: Number, default: null },
    trendLabel: { type: String, default: 'YoY' },
  },
  computed: {
    trendClass() {
      if (this.trend === null || this.trend === undefined) return '';
      return this.trend >= 0 ? 'text-success bg-success-light' : 'text-danger bg-danger-light';
    },
    trendText() {
      if (this.trend === null || this.trend === undefined) return '';
      const sign = this.trend > 0 ? '+' : '';
      return `${sign}${this.trend}%`;
    },
  },
  template: /* html */ `
    <div class="card p-4 flex flex-col gap-1.5">
      <span class="text-xs text-inksoft uppercase tracking-wide">{{ label }}</span>
      <div class="flex items-end gap-2">
        <span class="font-display text-2xl font-semibold text-ink leading-none">{{ value }}</span>
        <span v-if="trend !== null" class="text-xs font-medium px-1.5 py-0.5 rounded" :class="trendClass">
          {{ trendText }} <span class="opacity-70">{{ trendLabel }}</span>
        </span>
      </div>
    </div>
  `,
};

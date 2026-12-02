import { computed } from 'vue';
import KpiCard from '../../components/dashboard/KpiCard.js';
import LineChart from '../../components/dashboard/LineChart.js';
import BarChart from '../../components/dashboard/BarChart.js';
import { formatCurrency, formatPercent, formatNumber } from '../../utils/format.js';

// Dashboard "Vendite" (gruppi Seller, Seller Supervisor).
export default {
  name: 'SellDashboard',
  components: { KpiCard, LineChart, BarChart },
  props: {
    data: { type: Object, required: true },
    supervisor: { type: Boolean, default: false },
  },
  setup(props) {
    // DashboardService::emptyDashboard() torna kpi/charts come array PHP vuoti
    // (nessun cliente assegnato) invece che oggetti — vanno gestiti a parte.
    const isEmpty = computed(() => Array.isArray(props.data.kpi) || !props.data.kpi);

    return { formatCurrency, formatPercent, formatNumber, isEmpty };
  },
  template: /* html */ `
    <div v-if="isEmpty" class="text-sm text-inksoft py-8 text-center">
      {{ data.message || 'Nessun cliente assegnato.' }}
    </div>
    <div v-else class="space-y-6">
      <p v-if="supervisor" class="text-xs text-inksoft -mt-2">Vista di supervisione — tutto il team commerciale.</p>

      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <KpiCard label="Offerte aggiudicate CY" :value="formatCurrency(data.kpi.offer_cy)" :trend="data.kpi.offer_yoy" />
        <KpiCard label="Fatturato CY" :value="formatCurrency(data.kpi.invoice_cy)" :trend="data.kpi.invoice_yoy" />
        <KpiCard label="Pipeline pesata" :value="formatCurrency(data.kpi.pipeline)" />
        <KpiCard label="Tasso aggiudicazione" :value="data.kpi.won_rate + '%'" />
        <KpiCard label="Clienti attivi" :value="formatNumber(data.kpi.active_clients)" />
      </div>

      <div class="card p-4">
        <h2 class="text-sm font-medium text-ink mb-3">Offerte aggiudicate — mensile CY vs PY</h2>
        <LineChart
          :labels="data.charts.monthly_quotations.labels"
          :series="[
            { name: 'Anno corrente', data: data.charts.monthly_quotations.cy },
            { name: 'Anno precedente', data: data.charts.monthly_quotations.py },
          ]"
          :value-formatter="formatCurrency"
        />
      </div>

      <div class="card p-4">
        <h2 class="text-sm font-medium text-ink mb-3">Offerte per stato (anno corrente)</h2>
        <BarChart
          :labels="data.charts.quotations_by_status.statuses"
          :series="[{ name: 'Valore', data: data.charts.quotations_by_status.values }]"
          :value-formatter="formatCurrency"
        />
      </div>
    </div>
  `,
};

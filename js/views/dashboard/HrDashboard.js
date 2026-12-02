import KpiCard from '../../components/dashboard/KpiCard.js';
import LineChart from '../../components/dashboard/LineChart.js';
import { formatCurrency, formatNumber } from '../../utils/format.js';

// Dashboard "Risorse Umane" (gruppo Human Resource).
export default {
  name: 'HrDashboard',
  components: { KpiCard, LineChart },
  props: { data: { type: Object, required: true } },
  setup() {
    return { formatCurrency, formatNumber };
  },
  template: /* html */ `
    <div class="space-y-6">
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <KpiCard label="Risorse attive" :value="data.kpi.active" />
        <KpiCard label="In selezione" :value="data.kpi.in_selection" />
        <KpiCard label="RAL media" :value="formatCurrency(data.kpi.avg_ral)" />
        <KpiCard label="Ingressi CY" :value="data.kpi.started_cy" :trend="data.kpi.start_yoy" />
        <KpiCard label="Uscite CY" :value="data.kpi.ended_cy" :trend="data.kpi.end_yoy" />
      </div>

      <div class="card p-4">
        <h2 class="text-sm font-medium text-ink mb-3">Andamento organico — ultimi 10 anni</h2>
        <LineChart
          :labels="data.charts.trend_years.labels"
          :series="[{ name: 'Risorse attive', data: data.charts.trend_years.data }]"
          :value-formatter="formatNumber"
        />
      </div>
    </div>
  `,
};

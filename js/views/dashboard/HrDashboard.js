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
        <KpiCard :label="$t('dash.activeResources')" :value="data.kpi.active" />
        <KpiCard :label="$t('dash.inSelection')" :value="data.kpi.in_selection" />
        <KpiCard :label="$t('dash.avgRal')" :value="formatCurrency(data.kpi.avg_ral)" />
        <KpiCard :label="$t('dash.hiresCy')" :value="data.kpi.started_cy" :trend="data.kpi.start_yoy" />
        <KpiCard :label="$t('dash.exitsCy')" :value="data.kpi.ended_cy" :trend="data.kpi.end_yoy" />
      </div>

      <div class="card p-4">
        <h2 class="text-sm font-medium text-ink mb-3">{{ $t('dash.headcountTrend') }}</h2>
        <LineChart
          :labels="data.charts.trend_years.labels"
          :series="[{ name: $t('dash.activeResources'), data: data.charts.trend_years.data }]"
          :value-formatter="formatNumber"
        />
      </div>
    </div>
  `,
};

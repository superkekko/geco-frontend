import BarChart from '../../components/dashboard/BarChart.js';
import KpiCard from '../../components/dashboard/KpiCard.js';
import { formatCurrency } from '../../utils/format.js';

// Dashboard "Contabilità" (gruppo Accounting).
export default {
  name: 'AccountingDashboard',
  components: { KpiCard, BarChart },
  props: { data: { type: Object, required: true } },
  setup() {
    return { formatCurrency };
  },
  template: /* html */ `
    <div class="space-y-6">
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <KpiCard :label="$t('dash.invoicedCy')" :value="formatCurrency(data.kpi.invoice_cy)" :trend="data.kpi.invoice_yoy" />
        <KpiCard :label="$t('dash.paidCy')" :value="formatCurrency(data.kpi.invoice_paid_cy)" :trend="data.kpi.invoice_paid_yoy" />
        <KpiCard :label="$t('dash.overdue')" :value="formatCurrency(data.kpi.invoice_overdue)" />
        <KpiCard :label="$t('dash.timesheetsCurrent')" :value="data.kpi.timesh_current" />
        <KpiCard :label="$t('dash.timesheetsToApprove')" :value="data.kpi.timesh_to_approve" />
        <KpiCard :label="$t('dash.expensesCy')" :value="formatCurrency(data.kpi.expenses_cy)" />
      </div>

      <div class="card p-4">
        <h2 class="text-sm font-medium text-ink mb-3">{{ $t('dash.overdueByClient') }}</h2>
        <BarChart
          :labels="data.charts.overdue_by_client.labels"
          :series="[{ name: $t('dash.overdueSeries'), data: data.charts.overdue_by_client.values }]"
          :value-formatter="formatCurrency"
        />
      </div>
    </div>
  `,
};

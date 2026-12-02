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
        <KpiCard label="Fatturato CY" :value="formatCurrency(data.kpi.invoice_cy)" :trend="data.kpi.invoice_yoy" />
        <KpiCard label="Incassato CY" :value="formatCurrency(data.kpi.invoice_paid_cy)" :trend="data.kpi.invoice_paid_yoy" />
        <KpiCard label="Scaduto non incassato" :value="formatCurrency(data.kpi.invoice_overdue)" />
        <KpiCard label="Rapportini mese corrente" :value="data.kpi.timesh_current" />
        <KpiCard label="Rapportini da approvare" :value="data.kpi.timesh_to_approve" />
        <KpiCard label="Spese approvate CY" :value="formatCurrency(data.kpi.expenses_cy)" />
      </div>

      <div class="card p-4">
        <h2 class="text-sm font-medium text-ink mb-3">Fatture scadute per cliente</h2>
        <BarChart
          :labels="data.charts.overdue_by_client.labels"
          :series="[{ name: 'Scaduto', data: data.charts.overdue_by_client.values }]"
          :value-formatter="formatCurrency"
        />
      </div>
    </div>
  `,
};

import BarChart from '../../components/dashboard/BarChart.js';
import KpiCard from '../../components/dashboard/KpiCard.js';
import DataTable from '../../components/DataTable.js';
import StatusBadge from '../../components/StatusBadge.js';
import { formatCurrency, formatStorage } from '../../utils/format.js';

// Dashboard "Amministrazione" (gruppo Admin): utenti, spazio occupato, pagamenti GECO.
export default {
  name: 'AdminDashboard',
  components: { KpiCard, BarChart, DataTable, StatusBadge },
  props: { data: { type: Object, required: true } },
  setup() {
    const paymentColumns = [
      { key: 'descrizione', labelKey: 'common.description' },
      { key: 'totale', labelKey: 'invoices.total', class: 'text-right' },
      { key: 'data_scadenza', labelKey: 'issues.dueDate' },
      { key: 'status', labelKey: 'common.status' },
    ];
    return { formatCurrency, formatStorage, paymentColumns };
  },
  template: /* html */ `
    <div class="space-y-6">
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <KpiCard :label="$t('dash.activeUsers')" :value="data.kpi.active_users + ' / ' + data.kpi.total_seats" />
        <KpiCard :label="$t('dash.storageUsed')" :value="formatStorage(data.kpi.storage_used_mb)" />
        <KpiCard :label="$t('dash.storageFree')" :value="data.kpi.storage_free_pct + '%'" />
      </div>

      <div class="card p-4">
        <h2 class="text-sm font-medium text-ink mb-3">{{ $t('dash.usersByRole') }}</h2>
        <BarChart :labels="data.roles.labels" :series="[{ name: $t('users.title'), data: data.roles.data }]"/>
      </div>

      <div v-if="data.payments.length">
        <h2 class="text-sm font-medium text-inksoft mb-2">{{ $t('dash.payments') }}</h2>
        <DataTable :columns="paymentColumns" :rows="data.payments" row-key="id" :clickable-rows="false">
          <template #cell-totale="{ row }">{{ formatCurrency(row.totale) }}</template>
          <template #cell-status="{ row }"><StatusBadge :status="row.status" /></template>
        </DataTable>
      </div>
    </div>
  `,
};

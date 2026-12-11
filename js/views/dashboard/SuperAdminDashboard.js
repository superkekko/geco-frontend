import { computed } from 'vue';
import { useRouter } from 'vue-router';
import BarChart from '../../components/dashboard/BarChart.js';
import KpiCard from '../../components/dashboard/KpiCard.js';
import DataTable from '../../components/DataTable.js';
import StatusBadge from '../../components/StatusBadge.js';
import { formatCurrency, formatStorage } from '../../utils/format.js';

// Dashboard "SuperAdmin": panoramica su tutti i tenant (company) + statistiche
// di login aggregate (browser/paese) — vedi sql/2026_07_login_log.sql e
// DashboardService::superadmin(). Il country è popolato solo se dietro un
// reverse proxy che inietta un header di geolocalizzazione (Cloudflare o
// simili); altrimenti il grafico resta vuoto.
import { statusLabel } from '../../i18n/index.js';
export default {
  name: 'SuperAdminDashboard',
  components: { KpiCard, BarChart, DataTable, StatusBadge },
  props: { data: { type: Object, required: true } },
  setup(props) {
    const router = useRouter();
    const openCompany = (row) => router.push({ name: 'company-detail', params: { id: row.id } });

    const columns = [
      { key: 'name', labelKey: 'invoices.company' },
      { key: 'stato', labelKey: 'common.status' },
      { key: 'seats', labelKey: 'company.seats' },
      { key: 'storage', labelKey: 'dash.storage' },
    ];

    const statusLabels = computed(() => (props.data.charts?.companies_by_status?.labels || []).map(statusLabel));
    return { formatCurrency, formatStorage, columns, openCompany, statusLabels };
  },
  template: /* html */ `
    <div class="space-y-6">
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <KpiCard :label="$t('dash.companiesTotal')" :value="data.kpi.total_companies" />
        <KpiCard :label="$t('dash.companiesActive')" :value="data.kpi.active_companies" />
        <KpiCard :label="$t('dash.seatsOccupied')" :value="data.kpi.occupied_seats + ' / ' + data.kpi.total_seats" />
        <KpiCard :label="$t('dash.storageUsed')" :value="formatStorage(data.kpi.storage_used_mb)" />
        <KpiCard :label="$t('dash.activeRevenue')" :value="formatCurrency(data.kpi.active_revenue)" />
      </div>

      <div class="grid sm:grid-cols-2 gap-4">
        <div class="card p-4">
          <h2 class="text-sm font-medium text-ink mb-3">{{ $t('dash.companiesByStatus') }}</h2>
          <BarChart :labels="statusLabels" :series="[{ name: $t('dash.companies'), data: data.charts.companies_by_status.data }]" />
        </div>
        <div class="card p-4">
          <h2 class="text-sm font-medium text-ink mb-3">{{ $t('dash.loginsByBrowser') }} <span class="text-xs text-inksoft font-normal">({{ $t('dash.last90') }})</span></h2>
          <BarChart :labels="data.charts.browsers.labels" :series="[{ name: $t('dash.logins'), data: data.charts.browsers.data }]" />
        </div>
      </div>

      <div>
        <h2 class="text-sm font-medium text-inksoft mb-2">{{ $t('dash.companies') }}</h2>
        <DataTable :columns="columns" :rows="data.companies" @row-click="openCompany">
          <template #cell-stato="{ row }"><StatusBadge :status="row.stato" /></template>
          <template #cell-seats="{ row }">{{ row.occupied_seats }} / {{ row.seats }}</template>
          <template #cell-storage="{ row }">{{ formatStorage(row.occupied_storage) }}</template>
        </DataTable>
      </div>
    </div>
  `,
};

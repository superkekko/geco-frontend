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
export default {
  name: 'SuperAdminDashboard',
  components: { KpiCard, BarChart, DataTable, StatusBadge },
  props: { data: { type: Object, required: true } },
  setup() {
    const router = useRouter();
    const openCompany = (row) => router.push({ name: 'company-detail', params: { id: row.id } });

    const columns = [
      { key: 'name', label: 'Azienda' },
      { key: 'stato', label: 'Stato' },
      { key: 'seats', label: 'Posti' },
      { key: 'storage', label: 'Spazio' },
    ];

    return { formatCurrency, formatStorage, columns, openCompany };
  },
  template: /* html */ `
    <div class="space-y-6">
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <KpiCard label="Aziende totali" :value="data.kpi.total_companies" />
        <KpiCard label="Aziende attive" :value="data.kpi.active_companies" />
        <KpiCard label="Posti occupati" :value="data.kpi.occupied_seats + ' / ' + data.kpi.total_seats" />
        <KpiCard label="Spazio occupato" :value="formatStorage(data.kpi.storage_used_mb)" />
        <KpiCard label="Ricavo attivo (mensile)" :value="formatCurrency(data.kpi.active_revenue)" />
      </div>

      <div class="grid sm:grid-cols-2 gap-4">
        <div class="card p-4">
          <h2 class="text-sm font-medium text-ink mb-3">Aziende per stato</h2>
          <BarChart :labels="data.charts.companies_by_status.labels" :series="[{ name: 'Aziende', data: data.charts.companies_by_status.data }]" />
        </div>
        <div class="card p-4">
          <h2 class="text-sm font-medium text-ink mb-3">Login per browser <span class="text-xs text-inksoft font-normal">(ultimi 90 giorni)</span></h2>
          <BarChart :labels="data.charts.browsers.labels" :series="[{ name: 'Login', data: data.charts.browsers.data }]" />
        </div>
      </div>

      <div>
        <h2 class="text-sm font-medium text-inksoft mb-2">Aziende</h2>
        <DataTable :columns="columns" :rows="data.companies" @row-click="openCompany">
          <template #cell-stato="{ row }"><StatusBadge :status="row.stato" /></template>
          <template #cell-seats="{ row }">{{ row.occupied_seats }} / {{ row.seats }}</template>
          <template #cell-storage="{ row }">{{ formatStorage(row.occupied_storage) }}</template>
        </DataTable>
      </div>
    </div>
  `,
};

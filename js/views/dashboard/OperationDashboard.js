import { useRouter } from 'vue-router';
import KpiCard from '../../components/dashboard/KpiCard.js';
import LineChart from '../../components/dashboard/LineChart.js';
import DataTable from '../../components/DataTable.js';
import StatusBadge from '../../components/StatusBadge.js';

// Dashboard "Operativa" (gruppi User, Tech Leader): task/issue assegnati.
export default {
  name: 'OperationDashboard',
  components: { KpiCard, LineChart, DataTable, StatusBadge },
  props: { data: { type: Object, required: true } },
  setup(props) {
    const router = useRouter();
    const openTask = (row) => router.push({ name: 'tasks-detail', params: { id: row.id } });
    const openIssue = (row) => router.push({ name: 'issues-detail', params: { id: row.id } });

    const taskColumns = [
      { key: 'codice', labelKey: 'common.code', mono: true },
      { key: 'nome', labelKey: 'tasks.one' },
      { key: 'prj_nome', labelKey: 'projects.one' },
      { key: 'data_fine', labelKey: 'issues.dueDate' },
      { key: 'stato', labelKey: 'common.status' },
    ];
    const issueColumns = [
      { key: 'codice', labelKey: 'common.code', mono: true },
      { key: 'nome', labelKey: 'issues.one' },
      { key: 'prj_nome', labelKey: 'projects.one' },
      { key: 'data_scadenza', labelKey: 'issues.dueDate' },
      { key: 'stato', labelKey: 'common.status' },
    ];

    return { openTask, openIssue, taskColumns, issueColumns };
  },
  template: /* html */ `
    <div class="space-y-6">
      <div>
        <h2 class="text-sm font-medium text-inksoft mb-2">{{ $t('tasks.title') }}</h2>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <KpiCard :label="$t('dash.openM')" :value="data.task.open" />
          <KpiCard :label="$t('dash.late')" :value="data.task.overdue" />
          <KpiCard :label="$t('dash.completedM')" :value="data.task.completed" />
        </div>
      </div>

      <div>
        <h2 class="text-sm font-medium text-inksoft mb-2">{{ $t('issues.title') }}</h2>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <KpiCard :label="$t('dash.openF')" :value="data.issue.open" />
          <KpiCard :label="$t('dash.late')" :value="data.issue.overdue" />
          <KpiCard :label="$t('dash.closedF')" :value="data.issue.completed" />
        </div>
      </div>

      <div class="card p-4">
        <h2 class="text-sm font-medium text-ink mb-3">{{ $t('dash.completions30') }}</h2>
        <LineChart
          :labels="data.trend.labels"
          :series="[{ name: $t('tasks.title'), data: data.trend.tasks }, { name: $t('issues.title'), data: data.trend.issues }]"
        />
      </div>

      <div v-if="data.task.upcoming.length">
        <h2 class="text-sm font-medium text-inksoft mb-2">{{ $t('dash.upcomingTasks') }}</h2>
        <DataTable :columns="taskColumns" :rows="data.task.upcoming" @row-click="openTask">
          <template #cell-stato="{ row }"><StatusBadge :status="row.stato" /></template>
        </DataTable>
      </div>

      <div v-if="data.issue.upcoming.length">
        <h2 class="text-sm font-medium text-inksoft mb-2">{{ $t('dash.upcomingIssues') }}</h2>
        <DataTable :columns="issueColumns" :rows="data.issue.upcoming" @row-click="openIssue">
          <template #cell-stato="{ row }"><StatusBadge :status="row.stato" /></template>
        </DataTable>
      </div>
    </div>
  `,
};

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
      { key: 'codice', label: 'Codice', mono: true },
      { key: 'nome', label: 'Task' },
      { key: 'prj_nome', label: 'Progetto' },
      { key: 'data_fine', label: 'Scadenza' },
      { key: 'stato', label: 'Stato' },
    ];
    const issueColumns = [
      { key: 'codice', label: 'Codice', mono: true },
      { key: 'nome', label: 'Issue' },
      { key: 'prj_nome', label: 'Progetto' },
      { key: 'data_scadenza', label: 'Scadenza' },
      { key: 'stato', label: 'Stato' },
    ];

    return { openTask, openIssue, taskColumns, issueColumns };
  },
  template: /* html */ `
    <div class="space-y-6">
      <div>
        <h2 class="text-sm font-medium text-inksoft mb-2">Task</h2>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <KpiCard label="Aperti" :value="data.task.open" />
          <KpiCard label="In ritardo" :value="data.task.overdue" />
          <KpiCard label="Completati" :value="data.task.completed" />
        </div>
      </div>

      <div>
        <h2 class="text-sm font-medium text-inksoft mb-2">Issue</h2>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <KpiCard label="Aperte" :value="data.issue.open" />
          <KpiCard label="In ritardo" :value="data.issue.overdue" />
          <KpiCard label="Chiuse" :value="data.issue.completed" />
        </div>
      </div>

      <div class="card p-4">
        <h2 class="text-sm font-medium text-ink mb-3">Completamenti — ultimi 30 giorni</h2>
        <LineChart
          :labels="data.trend.labels"
          :series="[{ name: 'Task', data: data.trend.tasks }, { name: 'Issue', data: data.trend.issues }]"
        />
      </div>

      <div v-if="data.task.upcoming.length">
        <h2 class="text-sm font-medium text-inksoft mb-2">Prossime scadenze — Task</h2>
        <DataTable :columns="taskColumns" :rows="data.task.upcoming" @row-click="openTask">
          <template #cell-stato="{ row }"><StatusBadge :status="row.stato" /></template>
        </DataTable>
      </div>

      <div v-if="data.issue.upcoming.length">
        <h2 class="text-sm font-medium text-inksoft mb-2">Prossime scadenze — Issue</h2>
        <DataTable :columns="issueColumns" :rows="data.issue.upcoming" @row-click="openIssue">
          <template #cell-stato="{ row }"><StatusBadge :status="row.stato" /></template>
        </DataTable>
      </div>
    </div>
  `,
};

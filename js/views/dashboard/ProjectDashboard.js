import { computed } from 'vue';
import { useRouter } from 'vue-router';
import KpiCard from '../../components/dashboard/KpiCard.js';
import BarChart from '../../components/dashboard/BarChart.js';

// Dashboard "Progetti" (gruppi Project Manager, Project Supervisor).
// Stesso componente per 'project' e 'prjSummary': la prop `supervisor` cambia
// solo il sottotitolo, i dati arrivano già filtrati correttamente dal BE
// (AccessService::getAccessibleIds distingue già i due ruoli).
import { statusLabel } from '../../i18n/index.js';
import { t } from '../../i18n/index.js';
export default {
  name: 'ProjectDashboard',
  components: { KpiCard, BarChart },
  props: {
    data: { type: Object, required: true },
    supervisor: { type: Boolean, default: false },
  },
  setup(props) {
    const router = useRouter();

    const toSeries = (chart) => (chart.statuses || []).map((status) => ({
      name: statusLabel(status),
      data: chart.data?.[status] || [],
    }));

    const taskSeries = computed(() => toSeries(props.data.taskChart));
    const issueSeries = computed(() => toSeries(props.data.issueChart));

    const marginSeries = computed(() => {
      const m = props.data.margins;
      if (!m || !m.labels?.length) return [];
      return [
        { name: t('dash.marginBudget'), data: m.margin_bc },
        { name: t('dash.marginYtd'), data: m.margin_ytd },
        { name: t('dash.marginYtg'), data: m.margin_ytg },
      ];
    });

    // Al click su una colonna del grafico, apre il progetto corrispondente
    // sulla tab indicata (i tre grafici condividono lo stesso ordine progetti/id
    // del BE, quindi l'indice della colonna cliccata mappa direttamente su chart.ids[idx]).
    function openProject(chart, idx, tab) {
      const id = chart?.ids?.[idx];
      if (!id) return;
      router.push({ name: 'projects-detail', params: { id }, query: { tab } });
    }

    return { taskSeries, issueSeries, marginSeries, openProject };
  },
  template: /* html */ `
    <div class="space-y-6">
      <p v-if="supervisor" class="text-xs text-inksoft -mt-2">{{ $t('dash.supervisorProjects') }}</p>

      <div>
        <h2 class="text-sm font-medium text-inksoft mb-2">{{ $t('tasks.title') }}</h2>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiCard :label="$t('dash.openM')" :value="data.task.open" />
          <KpiCard :label="$t('dash.late')" :value="data.task.overdue" />
          <KpiCard :label="$t('dash.closedM')" :value="data.task.closed" />
          <KpiCard :label="$t('dash.onTimeRate')" :value="data.task.rate + '%'" />
        </div>
      </div>

      <div>
        <h2 class="text-sm font-medium text-inksoft mb-2">{{ $t('issues.title') }}</h2>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiCard :label="$t('dash.openF')" :value="data.issue.open" />
          <KpiCard :label="$t('dash.late')" :value="data.issue.overdue" />
          <KpiCard :label="$t('dash.closedF')" :value="data.issue.closed" />
          <KpiCard :label="$t('dash.onTimeRate')" :value="data.issue.rate + '%'" />
        </div>
      </div>

      <div class="card p-4">
        <h2 class="text-sm font-medium text-ink mb-3">{{ $t('dash.tasksByProject') }}</h2>
        <BarChart
          :labels="data.taskChart.labels" :series="taskSeries" stacked clickable
          @bar-click="idx => openProject(data.taskChart, idx, 'tasks')"
        />
      </div>

      <div class="card p-4">
        <h2 class="text-sm font-medium text-ink mb-3">{{ $t('dash.issuesByProject') }}</h2>
        <BarChart
          :labels="data.issueChart.labels" :series="issueSeries" stacked clickable
          @bar-click="idx => openProject(data.issueChart, idx, 'issues')"
        />
      </div>

      <div v-if="marginSeries.length" class="card p-4">
        <h2 class="text-sm font-medium text-ink mb-3">{{ $t('dash.projectMargins') }}</h2>
        <BarChart
          :labels="data.margins.labels" :series="marginSeries" :value-formatter="v => v + '%'" clickable
          @bar-click="idx => openProject(data.margins, idx, 'economics')"
        />
      </div>
    </div>
  `,
};
import { ref, shallowRef, onMounted, computed } from 'vue';
import { dashboardApi } from '../api/dashboard.js';
import { authStore } from '../auth/authStore.js';

import OperationDashboard from './dashboard/OperationDashboard.js';
import ProjectDashboard from './dashboard/ProjectDashboard.js';
import SellDashboard from './dashboard/SellDashboard.js';
import HrDashboard from './dashboard/HrDashboard.js';
import AccountingDashboard from './dashboard/AccountingDashboard.js';
import AdminDashboard from './dashboard/AdminDashboard.js';
import SuperAdminDashboard from './dashboard/SuperAdminDashboard.js';
import { t } from '../i18n/index.js';

// Un utente può avere più gruppi contemporaneamente (es. "Project Manager,Seller")
// e quindi più dashboard disponibili — da qui il tab switcher. Ogni tipo mappa
// a un componente + etichetta; project/prjSummary e sell/sellSummary condividono
// lo stesso componente con una prop `supervisor` diversa.
export const DASHBOARD_META = {
  operation:    { label: 'Operativa',                component: OperationDashboard },
  project:      { label: 'Progetti',                 component: ProjectDashboard },
  prjSummary:   { label: 'Progetti (Supervisione)',   component: ProjectDashboard },
  sell:         { label: 'Vendite',                   component: SellDashboard },
  sellSummary:  { label: 'Vendite (Supervisione)',    component: SellDashboard },
  hr:           { label: 'Risorse Umane',             component: HrDashboard },
  accounting:   { label: 'Contabilità',                component: AccountingDashboard },
  admin:        { label: 'Amministrazione',           component: AdminDashboard },
  superadmin:   { label: 'SuperAdmin',                component: SuperAdminDashboard },
};

export default {
  name: 'DashboardView',
  components: { OperationDashboard, ProjectDashboard, SellDashboard, HrDashboard, AccountingDashboard, AdminDashboard, SuperAdminDashboard },
  setup() {
    const userName = authStore.state.user?.name || '';
    const available = ref([]);
    const activeType = ref(null);
    const loadingList = ref(true);
    const loadingData = ref(true);
    const error = ref('');
    const data = shallowRef(null);

    const activeMeta = computed(() => DASHBOARD_META[activeType.value] || null);

    async function loadData(type) {
      loadingData.value = true;
      error.value = '';
      data.value = null;
      try {
        data.value = await dashboardApi.byType(type);
      } catch (e) {
        error.value = e.message || t('dashboards.loadError');
      } finally {
        loadingData.value = false;
      }
    }

    async function selectTab(type) {
      activeType.value = type;
      await loadData(type);
    }

    onMounted(async () => {
      loadingList.value = true;
      try {
        const res = await dashboardApi.available();
        available.value = res.available || [];
        const initial = res.default || available.value[0] || null;
        if (initial) {
          await selectTab(initial);
        }
      } catch (e) {
        error.value = e.message || t('dashboards.loadError');
      } finally {
        loadingList.value = false;
      }
    });

    return {
      userName, available, activeType, activeMeta, loadingList, loadingData, error, data,
      DASHBOARD_META, selectTab,
    };
  },
  template: /* html */ `
    <div>
      <h1 class="font-display font-semibold text-xl text-ink mb-1">{{ $t('dashboards.welcome', { name: userName }) }}</h1>

      <p v-if="loadingList" class="text-sm text-inksoft mt-4">{{ $t('common.loading') }}</p>

      <template v-else-if="!available.length">
        <p class="text-sm text-inksoft mt-4">
          {{ $t('dashboards.none') }}
        </p>
      </template>

      <template v-else>
        <div v-if="available.length > 1" class="flex gap-1 border-b border-border mb-5 mt-4 overflow-x-auto">
          <button
            v-for="type in available"
            :key="type"
            class="px-3 py-2 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors"
            :class="type === activeType ? 'border-brand text-brand font-medium' : 'border-transparent text-inksoft hover:text-ink'"
            @click="selectTab(type)"
          >
            {{ DASHBOARD_META[type] ? $t('dashboards.' + type) : type }}
          </button>
        </div>
        <div v-else class="mb-5 mt-1"></div>

        <p v-if="error" class="field-error mb-4">{{ error }}</p>
        <p v-else-if="loadingData" class="text-sm text-inksoft">{{ $t('dashboards.loadingData') }}</p>

        <component
          v-else-if="data && activeMeta"
          :is="activeMeta.component"
          :data="data"
          :supervisor="activeType === 'prjSummary' || activeType === 'sellSummary'"
        />
      </template>
    </div>
  `,
};

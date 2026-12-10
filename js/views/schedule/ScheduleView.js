import { ref, computed, onMounted } from 'vue';
import { scheduleApi } from '../../api/schedule.js';
import ScheduleFormModal from './ScheduleFormModal.js';
import { localeTag } from '../../i18n/index.js';

function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function addMonths(d, n) { return new Date(d.getFullYear(), d.getMonth() + n, 1); }
function daysBetween(a, b) { return (b - a) / 86400000; }

const WINDOW_MONTHS = 3;

export default {
  name: 'ScheduleView',
  components: { ScheduleFormModal },
  setup() {
    const loading = ref(true);
    const schedule = ref([]);
    const resources = ref([]);
    const resourceOptions = ref([]);
    const projectOptions = ref([]);
    const modal = ref({ open: false, entry: null });

    const windowStart = ref(startOfMonth(new Date()));

    const windowEnd = computed(() => addMonths(windowStart.value, WINDOW_MONTHS));
    const windowSpanDays = computed(() => daysBetween(windowStart.value, windowEnd.value));

    const monthLabels = computed(() => {
      const labels = [];
      for (let i = 0; i < WINDOW_MONTHS; i++) {
        const m = addMonths(windowStart.value, i);
        const offsetPct = (daysBetween(windowStart.value, m) / windowSpanDays.value) * 100;
        labels.push({
          key: m.toISOString(),
          label: m.toLocaleDateString(localeTag(), { month: 'long', year: 'numeric' }),
          offsetPct,
        });
      }
      return labels;
    });

    async function load() {
      loading.value = true;
      try {
        const data = await scheduleApi.view();
        schedule.value = data.schedule || [];
        resources.value = data.resource || [];
        resourceOptions.value = data.schedule_resource || [];
        projectOptions.value = data.projects || [];
      } finally {
        loading.value = false;
      }
    }

    onMounted(load);

    function entriesFor(resourceName) {
      return schedule.value.filter((e) => e.resource === resourceName);
    }

    // Calcola left%/width% di una barra rispetto alla finestra visibile, con clipping [0,100]
    function barStyle(entry) {
      const start = new Date(entry.data_inizio);
      const end = new Date(entry.data_fine);
      let left = (daysBetween(windowStart.value, start) / windowSpanDays.value) * 100;
      let width = (daysBetween(start, end) / windowSpanDays.value) * 100;
      if (left < 0) { width += left; left = 0; }
      if (left + width > 100) { width = 100 - left; }
      width = Math.max(width, 1.5);
      return { left: left + '%', width: width + '%', backgroundColor: entry.colore || '#2B5D6B' };
    }

    function isVisible(entry) {
      const start = new Date(entry.data_inizio);
      const end = new Date(entry.data_fine);
      return end >= windowStart.value && start <= windowEnd.value;
    }

    function prevWindow() { windowStart.value = addMonths(windowStart.value, -1); }
    function nextWindow() { windowStart.value = addMonths(windowStart.value, 1); }
    function today() { windowStart.value = startOfMonth(new Date()); }

    function openCreate() {
      modal.value = { open: true, entry: null };
    }
    function openEdit(entry) {
      modal.value = { open: true, entry };
    }
    async function onSaved() {
      modal.value.open = false;
      await load();
    }
    async function onDeleted() {
      modal.value.open = false;
      await load();
    }

    return {
      loading, resources, resourceOptions, projectOptions, modal, monthLabels,
      entriesFor, barStyle, isVisible, prevWindow, nextWindow, today,
      openCreate, openEdit, onSaved, onDeleted,
    };
  },
  template: /* html */ `
    <div>
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h1 class="font-display font-semibold text-xl text-ink">{{ $t('schedule.title') }}</h1>
        <div class="flex items-center gap-2">
          <button class="btn btn-secondary btn-sm" @click="prevWindow">←</button>
          <button class="btn btn-secondary btn-sm" @click="today">{{ $t('schedule.today') }}</button>
          <button class="btn btn-secondary btn-sm" @click="nextWindow">→</button>
          <button class="btn btn-primary" @click="openCreate">{{ $t('schedule.new') }}</button>
        </div>
      </div>

      <div v-if="loading" class="text-sm text-inksoft">{{ $t('common.loading') }}</div>

      <div v-else class="card overflow-hidden">
        <!-- Riga mesi -->
        <div class="flex border-b border-border bg-paper/70">
          <div class="w-40 shrink-0 px-3 py-2 text-xs font-medium text-inksoft uppercase tracking-wide">{{ $t('schedule.resource') }}</div>
          <div class="flex-1 relative h-8">
            <span
              v-for="m in monthLabels" :key="m.key"
              class="absolute top-0 h-full flex items-center text-xs font-medium text-inksoft capitalize border-l border-border pl-2"
              :style="{ left: m.offsetPct + '%' }"
            >{{ m.label }}</span>
          </div>
        </div>

        <p v-if="!resources.length" class="px-3 py-10 text-center text-sm text-inksoft">{{ $t('schedule.empty') }}</p>

        <!-- Righe risorse -->
        <div v-for="resource in resources" :key="resource" class="flex border-b border-border last:border-0">
          <div class="w-40 shrink-0 px-3 py-2.5 text-sm text-ink flex items-center">{{ resource }}</div>
          <div class="flex-1 relative h-11 border-l border-border">
            <button
              v-for="entry in entriesFor(resource).filter(isVisible)" :key="entry.id"
              class="absolute top-1.5 h-8 rounded-md px-2 text-xs font-medium text-white text-left overflow-hidden whitespace-nowrap shadow-sm hover:opacity-90 transition-opacity"
              :style="barStyle(entry)"
              :title="entry.prj_code + ' (' + entry.data_inizio + ' → ' + entry.data_fine + ')'"
              @click="openEdit(entry)"
            >{{ entry.prj_code }}</button>
          </div>
        </div>
      </div>

      <ScheduleFormModal
        :open="modal.open"
        :entry="modal.entry"
        :resource-options="resourceOptions"
        :project-options="projectOptions"
        @close="modal.open = false"
        @saved="onSaved"
        @deleted="onDeleted"
      />
    </div>
  `,
};

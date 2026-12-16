import { ref, computed, onMounted } from 'vue';
import { scheduleApi } from '../../api/schedule.js';
import ScheduleFormModal from './ScheduleFormModal.js';
import { localeTag } from '../../i18n/index.js';

function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function addMonths(d, n) { return new Date(d.getFullYear(), d.getMonth() + n, 1); }
function daysBetween(a, b) { return (b - a) / 86400000; }

const WINDOW_MONTHS = 3;
const DAY_MS = 86400000;
const LANE_H = 34;   // altezza di una corsia (barra + spazio)
const BAR_H = 28;
const ROW_PAD = 6;

function isoDate(s) { return new Date(s + 'T00:00:00'); }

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
      let width = ((daysBetween(start, end) + 1) / windowSpanDays.value) * 100; // data fine inclusa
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

    // Una risorsa può essere su più progetti nello stesso periodo: le barre che si
    // sovrappongono vengono messe su corsie diverse (una sotto l'altra) invece di
    // sovrapporsi, e i periodi con più progetti in parallelo sono evidenziati.
    function buildLayout(resourceName) {
      const list = entriesFor(resourceName).filter(isVisible)
        .sort((a, b) => a.data_inizio.localeCompare(b.data_inizio) || a.data_fine.localeCompare(b.data_fine));
      const laneEnds = [];
      const items = list.map((entry) => {
        let lane = laneEnds.findIndex((end) => end < entry.data_inizio); // date ISO: confronto testuale
        if (lane === -1) { lane = laneEnds.length; laneEnds.push(entry.data_fine); }
        else { laneEnds[lane] = entry.data_fine; }
        return { entry, lane };
      });

      // Sweep sugli estremi: tratti con 2+ progetti contemporanei (fine inclusiva)
      const events = [];
      for (const { entry } of items) {
        events.push([isoDate(entry.data_inizio).getTime(), 1]);
        events.push([isoDate(entry.data_fine).getTime() + DAY_MS, -1]);
      }
      events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const overlaps = [];
      let count = 0, from = null, maxCount = 0;
      for (const [time, delta] of events) {
        const prev = count;
        count += delta;
        if (prev < 2 && count >= 2) { from = time; }
        if (prev >= 2 && count < 2) { overlaps.push({ from, to: time, count: prev }); }
        else if (prev >= 2 && count >= 2 && delta !== 0) { overlaps.push({ from, to: time, count: prev }); from = time; }
        maxCount = Math.max(maxCount, count);
      }
      return { items, overlaps, lanes: Math.max(1, laneEnds.length), maxCount };
    }

    const layouts = computed(() => {
      const out = {};
      for (const r of resources.value) out[r] = buildLayout(r);
      return out;
    });

    function rowStyle(resource) {
      return { height: (layouts.value[resource].lanes * LANE_H + ROW_PAD * 2 - (LANE_H - BAR_H)) + 'px' };
    }

    function itemStyle(item) {
      return { ...barStyle(item.entry), top: (ROW_PAD + item.lane * LANE_H) + 'px', height: BAR_H + 'px' };
    }

    function pctOf(time) {
      return ((time - windowStart.value.getTime()) / DAY_MS / windowSpanDays.value) * 100;
    }

    function overlapStyle(o) {
      const left = Math.max(0, pctOf(o.from));
      const right = Math.min(100, pctOf(o.to));
      return { left: left + '%', width: Math.max(0, right - left) + '%' };
    }

    const todayPct = computed(() => {
      const p = pctOf(new Date().setHours(0, 0, 0, 0));
      return p >= 0 && p <= 100 ? p : null;
    });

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
      entriesFor, barStyle, isVisible, layouts, rowStyle, itemStyle, overlapStyle, todayPct, prevWindow, nextWindow, today,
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

        <p v-if="resources.length" class="flex flex-wrap items-center gap-x-5 gap-y-1 px-3 py-1.5 text-xs text-inksoft border-b border-border">
          <span class="inline-flex items-center gap-1.5"><span class="inline-block w-5 h-3 rounded-sm" style="background: repeating-linear-gradient(135deg, rgba(245,158,11,.35) 0 4px, rgba(245,158,11,.1) 4px 8px)"></span>{{ $t('schedule.legendParallel') }}</span>
          <span class="inline-flex items-center gap-1.5"><span class="inline-block w-px h-3 bg-danger/60"></span>{{ $t('schedule.today') }}</span>
        </p>

        <p v-if="!resources.length" class="px-3 py-10 text-center text-sm text-inksoft">{{ $t('schedule.empty') }}</p>

        <!-- Righe risorse -->
        <div v-for="resource in resources" :key="resource" class="flex border-b border-border last:border-0">
          <div class="w-40 shrink-0 px-3 py-2.5 text-sm text-ink flex items-start gap-2">
            <span>{{ resource }}</span>
            <span v-if="layouts[resource].maxCount > 1"
              class="mt-0.5 inline-flex items-center rounded px-1.5 text-[11px] font-semibold bg-amber-100 text-amber-800"
              :title="$t('schedule.parallelHint', { n: layouts[resource].maxCount })">×{{ layouts[resource].maxCount }}</span>
          </div>
          <div class="flex-1 relative border-l border-border" :style="rowStyle(resource)">
            <!-- Tratti con più progetti in parallelo -->
            <div v-for="(o, i) in layouts[resource].overlaps" :key="'o' + i"
              class="absolute top-0 bottom-0 pointer-events-none"
              :style="{ ...overlapStyle(o), background: 'repeating-linear-gradient(135deg, rgba(245,158,11,.16) 0 6px, rgba(245,158,11,.04) 6px 12px)' }"
              :title="$t('schedule.parallelHint', { n: o.count })"></div>
            <button
              v-for="item in layouts[resource].items" :key="item.entry.id"
              class="absolute rounded-md px-2 text-xs font-medium text-white text-left overflow-hidden whitespace-nowrap shadow-sm ring-1 ring-white/60 hover:opacity-90 transition-opacity"
              :style="itemStyle(item)"
              :title="item.entry.prj_code + ' (' + item.entry.data_inizio + ' → ' + item.entry.data_fine + ')'"
              @click="openEdit(item.entry)"
            >{{ item.entry.prj_code }}</button>
            <div v-if="todayPct !== null" class="absolute top-0 bottom-0 w-px bg-danger/60 pointer-events-none" :style="{ left: todayPct + '%' }"></div>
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

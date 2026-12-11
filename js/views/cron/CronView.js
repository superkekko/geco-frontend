import { ref, onMounted } from 'vue';
import { cronApi } from '../../api/cron.js';
import { ApiError } from '../../api/http.js';
import StatusBadge from '../../components/StatusBadge.js';
import { localeTag, t, codeLabel } from '../../i18n/index.js';

const STATUS_TONES = { idle: 'neutral', running: 'info', ok: 'success', error: 'danger' };

// Pannello "Cron". "Esegui ora" esegue il job in modo sincrono dentro la
// richiesta — vedi CronService::runNow() nel BE. La schedulazione reale resta
// il cron di sistema (es. Synology Task Scheduler) che lancia bin/cron-master.php.
export default {
  name: 'CronView',
  components: { StatusBadge },
  setup() {
    const jobs = ref([]);
    const loading = ref(true);
    const runningKey = ref(null);
    const togglingKey = ref(null);
    const runResult = ref(null); // { key, message, error }

    async function load() {
      loading.value = true;
      jobs.value = await cronApi.list();
      loading.value = false;
    }

    onMounted(load);

    async function toggle(job) {
      togglingKey.value = job.job_key;
      try {
        jobs.value = await cronApi.setEnabled(job.job_key, !job.abilitato);
      } catch (e) {
        runResult.value = { key: job.job_key, error: true, message: e instanceof ApiError ? e.message : t('common.unexpectedError') };
      } finally {
        togglingKey.value = null;
      }
    }

    async function runNow(job) {
      runningKey.value = job.job_key;
      runResult.value = null;
      try {
        const result = await cronApi.run(job.job_key);
        runResult.value = { key: job.job_key, error: false, message: result.message };
        await load();
      } catch (e) {
        runResult.value = { key: job.job_key, error: true, message: e instanceof ApiError ? e.message : t('cron.runFailed') };
      } finally {
        runningKey.value = null;
      }
    }

    function formatDate(iso) {
      if (!iso) return '—';
      return new Date(iso.replace(' ', 'T')).toLocaleString(localeTag(), { dateStyle: 'short', timeStyle: 'short' });
    }

    const jobLabel = (job) => {
      const l = codeLabel('cron.jobs', job.job_key);
      return l === job.job_key ? job.descrizione : l; // job non noto: descrizione dal DB
    };
    return { jobLabel, jobs, loading, runningKey, togglingKey, runResult, STATUS_TONES, toggle, runNow, formatDate };
  },
  template: /* html */ `
    <div class="max-w-4xl">
      <h1 class="font-display font-semibold text-xl text-ink mb-1">{{ $t('cron.title') }}</h1>
      <p class="text-sm text-inksoft mb-5">
        {{ $t('cron.help1') }} (<span class="code-chip">bin/cron-master.php</span>, {{ $t('cron.everyMinute') }})
        {{ $t('cron.help2') }}
      </p>

      <p v-if="loading" class="text-sm text-inksoft">{{ $t('common.loading') }}</p>

      <div v-else class="space-y-3">
        <div v-for="job in jobs" :key="job.job_key" class="card p-4">
          <div class="flex items-start justify-between gap-4">
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-sm font-medium text-ink">{{ jobLabel(job) }}</span>
                <StatusBadge :status="job.stato" :tone-map="STATUS_TONES" />
              </div>
              <p class="text-xs text-inksoft mt-1">
                <span class="code-chip">{{ job.job_key }}</span>
                <span v-if="job.time_esecuzione" class="ml-2">{{ $t('cron.schedule') }}: <span class="font-mono">{{ job.time_esecuzione }}</span></span>
              </p>
              <p class="text-xs text-inksoft mt-2">
                {{ $t('cron.lastRun') }}: {{ formatDate(job.ultima_esecuzione_start) }}
                <template v-if="job.ultima_esecuzione_end"> → {{ formatDate(job.ultima_esecuzione_end) }}</template>
              </p>
              <p v-if="job.ultimo_esito" class="text-xs text-inksoft mt-1">{{ job.ultimo_esito }}</p>

              <p v-if="runResult && runResult.key === job.job_key" class="text-xs mt-2" :class="runResult.error ? 'text-danger' : 'text-success'">
                {{ runResult.message }}
              </p>
            </div>

            <div class="flex flex-col items-end gap-2 shrink-0">
              <label class="flex items-center gap-2 text-xs text-inksoft cursor-pointer">
                <input
                  type="checkbox"
                  :checked="!!job.abilitato"
                  :disabled="togglingKey === job.job_key"
                  class="accent-brand w-4 h-4"
                  @change="toggle(job)"
                />
                {{ $t('cron.enabled') }}
              </label>
              <button
                class="btn btn-secondary btn-sm"
                :disabled="runningKey === job.job_key || job.stato === 'running'"
                @click="runNow(job)"
              >
                {{ runningKey === job.job_key ? $t('cron.running') : $t('cron.runNow') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
};

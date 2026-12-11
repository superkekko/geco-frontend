import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { notificationsApi } from '../api/notifications.js';
import { localeTag } from '../i18n/index.js';

function toRoutePath(link) {
  if (!link) return null;
  return link.replace(/^\/#/, '') || '/';
}

function dateLabel(iso) {
  const d = new Date(iso.replace(' ', 'T'));
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const sameDay = (a, b) => a.toDateString() === b.toDateString();

  if (sameDay(d, today)) return 'Oggi';
  if (sameDay(d, yesterday)) return 'Ieri';
  return d.toLocaleDateString(localeTag(), { day: '2-digit', month: 'long', year: 'numeric' });
}

// Pagina completa notifiche, raggruppate per data.
export default {
  name: 'NotificationsView',
  setup() {
    const router = useRouter();
    const loading = ref(true);
    const items = ref([]);

    async function load() {
      loading.value = true;
      items.value = await notificationsApi.list(100);
      loading.value = false;
    }

    onMounted(load);

    const groups = computed(() => {
      const map = new Map();
      for (const item of items.value) {
        const label = dateLabel(item.tms_ins);
        if (!map.has(label)) map.set(label, []);
        map.get(label).push(item);
      }
      return Array.from(map.entries());
    });

    const unreadCount = computed(() => items.value.filter((i) => !i.read).length);

    async function markAllRead() {
      await notificationsApi.markAllRead();
      items.value = items.value.map((i) => ({ ...i, read: true }));
    }

    async function openItem(item) {
      if (!item.read) {
        item.read = true;
        notificationsApi.markRead(item.id).catch(() => {});
      }
      const path = toRoutePath(item.link);
      if (path) router.push(path);
    }

    return { loading, groups, unreadCount, markAllRead, openItem };
  },
  template: /* html */ `
    <div class="max-w-2xl">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h1 class="font-display font-semibold text-xl text-ink">{{ $t('notifications.title') }}</h1>
        <button v-if="unreadCount > 0" class="btn btn-secondary btn-sm" @click="markAllRead">
          {{ $t('notifications.markAllRead') }} ({{ unreadCount }})
        </button>
      </div>

      <p v-if="loading" class="text-sm text-inksoft">{{ $t('common.loading') }}</p>
      <p v-else-if="!groups.length" class="text-sm text-inksoft">{{ $t('notifications.empty') }}</p>

      <div v-else class="space-y-6">
        <div v-for="[label, group] in groups" :key="label">
          <h2 class="text-xs font-medium text-inksoft uppercase tracking-wide mb-2">{{ label }}</h2>
          <ul class="card divide-y divide-border overflow-hidden">
            <li v-for="item in group" :key="item.id">
              <button class="w-full text-left px-4 py-3 flex gap-3 hover:bg-paper" @click="openItem(item)">
                <span class="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" :class="item.read ? 'bg-transparent' : 'bg-brand'"></span>
                <span class="min-w-0">
                  <span class="block text-sm text-ink" :class="!item.read && 'font-medium'">{{ item.title }}</span>
                  <span class="block text-xs text-inksoft">{{ item.description }}</span>
                </span>
              </button>
            </li>
          </ul>
        </div>
      </div>
    </div>
  `,
};

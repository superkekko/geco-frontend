import { ref, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { notificationsApi } from '../api/notifications.js';
import { t } from '../i18n/index.js';

// Campanella notifiche nell'header.
// Polling semplice per l'unread count (nessun websocket nel progetto),
// intervallo generoso per non intasare il BE.
const POLL_MS = 60_000;

function timeAgo(iso) {
  const diffMs = Date.now() - new Date(iso.replace(' ', 'T')).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return t('notifications.now');
  if (minutes < 60) return t('notifications.minutesAgo', { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t('notifications.hoursAgo', { n: hours });
  const days = Math.floor(hours / 24);
  return t('notifications.daysAgo', { n: days });
}

function toRoutePath(link) {
  if (!link) return null;
  return link.replace(/^\/#/, '') || '/';
}

export default {
  name: 'NotificationBell',
  setup() {
    const router = useRouter();
    const open = ref(false);
    const unread = ref(0);
    const items = ref([]);
    const loading = ref(false);
    let pollTimer = null;

    async function refreshCount() {
      try {
        const res = await notificationsApi.unreadCount();
        unread.value = res.unread;
      } catch {
        // silenzioso: non blocchiamo l'interfaccia per un polling fallito
      }
    }

    async function toggle() {
      open.value = !open.value;
      if (open.value) {
        loading.value = true;
        try {
          items.value = (await notificationsApi.list(15));
        } finally {
          loading.value = false;
        }
      }
    }

    function close() {
      open.value = false;
    }

    async function openItem(item) {
      if (!item.read) {
        item.read = true;
        unread.value = Math.max(0, unread.value - 1);
        notificationsApi.markRead(item.id).catch(() => {});
      }
      close();
      const path = toRoutePath(item.link);
      if (path) router.push(path);
    }

    async function markAllRead() {
      await notificationsApi.markAllRead();
      items.value = items.value.map((i) => ({ ...i, read: true }));
      unread.value = 0;
    }

    onMounted(() => {
      refreshCount();
      pollTimer = setInterval(refreshCount, POLL_MS);
    });
    onUnmounted(() => clearInterval(pollTimer));

    return { open, unread, items, loading, toggle, close, openItem, markAllRead, timeAgo };
  },
  template: /* html */ `
    <div class="relative">
      <button class="relative w-9 h-9 rounded-full hover:bg-paper flex items-center justify-center text-inksoft" @click="toggle" :aria-label="$t('notifications.title')">
        <svg viewBox="0 0 24 24" class="w-[19px] h-[19px]" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M6 9.5a6 6 0 0 1 12 0c0 4.2 1.2 5.6 2 6.5H4c.8-.9 2-2.3 2-6.5Z" />
          <path d="M10.3 19.5a1.9 1.9 0 0 0 3.4 0" />
        </svg>
        <span v-if="unread > 0" class="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-danger text-white text-[10px] leading-4 text-center font-medium">
          {{ unread > 9 ? '9+' : unread }}
        </span>
      </button>

      <div v-if="open" class="fixed inset-0 z-10" @click="close"></div>

      <div v-if="open" class="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-surface border border-border rounded-lg shadow-lg z-20 overflow-hidden">
        <div class="flex items-center justify-between px-3 py-2 border-b border-border">
          <span class="text-sm font-medium text-ink">{{ $t('notifications.title') }}</span>
          <button v-if="unread > 0" class="text-xs text-brand hover:underline" @click="markAllRead">{{ $t('notifications.markAllRead') }}</button>
        </div>

        <div class="max-h-96 overflow-y-auto">
          <p v-if="loading" class="text-sm text-inksoft text-center py-6">{{ $t('common.loading') }}</p>
          <p v-else-if="!items.length" class="text-sm text-inksoft text-center py-6">{{ $t('notifications.empty') }}</p>
          <button
            v-for="item in items" :key="item.id"
            class="w-full text-left px-3 py-2.5 border-b border-border last:border-0 hover:bg-paper flex gap-2"
            @click="openItem(item)"
          >
            <span class="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" :class="item.read ? 'bg-transparent' : 'bg-brand'"></span>
            <span class="min-w-0">
              <span class="block text-sm text-ink" :class="!item.read && 'font-medium'">{{ item.title }}</span>
              <span class="block text-xs text-inksoft truncate">{{ item.description }}</span>
              <span class="block text-[11px] text-inksoft mt-0.5">{{ timeAgo(item.tms_ins) }}</span>
            </span>
          </button>
        </div>

        <router-link to="/notifications" class="block text-center text-xs text-brand hover:underline py-2 border-t border-border" @click="close">
          {{ $t('notifications.viewAll') }}
        </router-link>
      </div>
    </div>
  `,
};
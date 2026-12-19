import { usersApi } from '../api/users.js';
import { computed, ref, watch, onMounted, onUnmounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { authStore } from '../auth/authStore.js';
import { t } from '../i18n/index.js';
import NotificationBell from '../components/NotificationBell.js';
import { loadStatuses } from '../api/statuses.js';

const NAV_ITEMS = [
  // superadminOk: visibile anche a SuperAdmin pur senza un elenco esplicito
  // di ruoli (unico vero caso "universale": la Dashboard, che ognuno vede
  // nella propria versione — vedi DashboardView.js).
  { to: '/', key: 'dashboard', icon: '▦', superadminOk: true },
  { to: '/clients', key: 'clients', icon: '◧' , roles: ['Admin', 'Accounting', 'Seller', 'Seller Supervisor'] },
  { to: '/projects', key: 'projects', icon: '◨' , roles: ['Admin', 'Project Manager', 'Tech Leader', 'Project Supervisor', 'Seller', 'Seller Supervisor'] },
  { to: '/tasks', key: 'tasks', icon: '▧' , roles: ['Admin',  'Project Manager', 'Tech Leader', 'Project Supervisor', 'Seller', 'User'] },
  { to: '/issues', key: 'issues', icon: '▨' , roles: ['Admin', 'Project Manager', 'Tech Leader', 'Project Supervisor', 'Seller', 'User'] },
  { to: '/quotations', key: 'quotations', icon: '◈' , roles: ['Admin', 'Seller', 'Seller Supervisor'] },
  { to: '/employees', key: 'employees', icon: '◍' , roles: ['Admin', 'Human Resource'] },
  { to: '/users', key: 'users', icon: '◔' , roles: ['Admin', 'SuperAdmin']},
  // Timesheet: nessun elenco esplicito -> visibile a tutte le company
  // (ogni ruolo logga ore), MAI a SuperAdmin — vedi la regola di default
  // qui sotto in visibleNavItems, evita di dover elencare "tutti i ruoli
  // tranne SuperAdmin" ogni volta che serve una pagina così.
  { to: '/timesheets', key: 'timesheets', icon: '▥' },
  { to: '/schedule', key: 'schedule', icon: '▦' , roles: ['Admin', 'Project Manager', 'Tech Leader', 'Project Supervisor']},
  { to: '/invoices', key: 'invoices', icon: '▤' , roles: ['Admin', 'Seller', 'Seller Supervisor', 'Accounting', 'SuperAdmin'] },
  // Company: visibile solo a chi ha davvero accesso (Admin/SuperAdmin/Accounting) —
  // gli altri ruoli otterrebbero comunque 403 dal BE, meglio non mostrarla.
  { to: '/company', key: 'company', icon: '◎', roles: ['Admin', 'SuperAdmin', 'Accounting'] },
  // Strumenti (export/import): stesso permesso lato BE, solo Admin/SuperAdmin (non Accounting).
  { to: '/tools', key: 'tools', icon: '⚙', roles: ['Admin', 'SuperAdmin'] },
  { to: '/cron', key: 'cron', icon: '⏱', platformOnly: true },
];

export default {
  name: 'AppShell',
  components: { NotificationBell },
  setup() {
    const router = useRouter();
    const route = useRoute();

    const userName = computed(() => authStore.state.user?.name || authStore.state.user?.usr_id || '');
    const userGroup = computed(() => authStore.state.user?.group || '');
    const visibleNavItems = computed(() =>
      NAV_ITEMS.filter((item) => {
        if (item.platformOnly) return authStore.canManagePlatform();
        if (item.roles) return authStore.hasRole(...item.roles);
        if (item.superadminOk) return true;
        // Nessun elenco esplicito di ruoli = pagina di business, valida per
        // qualunque ruolo di company ma MAI per SuperAdmin (che vede solo
        // Dashboard/Fatture/Company/Cron, sempre con roles esplicito sopra).
        // Evita di dover elencare "tutti i ruoli tranne SuperAdmin" a mano
        // ogni volta che serve restringere una pagina così.
        return !authStore.hasRole('SuperAdmin');
      }).map((item) => ({ ...item, label: t('nav.' + item.key) }))
    );

    function isActive(to) {
      return to === '/' ? route.path === '/' : route.path.startsWith(to);
    }

    // Sidebar come drawer su mobile: chiusa di default, si apre con l'hamburger
    // nella topbar e si richiude da sola quando si naviga o si tocca il backdrop.
    const mobileNavOpen = ref(false);
    watch(() => route.path, () => { mobileNavOpen.value = false; });

    // Dropdown utente (nome/avatar in topbar): Profilo / Esci.
    const userMenuOpen = ref(false);
    const userMenuRef = ref(null);

    function toggleUserMenu() {
      userMenuOpen.value = !userMenuOpen.value;
    }

    function onClickOutsideUserMenu(event) {
      if (userMenuRef.value && !userMenuRef.value.contains(event.target)) {
        userMenuOpen.value = false;
      }
    }

    onMounted(() => {
      document.addEventListener('click', onClickOutsideUserMenu);
      // Sessioni create prima del flag standalone: allinea i flag dal profilo
      usersApi.me().then((me) => authStore.setPlatformFlags(me.standalone, me.can_manage_platform)).catch(() => {});
      loadStatuses(); // stati di task/issue della company dell'utente
    });
    onUnmounted(() => document.removeEventListener('click', onClickOutsideUserMenu));

    function goToProfile() {
      userMenuOpen.value = false;
      router.push('/profile');
    }

    async function onLogout() {
      userMenuOpen.value = false;
      await authStore.logout();
      router.push({ name: 'login' });
    }

    return {
      NAV_ITEMS: visibleNavItems, userName, userGroup, isActive, onLogout, mobileNavOpen,
      userMenuOpen, userMenuRef, toggleUserMenu, goToProfile,
    };
  },
  template: /* html */ `
    <div class="min-h-screen flex">
      <!-- Backdrop mobile (solo quando il drawer è aperto, sotto md) -->
      <div
        v-if="mobileNavOpen"
        class="fixed inset-0 z-30 bg-ink/40 md:hidden"
        @click="mobileNavOpen = false"
      ></div>

      <!-- Sidebar: drawer scorrevole su mobile, statica da md in su -->
      <aside
        class="w-64 sm:w-60 shrink-0 bg-brand-dark text-white flex flex-col blueprint-grid
               fixed inset-y-0 left-0 z-40 transition-transform duration-200 ease-out
               md:static md:translate-x-0"
        :class="mobileNavOpen ? 'translate-x-0' : '-translate-x-full'"
      >
        <div class="px-5 py-5 border-b border-white/10 flex items-center justify-between">
          <span class="font-display font-bold text-lg tracking-tight">GECO</span>
          <button
            class="md:hidden w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/80"
            :aria-label="$t('common.closeMenu')"
            @click="mobileNavOpen = false"
          >✕</button>
        </div>

        <nav class="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <router-link
            v-for="item in NAV_ITEMS"
            :key="item.to"
            :to="item.to"
            class="nav-link"
            :class="isActive(item.to) ? 'nav-link-active' : ''"
          >
            <span class="w-4 text-center">{{ item.icon }}</span>
            <span>{{ item.label }}</span>
          </router-link>
        </nav>
      </aside>

      <!-- Contenuto -->
      <div class="flex-1 flex flex-col min-w-0">
        <header class="h-14 shrink-0 border-b border-border bg-surface flex items-center justify-between md:justify-end px-4 sm:px-6 gap-3">
          <button
            class="md:hidden w-9 h-9 -ml-1 rounded-lg hover:bg-paper flex items-center justify-center text-ink"
            :aria-label="$t('common.openMenu')"
            @click="mobileNavOpen = true"
          >☰</button>

          <div class="flex items-center gap-3">
            <NotificationBell />
            <div class="relative" ref="userMenuRef">
              <button
                type="button"
                class="flex items-center gap-2 sm:gap-3 hover:opacity-80 transition-opacity"
                @click="toggleUserMenu"
              >
                <div class="text-right leading-tight hidden sm:block">
                  <div class="text-sm font-medium text-ink">{{ userName }}</div>
                  <div class="text-xs text-inksoft">{{ userGroup }}</div>
                </div>
                <div class="w-8 h-8 rounded-full bg-brand-light text-brand-dark flex items-center justify-center text-sm font-semibold shrink-0">
                  {{ userName.charAt(0).toUpperCase() }}
                </div>
              </button>

              <div
                v-if="userMenuOpen"
                class="absolute right-0 top-full mt-2 w-44 card py-1.5 z-50"
              >
                <button
                  type="button"
                  class="w-full flex items-center gap-2 px-3 py-2 text-sm text-ink hover:bg-paper text-left"
                  @click="goToProfile"
                >
                  <span class="w-4 text-center text-inksoft">
                    <svg viewBox="0 0 24 24" class="w-4 h-4 inline-block" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                      <circle cx="12" cy="8" r="3.5" />
                      <path d="M5 19.5c1.4-3.3 4-5 7-5s5.6 1.7 7 5" />
                    </svg>
                  </span>
                  <span>{{ $t('shell.profile') }}</span>
                </button>
                <button
                  type="button"
                  class="w-full flex items-center gap-2 px-3 py-2 text-sm text-danger hover:bg-danger-light text-left"
                  @click="onLogout"
                >
                  <span class="w-4 text-center">⏻</span>
                  <span>{{ $t('shell.logout') }}</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        <main class="flex-1 overflow-y-auto p-4 sm:p-6">
          <router-view />
        </main>
      </div>
    </div>
  `,
};
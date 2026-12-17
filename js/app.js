import { createApp, computed } from 'vue';
import { router } from './router.js';
import AppShell from './layout/AppShell.js';
import { i18n, statusLabel, codeLabel } from './i18n/index.js';
import './theme.js'; // applica il tema chiaro/scuro
import NumericInput from './components/NumericInput.js'; // 1. Importa il componente

const App = {
  name: 'App',
  components: { AppShell },
  setup() {
    // Le rotte pubbliche (login) occupano l'intera pagina, senza sidebar/topbar.
    const isPublicRoute = computed(() => router.currentRoute.value.meta.public === true);
    return { isPublicRoute };
  },
  template: /* html */ `
    <router-view v-if="isPublicRoute" />
    <AppShell v-else />
  `,
};

const app = createApp(App);

app.component('NumericInput', NumericInput); // 2. Registrazione globale

app.config.globalProperties.$code = codeLabel; // {{ $code('docTypes', row.tipo_doc) }}
app.config.globalProperties.$status = statusLabel; // {{ $status(row.stato) }} nei template

app.use(i18n).use(router).mount('#app');
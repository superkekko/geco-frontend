import { createApp, computed } from 'vue';
import { router } from './router.js';
import AppShell from './layout/AppShell.js';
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

app.use(router).mount('#app');
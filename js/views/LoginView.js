import { ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { authStore } from '../auth/authStore.js';

export default {
  name: 'LoginView',
  setup() {
    const router = useRouter();
    const route = useRoute();

    const username = ref('');
    const password = ref('');
    const error = ref('');
    const loading = ref(false);
    const info = ref(route.query.reset === '1' ? 'Password aggiornata: ora puoi accedere.' : '');

    async function onSubmit() {
      error.value = '';
      loading.value = true;
      try {
        await authStore.login(username.value.trim(), password.value);
        router.push(route.query.redirect || '/');
      } catch (e) {
        error.value = e.message || 'Accesso non riuscito';
      } finally {
        loading.value = false;
      }
    }

    return { username, password, error, info, loading, onSubmit };
  },
  template: /* html */ `
    <div class="min-h-screen flex items-center justify-center bg-brand-dark blueprint-grid p-4">
      <div class="card w-full max-w-sm p-7">
        <div class="mb-6 text-center">
          <span class="font-display font-bold text-2xl text-ink tracking-tight">GECO</span>
          <p class="text-sm text-inksoft mt-1">Accedi al tuo spazio di lavoro</p>
        </div>

        <form class="space-y-4" @submit.prevent="onSubmit">
          <div>
            <label class="field-label">Username</label>
            <input v-model="username" type="text" autocomplete="username" required class="field-input" />
          </div>
          <div>
            <label class="field-label">Password</label>
            <input v-model="password" type="password" autocomplete="current-password" required class="field-input" />
          </div>

          <p v-if="info" class="text-sm text-emerald-700">{{ info }}</p>
          <p v-if="error" class="field-error">{{ error }}</p>

          <button type="submit" class="btn btn-primary w-full" :disabled="loading">
            {{ loading ? 'Accesso in corso…' : 'Accedi' }}
          </button>

          <p class="text-center text-sm">
            <router-link :to="{ name: 'forgot-password' }" class="text-inksoft hover:text-ink underline">
              Password dimenticata?
            </router-link>
          </p>
        </form>
      </div>
    </div>
  `,
};

import { ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { authStore } from '../auth/authStore.js';
import { t } from '../i18n/index.js';
import LangSwitch from '../components/LangSwitch.js';

export default {
  name: 'LoginView',
  components: { LangSwitch },
  setup() {
    const router = useRouter();
    const route = useRoute();

    const username = ref('');
    const password = ref('');
    const error = ref('');
    const loading = ref(false);
    const resetDone = route.query.reset === '1';

    async function onSubmit() {
      error.value = '';
      loading.value = true;
      try {
        await authStore.login(username.value.trim(), password.value);
        router.push(route.query.redirect || '/');
      } catch (e) {
        error.value = e.status === 401 ? t('auth.invalidCredentials')
          : e.status === 429 ? t('auth.tooManyAttempts')
          : (e.message || t('auth.loginFailed'));
      } finally {
        loading.value = false;
      }
    }

    return { username, password, error, resetDone, loading, onSubmit };
  },
  template: /* html */ `
    <div class="min-h-screen flex items-center justify-center bg-brand-dark blueprint-grid p-4">
      <div class="card w-full max-w-sm p-7">
        <div class="mb-6 text-center">
          <span class="font-display font-bold text-2xl text-ink tracking-tight">GECO</span>
          <p class="text-sm text-inksoft mt-1">{{ $t('auth.loginSubtitle') }}</p>
        </div>

        <form class="space-y-4" @submit.prevent="onSubmit">
          <div>
            <label class="field-label">{{ $t('auth.username') }}</label>
            <input v-model="username" type="text" autocomplete="username" required class="field-input" />
          </div>
          <div>
            <label class="field-label">{{ $t('auth.password') }}</label>
            <input v-model="password" type="password" autocomplete="current-password" required class="field-input" />
          </div>

          <p v-if="resetDone" class="text-sm text-emerald-700">{{ $t('auth.passwordUpdated') }}</p>
          <p v-if="error" class="field-error">{{ error }}</p>

          <button type="submit" class="btn btn-primary w-full" :disabled="loading">
            {{ loading ? $t('auth.loggingIn') : $t('auth.login') }}
          </button>

          <p class="text-center text-sm">
            <router-link :to="{ name: 'forgot-password' }" class="text-inksoft hover:text-ink underline">
              {{ $t('auth.forgotLink') }}
            </router-link>
          </p>
        </form>
        <LangSwitch />
      </div>
    </div>
  `,
};

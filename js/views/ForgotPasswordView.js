import { ref } from 'vue';
import { authStore } from '../auth/authStore.js';
import { t } from '../i18n/index.js';
import LangSwitch from '../components/LangSwitch.js';

// Pagina pubblica: richiede l'invio dell'email con il link per reimpostare la password.
export default {
  name: 'ForgotPasswordView',
  components: { LangSwitch },
  setup() {
    const email = ref('');
    const loading = ref(false);
    const error = ref('');
    const sent = ref(false);

    async function onSubmit() {
      error.value = '';
      loading.value = true;
      try {
        await authStore.forgotPassword(email.value.trim());
        // Esito identico anche se l'email non esiste: il backend non lo rivela.
        sent.value = true;
      } catch (e) {
        error.value = e.status === 429 ? t('auth.tooManyAttempts') : (e.message || t('auth.requestFailed'));
      } finally {
        loading.value = false;
      }
    }

    return { email, loading, error, sent, onSubmit };
  },
  template: /* html */ `
    <div class="min-h-screen flex items-center justify-center bg-brand-dark blueprint-grid p-4">
      <div class="card w-full max-w-sm p-7">
        <div class="mb-6 text-center">
          <span class="font-display font-bold text-2xl text-ink tracking-tight">GECO</span>
          <p class="text-sm text-inksoft mt-1">{{ $t('auth.forgotTitle') }}</p>
        </div>

        <div v-if="sent" class="space-y-4">
          <p class="text-sm text-ink">
            {{ $t('auth.forgotSent') }}
          </p>
          <router-link :to="{ name: 'login' }" class="btn btn-primary w-full">{{ $t('auth.backToLogin') }}</router-link>
        </div>

        <form v-else class="space-y-4" @submit.prevent="onSubmit">
          <p class="text-sm text-inksoft">
            {{ $t('auth.forgotIntro') }}
          </p>
          <div>
            <label class="field-label">{{ $t('auth.email') }}</label>
            <input v-model="email" type="email" autocomplete="email" required class="field-input" />
          </div>

          <p v-if="error" class="field-error">{{ error }}</p>

          <button type="submit" class="btn btn-primary w-full" :disabled="loading">
            {{ loading ? $t('auth.sending') : $t('auth.sendLink') }}
          </button>
          <p class="text-center text-sm">
            <router-link :to="{ name: 'login' }" class="text-inksoft hover:text-ink underline">{{ $t('auth.backToLogin') }}</router-link>
          </p>
        </form>
        <LangSwitch />
      </div>
    </div>
  `,
};

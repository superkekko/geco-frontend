import { ref } from 'vue';
import { authStore } from '../auth/authStore.js';

// Pagina pubblica: richiede l'invio dell'email con il link per reimpostare la password.
export default {
  name: 'ForgotPasswordView',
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
        error.value = e.message || 'Richiesta non riuscita';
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
          <p class="text-sm text-inksoft mt-1">Recupera la tua password</p>
        </div>

        <div v-if="sent" class="space-y-4">
          <p class="text-sm text-ink">
            Se l'indirizzo è registrato riceverai a breve un'email con il link per impostare una nuova password.
            Il link è valido 24 ore.
          </p>
          <router-link :to="{ name: 'login' }" class="btn btn-primary w-full">Torna al login</router-link>
        </div>

        <form v-else class="space-y-4" @submit.prevent="onSubmit">
          <p class="text-sm text-inksoft">
            Inserisci l'email associata al tuo account: ti invieremo un link per reimpostare la password.
          </p>
          <div>
            <label class="field-label">Email</label>
            <input v-model="email" type="email" autocomplete="email" required class="field-input" />
          </div>

          <p v-if="error" class="field-error">{{ error }}</p>

          <button type="submit" class="btn btn-primary w-full" :disabled="loading">
            {{ loading ? 'Invio in corso…' : 'Invia il link' }}
          </button>
          <p class="text-center text-sm">
            <router-link :to="{ name: 'login' }" class="text-inksoft hover:text-ink underline">Torna al login</router-link>
          </p>
        </form>
      </div>
    </div>
  `,
};

import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { authStore } from '../auth/authStore.js';

// Stessa regola applicata dal backend (AuthController::validatePasswordStrength).
const PASSWORD_RULES = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

// Pagina pubblica raggiunta dal link ricevuto via email (reset password o primo accesso).
export default {
  name: 'ResetPasswordView',
  props: { token: { type: String, required: true } },
  setup(props) {
    const router = useRouter();

    const password = ref('');
    const confirm = ref('');
    const loading = ref(false);
    const errors = ref([]);

    const mismatch = computed(() => confirm.value !== '' && password.value !== confirm.value);

    async function onSubmit() {
      errors.value = [];
      if (password.value !== confirm.value) {
        errors.value = ['Le due password non coincidono'];
        return;
      }
      if (!PASSWORD_RULES.test(password.value)) {
        errors.value = ['La password deve avere almeno 8 caratteri, una maiuscola, una minuscola, un numero e un carattere speciale'];
        return;
      }

      loading.value = true;
      try {
        await authStore.resetPassword(props.token, password.value, confirm.value);
        router.push({ name: 'login', query: { reset: '1' } });
      } catch (e) {
        errors.value = e.validation?.length ? e.validation : [e.message || 'Impossibile aggiornare la password'];
      } finally {
        loading.value = false;
      }
    }

    return { password, confirm, loading, errors, mismatch, onSubmit };
  },
  template: /* html */ `
    <div class="min-h-screen flex items-center justify-center bg-brand-dark blueprint-grid p-4">
      <div class="card w-full max-w-sm p-7">
        <div class="mb-6 text-center">
          <span class="font-display font-bold text-2xl text-ink tracking-tight">GECO</span>
          <p class="text-sm text-inksoft mt-1">Imposta la tua password</p>
        </div>

        <form class="space-y-4" @submit.prevent="onSubmit">
          <div>
            <label class="field-label">Nuova password</label>
            <input v-model="password" type="password" autocomplete="new-password" required class="field-input" />
            <p class="text-xs text-inksoft mt-1">
              Almeno 8 caratteri, con maiuscola, minuscola, numero e carattere speciale.
            </p>
          </div>
          <div>
            <label class="field-label">Conferma password</label>
            <input v-model="confirm" type="password" autocomplete="new-password" required class="field-input" />
            <p v-if="mismatch" class="field-error">Le due password non coincidono</p>
          </div>

          <ul v-if="errors.length" class="field-error space-y-1">
            <li v-for="e in errors" :key="e">{{ e }}</li>
          </ul>

          <button type="submit" class="btn btn-primary w-full" :disabled="loading">
            {{ loading ? 'Salvataggio…' : 'Salva la password' }}
          </button>
          <p class="text-center text-sm">
            <router-link :to="{ name: 'forgot-password' }" class="text-inksoft hover:text-ink underline">
              Il link è scaduto? Richiedine un altro
            </router-link>
          </p>
        </form>
      </div>
    </div>
  `,
};

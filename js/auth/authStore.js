import { reactive, readonly } from 'vue';
import { API_BASE_URL } from '../config.js';
import { setLocale, t } from '../i18n/index.js';

// Stato reattivo condiviso da tutta l'app (un solo store, nessuna libreria esterna serve).
const state = reactive({
  accessToken: localStorage.getItem('geco_access_token') || null,
  refreshToken: localStorage.getItem('geco_refresh_token') || null,
  user: JSON.parse(localStorage.getItem('geco_user') || 'null'),
});

// All'avvio dell'app la lingua dell'utente già loggato ha la precedenza sulla scelta del browser.
if (state.user?.lang) setLocale(state.user.lang);

// Evita più refresh in parallelo se più chiamate falliscono con 401 nello stesso istante.
let refreshPromise = null;

function persist() {
  if (state.accessToken) localStorage.setItem('geco_access_token', state.accessToken);
  else localStorage.removeItem('geco_access_token');

  if (state.refreshToken) localStorage.setItem('geco_refresh_token', state.refreshToken);
  else localStorage.removeItem('geco_refresh_token');

  if (state.user) localStorage.setItem('geco_user', JSON.stringify(state.user));
  else localStorage.removeItem('geco_user');
}

function setSession({ access_token, refresh_token, user }) {
  state.accessToken = access_token ?? state.accessToken;
  state.refreshToken = refresh_token ?? state.refreshToken;
  if (user) {
    state.user = user;
    if (user.lang) setLocale(user.lang); // da qui in poi vale la lingua del profilo
  }
  persist();
}

/** Dopo la modifica del profilo della propria company: aggiorna lingua documenti e valuta in sessione. */
function setCompanyProfile(lang, currency) {
  if (state.user) {
    state.user = { ...state.user, company_lang: lang, company_currency: currency };
    persist();
  }
}

/** Dopo il salvataggio del profilo: aggiorna lingua dell'utente in sessione e interfaccia. */
function setUserLang(lang) {
  if (state.user) {
    state.user = { ...state.user, lang };
    persist();
  }
  setLocale(lang);
}

function clearSession() {
  state.accessToken = null;
  state.refreshToken = null;
  state.user = null;
  persist();
}

/**
 * Login — chiamata diretta (non passa dal client HTTP autenticato:
 * qui non c'è ancora un token da allegare).
 */
async function login(username, password) {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  const body = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(body.error || t('auth.loginFailed'));
    err.status = res.status;
    throw err;
  }

  setSession(body);
  return state.user;
}

/**
 * Richiesta di recupero password. Il backend risponde sempre con successo,
 * anche se l'email non è registrata, per non rivelarne l'esistenza.
 */
async function forgotPassword(email) {
  const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body.error || t('auth.requestFailed'));
    err.status = res.status;
    throw err;
  }
  return body;
}

/**
 * Imposta la nuova password con il token ricevuto via email (vale sia per il
 * recupero password sia per il primo accesso di un nuovo utente).
 */
async function resetPassword(token, password, passwordConfirm) {
  const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, password, password_confirm: passwordConfirm }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body.error || 'Impossibile aggiornare la password');
    err.status = res.status;
    err.validation = body.validation || [];
    throw err;
  }
  return body;
}

async function logout() {
  try {
    await fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${state.accessToken}` },
    });
  } catch {
    // Anche se la chiamata fallisce (rete assente, token già scaduto), la sessione locale va chiusa comunque.
  }
  clearSession();
}

/**
 * Rinnova access/refresh token. Usata internamente da api/http.js quando una chiamata
 * autenticata risponde 401. Le chiamate concorrenti condividono la stessa promise.
 */
function refreshSession() {
  if (!state.refreshToken) {
    return Promise.reject(new Error(t('auth.sessionInvalid')));
  }

  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: state.refreshToken }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(t('auth.sessionInvalid'));
        const body = await res.json();
        setSession(body);
        return state.accessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

/** Installazione standalone (mono-company, senza SuperAdmin): flag fornito dal backend nel profilo. */
function isStandalone() {
  return !!state.user?.standalone;
}

/** Può gestire la "piattaforma" (company, cron): SuperAdmin nel SaaS, Admin in standalone. */
function canManagePlatform() {
  return !!state.user?.can_manage_platform || hasRole('SuperAdmin');
}

/** Aggiorna i flag di modalità in sessione (sessioni create prima dell'introduzione del flag). */
function setPlatformFlags(standalone, canManage) {
  if (state.user && (state.user.standalone !== !!standalone || state.user.can_manage_platform !== !!canManage)) {
    state.user = { ...state.user, standalone: !!standalone, can_manage_platform: !!canManage };
    persist();
  }
}

function isAuthenticated() {
  return !!state.accessToken;
}

/** Verifica se l'utente corrente ha uno dei ruoli indicati (utile per menu/permessi lato UI). */
function hasRole(...roles) {
  const groups = (state.user?.group || '').split(',').map((g) => g.trim());
  return roles.some((r) => groups.includes(r));
}

export const authStore = {
  state: readonly(state),
  login,
  forgotPassword,
  resetPassword,
  logout,
  refreshSession,
  clearSession,
  setUserLang,
  setCompanyProfile,
  isAuthenticated,
  hasRole,
  isStandalone,
  canManagePlatform,
  setPlatformFlags,
};

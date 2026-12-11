import { API_BASE_URL } from '../config.js';
import { authStore } from '../auth/authStore.js';
import { currentLocale } from '../i18n/index.js';

/**
 * Errore normalizzato per tutte le chiamate API.
 * `status` e `validation` rispecchiano il formato descritto nella guida API
 * (400 con { error, validation }, 403/404/500 con solo { error }).
 */
export class ApiError extends Error {
  constructor(message, status, validation = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.validation = validation;
  }
}

/**
 * Esegue una richiesta autenticata verso l'API.
 * - allega automaticamente l'header Authorization
 * - su 401 tenta un refresh del token e ripete la richiesta una sola volta
 * - normalizza gli errori in ApiError con status + eventuale validation[]
 *
 * @param {string} path         es. '/clients' oppure '/clients/12'
 * @param {object} [options]
 * @param {string} [options.method='GET']
 * @param {object} [options.body]        oggetto JS, viene serializzato
 * @param {object} [options.query]       parametri query string
 */
export async function request(path, { method = 'GET', body, query } = {}) {
  const url = buildUrl(path, query);

  const doFetch = () =>
    fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(authStore.state.accessToken ? { Authorization: `Bearer ${authStore.state.accessToken}` } : {}),
        'Accept-Language': currentLocale(),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

  let res = await doFetch();

  if (res.status === 401 && authStore.state.refreshToken) {
    try {
      await authStore.refreshSession();
      res = await doFetch();
    } catch {
      authStore.clearSession();
      // Rimanda alla login: ricarica la pagina così il router valuta di nuovo la guardia auth.
      window.location.hash = '#/login';
      throw new ApiError('Sessione scaduta, effettua di nuovo l\'accesso', 401);
    }
  }

  return parseResponse(res);
}

async function parseResponse(res) {
  // 204 No Content — nessun body da leggere
  if (res.status === 204) {
    return null;
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const message = data?.error || `Errore HTTP ${res.status}`;
    throw new ApiError(message, res.status, data?.validation || []);
  }

  return data;
}

/**
 * Come request(), ma per multipart/form-data (upload file): niente
 * Content-Type impostato a mano (il browser lo genera da sé con il
 * boundary corretto), stesso meccanismo di retry su 401.
 *
 * @param {string} path
 * @param {FormData} formData
 */
export async function requestUpload(path, formData) {
  const url = buildUrl(path);

  const doFetch = () =>
    fetch(url, {
      method: 'POST',
      headers: {
        ...(authStore.state.accessToken ? { Authorization: `Bearer ${authStore.state.accessToken}` } : {}),
        'Accept-Language': currentLocale(),
      },
      body: formData,
    });

  let res = await doFetch();

  if (res.status === 401 && authStore.state.refreshToken) {
    try {
      await authStore.refreshSession();
      res = await doFetch();
    } catch {
      authStore.clearSession();
      window.location.hash = '#/login';
      throw new ApiError('Sessione scaduta, effettua di nuovo l\'accesso', 401);
    }
  }

  return parseResponse(res);
}

/**
 * Scarica un file binario autenticato (serve fetch+blob perché <a href>
 * non può allegare l'header Authorization). Ritorna { blob, filename }.
 *
 * @param {string} path es. '/files/42/download'
 */
export async function requestDownload(path) {
  const url = buildUrl(path);

  const doFetch = () =>
    fetch(url, {
      headers: {
        ...(authStore.state.accessToken ? { Authorization: `Bearer ${authStore.state.accessToken}` } : {}),
        'Accept-Language': currentLocale(),
      },
    });

  let res = await doFetch();

  if (res.status === 401 && authStore.state.refreshToken) {
    try {
      await authStore.refreshSession();
      res = await doFetch();
    } catch {
      authStore.clearSession();
      window.location.hash = '#/login';
      throw new ApiError('Sessione scaduta, effettua di nuovo l\'accesso', 401);
    }
  }

  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new ApiError(data?.error || `Errore HTTP ${res.status}`, res.status);
  }

  const disposition = res.headers.get('content-disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/);
  const filename = match ? match[1] : 'download';

  return { blob: await res.blob(), filename };
}

function buildUrl(path, query) {
  const url = new URL(API_BASE_URL + path, window.location.origin);
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, value);
      }
    });
  }
  // Importante: restituire l'URL assoluto così com'è. Se API_BASE_URL è relativo
  // (es. '/api', stessa origine del BE) `url` risolve comunque contro l'origine
  // corrente; se è assoluto (es. https://gecobe...:9443/api) va preservato per
  // intero, altrimenti fetch() lo risolverebbe contro l'origine della pagina.
  return url.toString();
}

export const http = {
  get:    (path, query)       => request(path, { method: 'GET', query }),
  post:   (path, body)        => request(path, { method: 'POST', body }),
  put:    (path, body)        => request(path, { method: 'PUT', body }),
  delete: (path)               => request(path, { method: 'DELETE' }),
  upload: (path, formData)    => requestUpload(path, formData),
  download: (path)            => requestDownload(path),
};

/**
 * Avvia il download nel browser di un blob già scaricato (es. da http.download()).
 * Centralizzato qui perché serve identico sia per gli allegati (filesApi) sia
 * per PDF/XML fattura (invoicesApi).
 */
export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
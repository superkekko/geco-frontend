import { ref, watch } from 'vue';

/**
 * Composable riusato da tutte le viste elenco (Progetti, Clienti, Task, ecc.):
 * gestisce paginazione server-side (25 righe/pagina di default), ricerca
 * libera con debounce, e un prefetch "lazy" della pagina successiva così i
 * passaggi avanti risultano istantanei mentre la pagina corrente è già
 * visibile da subito.
 *
 * @param {(filters: object) => Promise<{data: array, meta: object}>} fetchPage
 *        funzione che, dati i filtri correnti (incl. page/per_page/q),
 *        interroga l'endpoint paginato e ritorna { data, meta }.
 * @param {object} [options]
 * @param {number} [options.perPage=25]
 * @param {import('vue').Ref<object>|object} [options.extraFilters]
 *        filtri aggiuntivi (es. { stato: 'Aperto' }). Può essere un ref
 *        reattivo: un suo cambiamento fa ripartire la ricerca da pagina 1.
 */
export function usePaginatedList(fetchPage, options = {}) {
  const perPage = options.perPage || 25;
  const extraFilters = options.extraFilters;

  const rows = ref([]);
  const loading = ref(true);   // true solo quando non c'è ancora nulla da mostrare
  const search = ref('');
  const page = ref(1);
  const total = ref(0);
  const totalPages = ref(1);

  let requestToken = 0;
  const cache = new Map();

  function currentExtra() {
    return extraFilters && 'value' in extraFilters ? extraFilters.value : (extraFilters || {});
  }

  function cacheKey(p, q) {
    return `${p}::${q}::${JSON.stringify(currentExtra())}`;
  }

  function fetchAndCache(p, q) {
    const key = cacheKey(p, q);
    if (cache.has(key)) return cache.get(key);
    const promise = fetchPage({ ...currentExtra(), page: p, per_page: perPage, q: q || undefined })
      .catch((err) => { cache.delete(key); throw err; });
    cache.set(key, promise);
    return promise;
  }

  async function load() {
    const myToken = ++requestToken;
    // Mostra il loader solo se non abbiamo già righe da tenere in vista
    // (es. cambio pagina/ricerca su una lista già popolata: niente flicker).
    if (!rows.value.length) loading.value = true;

    try {
      const res = await fetchAndCache(page.value, search.value);
      if (myToken !== requestToken) return; // risposta ormai obsoleta
      rows.value = res.data || [];
      total.value = res.meta?.total ?? rows.value.length;
      totalPages.value = res.meta?.total_pages ?? 1;
    } finally {
      if (myToken === requestToken) loading.value = false;
    }

    // Precarica in background la pagina successiva: la pagina corrente è
    // già visibile, il resto continua a caricare senza bloccare la UI.
    if (page.value < totalPages.value) {
      fetchAndCache(page.value + 1, search.value);
    }
  }

  function reload() {
    cache.clear();
    page.value = 1;
    load();
  }

  function goToPage(p) {
    if (p < 1 || p > totalPages.value || p === page.value) return;
    page.value = p;
    load();
  }

  let searchDebounce;
  watch(search, () => {
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(reload, 350);
  });

  if (extraFilters) {
    watch(() => JSON.stringify(currentExtra()), reload);
  }

  return { rows, loading, search, page, total, totalPages, perPage, load, reload, goToPage };
}

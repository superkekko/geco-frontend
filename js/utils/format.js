// Formattazioni condivise (stesso stile già usato in InvoiceListView/InvoiceDetailView:
// Number.toLocaleString('it-IT', ...)) — centralizzate qui per riuso nella dashboard
// e in futuro anche nelle viste fatture, evitando la duplicazione attuale.

export function formatCurrency(value) {
  return Number(value || 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

export function formatNumber(value, decimals = 0) {
  return Number(value || 0).toLocaleString('it-IT', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

export function formatPercent(value, decimals = 1) {
  if (value === null || value === undefined) return '—';
  const n = Number(value);
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(decimals)}%`;
}

// La dashboard riceve lo spazio in MB (a volte "sporco", vedi nota su files.dimension
// in FileService) — qui solo la resa leggibile GB/MB per la UI.
export function formatStorage(mb) {
  const n = Number(mb || 0);
  if (n >= 1000) return `${(n / 1000).toFixed(1)} GB`;
  return `${n.toFixed(0)} MB`;
}

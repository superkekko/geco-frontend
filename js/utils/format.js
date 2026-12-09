// Formattazioni condivise (stesso stile già usato in InvoiceListView/InvoiceDetailView:
// Number.toLocaleString(localeTag(), ...)) — centralizzate qui per riuso nella dashboard
// e in futuro anche nelle viste fatture, evitando la duplicazione attuale.

import { localeTag } from '../i18n/index.js';

import { authStore } from '../auth/authStore.js';

// Valuta della company dell'utente (EUR o USD; vedi company.valuta). Le fatture usano invece
// la valuta registrata sulla fattura all'emissione (invoice.valuta).
export function companyCurrency() {
  return authStore.state.user?.company_currency || 'EUR';
}

export function currencySymbol(currency) {
  const parts = new Intl.NumberFormat(localeTag(), { style: 'currency', currency: currency || companyCurrency() }).formatToParts(0);
  return parts.find((p) => p.type === 'currency')?.value || '';
}

/** Importo in valuta; `currency` omesso = valuta della company dell'utente. */
export function formatMoney(value, currency) {
  return Number(value).toLocaleString(localeTag(), { style: 'currency', currency: currency || companyCurrency() });
}

export function formatCurrency(value, currency) {
  return formatMoney(value || 0, currency);
}

export function formatNumber(value, decimals = 0) {
  return Number(value || 0).toLocaleString(localeTag(), { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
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

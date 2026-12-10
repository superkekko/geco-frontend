/**
 * Tabella dati generica, riusata da tutte le viste lista (Clienti, Progetti, ecc.).
 *
 * Props:
 *  - columns: [{ key, label?, labelKey? (chiave i18n), mono?: bool, class?: string }]
 *  - rows: array di oggetti
 *  - rowKey: nome del campo usato come chiave (default 'id')
 *  - loading, emptyMessage
 *
 * Slot per-colonna: #cell-<key>="{ row }" per personalizzare il rendering di una cella
 * (es. badge di stato, link, azioni). Se non fornito, mostra row[key] così com'è.
 *
 * Evento: @row-click="row => ..."
 */
export default {
  name: 'DataTable',
  props: {
    columns: { type: Array, required: true },
    rows: { type: Array, default: () => [] },
    rowKey: { type: String, default: 'id' },
    loading: { type: Boolean, default: false },
    emptyMessage: { type: String, default: '' },
    clickableRows: { type: Boolean, default: true },
  },
  emits: ['row-click'],
  template: /* html */ `
    <div class="card overflow-hidden">
      <div class="overflow-x-auto">
      <table class="w-full text-sm min-w-[36rem]">
        <thead>
          <tr class="border-b border-border bg-paper/70 text-left">
            <th
              v-for="col in columns"
              :key="col.key"
              class="px-4 py-2.5 font-medium text-inksoft text-xs uppercase tracking-wide"
              :class="col.class"
            >
              {{ col.labelKey ? $t(col.labelKey) : col.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td :colspan="columns.length" class="px-4 py-10 text-center text-inksoft text-sm">
              {{ $t('common.loading') }}
            </td>
          </tr>
          <tr v-else-if="!rows.length">
            <td :colspan="columns.length" class="px-4 py-10 text-center text-inksoft text-sm">
              {{ emptyMessage || $t('common.noResults') }}
            </td>
          </tr>
          <tr
            v-for="row in rows"
            v-else
            :key="row[rowKey]"
            class="data-row border-b border-border last:border-0"
            :class="clickableRows ? 'cursor-pointer' : ''"
            @click="clickableRows && $emit('row-click', row)"
          >
            <td
              v-for="col in columns"
              :key="col.key"
              class="px-4 py-2.5 align-middle"
              :class="[col.class, col.mono ? 'font-mono text-xs text-inksoft' : '']"
            >
              <slot :name="'cell-' + col.key" :row="row">{{ row[col.key] }}</slot>
            </td>
          </tr>
        </tbody>
      </table>
      </div>
    </div>
  `,
};

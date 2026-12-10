/**
 * Barra di paginazione, riusata sotto ogni DataTable delle viste elenco.
 *
 * Props:
 *  - page: pagina corrente (1-based)
 *  - totalPages
 *  - total: numero totale di righe
 *  - perPage
 *
 * Evento: @change="pageNumber => ..."
 */
export default {
  name: 'PaginationBar',
  props: {
    page: { type: Number, required: true },
    totalPages: { type: Number, required: true },
    total: { type: Number, required: true },
    perPage: { type: Number, required: true },
  },
  emits: ['change'],
  computed: {
    rangeStart() {
      return this.total === 0 ? 0 : (this.page - 1) * this.perPage + 1;
    },
    rangeEnd() {
      return Math.min(this.page * this.perPage, this.total);
    },
    // Finestra di pagine da mostrare come pulsanti (max 5, centrata sulla corrente)
    pageNumbers() {
      const span = 5;
      let start = Math.max(1, this.page - Math.floor(span / 2));
      let end = Math.min(this.totalPages, start + span - 1);
      start = Math.max(1, end - span + 1);
      const out = [];
      for (let p = start; p <= end; p++) out.push(p);
      return out;
    },
  },
  template: /* html */ `
    <div v-if="totalPages > 1 || total > 0" class="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-border bg-paper/40 text-sm">
      <span class="text-inksoft text-xs sm:text-sm">
        {{ rangeStart }}–{{ rangeEnd }} {{ $t('common.rangeOf') }} {{ total }}
      </span>
      <div v-if="totalPages > 1" class="flex items-center gap-1 flex-wrap">
        <button class="btn btn-ghost btn-sm" :disabled="page <= 1" @click="$emit('change', page - 1)">‹ {{ $t('common.prev') }}</button>
        <button
          v-for="p in pageNumbers"
          :key="p"
          class="btn btn-sm"
          :class="p === page ? 'btn-primary' : 'btn-ghost'"
          @click="$emit('change', p)"
        >{{ p }}</button>
        <button class="btn btn-ghost btn-sm" :disabled="page >= totalPages" @click="$emit('change', page + 1)">{{ $t('common.next') }} ›</button>
      </div>
    </div>
  `,
};

/**
 * Bar chart minimale in SVG puro (nessuna libreria esterna: coerente col
 * resto del FE, niente build step). Supporta più serie affiancate
 * (grouped) o impilate (stacked).
 *
 * Uso:
 *   <BarChart :labels="chart.labels" :series="[{ name: 'Aperti', data: chart.data.Aperta }]" />
 */
const PALETTE = ['#2B5D6B', '#E8A33D', '#3E7CB1', '#3F8F5F', '#C1473A', '#1E434D'];
const PAD_Y = 10; // margine verticale interno, evita che i punti a min/max restino tagliati sul bordo
const PAD_X = 8;  // margine orizzontale a destra, idem per l'ultimo punto
const AXIS_LABEL_W = 60; // spazio riservato a sinistra per le etichette dell'asse Y
const Y_TICKS = 4; // numero di intervalli sull'asse Y (5 etichette, min e max incluse)
const MIN_STEP_X = 70; // spaziatura minima tra due punti, oltre scorre in orizzontale

export default {
  name: 'BarChart',
  props: {
    labels: { type: Array, required: true },
    series: { type: Array, required: true }, // [{ name, data: number[] }]
    stacked: { type: Boolean, default: false },
    height: { type: Number, default: 220 },
    valueFormatter: { type: Function, default: (v) => String(v) },
    clickable: { type: Boolean, default: false }, // se true, ogni colonna è cliccabile ed emette 'bar-click'
  },
  emits: ['bar-click'],
  data() {
    return {
      containerWidth: 640, // aggiornata via ResizeObserver una volta montato
    };
  },
  computed: {
    /*width() {
     * return Math.max(this.labels.length * (this.stacked ? 56 : 26 * Math.max(this.series.length, 1) + 24), 320);
    },*/
    width() {
      const needed = AXIS_LABEL_W + PAD_X + Math.max(this.labels.length - 1, 1) * MIN_STEP_X;
      return Math.max(this.containerWidth, needed);
    },
    maxValue() {
      if (this.stacked) {
        const sums = this.labels.map((_, i) => this.series.reduce((acc, s) => acc + (Number(s.data[i]) || 0), 0));
        return Math.max(...sums, 1);
      }
      return Math.max(...this.series.flatMap((s) => s.data.map((v) => Number(v) || 0)), 1);
    },
    isEmpty() {
      return !this.labels.length || this.series.every((s) => s.data.every((v) => !v));
    },
    bars() {
      const chartH = this.height - 32; // spazio per le etichette in basso
      const groupW = this.width / Math.max(this.labels.length, 1);
      const out = [];

      this.labels.forEach((label, i) => {
        if (this.stacked) {
          let yOffset = 0;
          const barW = groupW * 0.6;
          const x = groupW * i + (groupW - barW) / 2;
          this.series.forEach((s, si) => {
            const v = Number(s.data[i]) || 0;
            const h = (v / this.maxValue) * chartH;
            out.push({
              x, y: chartH - yOffset - h, w: barW, h,
              color: PALETTE[si % PALETTE.length], v, name: s.name, label, idx: i,
            });
            yOffset += h;
          });
        } else {
          const barW = (groupW * 0.7) / Math.max(this.series.length, 1);
          this.series.forEach((s, si) => {
            const v = Number(s.data[i]) || 0;
            const h = (v / this.maxValue) * chartH;
            const x = groupW * i + groupW * 0.15 + si * barW;
            out.push({
              x, y: chartH - h, w: barW * 0.85, h,
              color: PALETTE[si % PALETTE.length], v, name: s.name, label, idx: i,
            });
          });
        }
      });

      return out;
    },
    labelPositions() {
      const groupW = this.width / Math.max(this.labels.length, 1);
      return this.labels.map((label, i) => ({ label, x: groupW * i + groupW / 2 }));
    },
  },
  template: /* html */ `
    <div class="overflow-x-auto">
      <div v-if="isEmpty" class="text-sm text-inksoft py-8 text-center">{{ $t('charts.noData') }}</div>
      <template v-else>
        <svg :viewBox="'0 0 ' + width + ' ' + height" :width="width" :height="height" class="block">
          <line x1="0" :y1="height - 32" :x2="width" :y2="height - 32" class="chart-grid" stroke-width="1" />
          <g v-for="(b, idx) in bars" :key="idx">
            <rect
              :x="b.x" :y="b.y" :width="b.w" :height="Math.max(b.h, 1)" :fill="b.color" rx="2"
              :class="clickable ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''"
              @click="clickable && $emit('bar-click', b.idx)"
            >
              <title>{{ b.name }} — {{ b.label }}: {{ valueFormatter(b.v) }}{{ clickable ? ' (' + $t('charts.clickToOpen') + ')' : '' }}</title>
            </rect>
          </g>
          <g v-for="(lp, idx) in labelPositions" :key="'l'+idx">
            <text
              :x="lp.x" :y="height - 14" text-anchor="middle" font-size="10" font-family="Inter, sans-serif"
              :class="['chart-label', clickable ? 'cursor-pointer hover:fill-ink' : '']"
              @click="clickable && $emit('bar-click', idx)"
            >
              {{ lp.label.length > 10 ? lp.label.slice(0, 9) + '…' : lp.label }}
            </text>
          </g>
        </svg>
        <div v-if="series.length > 1" class="flex flex-wrap gap-3 mt-2 px-1">
          <span v-for="(s, si) in series" :key="s.name" class="flex items-center gap-1.5 text-xs text-inksoft">
            <span class="w-2.5 h-2.5 rounded-sm inline-block" :style="{ background: PALETTE[si % PALETTE.length] }"></span>
            {{ s.name }}
          </span>
        </div>
      </template>
    </div>
  `,
  created() {
    // esposto al template anche come proprietà d'istanza (non reattiva, è una costante)
    this.PALETTE = PALETTE;
  },
};
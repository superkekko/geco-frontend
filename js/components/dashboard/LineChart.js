/**
 * Line chart minimale in SVG puro, per trend temporali (es. CY vs PY,
 * andamento mensile, completamenti negli ultimi 30 giorni).
 *
 * La larghezza segue il contenitore misurando il box reale via
 * ResizeObserver (scala 1:1, niente preserveAspectRatio="none": quello
 * deforma anche il testo, non solo le linee). Se ci sono troppi punti per
 * stare comodi nello spazio disponibile, scorre in orizzontale invece di
 * schiacciarsi.
 *
 * Uso:
 *   <LineChart :labels="chart.labels" :series="[{ name: 'CY', data: chart.cy }, { name: 'PY', data: chart.py }]" />
 */
const PALETTE = ['#2B5D6B', '#E8A33D', '#3E7CB1', '#3F8F5F', '#C1473A'];
const PAD_Y = 10; // margine verticale interno, evita che i punti a min/max restino tagliati sul bordo
const PAD_X = 8;  // margine orizzontale a destra, idem per l'ultimo punto
const AXIS_LABEL_W = 60; // spazio riservato a sinistra per le etichette dell'asse Y
const Y_TICKS = 4; // numero di intervalli sull'asse Y (5 etichette, min e max incluse)
const MIN_STEP_X = 70; // spaziatura minima tra due punti, oltre scorre in orizzontale

export default {
  name: 'LineChart',
  props: {
    labels: { type: Array, required: true },
    series: { type: Array, required: true }, // [{ name, data: number[] }]
    height: { type: Number, default: 280 },
    valueFormatter: { type: Function, default: (v) => String(v) },
    // Linee orizzontali tratteggiate di riferimento (es. target di budget),
    // costanti su tutta la larghezza del grafico: [{ name, value, color? }]
    referenceLines: { type: Array, default: () => [] },
    // Indice del punto da cui il trend "reale" finisce e comincia la
    // proiezione (es. previsionale): da qui in poi ogni linea prosegue
    // tratteggiata, stesso colore, e i marker diventano cavi — il punto a
    // questo indice resta pieno/reale ed è condiviso tra i due tratti così
    // la linea appare continua. null = nessuna proiezione, tutto solido.
    dashedFrom: { type: Number, default: null },
  },
  data() {
    return {
      containerWidth: 640, // aggiornata via ResizeObserver una volta montato
    };
  },
  computed: {
    // Larghezza reale in px: riempie il contenitore misurato, ma non scende
    // sotto lo spazio minimo necessario per non affollare i punti.
    width() {
      const needed = AXIS_LABEL_W + PAD_X + Math.max(this.labels.length - 1, 1) * MIN_STEP_X;
      return Math.max(this.containerWidth, needed);
    },
    plotW() {
      return this.width - AXIS_LABEL_W - PAD_X;
    },
    allValues() {
      return [
        ...this.series.flatMap((s) => s.data.map((v) => Number(v) || 0)),
        ...this.referenceLines.map((r) => Number(r.value) || 0),
      ];
    },
    minValue() {
      return Math.min(0, ...this.allValues);
    },
    maxValue() {
      return Math.max(0, ...this.allValues, this.minValue + 1);
    },
    range() {
      return this.maxValue - this.minValue || 1;
    },
    isEmpty() {
      return !this.labels.length || this.series.every((s) => s.data.every((v) => !v));
    },
    // Con un solo punto una linea non ha senso (nessun andamento da tracciare):
    // meglio mostrare i valori come mini-stat leggibili invece di puntini
    // ammassati sul bordo del grafico.
    isSinglePoint() {
      return this.labels.length === 1 && !this.isEmpty;
    },
    chartH() {
      return this.height - 32;
    },
    drawH() {
      return this.chartH - 2 * PAD_Y;
    },
    valueToY() {
      const { maxValue, range, drawH } = this;
      return (v) => PAD_Y + (maxValue - v) / range * drawH;
    },
    // Linea dello zero: coincide col fondo del grafico quando tutti i valori
    // sono >= 0, sale se ci sono negativi.
    zeroY() {
      return this.valueToY(0);
    },
    stepX() {
      return this.plotW / Math.max(this.labels.length - 1, 1);
    },
    // Griglia + etichette dell'asse Y, dal massimo (in alto) al minimo (in basso).
    yTicks() {
      const ticks = [];
      for (let i = 0; i <= Y_TICKS; i++) {
        const value = this.maxValue - (this.range * i) / Y_TICKS;
        ticks.push({ value, y: this.valueToY(value) });
      }
      return ticks;
    },
    lines() {
      const hasSplit = this.dashedFrom != null && this.dashedFrom < this.labels.length - 1;
      const splitAt = hasSplit ? Math.max(0, Math.min(this.dashedFrom, this.labels.length - 1)) : this.labels.length - 1;
      const toPath = (pts) => pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');

      return this.series.map((s, si) => {
        const points = s.data.map((v, i) => ({
          x: AXIS_LABEL_W + i * this.stepX,
          y: this.valueToY(Number(v) || 0),
          v,
          forecast: hasSplit && i > splitAt,
        }));
        const solidPoints = points.slice(0, splitAt + 1);
        const dashedPoints = points.slice(splitAt);
        return {
          name: s.name,
          color: s.color || PALETTE[si % PALETTE.length],
          solidPath: solidPoints.length > 1 ? toPath(solidPoints) : '',
          dashedPath: hasSplit && dashedPoints.length > 1 ? toPath(dashedPoints) : '',
          points,
        };
      });
    },
    labelPositions() {
      // per non affollare l'asse X, mostra al massimo ~8 etichette
      const step = Math.max(Math.ceil(this.labels.length / 8), 1);
      return this.labels
        .map((label, i) => ({ label, x: AXIS_LABEL_W + i * this.stepX, i }))
        .filter((lp) => lp.i % step === 0);
    },
    refLines() {
      return this.referenceLines.map((r) => ({
        name: r.name,
        value: r.value,
        color: r.color || '#57636F',
        y: this.valueToY(Number(r.value) || 0),
      }));
    },
  },
  template: /* html */ `
    <div ref="wrapper">
      <div v-if="isEmpty" class="text-sm text-inksoft py-8 text-center">{{ $t('charts.noData') }}</div>
      <div v-else-if="isSinglePoint">
        <div class="flex flex-wrap gap-6">
          <div v-for="(s, si) in series" :key="s.name">
            <p class="text-xs text-inksoft mb-1">{{ s.name }}</p>
            <p class="text-xl font-display font-semibold" :style="{ color: s.color || PALETTE[si % PALETTE.length] }">
              {{ valueFormatter(s.data[0]) }}
            </p>
          </div>
          <div v-for="r in referenceLines" :key="r.name">
            <p class="text-xs text-inksoft mb-1">{{ r.name }}</p>
            <p class="text-xl font-display font-semibold" :style="{ color: r.color || '#57636F' }">
              {{ valueFormatter(r.value) }}
            </p>
          </div>
        </div>
        <p class="text-xs text-inksoft mt-4">Dati riferiti a {{ labels[0] }}. Servono almeno due mesi di storico per mostrare un andamento.</p>
      </div>
      <template v-else>
        <div class="overflow-x-auto">
          <svg :viewBox="'0 0 ' + width + ' ' + height" :width="width" :height="height" class="block">
            <g v-for="(t, i) in yTicks" :key="i">
              <line :x1="AXIS_LABEL_W" :y1="t.y" :x2="width - PAD_X" :y2="t.y" class="chart-grid" stroke-width="1" />
              <text :x="AXIS_LABEL_W - 8" :y="t.y" text-anchor="end" dominant-baseline="middle" font-size="10" class="chart-label" font-family="Inter, sans-serif">
                {{ valueFormatter(t.value) }}
              </text>
            </g>
            <g v-for="rl in refLines" :key="rl.name">
              <line :x1="AXIS_LABEL_W" :y1="rl.y" :x2="width - PAD_X" :y2="rl.y" :stroke="rl.color" stroke-width="1.5" stroke-dasharray="4 3">
                <title>{{ rl.name }}: {{ valueFormatter(rl.value) }}</title>
              </line>
            </g>
            <g v-for="line in lines" :key="line.name">
              <path v-if="line.solidPath" :d="line.solidPath" fill="none" :stroke="line.color" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
              <path v-if="line.dashedPath" :d="line.dashedPath" fill="none" :stroke="line.color" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="5 4" />
              <circle
                v-for="(p, i) in line.points" :key="i" :cx="p.x" :cy="p.y" r="3.5"
                :fill="p.forecast ? undefined : line.color"
                :class="p.forecast ? 'chart-point-fill' : ''"
                :stroke="line.color" :stroke-width="p.forecast ? 1.5 : 0"
              >
                <title>{{ line.name }}{{ p.forecast ? ' (' + $t('charts.forecast') + ')' : '' }} — {{ labels[i] }}: {{ valueFormatter(p.v) }}</title>
              </circle>
            </g>
            <g v-for="lp in labelPositions" :key="lp.i">
              <text :x="lp.x" :y="height - 14" text-anchor="middle" font-size="10" class="chart-label" font-family="Inter, sans-serif">
                {{ lp.label }}
              </text>
            </g>
          </svg>
        </div>
        <div v-if="series.length > 1 || referenceLines.length || dashedFrom != null" class="flex flex-wrap gap-3 mt-2 px-1">
          <span v-for="(s, si) in series" :key="s.name" class="flex items-center gap-1.5 text-xs text-inksoft">
            <span class="w-2.5 h-2.5 rounded-sm inline-block" :style="{ background: s.color || PALETTE[si % PALETTE.length] }"></span>
            {{ s.name }}
          </span>
          <span v-for="r in refLines" :key="r.name" class="flex items-center gap-1.5 text-xs text-inksoft">
            <span class="w-2.5 h-0 border-t-2 border-dashed inline-block" :style="{ borderColor: r.color }"></span>
            {{ r.name }}
          </span>
          <span v-if="dashedFrom != null" class="flex items-center gap-1.5 text-xs text-inksoft">
            <span class="w-2.5 h-0 border-t-2 border-dashed inline-block border-inksoft"></span>
            {{ $t('charts.forecastProjection') }}
          </span>
        </div>
      </template>
    </div>
  `,
  created() {
    // esposte al template anche come proprietà d'istanza (sono costanti):
    // nei template Vue compilati da stringa, gli identificatori non risolvono
    // per closure JS ma come proprietà del componente.
    this.PALETTE = PALETTE;
    this.AXIS_LABEL_W = AXIS_LABEL_W;
    this.PAD_X = PAD_X;
  },
  mounted() {
    if (typeof ResizeObserver === 'undefined' || !this.$refs.wrapper) return;
    this._resizeObserver = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width;
      if (w) this.containerWidth = Math.round(w);
    });
    this._resizeObserver.observe(this.$refs.wrapper);
  },
  beforeUnmount() {
    if (this._resizeObserver) this._resizeObserver.disconnect();
  },
};
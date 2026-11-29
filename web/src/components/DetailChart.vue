<script setup>
// Verloop van één sessie, in de stijl van de grafiek op de ritkaart: balken voor tempo of snelheid
// (hoger is sneller), hartslag als lijn, hoogte als vlak erachter, het gemiddelde als stippellijn.
// De zwaarste en makkelijkste stukken liggen als band onder de balken. Bewegen, tikken of pijltjes tonen de waarden.
import { ref, computed } from 'vue'

const props = defineProps({
  chart: { type: Object, required: true },     // detailChart()
  bands: { type: Array, default: () => [] },   // [{ kind: 'hard'|'easy', range: [f0, f1], label }]
  active: { type: String, default: '' },       // band die uitgelicht wordt (hover op de uitleg)
})
const at = ref(null)
const n = computed(() => props.chart.bars.length)
const tip = computed(() => at.value == null ? '' : props.chart.bars[at.value].tip)
const left = computed(() => at.value == null ? 0 : (at.value + 0.5) / n.value * 100)
const pts = (vals, close) => {
  if (!vals) return ''
  const step = 100 / Math.max(vals.length - 1, 1)
  const p = vals.map((v, i) => v == null ? null : `${(i * step).toFixed(2)},${(100 - v).toFixed(1)}`).filter(Boolean).join(' ')
  return close ? `0,100 ${p} 100,100` : p
}
const area = computed(() => pts(props.chart.profile, true))
const hrLine = computed(() => pts(props.chart.hr, false))
const inBand = i => props.bands.find(b => { const f = props.chart.bars[i].f; return f >= b.range[0] && f <= b.range[1] })?.kind || ''
function set (i) { at.value = Math.min(Math.max(i, 0), n.value - 1) }
function fromPointer (e) { const r = e.currentTarget.getBoundingClientRect(); set(Math.floor((e.clientX - r.left) / r.width * n.value)) }
function key (e) {
  const step = e.shiftKey ? 10 : 1
  const k = { ArrowRight: (at.value ?? -1) + step, ArrowLeft: (at.value ?? n.value) - step, Home: 0, End: n.value - 1 }[e.key]
  if (k == null) { if (e.key === 'Escape') at.value = null; return }
  e.preventDefault(); set(k)
}
</script>

<template>
  <div class="dchart-wrap">
    <div class="dchart" tabindex="0" role="slider" :aria-label="`Verloop van ${chart.what}${chart.hr ? ' en hartslag' : ''} over de sessie`"
      :aria-valuemin="0" :aria-valuemax="n - 1" :aria-valuenow="at ?? 0" :aria-valuetext="tip || 'Gebruik de pijltjestoetsen om door de sessie te gaan'"
      @pointermove="fromPointer" @pointerdown="fromPointer" @pointerleave="at = null" @keydown="key" @blur="at = null">
      <div v-for="b in bands" :key="b.kind" class="band" :class="[b.kind, { on: active === b.kind }]"
           :style="{ left: b.range[0] * 100 + '%', width: (b.range[1] - b.range[0]) * 100 + '%' }" aria-hidden="true"><span>{{ b.label }}</span></div>
      <svg v-if="chart.profile" class="alt" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon :points="area" /></svg>
      <div class="cbars" aria-hidden="true">
        <i v-for="(b, i) in chart.bars" :key="i" :class="[inBand(i), { on: i === at }]" :style="{ height: b.h + '%' }"></i>
      </div>
      <svg v-if="chart.hr" class="hr" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline :points="hrLine" /></svg>
      <div class="avg" :style="{ bottom: chart.avg.y + '%' }" aria-hidden="true"><span>gem. {{ chart.avg.text }}</span></div>
      <div v-if="at != null" class="cur" :style="{ left: left + '%' }" aria-hidden="true">
        <span class="tipb" :class="{ r: left > 70, l: left < 30 }">{{ tip }}</span>
      </div>
    </div>
    <div class="strip-axis"><span>{{ chart.byDist ? '0 km' : '0:00' }}</span><span>{{ chart.end }}</span></div>
    <div class="legend">
      <span><i class="lg-bar"></i>{{ chart.what === 'tempo' ? 'tempo, hoger is sneller' : chart.what }}</span>
      <span v-if="chart.hr"><i class="lg-hr"></i>hartslag<template v-if="chart.hrAvg">, gem. {{ chart.hrAvg }} bpm</template></span>
      <span v-if="chart.profile"><i class="lg-alt"></i>hoogte, {{ chart.gain }} m stijgen</span>
    </div>
  </div>
</template>

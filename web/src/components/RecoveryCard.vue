<script setup>
import { computed, ref } from 'vue'
import { store, dayLabels } from '../store.js'
import { fmtDur } from '../lib/format.js'
import { insight } from '../lib/insight.js'
import InfoBtn from './InfoBtn.vue'
import MetricFocus from './MetricFocus.vue'

const focus = ref(null)


const rec = computed(() => store.body?.recovery)
function spark (vals, band) {
  const v = (vals || []).map(x => x ?? null), ok = v.filter(x => x != null)
  if (ok.length < 2) return null
  const lo = Math.min(...ok, band?.[0] ?? Infinity), hi = Math.max(...ok, band?.[1] ?? -Infinity), W = 100, H = 26
  const y = x => H - 3 - (x - lo) / ((hi - lo) || 1) * (H - 6)
  const pts = v.map((x, i) => x == null ? null : [(i / (v.length - 1) * W).toFixed(1), y(x).toFixed(1)]).filter(Boolean)
  return { W, H, d: 'M' + pts.map(p => p.join(' ')).join('L'), band: band ? { y: y(band[1]).toFixed(1), h: (y(band[0]) - y(band[1])).toFixed(1) } : null }
}
const tiles = computed(() => {
  const r = rec.value; if (!r) return []
  return [
    { id: 'hrv', ctx: { v: r.hrv, lo: r.hrv_low, hi: r.hrv_high, series: r.hrv_series }, k: 'HRV vannacht', v: r.hrv, u: 'ms', s: r.hrv == null || !r.hrv_low ? null : r.hrv < r.hrv_low ? ['Onder je bereik', 'w'] : r.hrv > r.hrv_high ? ['Boven je bereik', 'b'] : ['In je bereik', 'ok'],
      sp: spark(r.hrv_series, r.hrv_low ? [r.hrv_low, r.hrv_high] : null) },
    { id: 'rhr', ctx: { v: r.rhr, avg: r.rhr_avg, series: r.rhr_series }, k: 'Rusthartslag', v: r.rhr, u: 'bpm', s: r.rhr == null || r.rhr_avg == null ? null : r.rhr >= r.rhr_avg + 3 ? ['Hoger dan normaal', 'w'] : ['Normaal', 'ok'], sp: spark(r.rhr_series) },
    { id: 'sleep', ctx: { v: r.sleep_score, series: r.sleep_score_series }, k: 'Slaapscore', v: r.sleep_score, u: r.sleep_s ? fmtDur(r.sleep_s) : '', s: r.sleep_score == null ? null : r.sleep_score < 60 ? ['Matig', 'w'] : r.sleep_score < 80 ? ['Goed', 'ok'] : ['Uitstekend', 'ok'], sp: spark(r.sleep_score_series) },
    { id: 'bb', ctx: { v: r.bb_max, series: r.bb_max_series }, k: 'Body Battery', v: r.bb_max, u: 'max', s: r.bb_max == null ? null : r.bb_max < 50 ? ['Laag opgeladen', 'w'] : ['Opgeladen', 'ok'], sp: spark(r.bb_max_series) },
  ].map(t => ({ ...t, ins: insight(t.id, t.ctx) }))
})
// grote grafiek per cijfer: 14 dagen, met je normaal als vlak of lijn
function metricOf (t) {
  const r = rec.value, ser = { hrv: r.hrv_series, rhr: r.rhr_series, sleep: r.sleep_score_series, bb: r.bb_max_series }[t.id] || []
  const a = r.rhr_avg
  const band = t.id === 'hrv' && r.hrv_low ? [r.hrv_low, r.hrv_high] : t.id === 'rhr' && a != null ? [a - 3, a + 3]
    : t.id === 'sleep' ? [60, 100] : t.id === 'bb' ? [50, 100] : null
  const bandLabel = { hrv: 'jouw normaal', rhr: 'jouw normaal (±3 slagen)', sleep: 'goed (60 of meer)', bb: 'goed opgeladen (50 of meer)' }[t.id]
  const warn = t.id === 'rhr' && a != null ? [{ v: a + 5, label: '+5', legend: '5 slagen boven normaal: opletten' }]
    : t.id === 'sleep' ? [{ v: 60, label: '60', legend: 'onder 60: matige nacht' }] : t.id === 'bb' ? [{ v: 50, label: '50', legend: 'onder 50: weinig opgeladen' }] : []
  const cap = { hrv: 'Laatste 14 nachten.', rhr: 'Laatste 14 nachten.', sleep: 'Laatste 14 nachten.', bb: 'Hoogste stand per dag, laatste 14 dagen.' }[t.id]
  return { item: t.ins, value: t.v, unit: t.u, chart: ser.length > 1 ? { kind: 'line', values: ser, labels: dayLabels(ser.length, store.body?.to), band, bandLabel, warn, nowLabel: 'vannacht', caption: cap, aria: `${t.k}, laatste 14 dagen` } : null }
}
const big = computed(() => { const t = tiles.value.find(x => x.id === focus.value); return t?.ins ? metricOf(t) : null })
const rest = computed(() => big.value ? tiles.value.filter(x => x.id !== focus.value) : tiles.value)
const tog = id => { focus.value = focus.value === id ? null : id }
</script>

<template>
  <section class="card" aria-labelledby="rec-h">
    <div class="card-head"><h2 id="rec-h">Herstel</h2><span class="sub">laatste 14 dagen</span></div>
    <div v-if="!rec" class="body-empty">HRV, rusthartslag, slaap en Body Battery komen uit de Garmin Personal API.
      <button class="btn ghost" @click="store.dialog = { kind: 'connect', tab: 'key' }">Key instellen</button></div>
    <MetricFocus v-if="rec && big" :key="focus" :m="big" @close="focus = null" />
    <div v-if="rec" class="tiles" :class="{ rest: big }" :style="big ? { '--cols': rest.length } : null">
      <div v-for="t in rest" :key="t.k" class="tile" :class="{ empty: t.v == null }">
        <div class="k">{{ t.k }}<span v-if="t.s" class="st"><span class="dot" :class="t.s[1]"></span>{{ t.s[0] }}</span>
          <InfoBtn v-if="t.ins" :label="t.k" :open="focus === t.id" @toggle="tog(t.id)" /></div>
        <div class="v">{{ t.v ?? '–' }}<small v-if="t.v != null && t.u">{{ t.u }}</small></div>
        <svg v-if="t.sp" :viewBox="`0 0 ${t.sp.W} ${t.sp.H}`" preserveAspectRatio="none" aria-hidden="true">
          <rect v-if="t.sp.band" x="0" :width="t.sp.W" :y="t.sp.band.y" :height="t.sp.band.h" />
          <path :d="t.sp.d" vector-effect="non-scaling-stroke" />
        </svg>
        <p v-if="t.ins?.kort" class="duid"><span class="dot" :class="t.ins.tone"></span>{{ t.ins.kort }}</p>
      </div>
    </div>
    <div v-if="rec && $slots.foot" class="card-sec"><slot name="foot" /></div>
  </section>
</template>

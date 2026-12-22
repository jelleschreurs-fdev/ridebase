<script setup>
// Grote grafiek in de uitleg van een cijfer.
// chart.kind: 'line' (values, labels, band [lo,hi] + bandLabel, refs [{v,label}], warn [{v,label}], fmt), 'bars' (values, labels, hot: vanaf index, extra: geschat deel bovenop, extraLabel),
// 'zones' (items [{label,pct,hot}]), 'progress' (pct, label),
// 'gauge' (value, band [lo,hi], min, max, fmt, next: waarde na uploaden, bandLabel),
// 'multi' (series [{id,label,values}] op één gedeelde as, labels, zero + zeroLabel, unit, hi: id om uit te lichten, upLabel/downLabel).
import { computed, reactive, ref, onMounted, onBeforeUnmount } from 'vue'
const props = defineProps({ chart: { type: Object, required: true } })
const L = 8, R = 56, T = 14, B = 28
// svg-eenheden = pixels: de breedte volgt de figuur, zodat tekst overal even groot blijft (geen opschalen op breed, geen krimpen op gsm)
const dim = reactive({ w: 600, h: 220 }), fig = ref(null), ready = ref(false)
let ro = null
onMounted(() => {
  const set = () => { const w = fig.value?.clientWidth || 600; dim.w = Math.max(280, Math.round(w)); dim.h = w < 480 ? 180 : 220 }
  // overgangen pas aanzetten na de eerste meting, anders 'zoomt' elke grafiek bij het laden van 600px naar de echte breedte
  set(); requestAnimationFrame(() => requestAnimationFrame(() => { ready.value = true }))
  if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(set); ro.observe(fig.value) }
})
onBeforeUnmount(() => ro?.disconnect())

const line = computed(() => {
  const W = dim.w, H = dim.h
  const c = props.chart; if (c.kind !== 'line') return null
  const v = c.values.map(x => (x == null || !isFinite(x) ? null : x)), ok = v.filter(x => x != null)
  if (ok.length < 2) return null
  const extra = [...(c.band || []), ...(c.refs || []).map(r => r.v), ...(c.warn || []).map(r => r.v)].filter(x => x != null)
  let lo = Math.min(...ok, ...extra), hi = Math.max(...ok, ...extra)
  const pad = (hi - lo || Math.abs(hi) || 1) * 0.12; lo -= pad; hi += pad
  const x = i => L + (v.length === 1 ? 0 : i / (v.length - 1)) * (W - L - R)
  const y = val => T + (1 - (val - lo) / (hi - lo)) * (H - T - B)
  const pts = v.map((val, i) => (val == null ? null : { x: x(i), y: y(val), val, i }))
  let d = '', pen = false
  for (const p of pts) { if (!p) { pen = false; continue } d += (pen ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1); pen = true }
  const fmt = c.fmt || (n => Math.round(n))
  const last = [...pts].reverse().find(Boolean)
  const n = v.length, labels = c.labels || []
  const ticks = [0, Math.floor((n - 1) / 2), n - 1].filter((t, i, a) => a.indexOf(t) === i && labels[t]).map(t => ({ x: x(t), t: labels[t] }))
  return {
    d, pts: pts.filter(Boolean), last, fmt, ticks,
    band: c.band ? { y: y(c.band[1]), h: y(c.band[0]) - y(c.band[1]), lo: fmt(c.band[0]), hi: fmt(c.band[1]) } : null,
    refs: (c.refs || []).map(r => ({ y: y(r.v), label: r.label })),
    warn: (c.warn || []).map(r => ({ y: y(r.v), label: r.label })),
  }
})
// legende in de kleuren van de uitlegblokken: blauw = nu, groen = waar je wil zitten, oranje = opletten, grijs = gemeten
const legend = computed(() => {
  const c = props.chart, out = []
  if (c.kind === 'line' && line.value) {
    out.push({ k: 'data', t: c.dataLabel || 'gemeten' }, { k: 'now', t: c.nowLabel || 'nu' })
    if (c.band) out.push({ k: 'good', t: c.bandLabel || 'jouw normaal' })
    for (const w of c.warn || []) out.push({ k: 'warn', t: w.legend || w.label })
    for (const r of c.refs || []) if (r.legend) out.push({ k: 'ref', t: r.legend })
  }
  if (c.kind === 'bars') {
    out.push({ k: 'databar', t: c.dataLabel || 'vorige weken' }, { k: 'nowbar', t: c.nowLabel || 'deze week' })
    if (c.extra?.some(Boolean)) out.push({ k: 'extra', t: c.extraLabel || 'schatting' })
  }
  if (c.kind === 'gauge') {
    out.push({ k: 'good', t: c.bandLabel || 'gezond bereik' }, { k: 'now', t: c.nowLabel || 'nu' })
    if (c.next != null) out.push({ k: 'goodbar', t: c.nextLabel || 'na uploaden' })
  }
  if (c.kind === 'multi' && c.focus) {
    const k = (c.series || []).findIndex(x => x.id === c.focus.id) % 4
    out.push({ k: `data s${k}`, t: c.focus.dataLabel || 'gemeten' }, { k: 'now', t: c.focus.nowLabel || 'nu' })
    if (c.focus.band) out.push({ k: 'good', t: c.focus.bandLabel || 'jouw normaal' })
    for (const w of c.focus.warn || []) out.push({ k: 'warn', t: w.legend || w.label })
  } else if (c.kind === 'multi') out.push({ k: 'ref', t: c.zeroLabel || 'je normaal' })
  if (c.kind === 'zones') out.push({ k: 'goodbar', t: 'rustig: je basis' }, { k: 'databar', t: 'stevig' }, { k: 'warnbar', t: 'zwaar: vraagt herstel' })
  return out
})
// meerdere reeksen op één as; elke reeks krijgt een eigen kleur en een label aan het eind van de lijn.
// chart.focus = { id, values, band, bandLabel, warn, fmt, nowLabel }: inzoomen op één reeks in zijn eigen eenheid;
// de andere reeksen vervagen en de lijn schuift (via een CSS-overgang op het pad) naar zijn echte waarden.
const multi = computed(() => {
  const W = dim.w, H = dim.h
  const c = props.chart; if (c.kind !== 'multi') return null
  const ser = (c.series || []).filter(x => x.values?.some(v => v != null))
  const all = ser.flatMap(x => x.values.filter(v => v != null))
  if (!all.length) return null
  const m = Math.max(5, ...all.map(Math.abs)) * 1.15, R2 = 124
  const n = Math.max(...ser.map(x => x.values.length))
  const x = i => L + (n === 1 ? 0 : i / (n - 1)) * (W - L - R2)
  const yr = val => T + (1 - (val + m) / (2 * m)) * (H - T - B)
  const f = c.focus && ser.some(sr => sr.id === c.focus.id) && c.focus.values?.some(v => v != null) ? c.focus : null
  let yf = null, fmt = v => Math.round(v)
  if (f) {
    const ok = f.values.filter(v => v != null)
    const extra = [...(f.band || []), ...(f.warn || []).map(w => w.v)].filter(v => v != null)
    let lo = Math.min(...ok, ...extra), hi = Math.max(...ok, ...extra)
    const pad = (hi - lo || Math.abs(hi) || 1) * 0.12; lo -= pad; hi += pad
    yf = val => T + (1 - (val - lo) / (hi - lo)) * (H - T - B)
    if (f.fmt) fmt = f.fmt
  }
  const path = (vals, y) => {
    let d = '', pen = false, last = null; const pts = []
    vals.forEach((val, i) => { if (val == null) { pen = false; return } const p = { x: x(i), y: y(val), val, i }; d += (pen ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1); pen = true; last = p; pts.push(p) })
    return { d, last, pts }
  }
  const lines = ser.map((sr, k) => {
    const on = f && sr.id === f.id
    const p = on ? path(f.values, yf) : path(sr.values, yr)
    return { id: sr.id, label: sr.label, k: k % 4, on, off: f && !on, ...p }
  })
  const ends = lines.filter(l => l.last && !l.off).sort((a, b) => a.last.y - b.last.y)
  for (let i = 1; i < ends.length; i++) ends[i].ly = Math.max(ends[i].last.y, (ends[i - 1].ly ?? ends[i - 1].last.y) + 15)
  for (const e of ends) e.ly = Math.min(e.ly ?? e.last.y, H - B - 2)
  const labels = c.labels || []
  const ticks = [0, Math.floor((n - 1) / 2), n - 1].filter((t, i, a) => a.indexOf(t) === i && labels[t]).map(t => ({ x: x(t), t: labels[t] }))
  return {
    lines, ticks, zero: yr(0), top: yr(m * 0.8), bot: yr(-m * 0.8), R2, xEnd: W - R2, focus: !!f, fmt,
    band: f?.band ? { y: yf(f.band[1]), h: yf(f.band[0]) - yf(f.band[1]), lo: fmt(f.band[0]), hi: fmt(f.band[1]) } : null,
    warn: (f?.warn || []).map(w => ({ y: yf(w.v), label: w.label })),
  }
})
const gauge = computed(() => {
  const c = props.chart; if (c.kind !== 'gauge' || c.value == null) return null
  const lo = c.min ?? 0, hi = c.max ?? 2, pos = v => Math.min(Math.max((v - lo) / (hi - lo), 0), 1) * 100
  const fmt = c.fmt || (v => v)
  return { now: pos(c.value), next: c.next != null ? pos(c.next) : null, band: c.band && [pos(c.band[0]), pos(c.band[1])],
    ticks: (c.band || []).map(v => ({ left: pos(v), t: fmt(v) })), val: fmt(c.value), nextVal: c.next != null ? fmt(c.next) : null }
})
const uid = Math.random().toString(36).slice(2, 8)
const bars = computed(() => {
  const W = dim.w, H = dim.h
  const c = props.chart; if (c.kind !== 'bars') return null
  const ex = c.extra || []
  const max = Math.max(...c.values.map((v, i) => v + (ex[i] || 0)), 1), n = c.values.length, bw = (W - L - R) / n, sc = (H - T - B) / max
  return { items: c.values.map((val, i) => ({ x: L + i * bw + 1, w: Math.max(bw - 2, 1), h: val * sc, eh: (ex[i] || 0) * sc, hot: i >= (c.hot ?? n) })),
    ticks: [0, n - 1].map(i => ({ x: L + i * bw + bw / 2, t: c.labels?.[i] || '' })), max: Math.round(max) }
})
</script>

<template>
  <figure ref="fig" class="mchart" :class="{ ready }">
    <svg v-if="line" :viewBox="`0 0 ${dim.w} ${dim.h}`" role="img" :aria-label="chart.aria || 'Verloop'">
      <rect v-if="line.band" class="mc-band" :x="L" :width="dim.w - L - R" :y="line.band.y" :height="line.band.h" />
      <text v-if="line.band" class="mc-lbl" :x="dim.w - R + 6" :y="line.band.y + 4">{{ line.band.hi }}</text>
      <text v-if="line.band" class="mc-lbl" :x="dim.w - R + 6" :y="line.band.y + line.band.h + 4">{{ line.band.lo }}</text>
      <g v-for="r in line.refs" :key="r.label">
        <line class="mc-ref" :x1="L" :x2="dim.w - R" :y1="r.y" :y2="r.y" />
        <text class="mc-lbl" :x="dim.w - R + 6" :y="r.y + 4">{{ r.label }}</text>
      </g>
      <g v-for="r in line.warn" :key="'w' + r.label">
        <line class="mc-warn" :x1="L" :x2="dim.w - R" :y1="r.y" :y2="r.y" />
        <text class="mc-lbl warn" :x="dim.w - R + 6" :y="r.y + 4">{{ r.label }}</text>
      </g>
      <path class="mc-line" :d="line.d" />
      <circle v-for="p in line.pts" :key="p.i" class="mc-dot" :class="{ last: p === line.last }" :cx="p.x" :cy="p.y" :r="p === line.last ? 5 : 2.5" />
      <text class="mc-val" :x="line.last.x - 8" :y="line.last.y - 10" text-anchor="end">{{ line.fmt(line.last.val) }}</text>
      <text v-for="t in line.ticks" :key="t.x" class="mc-lbl" :x="t.x" :y="dim.h - 8" :text-anchor="t.x < 40 ? 'start' : t.x > dim.w - R - 40 ? 'end' : 'middle'">{{ t.t }}</text>
    </svg>
    <svg v-else-if="multi" :viewBox="`0 0 ${dim.w} ${dim.h}`" role="img" :aria-label="chart.focus?.aria || chart.aria || 'Overzicht'"
      class="mc-multi" :class="{ lit: chart.hi && !multi.focus, zoom: multi.focus }">
      <rect class="mc-band mc-fade" :class="{ in: multi.band }" :x="L" :width="multi.xEnd - L" :y="multi.band?.y ?? multi.zero" :height="multi.band?.h ?? 0" />
      <template v-if="multi.band">
        <text class="mc-lbl" :x="multi.xEnd + 8" :y="multi.band.y + 4">{{ multi.band.hi }}</text>
        <text class="mc-lbl" :x="multi.xEnd + 8" :y="multi.band.y + multi.band.h + 4">{{ multi.band.lo }}</text>
      </template>
      <g v-for="w in multi.warn" :key="'w' + w.label">
        <line class="mc-warn" :x1="L" :x2="multi.xEnd" :y1="w.y" :y2="w.y" />
        <text class="mc-lbl warn" :x="multi.xEnd + 8" :y="w.y + 4">{{ w.label }}</text>
      </g>
      <g class="mc-fade" :class="{ in: !multi.focus }">
        <line class="mc-ref" :x1="L" :x2="multi.xEnd" :y1="multi.zero" :y2="multi.zero" />
        <text class="mc-lbl" :x="L" :y="multi.top">{{ chart.upLabel || 'beter dan normaal' }}</text>
        <text class="mc-lbl" :x="L" :y="multi.bot + 10">{{ chart.downLabel || 'minder dan normaal' }}</text>
      </g>
      <g v-for="l in multi.lines" :key="l.id" class="mc-ser" :class="[`s${l.k}`, { on: chart.hi === l.id || l.on, off: l.off }]">
        <path class="mc-sline" :style="{ d: `path('${l.d}')` }" />
        <template v-if="l.on">
          <circle v-for="p in l.pts" :key="p.i" class="mc-spt" :class="{ last: p === l.last }" :cx="p.x" :cy="p.y" :r="p === l.last ? 5 : 2.5" />
          <text class="mc-val" :x="l.last.x - 8" :y="l.last.y - 10" text-anchor="end">{{ multi.fmt(l.last.val) }}</text>
        </template>
        <template v-else-if="l.last">
          <circle class="mc-send" :cx="l.last.x" :cy="l.last.y" r="4" />
          <text v-if="!l.off" class="mc-slbl" :x="l.last.x + 10" :y="l.ly + 4">{{ l.label }}</text>
        </template>
      </g>
      <text v-for="t in multi.ticks" :key="t.x" class="mc-lbl" :x="t.x" :y="dim.h - 8" :text-anchor="t.x < 40 ? 'start' : t.x > multi.xEnd - 40 ? 'end' : 'middle'">{{ t.t }}</text>
    </svg>
    <svg v-else-if="bars" :viewBox="`0 0 ${dim.w} ${dim.h}`" role="img" :aria-label="chart.aria || 'Verloop'">
      <defs><pattern :id="`hatch-${uid}`" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="2" height="5" class="mc-hatch" /></pattern></defs>
      <template v-for="(b, i) in bars.items" :key="i">
        <rect class="mc-bar" :class="{ hot: b.hot }" :x="b.x" :width="b.w" :y="dim.h - B - b.h" :height="Math.max(b.h, 1.5)" rx="2" />
        <rect v-if="b.eh" class="mc-extra" :x="b.x" :width="b.w" :y="dim.h - B - b.h - b.eh" :height="b.eh" rx="2" :fill="`url(#hatch-${uid})`" />
      </template>
      <text class="mc-lbl" :x="dim.w - R + 6" :y="T + 4">{{ bars.max }}</text>
      <text v-for="t in bars.ticks" :key="t.x" class="mc-lbl" :x="t.x" :y="dim.h - 8" :text-anchor="t.x < 40 ? 'start' : 'end'">{{ t.t }}</text>
    </svg>
    <div v-else-if="gauge" class="mc-gauge" role="img" :aria-label="chart.aria || `Waarde ${gauge.val}`">
      <div class="mc-gval"><b>{{ gauge.val }}</b><span v-if="gauge.nextVal" class="mc-gnext">wordt {{ gauge.nextVal }}</span></div>
      <div class="mc-gtrack">
        <span v-if="gauge.band" class="mc-gband" :style="{ left: gauge.band[0] + '%', right: (100 - gauge.band[1]) + '%' }"></span>
        <span class="mc-gm now" :style="{ left: gauge.now + '%' }"></span>
        <span v-if="gauge.next != null" class="mc-gm next" :style="{ left: gauge.next + '%' }"></span>
      </div>
      <div class="mc-gaxis"><span v-for="t in gauge.ticks" :key="t.t" :style="{ left: t.left + '%' }">{{ t.t }}</span></div>
    </div>
    <div v-else-if="chart.kind === 'zones'" class="mc-zones" role="img" :aria-label="chart.aria || 'Tijd per zone'">
      <div v-for="z in chart.items" :key="z.label" class="mc-zone"><span>{{ z.label }}</span>
        <div class="mc-track"><i :class="z.tone" :style="{ width: Math.max(z.pct, 0.5) + '%' }"></i></div><b>{{ z.pct }}%</b></div>
    </div>
    <div v-else-if="chart.kind === 'progress'" class="mc-prog">
      <div class="mc-track big"><i :class="{ hot: chart.pct >= 85 }" :style="{ width: Math.min(chart.pct, 100) + '%' }"></i></div>
      <div class="mc-prog-l"><span>{{ chart.label }}</span><b>{{ chart.pct }}%</b></div>
    </div>
    <ul v-if="legend.length" class="mc-legend" aria-label="Legende">
      <li v-for="l in legend" :key="l.k + l.t"><i :class="l.k" aria-hidden="true"></i>{{ l.t }}</li>
    </ul>
    <figcaption v-if="multi && chart.focus?.caption">{{ chart.focus.caption }}</figcaption>
    <figcaption v-else-if="chart.caption && (line || bars || multi || gauge || !['line', 'multi', 'gauge', 'bars'].includes(chart.kind))">{{ chart.caption }}</figcaption>
  </figure>
</template>

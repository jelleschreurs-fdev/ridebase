<script setup>
// Grote grafiek in de uitleg van een cijfer.
// chart.kind: 'line' (values, labels, band [lo,hi] + bandLabel, refs [{v,label}], warn [{v,label}], fmt), 'bars' (values, labels, hot: vanaf index, extra: geschat deel bovenop, extraLabel),
// 'zones' (items [{label,pct,hot}]), 'progress' (pct, label),
// 'gauge' (value, band [lo,hi], min, max, fmt, next: waarde na uploaden, bandLabel),
// 'multi' (series [{id,label,values}] op één gedeelde as, labels, zero + zeroLabel, unit, hi: id om uit te lichten, upLabel/downLabel).
import { computed, reactive, ref, onMounted, onBeforeUnmount } from 'vue'
import { smoothPath, areaPath, runs } from '../lib/smooth.js'
const props = defineProps({ chart: { type: Object, required: true } })
const L = 8, T = 14, B = 28
// één vaste rechterrand (goot) voor elke soort grafiek, zodat het tekenvlak overal even breed is als in het overzicht;
// in de goot staan de labels (band, grens, eindlabels). Smaller op gsm.
// met tegels ernaast (side): 1/4 van de breedte plus 24px lucht tussen grafiek en tegels
const gutter = (w, side = false) => (side && w >= 480 ? Math.round(w * 0.25) + 24 : w < 480 ? 92 : 124)
// svg-eenheden = pixels: de breedte volgt de figuur, zodat tekst overal even groot blijft (geen opschalen op breed, geen krimpen op gsm)
const dim = reactive({ w: 600, h: 220 }), fig = ref(null), ready = ref(false)
let ro = null
onMounted(() => {
  const set = () => { const w = fig.value?.clientWidth || 600; dim.w = Math.max(280, Math.round(w)); dim.h = w < 480 ? 180 : props.chart.tall ? 280 : 220 }
  // overgangen pas aanzetten na de eerste meting, anders 'zoomt' elke grafiek bij het laden van 600px naar de echte breedte
  set(); requestAnimationFrame(() => requestAnimationFrame(() => { ready.value = true }))
  if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(set); ro.observe(fig.value) }
})
onBeforeUnmount(() => ro?.disconnect())
const gut = computed(() => gutter(dim.w, !!props.chart.side))
// staan er tegels in de rechterstrook (MetricBoard side, vanaf 480px tekenbreedte), dan is die strook 1/4 van de breedte en vrij van labels
const sideOn = computed(() => !!props.chart.side && dim.w >= 480)

const line = computed(() => {
  const W = dim.w, H = dim.h, R = gutter(W, !!props.chart.side)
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
  if (c.kind === 'multi') {
    // algemene legende: een gekleurde bol per cijfer, dan de gemiddelde-lijn
    const ser = (c.series || []).map((x, k) => ({ ...x, k: k % 4 }))
    for (const x of c.focus ? ser.filter(x => x.id === c.focus.id) : ser) out.push({ k: `sdot s${x.k}`, t: x.label })
    out.push({ k: 'ref', t: c.zeroLabel || 'gemiddelde' })
    if (c.focus) {
      out.push({ k: 'now', t: c.focus.nowLabel || 'nu' })
      if (c.focus.band) out.push({ k: 'good', t: c.focus.bandLabel || 'jouw normaal' })
      for (const w of c.focus.warn || []) out.push({ k: 'warn', t: w.legend || w.label })
    }
  }
  if (c.kind === 'zones') out.push({ k: 'goodbar', t: 'rustig: je basis' }, { k: 'databar', t: 'stevig' }, { k: 'warnbar', t: 'zwaar: vraagt herstel' })
  return out
})
// meerdere reeksen op één as (afwijking van ieders eigen gemiddelde, %; hoger = hogere waarde, niets omgekeerd); elke reeks een eigen kleur en een eindlabel.
// chart.focus = { id, values (echte waarden), band, bandLabel, warn, fmt, nowLabel }: inzoomen in DEZELFDE grafiek.
// Het assenstelsel blijft hetzelfde, alleen het bereik van de y-as krimpt rond de gekozen lijn. Alle lijnen schuiven mee
// (CSS-overgang op het pad), de andere vervagen en vallen buiten beeld waar ze te ver afwijken. Band, grens en
// waarden worden omgerekend naar dezelfde schaal en tonen rechts hun echte eenheid.
const multi = computed(() => {
  const W = dim.w, H = dim.h, R = gutter(W, !!props.chart.side)
  const c = props.chart; if (c.kind !== 'multi') return null
  const ser = (c.series || []).filter(x => x.values?.some(v => v != null))
  const all = ser.flatMap(x => x.values.filter(v => v != null))
  if (!all.length) return null
  const R2 = R, n = Math.max(...ser.map(x => x.values.length))
  const x = i => L + (n === 1 ? 0 : i / (n - 1)) * (W - L - R2)
  const fs = c.focus && ser.find(sr => sr.id === c.focus.id)
  const raw = fs && c.focus.values?.filter(v => v != null)
  const f = fs && raw?.length >= 2 ? c.focus : null
  // omrekenen echte waarde -> % van het eigen gemiddelde, zoals de reeks zelf
  let toRel = null, fmt = v => Math.round(v)
  if (f) {
    const avg = raw.reduce((p, q) => p + q, 0) / raw.length, sign = fs.invert ? -1 : 1
    toRel = v => ((v - avg) / avg) * 100 * sign
    if (f.fmt) fmt = f.fmt
  }
  let lo, hi
  if (f) {
    const pts = [...fs.values.filter(v => v != null), ...(f.band || []).map(toRel), ...(f.warn || []).map(w => toRel(w.v))]
    lo = Math.min(...pts); hi = Math.max(...pts)
    const pad = (hi - lo || 1) * 0.14; lo -= pad; hi += pad
  } else {
    const m = Math.max(5, ...all.map(Math.abs)) * 1.15; lo = -m; hi = m
  }
  const y = val => T + (1 - (val - lo) / (hi - lo)) * (H - T - B)
  const zeroY = y(0)
  const lines = ser.map((sr, k) => {
    const all = sr.values.map((val, i) => (val == null ? null : { x: x(i), y: y(val), i, raw: f && sr.id === f.id ? f.values[i] : null }))
    const pts = all.filter(Boolean), parts = runs(all)
    const on = !!f && sr.id === f.id
    // vloeiende lijn (gaat door elk punt, schiet niet over) en een zacht vlak tot de gemiddelde-lijn
    return { id: sr.id, label: sr.label, k: k % 4, on, off: !!f && !on, last: pts[pts.length - 1] || null, pts,
      d: parts.map(smoothPath).join(''), area: parts.map(r => areaPath(r, zeroY)).join('') }
  })
  const ends = lines.filter(l => l.last && !l.off).sort((a, b) => a.last.y - b.last.y)
  for (let i = 1; i < ends.length; i++) ends[i].ly = Math.max(ends[i].last.y, (ends[i - 1].ly ?? ends[i - 1].last.y) + 15)
  for (const e of ends) e.ly = Math.min(e.ly ?? e.last.y, H - B - 2)
  const labels = c.labels || []
  const ticks = [0, Math.floor((n - 1) / 2), n - 1].filter((t, i, a) => a.indexOf(t) === i && labels[t]).map(t => ({ x: x(t), t: labels[t] }))
  // positie van het grote waardelabel bij het laatste punt van de gekozen lijn
  const fl = f && lines.find(l => l.on)?.last
  const clash = ly => !!fl && sideOn.value && Math.abs(ly - (fl.y - 10)) < 16
  // band: label hoort bij de rand waar die waarde echt ligt (bij een omgekeerde reeks staat de laagste waarde bovenaan)
  const bandE = f?.band ? f.band.map(v => ({ v, y: y(toRel(v)) })).sort((p, q) => p.y - q.y) : null
  return {
    lines, ticks, zero: y(0), top: T + 12, bot: H - B - 6, R2, xEnd: W - R2, focus: !!f, fmt, plotH: H - T - B,
    band: bandE ? { y: bandE[0].y, h: bandE[1].y - bandE[0].y, hiY: bandE[0].y, loY: bandE[1].y, hi: fmt(bandE[0].v), lo: fmt(bandE[1].v),
      // een bandlabel dat op de waarde van vannacht zou vallen, laten we weg (die waarde staat er al groot)
      hideHi: clash(bandE[0].y + 14), hideLo: clash(bandE[1].y - 6) } : null,
    warn: (f?.warn || []).map(w => ({ y: y(toRel(w.v)), label: w.label })),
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
  const W = dim.w, H = dim.h, R = gutter(W, !!props.chart.side)
  const c = props.chart; if (c.kind !== 'bars') return null
  const ex = c.extra || []
  const max = Math.max(...c.values.map((v, i) => v + (ex[i] || 0)), 1), n = c.values.length, bw = (W - L - R) / n, sc = (H - T - B) / max
  return { items: c.values.map((val, i) => ({ x: L + i * bw + 1, w: Math.max(bw - 2, 1), h: val * sc, eh: (ex[i] || 0) * sc, hot: i >= (c.hot ?? n) })),
    ticks: [0, n - 1].map(i => ({ x: L + i * bw + bw / 2, t: c.labels?.[i] || '' })), max: Math.round(max) }
})
</script>

<template>
  <figure ref="fig" class="mchart" :class="[{ ready }, `k-${chart.kind}`]">
    <svg v-if="line" :viewBox="`0 0 ${dim.w} ${dim.h}`" role="img" :aria-label="chart.aria || 'Verloop'">
      <rect v-if="line.band" class="mc-band" :x="L" :width="dim.w - L - gut" :y="line.band.y" :height="line.band.h" />
      <text v-if="line.band" class="mc-lbl" :x="dim.w - gut + 6" :y="line.band.y + 4">{{ line.band.hi }}</text>
      <text v-if="line.band" class="mc-lbl" :x="dim.w - gut + 6" :y="line.band.y + line.band.h + 4">{{ line.band.lo }}</text>
      <g v-for="r in line.refs" :key="r.label">
        <line class="mc-ref" :x1="L" :x2="dim.w - gut" :y1="r.y" :y2="r.y" />
        <text class="mc-lbl" :x="dim.w - gut + 6" :y="r.y + 4">{{ r.label }}</text>
      </g>
      <g v-for="r in line.warn" :key="'w' + r.label">
        <line class="mc-warn" :x1="L" :x2="dim.w - gut" :y1="r.y" :y2="r.y" />
        <text class="mc-lbl warn" :x="dim.w - gut + 6" :y="r.y + 4">{{ r.label }}</text>
      </g>
      <path class="mc-line" :d="line.d" />
      <circle v-for="p in line.pts" :key="p.i" class="mc-dot" :class="{ last: p === line.last }" :cx="p.x" :cy="p.y" :r="p === line.last ? 5 : 2.5" />
      <text class="mc-val" :x="line.last.x - 8" :y="line.last.y - 10" text-anchor="end">{{ line.fmt(line.last.val) }}</text>
      <text v-for="t in line.ticks" :key="t.x" class="mc-lbl" :x="t.x" :y="dim.h - 8" :text-anchor="t.x < 40 ? 'start' : t.x > dim.w - gut - 40 ? 'end' : 'middle'">{{ t.t }}</text>
    </svg>
    <svg v-else-if="multi" :viewBox="`0 0 ${dim.w} ${dim.h}`" role="img" :aria-label="chart.focus?.aria || chart.aria || 'Overzicht'"
      class="mc-multi" :class="{ lit: chart.hi && !multi.focus, zoom: multi.focus }">
      <defs>
        <clipPath :id="`clip-${uid}`"><rect :x="0" :y="T" :width="multi.xEnd + 6" :height="multi.plotH" /></clipPath>
        <!-- gemiddelde-lijn: een mengeling van de kleuren van alle cijfers -->
        <linearGradient :id="`avg-${uid}`" gradientUnits="userSpaceOnUse" :x1="L" :x2="multi.xEnd" y1="0" y2="0">
          <stop offset="0" class="mc-gs0" /><stop offset=".33" class="mc-gs1" /><stop offset=".66" class="mc-gs2" /><stop offset="1" class="mc-gs3" />
        </linearGradient>
      </defs>
      <rect class="mc-band mc-fade" :class="{ in: multi.band }" :x="L" :width="multi.xEnd - L" :y="multi.band?.y ?? multi.zero" :height="multi.band?.h ?? 0" />
      <g :clip-path="`url(#clip-${uid})`" class="mc-areas">
        <path v-for="l in multi.lines" :key="'a' + l.id" class="mc-area" :class="[`s${l.k}`, { on: chart.hi === l.id || l.on, off: l.off }]" :style="{ d: `path('${l.area || 'M0 0'}')` }" />
      </g>
      <line class="mc-ref mc-avg" :x1="L" :x2="multi.xEnd" :y1="multi.zero" :y2="multi.zero" :stroke="`url(#avg-${uid})`" />
      <text class="mc-lbl" :x="L" :y="multi.top">{{ chart.upLabel || 'boven gemiddelde' }}</text>
      <text class="mc-lbl" :x="L" :y="multi.bot">{{ chart.downLabel || 'onder gemiddelde' }}</text>
      <template v-if="multi.band">
        <text v-if="!multi.band.hideHi" class="mc-lbl mc-in" :x="sideOn ? multi.xEnd - 4 : multi.xEnd + 10" :y="sideOn ? multi.band.hiY + 14 : multi.band.hiY + 4" :text-anchor="sideOn ? 'end' : 'start'">{{ multi.band.hi }}</text>
        <text v-if="!multi.band.hideLo" class="mc-lbl mc-in" :x="sideOn ? multi.xEnd - 4 : multi.xEnd + 10" :y="sideOn ? multi.band.loY - 6 : multi.band.loY + 4" :text-anchor="sideOn ? 'end' : 'start'">{{ multi.band.lo }}</text>
      </template>
      <g v-for="w in multi.warn" :key="'w' + w.label" class="mc-in">
        <line class="mc-warn" :x1="L" :x2="multi.xEnd" :y1="w.y" :y2="w.y" />
        <text class="mc-lbl warn" :x="sideOn ? multi.xEnd - 4 : multi.xEnd + 10" :y="sideOn ? w.y - 5 : w.y + 4" :text-anchor="sideOn ? 'end' : 'start'">{{ w.label }}</text>
      </g>
      <g :clip-path="`url(#clip-${uid})`">
        <g v-for="l in multi.lines" :key="l.id" class="mc-ser" :class="[`s${l.k}`, { on: chart.hi === l.id || l.on, off: l.off }]">
          <path class="mc-sline" :style="{ d: `path('${l.d}')` }" />
          <template v-if="l.on">
            <circle v-for="p in l.pts" :key="p.i" class="mc-spt" :class="{ last: p === l.last }" :cx="p.x" :cy="p.y" :r="p === l.last ? 5 : 2.5" />
          </template>
          <template v-else-if="l.last">
            <circle class="mc-halo" :cx="l.last.x" :cy="l.last.y" r="9" />
            <circle class="mc-send" :cx="l.last.x" :cy="l.last.y" r="4" />
          </template>
        </g>
      </g>
      <template v-for="l in multi.lines" :key="'lbl' + l.id">
        <text v-if="l.on && l.last?.raw != null" class="mc-val mc-in" :x="l.last.x - 8" :y="l.last.y - 10" text-anchor="end">{{ multi.fmt(l.last.raw) }}</text>
        <text v-if="l.last && !l.off && !multi.band && !sideOn" class="mc-slbl" :class="`s${l.k}`" :x="l.last.x + 10" :y="l.ly + 4">{{ l.label }}</text>
      </template>
      <text v-for="t in multi.ticks" :key="t.x" class="mc-lbl" :x="t.x" :y="dim.h - 8" :text-anchor="t.x < 40 ? 'start' : t.x > multi.xEnd - 40 ? 'end' : 'middle'">{{ t.t }}</text>
    </svg>
    <svg v-else-if="bars" :viewBox="`0 0 ${dim.w} ${dim.h}`" role="img" :aria-label="chart.aria || 'Verloop'">
      <defs><pattern :id="`hatch-${uid}`" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="2" height="5" class="mc-hatch" /></pattern></defs>
      <template v-for="(b, i) in bars.items" :key="i">
        <rect class="mc-bar" :class="{ hot: b.hot }" :x="b.x" :width="b.w" :y="dim.h - B - b.h" :height="Math.max(b.h, 1.5)" rx="2" />
        <rect v-if="b.eh" class="mc-extra" :x="b.x" :width="b.w" :y="dim.h - B - b.h - b.eh" :height="b.eh" rx="2" :fill="`url(#hatch-${uid})`" />
      </template>
      <text class="mc-lbl" :x="sideOn ? L + 4 : dim.w - gut + 6" :y="T + 4">{{ sideOn ? `max ${bars.max}` : bars.max }}</text>
      <text v-for="t in bars.ticks" :key="t.x" class="mc-lbl" :x="t.x" :y="dim.h - 8" :text-anchor="t.x < 40 ? 'start' : 'end'">{{ t.t }}</text>
    </svg>
    <div v-else-if="gauge" class="mc-gauge" :style="{ paddingRight: gut + 'px', paddingLeft: L + 'px' }" role="img" :aria-label="chart.aria || `Waarde ${gauge.val}`">
      <div class="mc-gval"><b>{{ gauge.val }}</b><span v-if="gauge.nextVal" class="mc-gnext">wordt {{ gauge.nextVal }}</span></div>
      <div class="mc-gtrack">
        <span v-if="gauge.band" class="mc-gband" :style="{ left: gauge.band[0] + '%', right: (100 - gauge.band[1]) + '%' }"></span>
        <span class="mc-gm now" :style="{ left: gauge.now + '%' }"></span>
        <span v-if="gauge.next != null" class="mc-gm next" :style="{ left: gauge.next + '%' }"></span>
      </div>
      <div class="mc-gaxis"><span v-for="t in gauge.ticks" :key="t.t" :style="{ left: t.left + '%' }">{{ t.t }}</span></div>
    </div>
    <div v-else-if="chart.kind === 'zones'" class="mc-zones" :style="{ paddingRight: gut + 'px', paddingLeft: L + 'px' }" role="img" :aria-label="chart.aria || 'Tijd per zone'">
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
    <figcaption v-if="chart.caption && (line || bars || multi || gauge || !['line', 'multi', 'gauge', 'bars'].includes(chart.kind))">{{ chart.caption }}</figcaption>
  </figure>
</template>

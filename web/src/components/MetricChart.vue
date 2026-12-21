<script setup>
// Grote grafiek in de uitleg van een cijfer.
// chart.kind: 'line' (values, labels, band [lo,hi] + bandLabel, refs [{v,label}], warn [{v,label}], fmt), 'bars' (values, labels, hot: vanaf index),
// 'zones' (items [{label,pct,hot}]), 'progress' (pct, label).
import { computed } from 'vue'
const props = defineProps({ chart: { type: Object, required: true } })
const W = 600, H = 220, L = 8, R = 56, T = 14, B = 28

const line = computed(() => {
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
  if (c.kind === 'bars') out.push({ k: 'data', t: c.dataLabel || 'vorige weken' }, { k: 'nowbar', t: c.nowLabel || 'deze week' })
  if (c.kind === 'zones') out.push({ k: 'goodbar', t: 'rustig: je basis' }, { k: 'databar', t: 'stevig' }, { k: 'warnbar', t: 'zwaar: vraagt herstel' })
  return out
})
const bars = computed(() => {
  const c = props.chart; if (c.kind !== 'bars') return null
  const max = Math.max(...c.values, 1), n = c.values.length, bw = (W - L - R) / n
  return { items: c.values.map((val, i) => ({ x: L + i * bw + 1, w: Math.max(bw - 2, 1), h: val / max * (H - T - B), hot: i >= (c.hot ?? n) })),
    ticks: [0, n - 1].map(i => ({ x: L + i * bw + bw / 2, t: c.labels?.[i] || '' })), max: Math.round(max) }
})
</script>

<template>
  <figure class="mchart">
    <svg v-if="line" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="chart.aria || 'Verloop'">
      <rect v-if="line.band" class="mc-band" :x="L" :width="W - L - R" :y="line.band.y" :height="line.band.h" />
      <text v-if="line.band" class="mc-lbl" :x="W - R + 6" :y="line.band.y + 4">{{ line.band.hi }}</text>
      <text v-if="line.band" class="mc-lbl" :x="W - R + 6" :y="line.band.y + line.band.h + 4">{{ line.band.lo }}</text>
      <g v-for="r in line.refs" :key="r.label">
        <line class="mc-ref" :x1="L" :x2="W - R" :y1="r.y" :y2="r.y" />
        <text class="mc-lbl" :x="W - R + 6" :y="r.y + 4">{{ r.label }}</text>
      </g>
      <g v-for="r in line.warn" :key="'w' + r.label">
        <line class="mc-warn" :x1="L" :x2="W - R" :y1="r.y" :y2="r.y" />
        <text class="mc-lbl warn" :x="W - R + 6" :y="r.y + 4">{{ r.label }}</text>
      </g>
      <path class="mc-line" :d="line.d" />
      <circle v-for="p in line.pts" :key="p.i" class="mc-dot" :class="{ last: p === line.last }" :cx="p.x" :cy="p.y" :r="p === line.last ? 5 : 2.5" />
      <text class="mc-val" :x="line.last.x - 8" :y="line.last.y - 10" text-anchor="end">{{ line.fmt(line.last.val) }}</text>
      <text v-for="t in line.ticks" :key="t.x" class="mc-lbl" :x="t.x" :y="H - 8" :text-anchor="t.x < 40 ? 'start' : t.x > W - R - 40 ? 'end' : 'middle'">{{ t.t }}</text>
    </svg>
    <svg v-else-if="bars" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="chart.aria || 'Verloop'">
      <rect v-for="(b, i) in bars.items" :key="i" class="mc-bar" :class="{ hot: b.hot }" :x="b.x" :width="b.w" :y="H - B - b.h" :height="Math.max(b.h, 1.5)" rx="2" />
      <text class="mc-lbl" :x="W - R + 6" :y="T + 4">{{ bars.max }}</text>
      <text v-for="t in bars.ticks" :key="t.x" class="mc-lbl" :x="t.x" :y="H - 8" :text-anchor="t.x < 40 ? 'start' : 'end'">{{ t.t }}</text>
    </svg>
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
    <figcaption v-if="chart.caption && (line || bars || chart.kind !== 'line')">{{ chart.caption }}</figcaption>
  </figure>
</template>

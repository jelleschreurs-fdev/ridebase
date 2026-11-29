<script setup>
// Training: eerst de week van de gekozen rit, dan die rit over de volle breedte,
// dan alle weken van de periode, dichtgeklapt tot je er een openklapt.
import { ref, computed, watch } from 'vue'
import { store, focusRows, focusRow, setFocus } from '../store.js'
import { fmtDur, fmtKm } from '../lib/format.js'
import { periodTotals, weekGroups, weekSummary, isThisWeek } from '../lib/training.js'
import RideHero from '../components/RideHero.vue'
import WeekStrip from '../components/WeekStrip.vue'
import ActivityDetail from '../components/ActivityDetail.vue'

const rows = computed(() => [...focusRows()].reverse())
const totals = computed(() => periodTotals(rows.value, store.body))
const weeks = computed(() => weekGroups(rows.value, store.body, store.gear, { from: store.from, to: store.to }))
const withRides = computed(() => weeks.value.filter(w => w.n))
const max = computed(() => Math.max(1, ...weeks.value.flatMap(w => w.days.map(d => d.load + d.est))))

// de getoonde week volgt de gekozen rit
const current = computed(() => {
  const k = focusRow()?.key
  return weeks.value.find(w => w.lines.some(l => l.key === k)) || withRides.value[0] || null
})
const at = computed(() => withRides.value.findIndex(w => w.key === current.value?.key))
const prev = computed(() => withRides.value[at.value + 1]?.key || null)
const next = computed(() => at.value > 0 ? withRides.value[at.value - 1].key : null)
function goWeek (key) { const w = weeks.value.find(x => x.key === key); if (w?.lines.length) setFocus(w.lines[0].key) }

// lijst: de huidige week open, de rest dicht; wat je zelf openklapt blijft open
const open = ref(new Set())
watch(() => current.value?.key, k => { if (k) open.value = new Set([k]) }, { immediate: true })
function toggle (k) { const s = new Set(open.value); s.has(k) ? s.delete(k) : s.add(k); open.value = s }
function pick (key) { setFocus(key); document.getElementById('ride')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
const mini = v => `${Math.max((v / max.value) * 100, v ? 8 : 0).toFixed(0)}%`
import PeriodPicker from '../components/PeriodPicker.vue'
</script>

<template>
  <div class="page-head"><h1>Training</h1>
    <div class="ph-side"><p>{{ totals.n }} activiteiten · {{ fmtDur(totals.dur) || '0 min' }} · {{ fmtKm(totals.km) || '0 km' }}</p><PeriodPicker /></div></div>

  <template v-if="current">
    <WeekStrip :week="current" :max="max" :prev="prev" :next="next" @go="goWeek" />
    <section id="ride" class="stage wide" aria-label="Gekozen rit"><RideHero wide /></section>
    <ActivityDetail />
  </template>

  <section class="section" aria-labelledby="weeks-h">
    <h2 id="weeks-h">Alle weken</h2>
    <div v-if="!store.plan" class="card empty-card"><h3>Ritten worden gelezen…</h3></div>
    <div v-else-if="!rows.length" class="card empty-card"><h3>Geen activiteiten in deze periode</h3><p>Kies bovenaan een langere periode.</p></div>
    <ul v-else class="weeks">
      <li v-for="w in weeks" :key="w.key" class="card wk-item" :class="{ none: !w.n }">
        <button type="button" class="wk-row" :disabled="!w.n" :aria-expanded="w.n ? open.has(w.key) : undefined" @click="toggle(w.key)">
          <span class="wk-row-t"><b>Week {{ w.week }}<small v-if="isThisWeek(w)" class="wk-now">deze week</small></b><span>{{ w.range }}</span></span>
          <span class="wk-row-s">{{ weekSummary(w) }}</span>
          <span class="wk-mini" aria-hidden="true"><i v-for="d in w.days" :key="d.date" :style="{ height: mini(d.load + d.est) }" :class="{ est: d.est && !d.load }"></i></span>
          <span class="wk-row-l"><b>{{ w.n ? w.load + w.est : '–' }}</b><span v-if="w.n">belasting</span></span>
          <svg v-if="w.n" class="chev" :class="{ up: open.has(w.key) }" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 5l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
        <ul v-if="w.n && open.has(w.key)" class="wk-rides">
          <li v-for="l in w.lines" :key="l.key">
            <button type="button" class="wk-ride" :class="{ focus: l.key === store.focusKey }" :aria-current="l.key === store.focusKey ? 'true' : undefined" @click="pick(l.key)">
              <span class="wr-when">{{ l.day }} <small>{{ l.time }}</small></span>
              <span class="wr-name"><i v-if="l.bike" class="bk-dot" :style="{ background: l.color }"></i>{{ l.name }}<small v-if="l.bike">{{ l.bike.name }}</small></span>
              <span class="wr-num">{{ l.dur }}</span>
              <span class="wr-num hide-s">{{ l.km }}</span>
              <span class="wr-num hide-s">{{ l.w }}</span>
              <span class="wr-load">{{ l.load }}</span>
            </button>
          </li>
        </ul>
      </li>
    </ul>
  </section>
</template>

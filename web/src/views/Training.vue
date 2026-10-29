<script setup>
// Training: de gekozen rit, je belasting en alle ritten van de periode met hun fiets.
import { computed } from 'vue'
import { store, focusRows, setFocus } from '../store.js'
import { fmtDur, fmtKm, fmtW, fmtHr, sportName, isRun, estimateFor } from '../lib/format.js'
import { rideBike, rideGear } from '../lib/gear.js'
import { lookOf } from '../lib/bikeArt.js'
import RideHero from '../components/RideHero.vue'
import LoadCard from '../components/LoadCard.vue'

const rows = computed(() => [...focusRows()].reverse())
const totals = computed(() => {
  const rs = rows.value
  const sum = f => rs.reduce((a, r) => a + (f(r) || 0), 0)
  return { n: rs.length, dur: sum(r => r.duration_s || r.garmin?.duration_s), km: sum(r => r.distance_m || r.garmin?.distance_m),
    load: Math.round(sum(r => r.garmin?.training_load || estimateFor(store.body, r.key))) }
})
const line = r => {
  const g = r.garmin || {}, bk = isRun(r) ? null : rideBike(r, store.gear), w = rideGear(r, store.gear)?.weather
  const est = estimateFor(store.body, r.key)
  return { name: r.kind === 'local' ? sportName(r) : (g.name || g.type || 'Activiteit'), date: new Date(r.start).toLocaleDateString('nl-BE', { weekday: 'short', day: 'numeric', month: 'short' }),
    dur: fmtDur(r.duration_s || g.duration_s) || '–', km: fmtKm(r.distance_m || g.distance_m) || '–', w: fmtW(r.avg_power || g.avg_power) || '–', hr: fmtHr(r.avg_hr || g.avg_hr) || '–',
    load: g.training_load ? Math.round(g.training_load) : est ? `±${est}` : '–', bike: bk, color: bk ? lookOf(bk).frame : null,
    wx: w ? [w.temp_c != null ? `${Math.round(w.temp_c)}°` : null, w.wet ? 'nat' : null].filter(Boolean).join(' ') : '' }
}
function open (r) { setFocus(r.key); window.scrollTo({ top: 0, behavior: 'smooth' }) }
</script>

<template>
  <div class="page-head"><h1>Training</h1>
    <p>{{ totals.n }} activiteiten · {{ fmtDur(totals.dur) || '0 min' }} · {{ fmtKm(totals.km) || '0 km' }}<template v-if="totals.load"> · load {{ totals.load }}</template></p></div>
  <section class="stage">
    <RideHero :show-upload="false" />
    <div class="side-col"><LoadCard /></div>
  </section>
  <section class="section">
    <h2>Ritten in deze periode</h2>
    <div class="card tscroll">
      <table v-if="rows.length" class="rtable">
        <thead><tr><th>Datum</th><th>Activiteit</th><th class="num">Duur</th><th class="num hide-s">Afstand</th><th class="num">Vermogen</th><th class="num hide-s">Hartslag</th><th class="num">Load</th><th class="hide-s">Fiets</th><th class="hide-s">Weer</th></tr></thead>
        <tbody>
          <tr v-for="r in rows" :key="r.key" :class="{ focus: r.key === store.focusKey }" tabindex="0" @click="open(r)" @keydown.enter="open(r)">
            <template v-for="l in [line(r)]" :key="r.key">
              <td class="sub">{{ l.date }}</td><td>{{ l.name }}</td><td class="num">{{ l.dur }}</td><td class="num hide-s">{{ l.km }}</td>
              <td class="num">{{ l.w }}</td><td class="num hide-s">{{ l.hr }}</td><td class="num">{{ l.load }}</td>
              <td class="hide-s"><span v-if="l.bike" class="bk"><i :style="{ background: l.color }"></i>{{ l.bike.name }}</span></td>
              <td class="hide-s sub">{{ l.wx }}</td>
            </template>
          </tr>
        </tbody>
      </table>
      <div v-else class="empty-card"><h3>Geen activiteiten</h3><p>Kies een andere periode bovenaan.</p></div>
    </div>
  </section>
</template>

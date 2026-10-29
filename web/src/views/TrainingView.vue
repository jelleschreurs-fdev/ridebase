<script setup>
// Training: de gekozen rit, je belasting en alle ritten van de periode met hun fiets.
import { computed } from 'vue'
import { store, focusRows, setFocus } from '../store.js'
import { fmtDur, fmtKm } from '../lib/format.js'
import { periodTotals, activityRow } from '../lib/training.js'
import RideHero from '../components/RideHero.vue'
import LoadCard from '../components/LoadCard.vue'

const rows = computed(() => [...focusRows()].reverse())
const totals = computed(() => periodTotals(rows.value, store.body))
const lines = computed(() => rows.value.map(r => activityRow(r, store.body, store.gear)))
function open (key) { setFocus(key); window.scrollTo({ top: 0, behavior: 'smooth' }) }
</script>

<template>
  <div class="page-head"><h1>Training</h1>
    <p>{{ totals.n }} activiteiten · {{ fmtDur(totals.dur) || '0 min' }} · {{ fmtKm(totals.km) || '0 km' }}<template v-if="totals.load"> · load {{ totals.load }}</template></p></div>
  <section class="stage">
    <RideHero />
    <div class="side-col"><LoadCard /></div>
  </section>
  <section class="section">
    <h2>Ritten in deze periode</h2>
    <div class="card tscroll">
      <!-- gsm: een lijst; elke rij één tik -->
      <ul v-if="rows.length" class="mlist m-only" aria-label="Ritten">
        <li v-for="l in lines" :key="l.key">
          <button type="button" class="mrow" :class="{ focus: l.key === store.focusKey }" @click="open(l.key)">
            <span class="mr-main"><b>{{ l.name }}</b><span>{{ l.date }} · {{ l.dur }}<template v-if="l.km !== '–'"> · {{ l.km }}</template><template v-if="l.w !== '–'"> · {{ l.w }}</template></span>
              <span v-if="l.bike || l.wx" class="mr-sub"><i v-if="l.bike" class="bk-dot" :style="{ background: l.color }"></i>{{ l.bike?.name }}<template v-if="l.bike && l.wx"> · </template>{{ l.wx }}</span></span>
            <span class="mr-side"><b>{{ l.load }}</b><span>load</span></span>
          </button>
        </li>
      </ul>
      <table v-if="rows.length" class="rtable d-only">
        <thead><tr><th>Datum</th><th>Activiteit</th><th class="num">Duur</th><th class="num hide-s">Afstand</th><th class="num">Vermogen</th><th class="num hide-s">Hartslag</th><th class="num">Load</th><th class="hide-s">Fiets</th><th class="hide-s">Weer</th></tr></thead>
        <tbody>
          <tr v-for="l in lines" :key="l.key" :class="{ focus: l.key === store.focusKey }" tabindex="0" @click="open(l.key)" @keydown.enter="open(l.key)">
            <td class="sub">{{ l.date }}</td><td>{{ l.name }}</td><td class="num">{{ l.dur }}</td><td class="num hide-s">{{ l.km }}</td>
            <td class="num">{{ l.w }}</td><td class="num hide-s">{{ l.hr }}</td><td class="num">{{ l.load }}</td>
            <td class="hide-s"><span v-if="l.bike" class="bk"><i :style="{ background: l.color }"></i>{{ l.bike.name }}</span></td>
            <td class="hide-s sub">{{ l.wx }}</td>
          </tr>
        </tbody>
      </table>
      <div v-else-if="!store.plan" class="empty-card"><h3>Ritten worden gelezen…</h3></div>
      <div v-else class="empty-card"><h3>Geen activiteiten in deze periode</h3><p>Kies bovenaan een langere periode.</p></div>
    </div>
  </section>
</template>

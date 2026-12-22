<script setup>
// Belasting als MetricBoard: bovenaan de belasting per dag over 4 weken, eronder de tegels
// (laatste 7 dagen en de verhouding met je gewone week); klik op een tegel voor grafiek en uitleg.
import { ref, computed } from 'vue'
import { store } from '../store.js'
import { narrow } from '../composables/narrow.js'
import { insight } from '../lib/insight.js'
import MoreToggle from './MoreToggle.vue'
import MetricBoard from './MetricBoard.vue'
import CardHead from './CardHead.vue'
import StatusDot from './StatusDot.vue'

const b = computed(() => store.body)
const hasLoad = computed(() => b.value?.series.some(x => x.load || x.missing))
const fmtR = v => v.toFixed(2).replace('.', ',')
const day = d => new Date(d).toLocaleDateString('nl-BE', { day: 'numeric', month: 'short' })
const extra = computed(() => b.value.acute_full - b.value.acute)
const moved = computed(() => b.value.ratio_full != null && b.value.ratio != null && Math.abs(b.value.ratio_full - b.value.ratio) > 0.01)
const ratioWord = v => v < 0.8 ? 'Lichter' : v <= 1.3 ? 'In balans' : v <= 1.5 ? 'Zwaarder' : 'Veel zwaarder'

// één staafgrafiek, gedeeld door het overzicht en de tegel "laatste 7 dagen"
const bars = caption => ({
  kind: 'bars', values: b.value.series.map(d => d.load), extra: b.value.series.map(d => d.missing), labels: b.value.series.map(d => day(d.date)),
  hot: b.value.series.length - 7, nowLabel: 'deze week (laatste 7 dagen)', dataLabel: 'de 3 weken ervoor', extraLabel: 'ontbreekt in Garmin (schatting)',
  caption, aria: 'Belasting per dag, 28 dagen',
})
const overview = computed(() => hasLoad.value ? bars(b.value.series.some(d => d.missing) ? 'Gearceerd: ritten die nog niet in Garmin staan, geschat uit je eigen gegevens.' : '') : null)
const tiles = computed(() => {
  const x = b.value; if (!hasLoad.value) return []
  // "+x na uploaden" past niet in de smalle tegel naast de grafiek: dat staat als advies onder de grafiek
  const acute = insight('load_acute', { v: x.acute })
  const out = [{ id: 'load_acute', k: 'Laatste 7 dagen', v: x.acute, u: 'punten', s: null,
    ins: extra.value > 0 ? { ...acute, tone: 'b', kort: `Nog ${extra.value} punten erbij na het uploaden van ontbrekende ritten` } : acute, chart: bars('Belasting per dag; de laatste 7 dagen (blauw) tellen op tot dit getal.') }]
  if (x.ratio != null) out.push({ id: 'load_ratio', k: 'Tegenover 4 weken', v: fmtR(x.ratio), u: '', s: [ratioWord(x.ratio), insight('load_ratio', { v: x.ratio })?.tone || 'ok'],
    ins: insight('load_ratio', { v: x.ratio }),
    chart: { kind: 'gauge', value: x.ratio, next: moved.value ? x.ratio_full : null, band: [0.8, 1.3], min: 0.4, max: 1.8, fmt: fmtR,
      bandLabel: 'gezond (0,8 tot 1,3)', nowLabel: 'nu in Garmin', nextLabel: 'na uploaden',
      caption: 'Deze week gedeeld door je gemiddelde week van de laatste 4 weken. 1 betekent: even zwaar als gewoonlijk.', aria: `Verhouding ${fmtR(x.ratio)}, gezond tussen 0,8 en 1,3` } })
  return out
})
// gsm: eerst de belangrijkste opmerking, de rest op vraag
const open = ref(false)
const notes = computed(() => !narrow.value || open.value ? b.value.notes : [b.value.notes.find(n => n.level === 'warn') || b.value.notes[0]].filter(Boolean))
</script>

<template>
  <section class="card" aria-labelledby="load-h">
    <CardHead title="Belasting" hid="load-h" :sub="b?.source === 'personal_api' ? 'via Garmin Personal API' : ''" />
    <div v-if="!b" class="body-empty">{{ store.plan ? 'Belasting kon niet berekend worden.' : 'Wordt berekend…' }}</div>
    <div v-else-if="!hasLoad" class="body-empty">Geen trainingsbelasting gevonden. Die komt uit Garmin: koppel de Personal API om ze te zien.
      <button class="btn ghost" @click="store.dialog = { kind: 'connect', tab: 'key' }">Key instellen</button></div>
    <template v-else>
      <MetricBoard side :tiles="tiles" :overview="overview" overview-title="Per dag, laatste 4 weken" />
      <div v-if="b.notes.length" class="card-sec card-notes">
        <h3 class="mb-advice-h">Opmerkingen</h3>
        <ul class="notes"><li v-for="n in notes" :key="n.text"><StatusDot :tone="n.level === 'warn' ? 'w' : 'b'" /><span>{{ n.text }}</span></li></ul>
        <MoreToggle v-if="narrow && b.notes.length > 1" :open="open" more="Alle opmerkingen" less="Minder tonen" @toggle="open = !open" />
      </div>
    </template>
  </section>
</template>

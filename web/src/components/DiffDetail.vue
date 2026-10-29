<script setup>
import { computed } from 'vue'
import { store, mark } from '../store.js'
import { SELECTABLE, SOURCE, fmtTime, fmtDur, fmtKm, fmtW, fmtHr, lineType, estimateFor } from '../lib/format.js'

const props = defineProps({ r: { type: Object, required: true } })
const g = computed(() => props.r.garmin)
const t = computed(() => lineType(props.r))
const est = computed(() => estimateFor(store.body, props.r.key))
const rows = computed(() => {
  const x = props.r, gg = g.value
  return [
    ['Start', x.start && fmtTime(x.start), gg && fmtTime(gg.start)], ['Duur', fmtDur(x.duration_s), gg && fmtDur(gg.duration_s)],
    ['Afstand', fmtKm(x.distance_m), gg && fmtKm(gg.distance_m)], ['Gem. vermogen', fmtW(x.avg_power), gg && fmtW(gg.avg_power)],
    ['Gem. hartslag', fmtHr(x.avg_hr), gg && fmtHr(gg.avg_hr)],
  ].map(([k, a, b]) => ({ k, a, b, differs: !!gg && a !== b && !!(a || b) }))
})
const extra = computed(() => [['Genorm. vermogen', fmtW(props.r.np)], ['Max. vermogen', fmtW(props.r.max_power)],
  ['Calorieën', props.r.calories ? `${props.r.calories} kcal` : null], ['Hoogtemeters', props.r.ascent_m != null ? `${Math.round(props.r.ascent_m)} m` : null]].filter(x => x[1]))
const why = computed(() => {
  const x = props.r, gg = g.value, det = x.ledger?.detail
  return {
    new: 'Geen activiteit in Garmin Connect met dezelfde starttijd of overlappende duur. Selecteer de rit om hem te uploaden.' + (est.value ? ' De geschatte belasting komt uit je eigen ritten in Garmin, per minuut gerekend.' : ''),
    failed: `De vorige upload mislukte${det ? `: ${det}` : '.'} Selecteer om opnieuw te proberen.`,
    exported: `Klaargezet als bestand${det ? `: ${det}` : '.'} Importeer het in Garmin Connect en markeer het daarna hier.`,
    ctx: x.state === 'garmin_device' ? 'Dit bestand komt van een Garmin-toestel en staat dus al in Garmin Connect.' : 'Zelfde starttijd (binnen 2 minuten). Wordt niet opnieuw geüpload.',
    overlap: 'De starttijd verschilt, maar de ritten overlappen minstens voor de helft in tijd. Waarschijnlijk dezelfde rit, opgenomen door een ander toestel. Wordt niet geüpload.',
    done: `Geüpload${x.ledger?.updated ? ` op ${new Date(x.ledger.updated).toLocaleString('nl-BE', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}. ` + ({
      verified: 'Garmin bevestigt dat de rit er staat' + (gg?.training_load ? `, met een trainingsbelasting van ${Math.round(gg.training_load)}.` : '.'),
      no_load: 'De rit staat in Garmin, maar Garmin berekende geen trainingsbelasting. Hij telt dus niet mee in je trainingsstatus. Garmin doet dat meestal alleen voor bestanden van een Garmin-toestel of een erkende partner.',
    }[x.verify] || ''),
    unverified: 'De upload slaagde, maar de rit staat nog niet in je Garmin-activiteiten. Garmin verwerkt imports soms met vertraging. Vergelijk straks opnieuw. Blijft hij weg, zet hem dan terug en probeer opnieuw.',
    ignored: 'Je koos om deze rit niet te uploaden.',
    garmin_only: 'Staat in Garmin Connect zonder lokaal bestand, bijvoorbeeld een loop- of zwemsessie van je horloge.',
  }[t.value]
})
const acts = computed(() => {
  const x = props.r, a = []
  if (x.kind !== 'local') return a
  if (SELECTABLE.includes(x.state)) a.push(['ignore', 'Negeren'])
  if (x.state === 'exported') a.push(['uploaded', 'Ik heb hem geïmporteerd'])
  if (['ignored', 'done', 'failed', 'exported', 'unverified'].includes(x.state) && x.ledger) a.push(['reset', 'Terugzetten'])
  return a
})
</script>

<template>
  <div class="detail">
    <table v-if="r.kind === 'local'">
      <thead><tr><th></th><th>{{ SOURCE[r.source] || '' }} <span class="mono">{{ r.file || '' }}</span></th><th v-if="g">Garmin Connect</th></tr></thead>
      <tbody>
        <tr v-for="x in rows" :key="x.k"><th>{{ x.k }}</th>
          <td :class="{ 'diff-a': x.differs && x.a }"><span v-if="x.differs && x.a">{{ x.a }}</span><template v-else>{{ x.a || '–' }}</template>
            <span v-if="x.k === 'Gem. vermogen' && r.avg_power_missing" style="font-family:var(--sans);color:var(--muted)"> aangevuld</span></td>
          <td v-if="g" :class="{ 'diff-b': x.differs && x.b }"><span v-if="x.differs && x.b">{{ x.b }}</span><template v-else>{{ x.b || '–' }}</template></td></tr>
        <tr v-for="[k, v] in extra" :key="k"><th>{{ k }}</th><td>{{ v }}</td><td v-if="g"></td></tr>
        <tr><th>Trainingsbelasting</th>
          <td><template v-if="est">±{{ est }} <span style="font-family:var(--sans);color:var(--muted)">schatting</span></template><template v-else>–</template></td>
          <td v-if="g"><template v-if="g.training_load">{{ Math.round(g.training_load) }}</template><span v-else-if="r.verify === 'no_load'" style="color:var(--warn)">geen</span><template v-else>–</template></td></tr>
      </tbody>
    </table>
    <p class="why">{{ why }}</p>
    <div v-if="acts.length" class="acts"><button v-for="[a, l] in acts" :key="a" class="btn ghost" @click.stop="mark(r.key, a)">{{ l }}</button></div>
  </div>
</template>

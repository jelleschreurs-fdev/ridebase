<script setup>
import { computed } from 'vue'
import { store, mark } from '../store.js'
import { SOURCE, fmtTime, fmtDur, fmtKm, fmtW, fmtHr, estimateFor } from '../lib/format.js'
import { detailWhy, detailActions } from '../lib/sync.js'

const props = defineProps({ r: { type: Object, required: true } })
const g = computed(() => props.r.garmin)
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
const why = computed(() => detailWhy(props.r, store.body))
const acts = computed(() => detailActions(props.r))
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

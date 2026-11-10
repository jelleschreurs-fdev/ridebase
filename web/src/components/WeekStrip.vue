<script setup>
// De week van de gekozen rit: zeven dagen met hun belasting, de totalen en waar Garmin iets mist.
// Een dag met een rit is aanklikbaar en opent die rit hieronder.
import { computed } from 'vue'
import { store, setFocus } from '../store.js'
import { fmtDur } from '../lib/format.js'
import { weekSummary } from '../lib/training.js'

const props = defineProps({
  week: { type: Object, required: true },
  max: { type: Number, default: 1 },          // hoogste dagbelasting over de getoonde weken: zelfde schaal
  prev: { type: String, default: null },      // sleutel van de vorige week met ritten
  next: { type: String, default: null },
})
const emit = defineEmits(['go'])
const today = new Date().toISOString().slice(0, 10)
const h = v => `${Math.max((v / props.max) * 100, v ? 6 : 0).toFixed(1)}%`
const focusDay = computed(() => props.week.days.find(d => d.keys.includes(store.focusKey))?.date)
function pick (d) { if (d.keys.length) setFocus(d.keys[d.keys.length - 1]) }
const dayLabel = d => {
  const parts = [`${d.label} ${d.num}`]
  if (!d.keys.length) parts.push('geen activiteit')
  else parts.push(`${d.keys.length} ${d.keys.length === 1 ? 'activiteit' : 'activiteiten'}`, `belasting ${d.load + d.est}${d.est ? ', waarvan ' + d.est + ' geschat' : ''}`)
  return parts.join(', ')
}
</script>

<template>
  <section class="card week" :aria-label="`Week ${week.week}`">
    <div class="week-head">
      <button type="button" class="wk-nav" :disabled="!prev" aria-label="Vorige week" @click="emit('go', prev)">‹</button>
      <div class="wk-title">
        <h2>Week {{ week.week }} <span>{{ week.range }}</span></h2>
        <p>{{ weekSummary(week) }}</p>
      </div>
      <button type="button" class="wk-nav" :disabled="!next" aria-label="Volgende week" @click="emit('go', next)">›</button>
      <div class="wk-load" :title="week.est ? 'Garmin-belasting plus een schatting voor ritten die nog niet in Garmin staan' : 'Belasting volgens Garmin'">
        <b>{{ week.load + week.est }}</b><span>belasting</span>
        <em v-if="week.est">waarvan {{ week.est }} geschat</em>
      </div>
    </div>
    <ol class="wk-days">
      <li v-for="d in week.days" :key="d.date">
        <button type="button" class="wk-day" :class="{ on: d.date === focusDay, today: d.date === today, empty: !d.keys.length }"
          :disabled="!d.keys.length" :aria-label="dayLabel(d)" :aria-pressed="d.date === focusDay" @click="pick(d)">
          <span class="wk-bar" aria-hidden="true">
            <i v-if="d.est" class="est" :style="{ height: h(d.est) }"></i>
            <i v-if="d.load" :style="{ height: h(d.load) }"></i>
          </span>
          <span class="wk-n" aria-hidden="true">{{ d.load + d.est || '' }}</span>
          <span class="wk-l" aria-hidden="true">{{ d.label }} <small>{{ d.num }}</small></span>
          <span class="wk-dots" aria-hidden="true"><i v-for="k in d.keys" :key="k"></i></span>
        </button>
      </li>
    </ol>
    <p v-if="week.est" class="wk-note"><i aria-hidden="true"></i>Gestreept: geschatte belasting van ritten die nog niet in Garmin staan.</p>
    <p v-if="week.n" class="sr-only">Totaal {{ fmtDur(week.dur) }}.</p>
  </section>
</template>

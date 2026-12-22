<script setup>
import { ref, computed } from 'vue'
import { store } from '../store.js'
import { narrow } from '../composables/narrow.js'
import MoreToggle from './MoreToggle.vue'
import { insight } from '../lib/insight.js'
import InfoBtn from './InfoBtn.vue'
import MetricFocus from './MetricFocus.vue'
import CardHead from './CardHead.vue'
import StatusDot from './StatusDot.vue'
const focus = ref(null)
const tog = id => { focus.value = focus.value === id ? null : id }
const ins = computed(() => b.value ? { load_acute: insight('load_acute', { v: b.value.acute }), load_ratio: insight('load_ratio', { v: b.value.ratio }) } : {})
function metricOf (id) {
  const x = b.value, ratio = id === 'load_ratio'
  return { item: ins.value[id],
    value: ratio ? fmtR(x.ratio) : x.acute, unit: ratio ? '' : 'laatste 7 dagen',
    chart: { kind: 'bars', values: x.series.map(d => d.load + d.missing), labels: x.series.map(d => day(d.date)), hot: x.series.length - 7, nowLabel: 'deze week (laatste 7 dagen)', dataLabel: 'de 3 weken ervoor',
      caption: ratio ? 'Belasting per dag over 4 weken. Blauw is deze week, die Ridebase vergelijkt met het gemiddelde van de 4 weken.' : 'Belasting per dag over 4 weken; blauw is deze week. Ontbrekende ritten zijn meegeteld als schatting.', aria: 'Belasting per dag, 28 dagen' },
  }
}
const big = computed(() => focus.value && ins.value[focus.value] ? metricOf(focus.value) : null)
// gsm: eerst het getal en de verhouding; het verloop en alle opmerkingen op vraag
const open = ref(false)
const full = computed(() => !narrow.value || open.value)
const notes = computed(() => full.value ? b.value.notes : [b.value.notes.find(n => n.level === 'warn') || b.value.notes[0]].filter(Boolean))
const b = computed(() => store.body)
const hasLoad = computed(() => b.value?.series.some(x => x.load || x.missing))
const max = computed(() => Math.max(...b.value.series.map(x => x.load + x.missing), 1))
const extra = computed(() => b.value.acute_full - b.value.acute)
const scale = v => Math.min(Math.max((v - 0.4) / (1.8 - 0.4), 0), 1) * 100
const moved = computed(() => b.value.ratio_full != null && b.value.ratio != null && Math.abs(b.value.ratio_full - b.value.ratio) > 0.01)
const fmtR = v => v.toFixed(2).replace('.', ',')
const day = d => new Date(d).toLocaleDateString('nl-BE', { day: 'numeric', month: 'short' })
</script>

<template>
  <section class="card" aria-labelledby="load-h">
    <CardHead title="Belasting deze week" hid="load-h" :sub="b?.source === 'personal_api' ? 'via Garmin Personal API' : ''" />
    <div v-if="!b" class="body-empty">{{ store.plan ? 'Belasting kon niet berekend worden.' : 'Wordt berekend…' }}</div>
    <div v-else-if="!hasLoad" class="body-empty">Geen trainingsbelasting gevonden. Die komt uit Garmin: koppel de Personal API om ze te zien.
      <button class="btn ghost" @click="store.dialog = { kind: 'connect', tab: 'key' }">Key instellen</button></div>
    <div v-else class="load-body">
      <div class="big"><span class="n">{{ b.acute }}</span><span class="u">in Garmin, laatste 7 dagen</span>
        <InfoBtn v-if="ins.load_acute" label="Belasting laatste 7 dagen" :open="focus === 'load_acute'" @toggle="tog('load_acute')" />
        <span v-if="extra > 0" class="plus" title="Geschat op basis van je eigen ritten in Garmin">+{{ extra }} na uploaden</span></div>
      <MetricFocus v-if="big && focus === 'load_acute'" :m="big" class="in-body" @close="focus = null" />
      <template v-if="full && !focus">
      <div class="bars" role="img" aria-label="Belasting per dag over 28 dagen">
        <div v-for="(x, i) in b.series" :key="x.date" class="b" :class="{ wk: i >= 21 }" :title="`${day(x.date)}: ${Math.round(x.load)}${x.missing ? `, ±${Math.round(x.missing)} ontbreekt` : ''}`">
          <i v-if="x.load" :style="{ height: (x.load / max * 100).toFixed(1) + '%' }"></i>
          <i v-if="x.missing" class="miss" :style="{ height: Math.max(x.missing / max * 100, 6).toFixed(1) + '%' }"></i>
          <i v-if="!x.load && !x.missing" class="zero"></i>
        </div>
      </div>
      <div class="bars-axis"><span>4 weken geleden</span><span>vandaag</span></div>
      <div class="legend"><span><i style="background:var(--cobalt)"></i>deze week</span><span><i style="background:var(--ink);opacity:.8"></i>vorige weken</span>
        <span v-if="b.missing.length"><i style="background:repeating-linear-gradient(-45deg,var(--add) 0 2px,transparent 2px 4px);box-shadow:inset 0 0 0 1px var(--add)"></i>ontbreekt in Garmin (schatting)</span></div>
      </template>
      <div v-if="b.ratio != null" class="gauge load-sec">
        <div class="gauge-top"><span>Deze week tegenover het gemiddelde van 4 weken
          <InfoBtn v-if="ins.load_ratio" label="Verhouding van je belasting" :open="focus === 'load_ratio'" @toggle="tog('load_ratio')" /></span><b>{{ fmtR(b.ratio) }}<span v-if="moved" style="color:var(--add)"> wordt {{ fmtR(b.ratio_full) }}</span></b></div>
        <div class="track"><span class="band" :style="{ left: scale(0.8) + '%', right: (100 - scale(1.3)) + '%' }"></span>
          <span class="m now" :style="{ left: scale(b.ratio) + '%' }" title="Nu in Garmin"></span>
          <span v-if="moved" class="m full" :style="{ left: scale(b.ratio_full) + '%' }" title="Na uploaden"></span></div>
        <div class="track-axis"><span :style="{ left: scale(0.8) + '%' }">0,8</span><span :style="{ left: scale(1.3) + '%' }">1,3</span></div>
        <p v-if="ins.load_ratio?.kort" class="duid"><StatusDot :tone="ins.load_ratio.tone" />{{ ins.load_ratio.kort }}</p>
      </div>
      <MetricFocus v-if="big && focus === 'load_ratio'" :m="big" class="in-body" @close="focus = null" />
      <ul v-if="b.notes.length" class="notes load-sec"><li v-for="n in notes" :key="n.text"><StatusDot :tone="n.level === 'warn' ? 'w' : 'b'" /><span>{{ n.text }}</span></li></ul>
      <MoreToggle v-if="narrow" :open="open" more="Verloop van 4 weken" less="Minder tonen" @toggle="open = !open" />
    </div>
  </section>
</template>

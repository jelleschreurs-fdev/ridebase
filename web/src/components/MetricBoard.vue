<script setup>
// Bord voor een groep cijfers: bovenaan één grafiek, eronder de tegels, onderaan de uitleg.
// Zonder keuze toont de grafiek het overzicht (overview). Klik op een tegel: de grafiek toont alleen dat cijfer
// en de uitleg verschijnt onder de tegels. Nog eens klikken of "Alles tonen" gaat terug naar het overzicht.
// tiles:  [{ id, k, v, u, s, ins, chart }] — velden van MetricTile, plus de grafiek per cijfer.
// extras: [{ id, k, ins, chart? }] — onderdelen zonder tegel die je toch kan kiezen (via v-model:selected),
//         bv. de zones of een opmerking met uitleg elders in de kaart.
import { computed, ref, watch } from 'vue'
import MetricChart from './MetricChart.vue'
import MetricTile from './MetricTile.vue'
import MetricInfo from './MetricInfo.vue'
import StatusDot from './StatusDot.vue'
import AdviceList from './AdviceList.vue'

const props = defineProps({
  tiles: { type: Array, required: true },
  extras: { type: Array, default: () => [] },
  overview: { type: Object, default: null },
  overviewTitle: { type: String, default: 'Alles samen' },
  overviewSub: { type: String, default: '' },
  side: Boolean,   // tegels naast de grafiek, gestapeld in de rechterstrook (op smal scherm eronder)
})
const sel = defineModel('selected', { type: String, default: null })
const hov = ref(null)
const cur = computed(() => [...props.tiles, ...props.extras].find(t => t.id === sel.value && (t.chart || t.ins)) || null)
// inzoomen: staat het gekozen cijfer als reeks in het overzicht, dan blijft het dezelfde grafiek en zoomt die in
// (andere lijnen vervagen, de lijn schuift naar zijn eigen waarden). Anders de eigen grafiek van het cijfer.
const zooms = computed(() => !!cur.value?.chart && props.overview?.kind === 'multi' && cur.value.chart.kind === 'line' && props.overview.series.some(x => x.id === cur.value.id))
const chart = computed(() => {
  if (zooms.value) return { ...props.overview, focus: { ...cur.value.chart, id: cur.value.id } }
  return cur.value ? cur.value.chart : props.overview && { ...props.overview, hi: hov.value }
})
// kleur per cijfer als het overzicht meerdere lijnen heeft: de tegels werken dan ook als legende
const swatch = id => props.overview?.kind === 'multi' ? props.overview.series.findIndex(x => x.id === id) : -1
// met meer dan twee tegels ernaast wordt de grafiek hoger, zodat de gestapelde tegels geen leeg vak eronder laten
const chartSide = computed(() => chart.value && props.side ? { ...chart.value, side: true, tall: props.tiles.length > 2 } : chart.value)
const chartKey = computed(() => (zooms.value || !cur.value ? 'all' : sel.value))
// adviezen staan als apart blok onder de tegels, niet meer in de tegels zelf
const advice = computed(() => props.tiles.filter(t => t.ins?.kort))
const isExtra = computed(() => !!cur.value && !props.tiles.includes(cur.value))
const tog = id => { sel.value = sel.value === id ? null : id }
watch(() => [...props.tiles, ...props.extras].map(t => t.id).join(), () => {
  if (sel.value && ![...props.tiles, ...props.extras].some(t => t.id === sel.value)) sel.value = null
})
const uid = `mb-${Math.random().toString(36).slice(2, 8)}`
</script>

<template>
  <div class="mboard">
    <section v-if="chart || cur" class="mb-chart" :aria-labelledby="uid" aria-live="polite">
      <div class="mb-head">
        <div>
          <h3 :id="uid" class="mb-t">{{ cur ? cur.ins?.titel || cur.k : overviewTitle }}</h3>
          <p v-if="!cur && overviewSub" class="mb-sub">{{ overviewSub }}</p>
        </div>
        <button v-if="cur" type="button" class="btn ghost mb-back" @click="sel = null">{{ overview ? 'Alles tonen' : 'Sluiten' }}</button>
      </div>
      <p v-if="isExtra && cur.ins?.kort" class="duid big"><StatusDot :tone="cur.ins.tone" :text="cur.ins.kort" /></p>
      <div class="mb-plot" :class="{ 'has-side': side }">
        <MetricChart v-if="chart" :key="chartKey" :chart="chartSide" />
        <div v-if="side" class="mb-side" role="group" aria-label="Cijfers">
          <MetricTile v-for="t in tiles" :key="t.id" :compact="tiles.length > 2" :label="t.k" :value="t.v" :unit="t.u" :status="t.s" :swatch="swatch(t.id)"
            :info="!!(t.chart || t.ins?.wat)" :open="sel === t.id" @toggle="tog(t.id)"
            @mouseenter="hov = t.id" @mouseleave="hov = null" @focusin="hov = t.id" @focusout="hov = null" />
        </div>
      </div>
    </section>
    <div v-if="!side" class="tiles mb-tiles" :style="{ '--n': Math.min(tiles.length, 4) }" role="group" aria-label="Cijfers">
      <MetricTile v-for="t in tiles" :key="t.id" :label="t.k" :value="t.v" :unit="t.u" :status="t.s"
        :info="!!(t.chart || t.ins?.wat)" :open="sel === t.id" @toggle="tog(t.id)"
        @mouseenter="hov = t.id" @mouseleave="hov = null" @focusin="hov = t.id" @focusout="hov = null" />
    </div>
    <AdviceList title="Advies" selectable :selected="sel" @pick="tog"
      :items="advice.map(t => ({ id: t.id, tone: t.ins.tone, label: t.k, text: t.ins.kort }))" />
    <slot name="after" />
    <div v-if="cur?.ins" class="mb-info"><MetricInfo :item="cur.ins" /></div>
  </div>
</template>

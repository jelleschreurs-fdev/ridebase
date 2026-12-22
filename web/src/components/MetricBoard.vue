<script setup>
// Bord voor een groep cijfers: bovenaan één grafiek, eronder de tegels, onderaan de uitleg.
// Zonder keuze toont de grafiek alles samen (overview). Klik op een tegel: de grafiek toont alleen dat cijfer
// en de uitleg verschijnt onder de tegels. Nog eens klikken of "Alles tonen" gaat terug naar het overzicht.
// tiles: [{ id, k, v, u, s, ins, chart }] — dezelfde velden als MetricTile, plus de grafiek per cijfer.
import { computed, ref, watch } from 'vue'
import MetricChart from './MetricChart.vue'
import MetricTile from './MetricTile.vue'
import MetricInfo from './MetricInfo.vue'

const props = defineProps({
  tiles: { type: Array, required: true },
  overview: { type: Object, default: null },
  overviewTitle: { type: String, default: 'Alles samen' },
  overviewSub: { type: String, default: '' },
})
const sel = ref(null), hov = ref(null)
const cur = computed(() => props.tiles.find(t => t.id === sel.value && t.chart) || null)
const chart = computed(() => cur.value ? cur.value.chart : props.overview && { ...props.overview, hi: hov.value })
const tog = id => { sel.value = sel.value === id ? null : id }
watch(() => props.tiles.map(t => t.id).join(), () => { if (!props.tiles.some(t => t.id === sel.value)) sel.value = null })
const uid = `mb-${Math.random().toString(36).slice(2, 8)}`
</script>

<template>
  <div class="mboard">
    <section v-if="chart" class="mb-chart" :aria-labelledby="uid" aria-live="polite">
      <div class="mb-head">
        <div>
          <h3 :id="uid" class="mb-t">{{ cur ? cur.ins?.titel || cur.k : overviewTitle }}</h3>
          <p v-if="!cur && overviewSub" class="mb-sub">{{ overviewSub }}</p>
        </div>
        <button v-if="cur" type="button" class="btn ghost mb-back" @click="sel = null">Alles tonen</button>
      </div>
      <MetricChart :key="sel || 'all'" :chart="chart" />
    </section>
    <div class="tiles mb-tiles" role="group" aria-label="Cijfers">
      <MetricTile v-for="t in tiles" :key="t.id" :label="t.k" :value="t.v" :unit="t.u" :status="t.s" :advice="t.ins"
        :info="!!t.chart" :open="sel === t.id" @toggle="tog(t.id)"
        @mouseenter="hov = t.id" @mouseleave="hov = null" @focusin="hov = t.id" @focusout="hov = null" />
    </div>
    <div v-if="cur?.ins" class="mb-info"><MetricInfo :item="cur.ins" /></div>
  </div>
</template>

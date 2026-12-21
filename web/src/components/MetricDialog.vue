<script setup>
// Eén cijfer van dichtbij: grote grafiek, wat het nu betekent en wat je kan doen; achtergrond op vraag.
// Geopend via openMetric() uit store.js; native <dialog> (focus, Esc en terugkeer naar de knop zitten erin).
import { ref, watch, nextTick } from 'vue'
import { store } from '../store.js'
import MetricChart from './MetricChart.vue'

const dlg = ref(null)
let opener = null
watch(() => store.metric, async m => {
  if (!m) { if (dlg.value?.open) dlg.value.close(); return }
  opener = document.activeElement
  await nextTick()
  if (!dlg.value.open) dlg.value.showModal()
})
function closed () { store.metric = null; opener?.focus?.() }
function backdrop (e) { if (e.target === dlg.value) dlg.value.close() }
</script>

<template>
  <dialog id="metric-dlg" ref="dlg" class="metric-dlg" aria-labelledby="metric-h" @close="closed" @click="backdrop">
    <div v-if="store.metric" class="mdlg">
      <div class="mdlg-head">
        <div><p class="mdlg-k" id="metric-h">{{ store.metric.item.titel }}</p>
          <p v-if="store.metric.value != null" class="mdlg-v">{{ store.metric.value }}<small v-if="store.metric.unit">{{ store.metric.unit }}</small></p></div>
        <button type="button" class="explain-x" aria-label="Sluiten" @click="dlg.close()">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg></button>
      </div>
      <p v-if="store.metric.item.kort" class="duid big"><span class="dot" :class="store.metric.item.tone"></span>{{ store.metric.item.kort }}</p>
      <MetricChart v-if="store.metric.chart" :chart="store.metric.chart" />
      <div class="mdlg-now">
        <section v-if="store.metric.item.nu"><h3>Wat betekent dit nu</h3><p>{{ store.metric.item.nu }}</p></section>
        <section v-if="store.metric.item.doen"><h3>Wat kan je doen</h3><p>{{ store.metric.item.doen }}</p></section>
      </div>
      <details class="mdlg-more"><summary>Wat is het</summary><p>{{ store.metric.item.wat }}</p></details>
      <details class="mdlg-more"><summary>Waar let je op</summary><p>{{ store.metric.item.opletten }}</p></details>
      <p class="explain-foot">Trainingsadvies op basis van je eigen gegevens, geen medisch advies.</p>
    </div>
  </dialog>
</template>

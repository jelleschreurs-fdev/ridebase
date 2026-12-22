<script setup>
// Eén cijfer groot, op de plaats waar het staat: grafiek en uitleg in gewone zinnen.
// Geen venster op de voorgrond; de kaart wordt groter en de andere cijfers schuiven eronder.
import { onMounted, ref } from 'vue'
import MetricChart from './MetricChart.vue'
import StatusDot from './StatusDot.vue'
import MetricInfo from './MetricInfo.vue'
const props = defineProps({ m: { type: Object, required: true } })
defineEmits(['close'])
const root = ref(null)
onMounted(() => { root.value?.focus({ preventScroll: true }); root.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) })
const id = `mf-${Math.random().toString(36).slice(2, 8)}`
void props
</script>

<template>
  <section ref="root" class="mfocus" :aria-labelledby="id" tabindex="-1">
    <div class="mf-head">
      <div>
        <h3 :id="id" class="mf-k">{{ m.item.titel }}</h3>
        <p v-if="m.value != null" class="mf-v">{{ m.value }}<small v-if="m.unit">{{ m.unit }}</small></p>
      </div>
      <button type="button" class="mf-x" :aria-label="`${m.item.titel} kleiner maken`" @click="$emit('close')">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg>
      </button>
    </div>
    <p v-if="m.item.kort" class="duid big"><StatusDot :tone="m.item.tone" />{{ m.item.kort }}</p>
    <MetricChart v-if="m.chart" :chart="m.chart" />
    <MetricInfo :item="m.item" />
  </section>
</template>

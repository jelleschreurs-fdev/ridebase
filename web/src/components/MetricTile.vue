<script setup>
// Eén tegel voor elk cijfer in de app; alle tegels komen uit deze ene component.
// Vaste opbouw: kopregel (naam · status · ⓘ), getal met eenheid, lijntje, zin. Elke regel heeft een vaste hoogte,
// ook als er geen status, lijntje of zin is, zodat tegels naast elkaar altijd gelijk lopen.
import InfoBtn from './InfoBtn.vue'
defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], default: null },
  unit: { type: String, default: '' },
  status: { type: Array, default: null },      // [tekst, toon]
  spark: { type: Object, default: null },      // { W, H, d, band?: { y, h } }
  advice: { type: Object, default: null },     // { kort, tone } uit lib/insight.js
  info: Boolean,                               // ⓘ tonen
  open: Boolean,
})
defineEmits(['toggle'])
</script>

<template>
  <div class="tile mtile" :class="{ empty: value == null }">
    <div class="mt-head">
      <span class="mt-label">{{ label }}</span>
      <span class="mt-status"><template v-if="status"><span class="dot" :class="status[1]"></span><span class="mt-st-t">{{ status[0] }}</span></template></span>
      <InfoBtn v-if="info" :label="label" :open="open" @toggle="$emit('toggle')" />
    </div>
    <div class="mt-value">{{ value ?? '–' }}<small v-if="value != null && unit">{{ unit }}</small></div>
    <svg class="mt-spark" :viewBox="spark ? `0 0 ${spark.W} ${spark.H}` : '0 0 100 26'" preserveAspectRatio="none" aria-hidden="true">
      <template v-if="spark">
        <rect v-if="spark.band" x="0" :width="spark.W" :y="spark.band.y" :height="spark.band.h" />
        <path :d="spark.d" vector-effect="non-scaling-stroke" />
      </template>
    </svg>
    <p class="mt-advice" :aria-hidden="!advice?.kort"><template v-if="advice?.kort"><span class="dot" :class="advice.tone"></span>{{ advice.kort }}</template></p>
  </div>
</template>

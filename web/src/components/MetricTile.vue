<script setup>
// Eén tegel voor elk cijfer in de app; alle tegels komen uit deze ene component.
// Vaste opbouw: kopregel (naam · status), getal met eenheid, lijntje, zin. Elke regel heeft een vaste hoogte,
// zodat tegels naast elkaar altijd gelijk lopen.
// Met `info` is de hele tegel de knop naar uitleg en verloop: op desktop zie je dat aan de hoverstate,
// op touch (geen hover) staat er een klein ⓘ als hint. Geen knop-in-knop.
import StatusDot from './StatusDot.vue'
defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], default: null },
  unit: { type: String, default: '' },
  status: { type: Array, default: null },      // [tekst, toon]
  spark: { type: Object, default: null },      // { W, H, d, band?: { y, h } }
  advice: { type: Object, default: null },     // { kort, tone } uit lib/insight.js
  info: Boolean,                               // tegel is klikbaar naar uitleg en verloop
  open: Boolean,
  compact: Boolean,
  swatch: { type: Number, default: -1 },        // kleur van de lijn in de overzichtsgrafiek (0–3), -1 = geen                            // kleinere versie, bv. in de rechterstrook naast een grafiek
})
const emit = defineEmits(['toggle'])
function key (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); emit('toggle') } }
</script>

<template>
  <div class="tile mtile" :class="{ empty: value == null, clickable: info, open, compact }"
    :role="info ? 'button' : null" :tabindex="info ? 0 : null" :aria-expanded="info ? open : null"
    :aria-label="info ? `${label}: ${value ?? 'geen waarde'}${unit ? ' ' + unit : ''}${status ? ', ' + status[0] : ''}. Uitleg en verloop` : null"
    @click="info && $emit('toggle')" @keydown="info && key($event)">
    <div class="mt-head">
      <span class="mt-label"><i v-if="swatch >= 0" class="mt-sw" :class="`s${swatch % 4}`" aria-hidden="true"></i>{{ label }}</span>
      <span class="mt-status"><template v-if="status"><StatusDot v-if="swatch < 0" :tone="status[1]" /><span class="mt-st-t" :class="swatch >= 0 && `tone-${status[1]}`">{{ status[0] }}</span></template></span>
      <svg v-if="info" class="mt-hint" width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
        <circle cx="8" cy="8" r="6.5" /><path d="M8 7.2v4M8 4.6v.2" stroke-linecap="round" /></svg>
    </div>
    <div class="mt-value">{{ value ?? '–' }}<small v-if="value != null && unit">{{ unit }}</small></div>
    <svg class="mt-spark" :viewBox="spark ? `0 0 ${spark.W} ${spark.H}` : '0 0 100 26'" preserveAspectRatio="none" aria-hidden="true">
      <template v-if="spark">
        <rect v-if="spark.band" x="0" :width="spark.W" :y="spark.band.y" :height="spark.band.h" />
        <path :d="spark.d" vector-effect="non-scaling-stroke" />
      </template>
    </svg>
    <p class="mt-advice" :aria-hidden="!advice?.kort"><template v-if="advice?.kort"><StatusDot :tone="advice.tone" />{{ advice.kort }}</template></p>
  </div>
</template>

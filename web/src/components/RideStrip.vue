<script setup>
// Verloop over de rit. Balken van rustig tot zwaar, een stippellijn voor het gemiddelde en,
// als de rit heuvels had, het hoogteprofiel erachter in dezelfde grafiek. Bewegen, tikken of de pijltjestoetsen
// tonen tijd, vermogen, hartslag en hoogte op dat moment; de fiets volgt mee.
import { ref, computed } from 'vue'
import { stripPoint } from '../lib/ride.js'

const props = defineProps({ strip: { type: Object, required: true } })
const emit = defineEmits(['scrub', 'unscrub'])
const at = ref(null)
const n = computed(() => props.strip.bars.length)
// de uitleg van de kleur verschijnt pas wanneer je op een oranje balk staat
const tip = computed(() => at.value == null ? '' : stripPoint(props.strip, at.value) + (props.strip.bars[at.value]?.cls === 'peak' ? ' · zwaarste 5%' : ''))
const left = computed(() => at.value == null ? 0 : (at.value + 0.5) / n.value * 100)
const area = computed(() => {
  const p = props.strip.profile
  if (!p) return ''
  const step = 100 / Math.max(p.length - 1, 1)
  return `0,100 ${p.map((v, i) => `${(i * step).toFixed(2)},${(96 - v * 0.9).toFixed(1)}`).join(' ')} 100,100`
})
// hoogte en vermogen in één grafiek: de vlakte achter de balken, de lijn erover
const ridge = computed(() => area.value.split(' ').slice(1, -1).join(' '))
function set (i) {
  at.value = Math.min(Math.max(i, 0), n.value - 1)
  emit('scrub', (at.value + 0.5) / n.value)
}
function fromPointer (e) {
  const r = e.currentTarget.getBoundingClientRect()
  set(Math.floor((e.clientX - r.left) / r.width * n.value))
}
function leave () { at.value = null; emit('unscrub') }
function key (e) {
  const step = e.shiftKey ? 10 : 1
  const k = { ArrowRight: (at.value ?? -1) + step, ArrowLeft: (at.value ?? n.value) - step, Home: 0, End: n.value - 1 }[e.key]
  if (k == null) { if (e.key === 'Escape') leave(); return }
  e.preventDefault(); set(k)
}
</script>

<template>
  <div class="hero-strip">
    <div class="strip-head">
      <span>{{ strip.what === 'vermogen' ? 'Vermogen' : 'Hartslag' }}<template v-if="strip.climb"> en hoogte</template></span>
      <span class="strip-sum">gem. {{ strip.avg.v }} {{ strip.unit }} · max {{ strip.max }} {{ strip.unit }}<template v-if="strip.climb"> · {{ Math.round(strip.climb.gain) }} hm</template></span>
    </div>
    <div class="chart" tabindex="0" role="slider" :aria-label="`Verloop van ${strip.what} over de rit; oranje balken zijn de zwaarste 5%`"
      :aria-valuemin="0" :aria-valuemax="n - 1" :aria-valuenow="at ?? 0" :aria-valuetext="tip || 'Gebruik de pijltjestoetsen om door de rit te gaan'"
      @pointermove="fromPointer" @pointerdown="fromPointer" @pointerleave="leave" @keydown="key" @blur="leave">
      <svg v-if="strip.profile" class="alt" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon :points="area" /></svg>
      <div class="cbars" aria-hidden="true">
        <i v-for="(b, i) in strip.bars" :key="i" :class="[b.cls, { on: i === at }]" :style="{ height: b.h + '%' }"></i>
      </div>
      <svg v-if="strip.profile" class="alt line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline :points="ridge" /></svg>
      <div class="avg" :style="{ bottom: strip.avg.y + '%' }" aria-hidden="true"><span>gem.</span></div>
      <div v-if="at != null" class="cur" :style="{ left: left + '%' }" aria-hidden="true">
        <span class="tipb" :class="{ r: left > 70, l: left < 30 }">{{ tip }}</span>
      </div>
    </div>
    <div class="strip-axis"><span>0:00</span><span>{{ strip.end }}</span></div>
  </div>
</template>

<script setup>
// Tijd per hartslagzone als bolletjes: 28 per zone, de zware zones in oranje.
// De uitleg opent onder de ritkaart in 'Deze rit' (de ritkaart zelf heeft een vaste hoogte).
import { computed } from 'vue'
import { store } from '../store.js'
import { insight } from '../lib/insight.js'
import InfoBtn from './InfoBtn.vue'
const props = defineProps({ zones: { type: Array, required: true } })
const ins = computed(() => insight('zones', { zones: props.zones }))
</script>

<template>
  <div class="ride-zones">
    <div class="zones-cap">Tijd per hartslagzone
      <InfoBtn v-if="ins" label="Tijd per hartslagzone" :open="store.explainOpen === 'zones'" controls="det-explain"
        @toggle="store.explainReq = store.explainOpen === 'zones' ? 'close' : 'zones'" /></div>
    <div class="zones">
      <div v-for="z in zones" :key="z.i" class="zone" :title="`Zone ${z.i + 1}: ${z.pct}%`">
        <div class="dots"><b v-for="k in 28" :key="k" :class="k - 1 >= 28 - z.dots ? (z.i >= 3 ? 'hot' : 'on') : ''"></b></div>
        <span>Z{{ z.i + 1 }} {{ z.pct }}%</span>
      </div>
    </div>
    <p v-if="ins?.kort" class="duid"><span class="dot" :class="ins.tone"></span>{{ ins.kort }}</p>
  </div>
</template>

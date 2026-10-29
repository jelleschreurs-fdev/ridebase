<script setup>
// Een fiets in statusmodus: kilometers, onderdelen met slijtage, aanklikbaar om in te zoomen.
import { ref, computed } from 'vue'
import { store, artState } from '../store.js'
import { bikeSvg } from '../lib/bikeArt.js'
import { gearType, fmtDay, fmtNum } from '../lib/gear.js'
import BikeStage from './BikeStage.vue'
import BikeSwitch from './BikeSwitch.vue'

const props = defineProps({
  bike: { type: Object, required: true },
  ride: { type: Object, default: null },        // rit waarvan we komen (optioneel)
  rideBike: { type: String, default: null },
  limit: { type: Number, default: 5 },
  backLabel: { type: String, default: '' },
})
const emit = defineEmits(['select', 'back'])
const stage = ref(null)
const st = computed(() => store.gear?.stats || {})
const bs = computed(() => store.gear?.bike_stats?.[props.bike.id] || {})
const rank = c => st.value[c.id]?.status === 'due' ? 3 : st.value[c.id]?.status === 'soon' ? 2 : (st.value[c.id]?.pct ?? -1)
const live = computed(() => props.bike.components.filter(c => !c.retired).sort((x, y) => rank(y) - rank(x)))
const shown = computed(() => live.value.slice(0, props.limit))
const art = computed(() => {
  const d = artState.drawn; artState.drawn = true
  return bikeSvg(props.ride || { key: '' }, null, { gear: store.gear, bike: props.bike, bikeMode: true, drawn: d })
})
const km = computed(() => fmtNum(bs.value.km))
const when = c => { const s = st.value[c.id] || {}; return s.status === 'due' ? 'nu vervangen' : s.status === 'soon' ? `rond ${fmtDay(s.eta)}` : '' }
defineExpose({ zoomTo: id => stage.value?.zoomTo(id) })
const pct = c => { const s = st.value[c.id]; return s?.pct == null ? null : Math.min(1, s.pct) }
</script>

<template>
  <BikeStage ref="stage" :art="art" :num="km">
    <template #top>
      <div class="hero-top">
        <div><div class="hero-kicker">{{ bike.name }} <span>status</span></div>
          <div class="hero-sub">{{ bs.rides || 0 }} ritten sinds {{ fmtDay(bs.since) }}<template v-if="bs.last_ride"> · laatste rit {{ fmtDay(bs.last_ride) }}</template></div></div>
        <button v-if="backLabel" type="button" class="hero-back" @click.stop="emit('back')">{{ backLabel }}</button>
      </div>
      <BikeSwitch :active="bike.id" :ride-bike="rideBike" @select="id => emit('select', id)" />
    </template>
    <template #meta>
      <div class="l"><span class="sr">{{ km }} </span>km op deze fiets<template v-if="bs.km_indoor">, {{ fmtNum(bs.km_indoor) }} binnen</template><template v-if="bs.km_wet">, {{ fmtNum(bs.km_wet) }} nat</template></div>
      <div v-if="limit" class="parts">
        <button v-for="c in shown" :key="c.id" type="button" class="prow" :class="st[c.id]?.status || 'ok'" :title="c.name || ''" @click.stop="stage.zoomTo(c.id)">
          <span class="pn">{{ gearType(store.gear, c.part)?.label || c.part }}</span>
          <span class="pk"><em v-if="when(c)">{{ when(c) }}</em><template v-else>{{ fmtNum(st[c.id]?.km) }} km</template></span>
          <span class="pb"><i v-if="pct(c) != null" :style="{ width: (pct(c) * 100).toFixed(0) + '%' }"></i></span>
        </button>
        <p v-if="!shown.length" class="hint">Nog geen onderdelen.</p>
      </div>
      <button type="button" class="spec-edit" @click.stop="store.dialog = { kind: 'gear', bike: bike.id }">{{ !limit ? `${live.length} onderdelen · beheren` : live.length > shown.length ? `Nog ${live.length - shown.length} onderdelen · beheren` : 'Onderdelen beheren' }}</button>
    </template>
  </BikeStage>
</template>

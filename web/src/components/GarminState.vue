<script setup>
// Staat de rit in Garmin? Een vinkje of kruisje; de knop alleen als er iets te sturen valt.
import { computed } from 'vue'
import { store } from '../store.js'
import { garminMark } from '../lib/ride.js'

const props = defineProps({ ride: { type: Object, required: true } })
const m = computed(() => garminMark(props.ride, store.selected.has(props.ride.key)))
</script>

<template>
  <div v-if="m.text" class="gstate">
    <span class="gmark" :class="m.tone" :title="m.text"><b aria-hidden="true">{{ m.mark }}</b>Garmin<span class="sr-only">: {{ m.text }}</span></span>
    <span v-if="m.tone === 'warn'" class="gtext">{{ m.text }}</span>
    <!-- uploaden gebeurt op één plek, bij Sync, waar je ook de controles ziet -->
    <router-link v-if="m.send" class="btn on-cobalt" :to="{ path: '/sync' }" @click="store.focusKey = ride.key">Naar Garmin sturen</router-link>
  </div>
</template>

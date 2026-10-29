<script setup>
import { store } from '../store.js'
import { bikeAlerts } from '../lib/gear.js'
defineProps({ active: { type: String, default: null }, rideBike: { type: String, default: null }, always: Boolean })
defineEmits(['select'])
</script>

<template>
  <div v-if="(store.gear?.bikes || []).length > (always ? 0 : 1)" class="bike-switch" role="tablist" aria-label="Fiets bekijken">
    <button v-for="b in store.gear.bikes" :key="b.id" type="button" role="tab" :aria-selected="b.id === active" @click.stop="$emit('select', b.id)">
      {{ b.name }}<i v-if="b.id === rideBike">deze rit</i>
      <b v-if="bikeAlerts(b, store.gear).due.length" class="dot due" title="Onderdeel te vervangen"></b>
      <b v-else-if="bikeAlerts(b, store.gear).soon.length" class="dot soon" title="Onderdeel bijna op"></b>
    </button>
  </div>
</template>

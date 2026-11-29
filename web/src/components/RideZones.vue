<script setup>
// Tijd per hartslagzone als bolletjes: 28 per zone, de zware zones in oranje.
defineProps({ zones: { type: Array, required: true } })
</script>

<template>
  <div class="ride-zones">
    <div class="zones-cap">Tijd per hartslagzone</div>
    <div class="zones">
      <div v-for="z in zones" :key="z.i" class="zone" :title="`Zone ${z.i + 1}: ${z.pct}%`">
        <div class="dots"><b v-for="k in 28" :key="k" :class="k - 1 >= 28 - z.dots ? (z.i >= 3 ? 'hot' : 'on') : ''"></b></div>
        <span>Z{{ z.i + 1 }} {{ z.pct }}%</span>
      </div>
    </div>
  </div>
</template>

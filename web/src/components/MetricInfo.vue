<script setup>
// Uitleg bij één cijfer in vier vaste blokken, in gewone zinnen. Gebruikt door MetricFocus en MetricBoard.
defineProps({ item: { type: Object, required: true } })
</script>

<template>
  <dl class="mf-info">
    <div v-if="item.nu"><dt>Hoe sta je ervoor</dt><dd>{{ item.nu }}</dd></div>
    <div v-if="item.doen"><dt>Wat doe je best</dt><dd>{{ item.doen }}</dd></div>
    <div><dt>Wat meet dit cijfer</dt><dd>{{ item.wat }}</dd></div>
    <div><dt>Waar let je op</dt><dd>{{ item.opletten }}</dd></div>
  </dl>
  <p class="mf-foot">Trainingsadvies op basis van je eigen gegevens, geen medisch advies.</p>
</template>

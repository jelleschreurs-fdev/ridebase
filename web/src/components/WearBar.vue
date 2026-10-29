<script setup>
defineProps({ info: { type: Object, default: null } })
</script>

<template>
  <div v-if="!info" class="wear none">Geen grens ingesteld</div>
  <div v-else class="wear" :class="info.status">
    <div class="bar"><i :style="{ width: (info.pct * 100).toFixed(0) + '%' }"></i></div>
    <div class="wear-l"><span>{{ info.label }}</span><b>{{ info.when }}</b></div>
  </div>
</template>

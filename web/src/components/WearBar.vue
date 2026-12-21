<script setup>
import { computed } from 'vue'
import { insight } from '../lib/insight.js'
const props = defineProps({ info: { type: Object, default: null } })
const ins = computed(() => insight('wear', { info: props.info }))
</script>

<template>
  <div v-if="!info" class="wear none">Geen grens ingesteld</div>
  <div v-else class="wear" :class="info.status">
    <div class="bar"><i :style="{ width: (info.pct * 100).toFixed(0) + '%' }"></i></div>
    <div class="wear-l"><span>{{ info.label }}</span><b>{{ info.when }}</b></div>
    <p v-if="ins?.kort" class="duid"><span class="dot" :class="ins.tone"></span>{{ ins.kort }}</p>
  </div>
</template>

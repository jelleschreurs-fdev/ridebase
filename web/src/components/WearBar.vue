<script setup>
import { computed } from 'vue'
import { openMetric } from '../store.js'
import { insight } from '../lib/insight.js'
import InfoBtn from './InfoBtn.vue'
const props = defineProps({ info: { type: Object, default: null } })
const ins = computed(() => insight('wear', { info: props.info }))
const show = () => openMetric(ins.value, { chart: { kind: 'progress', pct: Math.round(props.info.pct * 100), label: `${props.info.label} · ${props.info.when}` } })
</script>

<template>
  <div v-if="!info" class="wear none">Geen grens ingesteld</div>
  <div v-else class="wear" :class="info.status">
    <div class="bar"><i :style="{ width: (info.pct * 100).toFixed(0) + '%' }"></i></div>
    <div class="wear-l"><span>{{ info.label }}</span><b>{{ info.when }}
      <InfoBtn v-if="ins" :label="`Slijtage ${info.label}`" @toggle="show" /></b></div>
    <p v-if="ins?.kort" class="duid"><span class="dot" :class="ins.tone"></span>{{ ins.kort }}</p>
  </div>
</template>

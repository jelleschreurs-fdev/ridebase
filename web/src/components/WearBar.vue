<script setup>
import { computed, ref } from 'vue'
import { insight } from '../lib/insight.js'
import ExplainPanel from './ExplainPanel.vue'
import InfoBtn from './InfoBtn.vue'
const props = defineProps({ info: { type: Object, default: null } })
const open = ref(false)
const ins = computed(() => insight('wear', { info: props.info }))
const uid = `wear-explain-${Math.random().toString(36).slice(2, 8)}`
</script>

<template>
  <div v-if="!info" class="wear none">Geen grens ingesteld</div>
  <div v-else class="wear" :class="info.status">
    <div class="bar"><i :style="{ width: (info.pct * 100).toFixed(0) + '%' }"></i></div>
    <div class="wear-l"><span>{{ info.label }}</span><b>{{ info.when }}
      <InfoBtn v-if="ins" :label="`Slijtage ${info.label}`" :open="open" :controls="uid" @toggle="open = !open" /></b></div>
    <p v-if="ins?.kort" class="duid"><span class="dot" :class="ins.tone"></span>{{ ins.kort }}</p>
    <ExplainPanel v-if="open && ins" :id="uid" :item="ins" @close="open = false" />
  </div>
</template>

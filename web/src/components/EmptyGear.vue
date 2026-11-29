<script setup>
// Lege staat voor materiaal: een stippelcontour van wat nog ontbreekt (fiets of schoen), uitleg en één knop.
defineProps({
  kind: { type: String, default: 'bike' },     // 'bike' of 'shoe'
  title: { type: String, required: true },
  text: { type: String, required: true },
  action: { type: String, required: true },
  hint: { type: String, default: '' },
})
defineEmits(['add'])
import { SHOE } from '../lib/bikeArt.js'
</script>

<template>
  <section class="card empty-card empty-gear" :aria-label="title">
    <svg v-if="kind === 'bike'" class="eg-art" viewBox="0 0 200 110" aria-hidden="true">
      <circle cx="48" cy="72" r="30" /><circle cx="152" cy="72" r="30" />
      <path d="M48 72 L82 34 L134 34 L152 72 M82 34 L100 72 L134 34 M100 72 L48 72 M76 24 L92 24 M134 34 L130 20 L144 18" />
      <circle class="eg-dot" cx="100" cy="72" r="4" />
    </svg>
    <svg v-else class="eg-art shoe" :viewBox="SHOE.box" aria-hidden="true">
      <path :d="SHOE.upper" /><path :d="SHOE.mid" /><path :d="SHOE.collar" />
    </svg>
    <h2>{{ title }}</h2>
    <p>{{ text }}</p>
    <p v-if="hint" class="hint">{{ hint }}</p>
    <button class="btn cobalt" type="button" @click="$emit('add')">{{ action }}</button>
  </section>
</template>

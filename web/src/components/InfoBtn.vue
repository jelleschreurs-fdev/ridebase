<script setup>
// Kleine ⓘ-knop: maakt het cijfer groot op zijn plaats, met grafiek en uitleg.
defineProps({ label: { type: String, required: true }, open: Boolean })
defineEmits(['toggle'])
</script>

<template>
  <button type="button" class="info-btn" :aria-expanded="open" :aria-label="`Uitleg en verloop: ${label}`" @click.stop="$emit('toggle')">
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" /><path d="M8 7.2v4M8 4.6v.2" stroke-linecap="round" /></svg>
  </button>
</template>

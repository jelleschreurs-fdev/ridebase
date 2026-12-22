<script setup>
// Gekleurd bolletje met optionele tekst. Toon: ok · w · bad · mid · hot · in · out (zie base.css .dot).
// De kleur is versiering; de betekenis staat altijd in de tekst ernaast.
defineProps({ tone: { type: String, default: '' }, text: { type: [String, Number], default: null } })
</script>

<template>
  <span class="dot" :class="tone" aria-hidden="true"></span><template v-if="text != null">{{ text }}</template>
</template>

<script setup>
// Uitklapknop voor "meer tonen": duidelijk wat je krijgt, en schermlezers horen of het open is.
defineProps({ open: Boolean, more: { type: String, required: true }, less: { type: String, default: 'Minder tonen' }, controls: { type: String, default: null } })
defineEmits(['toggle'])
</script>

<template>
  <button type="button" class="more-toggle" :aria-expanded="open" :aria-controls="controls" @click.stop="$emit('toggle')">
    <span>{{ open ? less : more }}</span>
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" :style="{ transform: open ? 'rotate(180deg)' : '' }"><path d="M4 6l4 4 4-4" /></svg>
  </button>
</template>

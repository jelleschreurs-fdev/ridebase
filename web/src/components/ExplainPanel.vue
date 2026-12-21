<script setup>
// Uitleg bij één cijfer: wat betekent het nu, wat kan je doen, wat is het, waar let je op.
// Eén paneel per kaart; de ⓘ-knop van het cijfer opent het (aria-expanded/aria-controls).
defineProps({ item: { type: Object, required: true }, id: { type: String, required: true } })
defineEmits(['close'])
</script>

<template>
  <div :id="id" class="explain" role="region" @click.stop :aria-label="`Uitleg: ${item.titel}`">
    <div class="explain-head"><h3>{{ item.titel }}</h3>
      <button type="button" class="explain-x" aria-label="Uitleg sluiten" @click="$emit('close')">
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg></button></div>
    <dl>
      <template v-if="item.nu"><dt>Wat betekent dit nu</dt><dd>{{ item.nu }}</dd></template>
      <template v-if="item.doen"><dt>Wat kan je doen</dt><dd>{{ item.doen }}</dd></template>
      <dt>Wat is het</dt><dd>{{ item.wat }}</dd>
      <dt>Waar let je op</dt><dd>{{ item.opletten }}</dd>
    </dl>
    <p class="explain-foot">Trainingsadvies op basis van je eigen gegevens, geen medisch advies.</p>
  </div>
</template>

<script setup>
// Lijst met korte adviezen of opmerkingen onder een bord: bolletje, (optioneel) naam van het cijfer, zin.
// Met `selectable` is elke regel een knop die het cijfer opent (emit 'pick'); zonder is het gewone tekst.
// items: [{ id?, tone, label?, text }]
import StatusDot from './StatusDot.vue'
defineProps({
  title: { type: String, required: true },
  items: { type: Array, required: true },
  selected: { type: String, default: null },
  selectable: Boolean,
})
defineEmits(['pick'])
</script>

<template>
  <section v-if="items.length" class="advice" :aria-label="title">
    <h3 class="advice-h">{{ title }}</h3>
    <ul>
      <li v-for="(it, i) in items" :key="it.id || i" :class="{ on: selectable && selected === it.id }">
        <button v-if="selectable" type="button" class="advice-row" :aria-pressed="selected === it.id" @click="$emit('pick', it.id)">
          <StatusDot :tone="it.tone" /><b v-if="it.label">{{ it.label }}</b><span>{{ it.text }}</span>
        </button>
        <div v-else class="advice-row"><StatusDot :tone="it.tone" /><b v-if="it.label">{{ it.label }}</b><span>{{ it.text }}</span></div>
      </li>
    </ul>
  </section>
</template>

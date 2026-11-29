<script setup>
// Periode van Training en Sync: staat in de paginakop van die twee pagina's (alleen daar telt ze),
// zodat de menubalk overal dezelfde blijft. Op gsm een knop die het formulier openklapt.
import { ref } from 'vue'
import { store, load } from '../store.js'

const open = ref(false)
const short = d => new Date(d + 'T12:00').toLocaleDateString('nl-BE', { day: 'numeric', month: 'short' })
</script>

<template>
  <div class="period">
    <button class="btn period-btn" type="button" :aria-expanded="open" aria-label="Periode kiezen" @click="open = !open">{{ short(store.from) }} – {{ short(store.to) }}</button>
    <form class="pill-input" :class="{ open }" aria-label="Periode" @submit.prevent="load(); open = false">
      <label>Van <input v-model="store.from" type="date" :max="store.to"></label>
      <label>tot <input v-model="store.to" type="date" :min="store.from"></label>
      <button class="btn dark" :disabled="store.loading">{{ store.loading ? 'Laden…' : 'Toon' }}</button>
    </form>
  </div>
</template>

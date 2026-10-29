<script setup>
import { ref, computed } from 'vue'
import { store, load } from '../store.js'
import { useRouter, useRoute } from 'vue-router'
import { SELECTABLE, plural } from '../lib/format.js'

const nav = useRouter().options.routes.filter(r => r.meta?.label)
const route = useRoute()
// de periode bepaalt alleen welke ritten je ziet; Vandaag, Lichaam en Materiaal gaan altijd over nu
const hasPeriod = computed(() => !!route.meta?.period)
const conn = computed(() => {
  const p = store.plan
  if (!p) return { dot: '', text: 'Garmin koppelen' }
  const both = p.garmin_connected && p.can_upload
  return { dot: both ? 'ok' : p.garmin_connected ? 'w' : '', text: !p.garmin_connected ? 'Garmin koppelen' : both ? 'Gekoppeld' : 'Alleen lezen' }
})
const nNew = computed(() => (store.plan?.rows || []).filter(r => SELECTABLE.includes(r.state)).length)
const nDue = computed(() => Object.values(store.gear?.stats || {}).filter(s => s.status === 'due').length)
const periodOpen = ref(false)
const short = d => new Date(d + 'T12:00').toLocaleDateString('nl-BE', { day: 'numeric', month: 'short' })
const badgeText = name => name === 'sync' ? plural(nNew.value, 'nieuwe rit', 'nieuwe ritten') : `${plural(nDue.value, 'onderdeel', 'onderdelen')} te vervangen`
const badge = name => name === 'sync' ? nNew.value : name === 'materiaal' ? nDue.value : 0
</script>

<template>
  <header class="top">
    <div class="brand">
      <span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="15" r="4" /><circle cx="18" cy="15" r="4" /><path d="M6 15l4-7h6l2 7M10 8l2 7" /></svg></span>
      <span class="brand-name">Ridebase</span>
    </div>
    <nav class="nav" aria-label="Onderdelen">
      <router-link v-for="r in nav" :key="r.name" :to="r.path" class="nav-i">
        {{ r.meta.label }}<b v-if="badge(r.name)" class="nav-n" :class="{ due: r.name === 'materiaal' }" aria-hidden="true">{{ badge(r.name) }}</b><span v-if="badge(r.name)" class="sr-only">, {{ badgeText(r.name) }}</span>
      </router-link>
    </nav>
    <div class="controls">
      <template v-if="hasPeriod">
        <button class="btn period-btn" type="button" :aria-expanded="periodOpen" aria-label="Periode kiezen" @click="periodOpen = !periodOpen">{{ short(store.from) }} – {{ short(store.to) }}</button>
        <form class="pill-input" :class="{ open: periodOpen }" aria-label="Periode" @submit.prevent="load(); periodOpen = false">
          <label>Van <input v-model="store.from" type="date" :max="store.to"></label>
          <label>tot <input v-model="store.to" type="date" :min="store.from"></label>
          <button class="btn dark" :disabled="store.loading">{{ store.loading ? 'Laden…' : 'Toon' }}</button>
        </form>
      </template>
      <button v-else class="btn refresh" type="button" :disabled="store.loading" @click="load()">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3" /></svg><span class="conn-t">{{ store.loading ? 'Laden…' : 'Vernieuwen' }}</span>
      </button>
      <button class="btn conn" type="button" :title="conn.text" @click="store.dialog = { kind: 'connect' }"><span class="dot" :class="conn.dot"></span><span class="conn-t">{{ conn.text }}</span></button>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import { store, load } from '../store.js'
import { useRouter } from 'vue-router'
import { SELECTABLE, plural } from '../lib/format.js'
import { ONLINE } from '../online/config.js'
import StatusDot from './StatusDot.vue'

const nav = useRouter().options.routes.filter(r => r.meta?.label)
const conn = computed(() => {
  const p = store.plan
  if (!p) return { dot: '', text: 'Garmin koppelen' }
  const both = p.garmin_connected && p.can_upload
  // in orde: kort "Garmin" met groene stip; is er iets te doen, dan blijft de volledige tekst staan
  return { dot: both ? 'ok' : p.garmin_connected ? 'w' : '', text: !p.garmin_connected ? 'Garmin koppelen' : both ? 'Garmin' : 'Alleen lezen',
    title: !p.garmin_connected ? 'Garmin koppelen' : both ? 'Garmin gekoppeld' : 'Garmin: alleen lezen' }
})
const nNew = computed(() => (store.plan?.rows || []).filter(r => SELECTABLE.includes(r.state)).length)
const nDue = computed(() => Object.values(store.gear?.stats || {}).filter(s => s.status === 'due').length)
const badgeText = name => name === 'sync' ? plural(nNew.value, 'nieuwe rit', 'nieuwe ritten') : `${plural(nDue.value, 'onderdeel', 'onderdelen')} te vervangen`
const badge = name => name === 'sync' ? nNew.value : name === 'materiaal' ? nDue.value : 0
</script>

<template>
  <header class="top">
    <router-link to="/" class="brand" aria-label="Ridebase, naar Vandaag">
      <span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="15" r="4" /><circle cx="18" cy="15" r="4" /><path d="M6 15l4-7h6l2 7M10 8l2 7" /></svg></span>
      <span class="brand-name" aria-hidden="true">Ridebase</span>
    </router-link>
    <nav class="nav" aria-label="Onderdelen">
      <router-link v-for="r in nav" :key="r.name" :to="r.path" class="nav-i">
        {{ r.meta.label }}<b v-if="badge(r.name)" class="nav-n" :class="{ due: r.name === 'materiaal' }" aria-hidden="true">{{ badge(r.name) }}</b><span v-if="badge(r.name)" class="sr-only">, {{ badgeText(r.name) }}</span>
      </router-link>
    </nav>
    <div class="controls">
      <button class="btn refresh" :class="{ busy: store.loading }" type="button" :disabled="store.loading" :title="store.loading ? 'Laden…' : 'Vernieuwen'" @click="load()">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3" /></svg><span class="conn-t">{{ store.loading ? 'Laden…' : 'Vernieuwen' }}</span>
      </button>
      <router-link v-if="ONLINE" to="/account" class="btn acc" title="Account">Account</router-link>
      <button class="btn conn" type="button" :title="conn.title" :aria-label="conn.title" @click="store.dialog = { kind: 'connect' }"><StatusDot :tone="conn.dot" /><span class="conn-t" aria-hidden="true">{{ conn.text }}</span></button>
    </div>
  </header>
</template>

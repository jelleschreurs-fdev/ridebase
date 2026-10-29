<script setup>
// Gsm: de vijf schermen onderaan, binnen bereik van de duim. Op een computer staat de navigatie bovenaan.
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { store } from '../store.js'
import { SELECTABLE, plural } from '../lib/format.js'

const nav = useRouter().options.routes.filter(r => r.meta?.label)
const nNew = computed(() => (store.plan?.rows || []).filter(r => SELECTABLE.includes(r.state)).length)
const nDue = computed(() => Object.values(store.gear?.stats || {}).filter(s => s.status === 'due').length)
const count = name => name === 'sync' ? nNew.value : name === 'materiaal' ? nDue.value : 0
const countText = name => name === 'sync' ? plural(nNew.value, 'nieuwe rit', 'nieuwe ritten') : `${plural(nDue.value, 'onderdeel', 'onderdelen')} te vervangen`
// eenvoudige lijniconen, 24×24
const ICON = {
  vandaag: 'M4 11.5 12 5l8 6.5M6.5 10v9h11v-9',
  training: 'M3 12h4l2.5-6 4 12 2.5-6H21',
  lichaam: 'M12 19s-7-4.4-7-9.5A3.9 3.9 0 0 1 12 7a3.9 3.9 0 0 1 7 2.5C19 14.6 12 19 12 19Z',
  materiaal: 'M6.5 17.5a3 3 0 1 0 0-.01M17.5 17.5a3 3 0 1 0 0-.01M6.5 17.5 10 10h5l2.5 7.5M9 7h3',
  sync: 'M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2M20 4v4h-4M4 20v-4h4',
}
</script>

<template>
  <nav class="bottom-nav" aria-label="Schermen">
    <router-link v-for="r in nav" :key="r.name" :to="r.path" class="bn-i">
      <span class="bn-ic" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path :d="ICON[r.name]" /></svg>
        <b v-if="count(r.name)" class="bn-n" :class="{ due: r.name === 'materiaal' }">{{ count(r.name) }}</b>
      </span>
      <span class="bn-l">{{ r.meta.label }}</span>
      <span v-if="count(r.name)" class="sr-only">, {{ countText(r.name) }}</span>
    </router-link>
  </nav>
</template>

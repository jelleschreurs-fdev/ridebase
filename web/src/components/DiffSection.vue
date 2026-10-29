<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { store, addFiles, fetchMyWhoosh } from '../store.js'
import { diffCounts, blockClass, filterRows, groupByWeek } from '../lib/sync.js'
import DiffLine from './DiffLine.vue'

const narrow = ref(false), drop = ref(false), fetching = ref(false)
const mq = matchMedia('(max-width: 760px)'), sync = () => { narrow.value = mq.matches }
// gsm: standaard alleen wat aandacht vraagt; wie zelf kiest, houdt zijn keuze
onMounted(() => { sync(); mq.addEventListener('change', sync); if (narrow.value && !store.filterChosen) store.filter = 'changes' })
const setFilter = f => { store.filter = f; store.filterChosen = true }
onBeforeUnmount(() => mq.removeEventListener('change', sync))

const unified = computed(() => store.view === 'unified' || narrow.value)
const rows = computed(() => store.plan?.rows || [])
const counts = computed(() => diffCounts(rows.value))
const nAdd = computed(() => counts.value.add)
const nCtx = computed(() => counts.value.inGarmin)
const nOnly = computed(() => counts.value.garminOnly)
const blocks = computed(() => rows.value.slice(0, 40).map(blockClass))
const shown = computed(() => filterRows(rows.value, store.filter))
const groups = computed(() => groupByWeek(shown.value))
function setView (v) { store.view = v; try { localStorage.setItem('m2g-view', v) } catch {} }
async function mw () { fetching.value = true; try { await fetchMyWhoosh() } finally { fetching.value = false } }
function onFiles (e) { addFiles(e.target.files); e.target.value = '' }
function onDrop (e) { drop.value = false; addFiles(e.dataTransfer.files) }
const nextCheck = computed(() => store.nextCheck ? `Volgende automatische controle rond ${store.nextCheck.slice(11, 16)}` : '')
</script>

<template>
  <section class="diff-sec" :class="{ unified }" aria-labelledby="diff-h">
    <div class="diff-bar">
      <h2 id="diff-h">Ritten naast Garmin</h2>
      <div v-if="rows.length" class="stat">
        <span class="blocks" aria-hidden="true"><i v-for="(b, i) in blocks" :key="i" :class="b"></i></span>
        <span class="n-add">+{{ nAdd }}</span><span>toe te voegen<span class="d-only">, {{ nCtx }} al in Garmin<template v-if="nOnly">, {{ nOnly }} alleen in Garmin</template></span><span class="m-only"> · {{ nCtx }} al in Garmin</span></span>
      </div>
      <span class="spacer"></span>
      <div class="diff-actions">
      <button class="btn" type="button" :disabled="fetching" :title="nextCheck" @click="mw">{{ fetching ? 'Ophalen…' : 'Ophalen uit MyWhoosh' }}</button>
      <label class="btn">FIT-bestanden toevoegen<input type="file" accept=".fit,.gz" multiple hidden @change="onFiles"></label>
      </div>
      <div class="seg" role="group" aria-label="Filter">
        <button type="button" :aria-pressed="store.filter === 'changes'" @click="setFilter('changes')">Te doen</button>
        <button type="button" :aria-pressed="store.filter === 'all'" @click="setFilter('all')">Alles</button>
      </div>
      <div class="seg view" role="group" aria-label="Weergave">
        <button type="button" :aria-pressed="store.view === 'split'" @click="setView('split')">Naast elkaar</button>
        <button type="button" :aria-pressed="store.view === 'unified'" @click="setView('unified')">Onder elkaar</button>
      </div>
    </div>
    <div class="card diff" :class="{ drop }" @dragenter.prevent="drop = true" @dragover.prevent="drop = true" @dragleave="drop = false" @drop.prevent="onDrop">
      <div class="diff-head">
        <div v-if="unified">Wijzigingen voor <b>Garmin Connect</b></div><div v-else>Jouw ritten <b>MyWhoosh</b></div>
        <div>Na uploaden <b>Garmin Connect</b></div>
      </div>
      <div v-if="!store.plan" class="empty-state"><h3>Ritten worden gelezen…</h3></div>
      <div v-else-if="!rows.length" class="empty-state"><h3>Geen ritten in deze periode</h3><p>Rijd een rit in MyWhoosh, of sleep oudere FIT-bestanden hierheen (bijvoorbeeld uit je Strava-archief).</p></div>
      <div v-else-if="!shown.length" class="empty-state"><h3>Geen wijzigingen</h3><p>Alles in deze periode staat al in Garmin Connect.</p></div>
      <template v-else v-for="gp in groups" :key="gp.k">
        <div class="hunk"><span class="d-only">{{ gp.label }}</span><span class="m-only">{{ gp.short }}</span><span v-if="gp.adds" class="h-add">+{{ gp.adds }}</span></div>
        <DiffLine v-for="r in gp.list" :key="r.key" :r="r" :unified="unified" />
      </template>
    </div>
  </section>
</template>

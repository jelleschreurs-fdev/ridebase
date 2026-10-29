<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { store, addFiles, fetchMyWhoosh } from '../store.js'
import { SELECTABLE, lineType, weekStart, isoWeek } from '../lib/format.js'
import DiffLine from './DiffLine.vue'

const narrow = ref(false), drop = ref(false), fetching = ref(false)
const mq = matchMedia('(max-width: 760px)'), sync = () => { narrow.value = mq.matches }
onMounted(() => { sync(); mq.addEventListener('change', sync) })
onBeforeUnmount(() => mq.removeEventListener('change', sync))

const unified = computed(() => store.view === 'unified' || narrow.value)
const rows = computed(() => store.plan?.rows || [])
const count = t => rows.value.filter(r => lineType(r) === t).length
const nAdd = computed(() => count('new') + count('failed') + count('exported'))
const nCtx = computed(() => count('ctx') + count('overlap') + count('done') + count('unverified'))
const nOnly = computed(() => count('garmin_only'))
const blocks = computed(() => rows.value.slice(0, 40).map(r => { const t = lineType(r); return t === 'new' ? 'a' : ['exported', 'overlap', 'unverified'].includes(t) || r.verify === 'no_load' ? 'w' : t === 'failed' ? 'b' : '' }))
const shown = computed(() => rows.value.filter(r => store.filter === 'all' || ['new', 'failed', 'exported', 'overlap', 'unverified'].includes(lineType(r)) || r.verify === 'no_load'))
const groups = computed(() => {
  const m = new Map()
  shown.value.forEach(r => { const k = weekStart(new Date(r.start)).getTime(); (m.get(k) || m.set(k, []).get(k)).push(r) })
  return [...m].reverse().map(([k, list]) => {
    const s = new Date(k), e = new Date(k + 6 * 864e5), mo = x => x.toLocaleDateString('nl-BE', { month: 'short' })
    return { k, label: `@@ week ${isoWeek(s)}, ${s.getDate()} ${mo(s)} – ${e.getDate()} ${mo(e)} @@`, adds: list.filter(r => SELECTABLE.includes(r.state)).length, list: [...list].reverse() }
  })
})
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
        <span class="n-add">+{{ nAdd }}</span><span>toe te voegen, {{ nCtx }} al in Garmin<template v-if="nOnly">, {{ nOnly }} alleen in Garmin</template></span>
      </div>
      <span class="spacer"></span>
      <button class="btn" type="button" :disabled="fetching" :title="nextCheck" @click="mw">{{ fetching ? 'Ophalen…' : 'Ophalen uit MyWhoosh' }}</button>
      <label class="btn">FIT-bestanden toevoegen<input type="file" accept=".fit,.gz" multiple hidden @change="onFiles"></label>
      <div class="seg" role="group" aria-label="Filter">
        <button type="button" :aria-pressed="store.filter === 'all'" @click="store.filter = 'all'">Alles</button>
        <button type="button" :aria-pressed="store.filter === 'changes'" @click="store.filter = 'changes'">Wijzigingen</button>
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
        <div class="hunk"><span>{{ gp.label }}</span><span v-if="gp.adds" class="h-add">+{{ gp.adds }}</span></div>
        <DiffLine v-for="r in gp.list" :key="r.key" :r="r" :unified="unified" />
      </template>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { store, setFocus, toggleSelect } from '../store.js'
import { SELECTABLE, MARK, metrics, metricsG, sportName, fmtTime, lineType, estimateFor } from '../lib/format.js'
import { lineBadge, lineVia } from '../lib/sync.js'
import DiffDetail from './DiffDetail.vue'

const props = defineProps({ r: { type: Object, required: true }, unified: Boolean })
const g = computed(() => props.r.garmin)
const t = computed(() => lineType(props.r))
const d = computed(() => new Date(props.r.start))
const dayName = computed(() => d.value.toLocaleDateString('nl-BE', { weekday: 'short' }))
const sel = computed(() => store.selected.has(props.r.key))
const isOpen = computed(() => store.open.has(props.r.key))
const canPick = computed(() => SELECTABLE.includes(props.r.state))
const est = computed(() => estimateFor(store.body, props.r.key))
const fresh = computed(() => store.fresh.has(props.r.key))
const cls = computed(() => [`l-${t.value}`, { noload: props.r.verify === 'no_load', on: sel.value, open: isOpen.value, focus: store.focusKey === props.r.key, fresh: fresh.value }])

const badge = computed(() => lineBadge(props.r, { selected: sel.value, unified: props.unified }))
const via = computed(() => lineVia(props.r))
function toggleOpen () { const k = props.r.key; store.open.has(k) ? store.open.delete(k) : store.open.add(k); store.focusKey = k }
function pick () { toggleSelect(props.r.key); store.focusKey = props.r.key }
function rowClick (e) { if (!e.target.closest('.detail, input, button')) setFocus(props.r.key) }
</script>

<template>
  <div v-if="unified" class="uline" :class="cls" @click="rowClick">
    <div class="gut">{{ d.getDate() }}</div>
    <div v-if="canPick" class="pick"><input type="checkbox" :checked="sel" :aria-label="`Selecteer rit van ${dayName} ${d.getDate()}`" @change="pick"></div>
    <div v-else class="mark" aria-hidden="true">{{ MARK[t] }}</div>
    <div class="cell">
      <div v-if="r.kind === 'local'" class="t"><span class="nm">{{ sportName(r) }}</span><time>{{ dayName }} {{ fmtTime(r.start) }}</time><span v-if="fresh" class="fresh-tag">Net opgehaald</span></div>
      <div v-else class="t"><span class="nm">{{ g.name || g.type || 'Activiteit' }}</span><time>{{ dayName }} {{ fmtTime(g.start) }}</time></div>
      <div class="m"><span v-for="m in (r.kind === 'local' ? metrics(r) : metricsG(g))" :key="m">{{ m }}</span></div>
      <div v-if="via" class="via">{{ via }}</div>
    </div>
    <div class="tail"><span v-if="badge" class="badge" :class="badge[0]">{{ badge[1] }}</span>
      <button class="expand" :aria-expanded="isOpen" aria-label="Details" @click="toggleOpen"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3l5 5-5 5" /></svg></button></div>
    <DiffDetail v-if="isOpen" :r="r" />
  </div>

  <div v-else class="line" :class="cls" @click="rowClick">
    <div class="side left" :class="{ hatch: r.kind !== 'local' }">
      <div class="gut">{{ d.getDate() }}</div>
      <div v-if="canPick" class="pick"><input type="checkbox" :checked="sel" :aria-label="`Selecteer rit van ${dayName} ${d.getDate()}`" @change="pick"></div>
      <div v-else class="mark" aria-hidden="true"></div>
      <div v-if="r.kind === 'local'" class="cell"><div class="t"><span class="nm">{{ sportName(r) }}</span><time>{{ dayName }} {{ fmtTime(r.start) }}</time><span v-if="fresh" class="fresh-tag">Net opgehaald</span></div>
        <div class="m"><span v-for="m in metrics(r)" :key="m">{{ m }}</span></div></div>
      <div v-else class="cell empty">Geen lokale rit</div>
    </div>
    <div class="side right" :class="{ hatch: !g && !['new', 'failed', 'exported', 'unverified'].includes(t) }">
      <div class="mark" aria-hidden="true">{{ MARK[t] }}</div>
      <div v-if="['new', 'failed', 'exported'].includes(t)" class="cell"><div class="t"><span class="nm">{{ sportName(r) }}</span><time>{{ fmtTime(r.start) }}</time></div>
        <div class="m"><span v-for="m in metrics(r)" :key="m">{{ m }}</span><span v-if="est">±load {{ est }}</span></div></div>
      <div v-else-if="t === 'ignored'" class="cell empty">Genegeerd, wordt niet geüpload</div>
      <div v-else-if="t === 'unverified'" class="cell"><div class="t"><span class="nm">{{ sportName(r) }}</span><time>{{ fmtTime(r.start) }}</time></div><div class="note">Geüpload, maar nog niet teruggevonden in Garmin</div></div>
      <div v-else-if="g" class="cell"><div class="t"><span class="nm">{{ g.name || g.type || 'Activiteit' }}</span><time>{{ fmtTime(g.start) }}</time></div>
        <div class="m"><span v-for="m in metricsG(g)" :key="m">{{ m }}</span></div></div>
      <div v-else-if="r.state === 'garmin_device'" class="cell empty">Opgenomen door je Garmin-toestel</div>
      <div v-else class="cell empty">Niet gevonden</div>
      <div class="tail"><span v-if="badge" class="badge" :class="badge[0]">{{ badge[1] }}</span>
        <button class="expand" :aria-expanded="isOpen" aria-label="Details" @click="toggleOpen"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3l5 5-5 5" /></svg></button></div>
    </div>
    <DiffDetail v-if="isOpen" :r="r" />
  </div>
</template>

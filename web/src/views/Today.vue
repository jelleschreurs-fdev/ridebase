<script setup>
// Vandaag: in één blik hoe je ervoor staat (vorm, herstel, materiaal, sync) en je laatste rit.
import { computed } from 'vue'
import { store } from '../store.js'
import { SELECTABLE, plural } from '../lib/format.js'
import { gearType, fmtDay } from '../lib/gear.js'
import RideHero from '../components/RideHero.vue'

const today = new Date().toLocaleDateString('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' })
const b = computed(() => store.body)
const form = computed(() => {
  const r = b.value?.ratio
  if (r == null) return { v: b.value?.acute ?? '–', s: 'Koppel de Personal API voor je belasting', cls: '' }
  const txt = r < 0.8 ? 'lager dan je gewoonte' : r > 1.3 ? 'hoger dan je gewoonte' : 'in balans met je gewoonte'
  return { v: b.value.acute, s: `Verhouding ${r.toFixed(2).replace('.', ',')}: ${txt}`, cls: r > 1.5 ? 'bad' : r > 1.3 || r < 0.8 ? 'warn' : '' }
})
const rec = computed(() => {
  const r = b.value?.recovery
  if (!r) return { v: '–', s: 'Geen herstelgegevens' }
  const low = r.hrv != null && r.hrv_low && r.hrv < r.hrv_low, high = r.rhr != null && r.rhr_avg != null && r.rhr >= r.rhr_avg + 3
  return { v: r.hrv ?? '–', u: r.hrv != null ? 'ms HRV' : '', cls: low || high ? 'warn' : '',
    s: [low ? 'HRV onder je bereik' : r.hrv != null ? 'HRV in je bereik' : null, high ? 'rusthartslag hoger' : null, r.sleep_score != null ? `slaap ${r.sleep_score}` : null].filter(Boolean).join(' · ') }
})
const parts = computed(() => {
  const g = store.gear; if (!g) return []
  return g.bikes.flatMap(bk => bk.components.filter(c => !c.retired && ['due', 'soon'].includes(g.stats?.[c.id]?.status))
    .map(c => ({ bike: bk, c, st: g.stats[c.id], label: gearType(g, c.part)?.label || c.part })))
    .sort((x, y) => (x.st.status === 'due' ? 0 : 1) - (y.st.status === 'due' ? 0 : 1))
})
const gearSum = computed(() => {
  const due = parts.value.filter(p => p.st.status === 'due').length, soon = parts.value.length - due
  if (!store.gear?.bikes.length) return { v: '–', s: 'Nog geen fietsen ingesteld', cls: '' }
  return { v: due || soon || '✓', cls: due ? 'bad' : soon ? 'warn' : 'add',
    s: due ? `${plural(due, 'onderdeel', 'onderdelen')} te vervangen` : soon ? `${plural(soon, 'onderdeel', 'onderdelen')} bijna op` : `${plural(store.gear.bikes.length, 'fiets', 'fietsen')} in orde` }
})
const nNew = computed(() => (store.plan?.rows || []).filter(r => SELECTABLE.includes(r.state)).length)
const todo = computed(() => {
  const t = []
  if (nNew.value) t.push({ dot: 'b', text: `${plural(nNew.value, 'rit', 'ritten')} nog niet in Garmin`, to: '/sync', act: 'Naar sync' })
  parts.value.slice(0, 4).forEach(p => t.push({ dot: p.st.status === 'due' ? 'bad' : 'w', text: `${p.label} op ${p.bike.name}: ${p.st.status === 'due' ? 'nu vervangen' : `rond ${fmtDay(p.st.eta)}`}`, to: '/materiaal', act: 'Bekijken', bike: p.bike.id }))
  ;(b.value?.notes || []).forEach(n => t.push({ dot: n.level === 'warn' ? 'w' : 'b', text: n.text, to: '/training', act: 'Training' }))
  if (store.plan && !store.plan.garmin_connected) t.push({ dot: 'w', text: 'Garmin is niet gekoppeld', act: 'Koppelen', dialog: true })
  return t
})
</script>

<template>
  <div class="page-head"><h1>Vandaag</h1><p>{{ today }}</p></div>
  <div class="sum-grid">
    <router-link to="/training" class="sum" :class="form.cls"><div class="k">Belasting 7 dagen</div><div class="v">{{ form.v }}</div><div class="s">{{ form.s }}</div></router-link>
    <router-link to="/lichaam" class="sum" :class="rec.cls"><div class="k">Herstel</div><div class="v">{{ rec.v }}<small v-if="rec.u">{{ rec.u }}</small></div><div class="s">{{ rec.s }}</div></router-link>
    <router-link to="/materiaal" class="sum" :class="gearSum.cls"><div class="k">Materiaal</div><div class="v">{{ gearSum.v }}</div><div class="s">{{ gearSum.s }}</div></router-link>
    <router-link to="/sync" class="sum" :class="nNew ? 'add' : ''"><div class="k">Sync naar Garmin</div><div class="v">{{ nNew ? '+' + nNew : '✓' }}</div><div class="s">{{ nNew ? 'nieuwe ritten klaar om te uploaden' : 'alles staat in Garmin' }}</div></router-link>
  </div>
  <section class="stage">
    <RideHero />
    <div class="side-col">
      <section class="card" aria-labelledby="todo-h">
        <div class="card-head"><h2 id="todo-h">Aandacht</h2><span class="sub">{{ todo.length ? plural(todo.length, 'punt', 'punten') : '' }}</span></div>
        <ul v-if="todo.length" class="todo">
          <li v-for="(x, i) in todo" :key="i"><span class="dot" :class="x.dot"></span><span>{{ x.text }}</span>
            <button v-if="x.dialog" type="button" @click="store.dialog = { kind: 'connect' }">{{ x.act }}</button>
            <router-link v-else :to="x.bike ? { path: x.to, query: { fiets: x.bike } } : x.to">{{ x.act }}</router-link></li>
        </ul>
        <div v-else class="body-empty">Niets dringends. Goede rit!</div>
      </section>
    </div>
  </section>
</template>

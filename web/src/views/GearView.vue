<script setup>
// Materiaal: één fiets tegelijk, getekend met hotspots, de volledige onderdelenlijst met slijtage, en je loopschoenen.
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { store, artState } from '../store.js'
import { gearType, fmtDay, fmtAge, fmtNum, COUNT_LABEL, partState, wearRank } from '../lib/gear.js'
import BikeCard from '../components/BikeCard.vue'
import MoreToggle from '../components/MoreToggle.vue'
import ShoesCard from '../components/ShoesCard.vue'
import EmptyGear from '../components/EmptyGear.vue'
import { narrow } from '../composables/narrow.js'

const route = useRoute(), router = useRouter()
const card = ref(null), showRetired = ref(false)
const bikes = computed(() => store.gear?.bikes || [])
const bike = computed(() => bikes.value.find(b => b.id === route.query.fiets) || bikes.value[0] || null)
watch(() => route.query.fiets, () => { artState.drawn = false })
function select (id) { router.replace({ query: { fiets: id } }) }

const st = computed(() => store.gear?.stats || {})
const bs = computed(() => bike.value ? store.gear.bike_stats?.[bike.value.id] || {} : {})
const comps = computed(() => (bike.value?.components || []).filter(c => showRetired.value || !c.retired).sort((x, y) => wearRank(y, st.value[y.id]) - wearRank(x, st.value[x.id])))
const state = c => partState(c, st.value[c.id])
// gsm: eerst wat aandacht vraagt (minstens de vier meest versleten), de rest op vraag
const allParts = ref(false), useOpen = ref(false)
const PEEK = 4
const mobileComps = computed(() => {
  if (allParts.value) return comps.value
  const urgent = comps.value.filter(c => ['due', 'soon'].includes(st.value[c.id]?.status))
  return comps.value.slice(0, Math.max(PEEK, urgent.length))
})
function zoom (c) { if (c.retired) return; window.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => card.value?.zoomTo(c.id), 350) }
</script>

<template>
  <div class="page-head"><h1>Materiaal</h1><p class="desc">Slijtage per onderdeel en per schoen, uit je sessies binnen en buiten</p></div>
  <div v-if="!store.gear" class="card empty-card"><h3>Materiaal wordt geladen…</h3></div>
  <div v-else-if="!bike" class="empty-pair">
    <EmptyGear kind="bike" title="Nog geen fietsen" text="Voeg je fietsen en onderdelen toe. Kilometers komen dan vanzelf uit je ritten, binnen en buiten."
      :hint="store.gear.garmin_bikes?.length ? `${store.gear.garmin_bikes.length} ${store.gear.garmin_bikes.length === 1 ? 'fiets' : 'fietsen'} gevonden in Garmin.` : ''"
      action="Fiets toevoegen" @add="store.dialog = { kind: 'gear' }" />
    <ShoesCard />
  </div>
  <section v-else class="gear-grid">
    <BikeCard ref="card" :bike="bike" :limit="0" @select="select" />
    <div class="side-col one">
      <section class="card" aria-labelledby="parts-h">
        <div class="card-head"><h2 id="parts-h">Onderdelen</h2><span class="sub">{{ fmtNum(bs.km) }} km · {{ bs.rides || 0 }} ritten</span></div>
        <ul class="mlist m-only" aria-label="Onderdelen">
          <li v-for="c in mobileComps" :key="c.id">
            <button type="button" class="mrow" :class="{ retired: c.retired }" :disabled="!!c.retired" @click="zoom(c)">
              <span class="mr-main"><b>{{ gearType(store.gear, c.part)?.label || c.part }}</b><span>{{ c.name || 'Zonder naam' }} · {{ fmtAge(st[c.id]?.age_days || 0) }}</span>
                <span v-if="st[c.id]?.pct != null" class="pbar" :class="st[c.id].status"><i :style="{ width: Math.min(100, st[c.id].pct * 100).toFixed(0) + '%' }"></i></span></span>
              <span class="mr-side"><b>{{ fmtNum(st[c.id]?.km) }} km</b><span class="pstate" :class="state(c)[0]">{{ state(c)[1] }}</span></span>
            </button>
          </li>
        </ul>
        <div v-if="narrow && comps.length > mobileComps.length || allParts" class="card-more m-only">
          <MoreToggle :open="allParts" :more="`Alle ${comps.length} onderdelen`" less="Alleen de belangrijkste" @toggle="allParts = !allParts" /></div>
        <div class="tscroll d-only">
          <table class="ptable">
            <thead><tr><th>Onderdeel</th><th class="num">Km</th><th>Slijtage</th><th>Vervangen</th></tr></thead>
            <tbody>
              <tr v-for="c in comps" :key="c.id" :class="{ retired: c.retired }" tabindex="0" @click="zoom(c)" @keydown.enter="zoom(c)">
                <td><div class="nm">{{ gearType(store.gear, c.part)?.label || c.part }}</div><div class="md">{{ c.name || 'Zonder naam' }} · {{ fmtAge(st[c.id]?.age_days || 0) }} · {{ COUNT_LABEL[c.counts] }}</div></td>
                <td class="num">{{ fmtNum(st[c.id]?.km) }}</td>
                <td><div v-if="st[c.id]?.pct != null" class="pbar" :class="st[c.id].status"><i :style="{ width: Math.min(100, st[c.id].pct * 100).toFixed(0) + '%' }"></i></div></td>
                <td><span class="pstate" :class="state(c)[0]">{{ state(c)[1] }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="card-foot">
          <button class="btn" @click="store.dialog = { kind: 'gear', bike: bike.id }">Onderdelen beheren</button>
          <label v-if="bike.components.some(c => c.retired)" class="chk"><input v-model="showRetired" type="checkbox"> Vervangen tonen</label>
        </div>
      </section>
      <section class="card" aria-labelledby="use-h">
        <div class="card-head"><h2 id="use-h">Gebruik</h2><span class="sub">{{ fmtNum(bs.km_indoor) }} binnen · {{ fmtNum(bs.km_outdoor) }} buiten</span></div>
        <div v-if="narrow" class="card-more"><MoreToggle :open="useOpen" more="Details" less="Verbergen" @toggle="useOpen = !useOpen" /></div>
        <dl v-if="!narrow || useOpen" class="kv">
          <dt>Sinds</dt><dd>{{ fmtDay(bs.since) }}</dd>
          <dt>Binnen</dt><dd>{{ fmtNum(bs.km_indoor) }} km</dd>
          <dt>Buiten</dt><dd>{{ fmtNum(bs.km_outdoor) }} km</dd>
          <dt>Nat</dt><dd>{{ fmtNum(bs.km_wet) }} km</dd>
          <dt>Laatste rit</dt><dd>{{ fmtDay(bs.last_ride) }}</dd>
          <dt>Telt voor</dt><dd>{{ [bike.indoor ? 'binnenritten' : null, bike.outdoor ? 'buitenritten' : null].filter(Boolean).join(' en ') || 'alleen zelf gekoppelde ritten' }}</dd>
        </dl>
      </section>
    </div>
  </section>
  <ShoesCard v-if="bike" />
</template>

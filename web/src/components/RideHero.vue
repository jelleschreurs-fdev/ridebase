<script setup>
// De ritkaart: een rit met zijn fiets (of schoen), kerncijfers, verloop, zones en uploadstatus.
import { ref, computed, watch } from 'vue'
import { store, artState, focusRows, focusRow, setFocus, rideStreams, activityDetails, detailStreams, assignRide, assignRun, toast } from '../store.js'
import { bikeSvg, shoeSvg, shoeParts, lookOf } from '../lib/bikeArt.js'
import { shoeColors } from '../lib/shoeColors.js'
import { SELECTABLE, SOURCE, fmtDate, fmtTime, sportName, isRun } from '../lib/format.js'
import { rideBike, rideGear, rideKeys, bikeAlerts, runShoe, runGear, runIndoor, fmtNum } from '../lib/gear.js'
import { rideHeadline, rideSpec, stateTag, zoneShares, stripBars, bikeSource } from '../lib/ride.js'
import BikeStage from './BikeStage.vue'
import BikeCard from './BikeCard.vue'
import BikeSwitch from './BikeSwitch.vue'
import MoreToggle from './MoreToggle.vue'
import GarminState from './GarminState.vue'
import RideStrip from './RideStrip.vue'
import RideZones from './RideZones.vue'
import { narrow } from '../composables/narrow.js'
import { wideScreen } from '../composables/wide.js'

// compact: op Vandaag (gsm) alleen wat je in één blik wilt weten, met een link naar de volledige rit
// wide: de kaart staat over de volle breedte; op een breed scherm komt dan alles naast de fiets
const props = defineProps({ compact: Boolean, wide: Boolean })
const open = ref(false)                       // gsm: verloop, zones en fietskeuze pas op vraag
const full = computed(() => !narrow.value || open.value)
const side = computed(() => props.wide && wideScreen.value && !narrow.value)

const stage = ref(null)
const r = computed(focusRow)
const rows = computed(focusRows)
const idx = computed(() => rows.value.findIndex(x => x.key === r.value?.key))
const run = computed(() => r.value && isRun(r.value))
const rb = computed(() => r.value && !run.value ? rideBike(r.value, store.gear) : null)
const vb = computed(() => !run.value && store.viewBike ? (store.gear?.bikes || []).find(b => b.id === store.viewBike) : null)

const st = ref(null)
watch(() => r.value?.key, async key => {
  st.value = null
  // lokale rit: de stromen uit het FIT-bestand; activiteit uit Garmin: het verloop dat Garmin bewaart
  const s = await rideStreams(r.value) || detailStreams(await activityDetails(r.value?.garmin?.id))
  if (key === r.value?.key) st.value = s
}, { immediate: true })

const art = computed(() => {
  if (!r.value) return ''
  const d = artState.drawn; artState.drawn = true
  if (run.value) { const sh = runShoe(r.value, store.gear); return shoeSvg(r.value, { drawn: d, shoe: sh, stats: sh ? store.gear.shoe_stats?.[sh.id] : null }) }
  return bikeSvg(r.value, st.value, { gear: store.gear, drawn: d })
})
// loopsessie: dezelfde schoen ook in echte 3D (kleuren en labels zoals in de tekening)
const shoe3d = computed(() => {
  if (!r.value || !run.value) return null
  const sh = runShoe(r.value, store.gear)
  return { colors: shoeColors(sh?.id, sh), parts: shoeParts(sh, sh ? store.gear.shoe_stats?.[sh.id] || {} : {}) }
})
// rit op een race- of aerofiets: de fiets in echte 3D; de tijdritfiets blijft getekend (model heeft geen aerobars)
const bike3d = computed(() => {
  if (!r.value || run.value) return null
  const L = lookOf(rideBike(r.value, store.gear))
  return L.type === 'road' || L.type === 'aero' ? { look: { frame: L.frame, tape: L.tape } } : null
})
const g = computed(() => r.value?.garmin)
const head = computed(() => rideHeadline(r.value, store.body))
const big = computed(() => [head.value.value, head.value.label])
const allSpec = computed(() => rideSpec(r.value, store.gear, st.value, run.value))
// gsm dichtgeklapt: de twee cijfers die het meest zeggen, duur en afstand plus vermogen (of hartslag)
const spec = computed(() => {
  if (full.value) return allSpec.value
  const by = l => allSpec.value.find(x => x[1] === l)
  return [by('duur · afstand'), by('gem. vermogen') || by('gem. hartslag')].filter(Boolean).map(([v, l]) => [v, l, false])
})
// op gsm de status alleen als je er iets mee moet doen
const showState = computed(() => !narrow.value || (!props.compact && (SELECTABLE.includes(r.value.state) || tag.value[0] === 'warn')))
const tag = computed(() => stateTag(r.value, store.selected.has(r.value.key)))
const zones = computed(() => zoneShares(r.value, st.value, store.body?.zones?.floors))
const strip = computed(() => stripBars(st.value))
// de zones ook voor de uitleg in 'Deze rit'
watch(zones, z => { store.focusZones = z || null }, { immediate: true })

const step = d => { const n = rows.value[idx.value + d]; if (n) setFocus(n.key) }
const by = computed(() => bikeSource(r.value, store.gear))
const manual = computed(() => rideGear(r.value, store.gear)?.by === 'zelf')
const alerts = computed(() => rb.value ? bikeAlerts(rb.value, store.gear) : null)
async function pickBike (e) { try { artState.drawn = true; await assignRide(rideKeys(r.value), e.target.value) } catch (err) { toast(err.message) } }
// loopsessie: welke schoen, binnen of buiten, en hoeveel km de schoen nu heeft
const shoe = computed(() => run.value ? runShoe(r.value, store.gear) : null)
const shoeBy = computed(() => ({ zelf: 'zelf gekozen', garmin: 'uit Garmin', regel: 'schoen in gebruik' })[runGear(r.value, store.gear)?.by] || '')
const shoeKm = computed(() => shoe.value ? store.gear.shoe_stats?.[shoe.value.id] : null)
const shoeChoices = computed(() => (store.gear?.shoes || []).filter(x => !x.retired || x.id === shoe.value?.id))
async function pickShoe (e) { try { await assignRun(rideKeys(r.value), e.target.value) } catch (err) { toast(err.message) } }
function showBike (id) { artState.drawn = false; store.viewBike = id }
function viewBike (id) { artState.drawn = false; store.viewBike = id && id !== rb.value?.id ? id : null }
</script>

<template>
  <article v-if="!r" class="hero"><div class="hero-empty">{{ store.plan ? 'Nog geen ritten in deze periode. Rijd een rit in MyWhoosh of voeg FIT-bestanden toe bij Sync.' : 'Ritten worden gelezen…' }}</div></article>

  <BikeCard v-else-if="vb" :bike="vb" :ride="r" :ride-bike="rb?.id" back-label="Terug naar de rit" @select="viewBike" @back="viewBike(null)" />

  <BikeStage v-else ref="stage" :art="art" :num="big[0]" :shoe3d="shoe3d" :bike3d="bike3d">
    <template #top>
      <div class="hero-top">
        <div>
          <div class="hero-kicker">{{ r.kind === 'local' ? sportName(r) : (g?.name || 'Activiteit') }} <span v-if="r.kind === 'local'">uit {{ SOURCE[r.source] || '' }}</span></div>
          <div class="hero-sub">{{ fmtDate(r.start) }}, {{ fmtTime(r.start) }}</div>
        </div>
        <div class="hero-nav">
          <GarminState v-if="side" :ride="r" class="top-g" />
          <button type="button" aria-label="Vorige rit" :disabled="idx <= 0" @click.stop="step(-1)"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 3L5 8l5 5" /></svg></button>
          <button type="button" aria-label="Volgende rit" :disabled="idx >= rows.length - 1" @click.stop="step(1)"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3l5 5-5 5" /></svg></button>
        </div>
      </div>
      <BikeSwitch v-if="!run && full && !compact" :active="rb?.id" :ride-bike="rb?.id" @select="viewBike" />
    </template>

    <template #meta>
      <div v-if="side" class="side-n" aria-hidden="true">{{ big[0] }}</div>
      <div class="l"><span class="sr">{{ big[0] }} </span>{{ big[1] }}</div>
      <div class="spec"><div v-for="[v, l, gsm] in spec" :key="l" class="spec-i" :class="{ 'm-only': gsm }"><b>{{ v }}</b><span>{{ l }}</span></div></div>
      <template v-if="!run && full && !compact">
        <button v-if="store.gear && !rb" type="button" class="spec-edit" @click.stop="store.dialog = { kind: 'gear' }">Fiets en onderdelen toevoegen</button>
        <div v-else-if="rb" class="bike-row">
          <label v-if="store.gear.bikes.length > 1" class="ride-bike" @click.stop><span>Fiets van deze rit</span>
            <select :value="rb.id" @change="pickBike">
              <option v-for="b in store.gear.bikes" :key="b.id" :value="b.id">{{ b.name }}</option>
              <option v-if="manual" value="">Automatisch</option>
            </select><em>{{ by }}</em></label>
          <button type="button" class="spec-edit" @click.stop="showBike(rb.id)">
            {{ rb.name }} · {{ alerts.live.length }} onderdelen
            <span v-if="alerts.due.length" class="gear-warn due">{{ alerts.due.length }} te vervangen</span>
            <span v-else-if="alerts.soon.length" class="gear-warn">{{ alerts.soon.length }} bijna op</span>
          </button>
        </div>
      </template>
      <template v-if="run && full && !compact && store.gear">
        <button v-if="!store.gear.shoes?.length" type="button" class="spec-edit" @click.stop="store.dialog = { kind: 'shoes' }">Loopschoenen toevoegen</button>
        <div v-else class="bike-row">
          <label class="ride-bike" @click.stop><span>Schoen · {{ runIndoor(r) ? 'loopband' : 'buiten' }}</span>
            <select :value="shoe?.id || ''" @change="pickShoe">
              <option v-if="!shoe" value="" disabled>Geen schoen</option>
              <option v-for="x in shoeChoices" :key="x.id" :value="x.id">{{ x.name }}</option>
              <option v-if="runGear(r, store.gear)?.by === 'zelf'" value="">Automatisch</option>
            </select><em>{{ shoeBy }}</em></label>
          <router-link v-if="shoe" class="spec-edit shoe-link" to="/materiaal">{{ fmtNum(shoeKm?.km) }} km op deze schoen<template v-if="shoeKm?.pct != null"> · {{ Math.round(shoeKm.pct * 100) }}%</template>
            <span v-if="shoeKm?.status === 'due'" class="gear-warn due">te vervangen</span>
            <span v-else-if="shoeKm?.status === 'soon'" class="gear-warn">bijna op</span>
          </router-link>
        </div>
      </template>
      <template v-if="side">
        <RideStrip v-if="strip" :strip="strip" />
        <RideZones v-if="zones" :zones="zones" />
      </template>
    </template>

    <template #bottom>
      <div v-if="narrow" class="hero-more">
        <router-link v-if="compact" class="more-toggle" to="/training">Bekijk de rit <span aria-hidden="true">›</span></router-link>
        <MoreToggle v-else :open="open" :more="run ? 'Verloop, zones en schoen' : 'Verloop, zones en fiets'" less="Minder van deze rit" @toggle="open = !open" />
      </div>
      <RideStrip v-if="strip && full && !compact && !side" :strip="strip" />
      <div v-if="!side && ((full && !compact) || showState)" class="hero-bottom">
        <RideZones v-if="zones && full && !compact" :zones="zones" />
        <div v-else></div>
        <GarminState v-if="showState" :ride="r" class="hero-state" />
      </div>
    </template>
  </BikeStage>
</template>

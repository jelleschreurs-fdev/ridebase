<script setup>
// De ritkaart: een rit met zijn fiets (of schoen), kerncijfers, verloop, zones en uploadstatus.
import { ref, computed, watch } from 'vue'
import { store, artState, focusRows, focusRow, setFocus, rideStreams, assignRide, toast } from '../store.js'
import { bikeSvg, shoeSvg } from '../lib/bikeArt.js'
import { SELECTABLE, SOURCE, fmtClock, fmtDate, fmtTime, sportName, isRun } from '../lib/format.js'
import { rideBike, rideGear, rideKeys, bikeAlerts } from '../lib/gear.js'
import { rideHeadline, rideSpec, stateTag, zoneShares, stripBars, bikeSource } from '../lib/ride.js'
import BikeStage from './BikeStage.vue'
import BikeCard from './BikeCard.vue'
import BikeSwitch from './BikeSwitch.vue'
import MoreToggle from './MoreToggle.vue'
import { narrow } from '../composables/narrow.js'

// compact: op Vandaag (gsm) alleen wat je in één blik wilt weten, met een link naar de volledige rit
const props = defineProps({ compact: Boolean })
const open = ref(false)                       // gsm: verloop, zones en fietskeuze pas op vraag
const full = computed(() => !narrow.value || open.value)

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
  const s = await rideStreams(r.value)
  if (key === r.value?.key) st.value = s
}, { immediate: true })

const art = computed(() => {
  if (!r.value) return ''
  const d = artState.drawn; artState.drawn = true
  return run.value ? shoeSvg(r.value, { drawn: d }) : bikeSvg(r.value, st.value, { gear: store.gear, drawn: d })
})
const g = computed(() => r.value?.garmin)
const head = computed(() => rideHeadline(r.value, store.body))
const big = computed(() => [head.value.value, head.value.label])
const allSpec = computed(() => rideSpec(r.value, store.gear, st.value))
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
const live = ref('')
function scrub (e) {
  const s = st.value, el = e.currentTarget, rect = el.getBoundingClientRect()
  const x = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1), i = Math.min(s.t.length - 1, Math.floor(x * s.t.length))
  live.value = [fmtClock(s.t[i]), s.power[i] ? `${s.power[i]} W` : null, s.hr[i] ? `${s.hr[i]} bpm` : null].filter(Boolean).join('   ')
  const svg = stage.value?.svg(); if (!svg) return
  let c = svg.querySelector('.cursor')
  if (!c) { c = document.createElementNS('http://www.w3.org/2000/svg', 'line'); c.setAttribute('class', 'cursor'); svg.appendChild(c) }
  const vx = 20 + x * 600; c.setAttribute('x1', vx); c.setAttribute('x2', vx); c.setAttribute('y1', 40); c.setAttribute('y2', 330)
}
function unscrub () { live.value = ''; stage.value?.svg()?.querySelector('.cursor')?.remove() }

const step = d => { const n = rows.value[idx.value + d]; if (n) setFocus(n.key) }
const by = computed(() => bikeSource(r.value, store.gear))
const manual = computed(() => rideGear(r.value, store.gear)?.by === 'zelf')
const alerts = computed(() => rb.value ? bikeAlerts(rb.value, store.gear) : null)
async function pickBike (e) { try { artState.drawn = true; await assignRide(rideKeys(r.value), e.target.value) } catch (err) { toast(err.message) } }
function showBike (id) { artState.drawn = false; store.viewBike = id }
function viewBike (id) { artState.drawn = false; store.viewBike = id && id !== rb.value?.id ? id : null }
</script>

<template>
  <article v-if="!r" class="hero"><div class="hero-empty">{{ store.plan ? 'Nog geen ritten in deze periode. Rijd een rit in MyWhoosh of voeg FIT-bestanden toe bij Sync.' : 'Ritten worden gelezen…' }}</div></article>

  <BikeCard v-else-if="vb" :bike="vb" :ride="r" :ride-bike="rb?.id" back-label="Terug naar de rit" @select="viewBike" @back="viewBike(null)" />

  <BikeStage v-else ref="stage" :art="art" :num="big[0]">
    <template #top>
      <div class="hero-top">
        <div>
          <div class="hero-kicker">{{ r.kind === 'local' ? sportName(r) : (g?.name || 'Activiteit') }} <span v-if="r.kind === 'local'">uit {{ SOURCE[r.source] || '' }}</span></div>
          <div class="hero-sub">{{ fmtDate(r.start) }}, {{ fmtTime(r.start) }}</div>
        </div>
        <div class="hero-nav">
          <button type="button" aria-label="Vorige rit" :disabled="idx <= 0" @click.stop="step(-1)"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 3L5 8l5 5" /></svg></button>
          <button type="button" aria-label="Volgende rit" :disabled="idx >= rows.length - 1" @click.stop="step(1)"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3l5 5-5 5" /></svg></button>
        </div>
      </div>
      <BikeSwitch v-if="!run && full && !compact" :active="rb?.id" :ride-bike="rb?.id" @select="viewBike" />
    </template>

    <template #meta>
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
    </template>

    <template #bottom>
      <div v-if="narrow" class="hero-more">
        <router-link v-if="compact" class="more-toggle" to="/training">Bekijk de rit <span aria-hidden="true">›</span></router-link>
        <MoreToggle v-else :open="open" more="Verloop, zones en fiets" less="Minder van deze rit" @toggle="open = !open" />
      </div>
      <div v-if="strip && full && !compact" class="hero-strip">
        <div class="strip" role="img" :aria-label="`Verloop van ${strip.what} over de rit`" @pointermove="scrub" @pointerdown="scrub" @pointerleave="unscrub">
          <i v-for="(b, i) in strip.bars" :key="i" :class="b.cls" :style="{ height: b.h + '%' }"></i>
        </div>
        <div class="strip-axis"><span>0:00</span><span :class="{ live }">{{ live || `${strip.what}, oranje is de zwaarste 5%` }}</span><span>{{ strip.end }}</span></div>
      </div>
      <div v-if="(full && !compact) || showState" class="hero-bottom">
        <div v-if="zones && full && !compact">
          <div class="zones-cap">Tijd per hartslagzone</div>
          <div class="zones">
            <div v-for="z in zones" :key="z.i" class="zone" :title="`Zone ${z.i + 1}: ${z.pct}%`">
              <div class="dots"><b v-for="k in 28" :key="k" :class="k - 1 >= 28 - z.dots ? (z.i >= 3 ? 'hot' : 'on') : ''"></b></div>
              <span>Z{{ z.i + 1 }} {{ z.pct }}%</span>
            </div>
          </div>
        </div>
        <div v-else></div>
        <div v-if="showState" class="hero-state">
          <span class="tag" :class="tag[0]"><span class="dot"></span>{{ tag[1] }}</span>
          <!-- uploaden gebeurt op één plek, bij Sync, waar je ook de controles ziet -->
          <router-link v-if="SELECTABLE.includes(r.state)" class="btn on-cobalt" :to="{ path: '/sync' }" @click="store.focusKey = r.key">Naar Garmin sturen</router-link>
        </div>
      </div>
    </template>
  </BikeStage>
</template>

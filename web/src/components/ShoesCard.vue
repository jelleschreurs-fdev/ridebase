<script setup>
// Loopschoenen: per schoen de kilometers, hoeveel daarvan op de loopband, en hoe ver tot de grens.
import { computed } from 'vue'
import { store } from '../store.js'
import { fmtDay, fmtNum, shoeSplit, shoeState, shoeOrder } from '../lib/gear.js'
import { plural } from '../lib/format.js'
import EmptyGear from './EmptyGear.vue'
import { SHOE, shoeColors } from '../lib/bikeArt.js'
import CardHead from './CardHead.vue'
import StatusDot from './StatusDot.vue'

const st = computed(() => store.gear?.shoe_stats || {})
const shoes = computed(() => shoeOrder(store.gear))
const live = computed(() => shoes.value.filter(x => !x.retired))
const total = computed(() => live.value.reduce((a, x) => a + (st.value[x.id]?.km || 0), 0))
const pct = x => Math.min(100, (st.value[x.id]?.pct || 0) * 100).toFixed(0)
const wearLabel = x => {
  const s = st.value[x.id] || {}
  return s.pct == null ? 'geen grens' : `${Math.round(s.pct * 100)}% van ${fmtNum(x.limit_km)} km`
}
const open = id => { store.dialog = { kind: 'shoes', shoe: id } }
</script>

<template>
  <EmptyGear v-if="!shoes.length" kind="shoe" title="Nog geen loopschoenen"
    text="Voeg je loopschoenen toe. Kilometers komen dan vanzelf uit je loopsessies, apart voor buiten en de loopband."
    :hint="store.gear?.garmin_shoes?.length ? `${plural(store.gear.garmin_shoes.length, 'schoen', 'schoenen')} gevonden in Garmin.` : ''"
    action="Schoen toevoegen" @add="open(null)" />
  <section v-else class="card shoes" aria-labelledby="shoes-h">
    <CardHead title="Loopschoenen" hid="shoes-h" :sub="live.length ? `${fmtNum(total)} km op ${plural(live.length, 'schoen', 'schoenen')} in gebruik` : ''" />
    <ul class="shoe-list">
      <li v-for="x in shoes" :key="x.id">
        <button type="button" class="shoe-row" :class="{ retired: x.retired }" :aria-label="`${x.name}: ${fmtNum(st[x.id]?.km)} km, ${shoeState(x, st[x.id])[1]}. Bewerken`" @click="open(x.id)">
          <svg class="shoe-ico" :viewBox="SHOE.box" aria-hidden="true"><path class="u" :d="SHOE.upper" :fill="shoeColors(x.id, x)[0].panel" /><path class="m" :d="SHOE.mid" :fill="shoeColors(x.id, x)[0].rim" /><path class="r" :d="SHOE.sole" /><path class="c" :d="SHOE.collar" :stroke="shoeColors(x.id, x)[0].accent" /></svg>
          <span class="sh-main">
            <b>{{ x.name }}</b>
            <span class="sh-sub">sinds {{ fmtDay(x.installed) }} · {{ plural(st[x.id]?.runs || 0, 'sessie', 'sessies') }}<template v-if="st[x.id]?.last_run"> · laatste {{ fmtDay(st[x.id].last_run) }}</template></span>
            <span v-if="!(st[x.id]?.runs)" class="sh-sub">{{ x.start_km ? `${fmtNum(x.start_km)} km van voor Ridebase` : 'Nog geen loopsessies in Garmin' }}</span>
            <template v-else>
            <span class="split" aria-hidden="true">
              <i class="out" :style="{ flexGrow: shoeSplit(st[x.id]).outdoor }"></i><i class="in" :style="{ flexGrow: shoeSplit(st[x.id]).indoor }"></i>
            </span>
            <span class="split-l"><span><StatusDot tone="out" />{{ fmtNum(st[x.id]?.km_outdoor) }} km buiten</span><span><StatusDot tone="in" />{{ fmtNum(st[x.id]?.km_indoor) }} km loopband</span><span v-if="x.start_km">+ {{ fmtNum(x.start_km) }} km van voor Ridebase</span></span>
            </template>
          </span>
          <span class="sh-side">
            <b>{{ fmtNum(st[x.id]?.km) }} <small>km</small></b>
            <span v-if="!x.retired" class="pbar" :class="st[x.id]?.status"><i :style="{ width: pct(x) + '%' }"></i></span>
            <span class="pstate" :class="shoeState(x, st[x.id])[0]">{{ x.retired ? shoeState(x, st[x.id])[1] : wearLabel(x) }}</span>
            <span v-if="!x.retired && st[x.id]?.status !== 'ok'" class="pstate" :class="shoeState(x, st[x.id])[0]">{{ shoeState(x, st[x.id])[1] }}</span>
          </span>
        </button>
      </li>
    </ul>
    <div class="card-foot"><button class="btn" type="button" @click="open(null)">Schoenen beheren</button></div>
  </section>
</template>

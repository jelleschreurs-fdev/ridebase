<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { store, saveGear, toast } from '../store.js'
import { lookOf } from '../lib/bikeArt.js'
import { gearType, fmtDay, COUNT_LABEL } from '../lib/gear.js'

const dlg = ref(null), table = ref(null)
const draft = ref([]), idx = ref(0), showRetired = ref(false), busy = ref(false)
let original = ''
const dirty = () => JSON.stringify(draft.value) !== original
const rid = () => Math.random().toString(16).slice(2, 10)
const b = computed(() => draft.value[idx.value])
const rows = computed(() => b.value ? b.value.components.filter(c => showRetired.value || !c.retired) : [])
const L = computed(() => b.value?.look)
const WH = { deep: 'Hoge velg', mid: 'Middelhoge velg', shallow: 'Lage velg' }
const SELECTS = computed(() => [
  ['type', 'Type', { tt: 'Tijdritfiets', aero: 'Aero racefiets', road: 'Racefiets' }],
  ['frame_style', 'Frame-opbouw', { diamond: 'Klassiek (ruit)', beam: 'Balk, zonder zitbuis' }],
  ['stays', 'Achtervork', { '': 'Automatisch', high: 'Hoog', dropped: 'Verlaagd', none: 'Geen' }],
  ['cockpit', 'Stuur', { auto: 'Volgens type', tt: 'Tijdritstuur', drop: 'Racestuur' }],
  ['wheel_front', 'Voorwiel', WH], ['wheel_rear', 'Achterwiel', { disc: 'Dichte schijf', ...WH }],
  ['brakes', 'Remmen', { rim: 'Velgremmen', disc: 'Schijfremmen' }],
])
const PARTS = [['decal', 'onderbuis'], ['fork', 'vork'], ['seatpost', 'zadelpen'], ['rims', 'velgen']]

watch(() => store.dialog, async d => {
  if (d?.kind !== 'gear') { if (dlg.value?.open) dlg.value.close(); return }
  if (!store.gear) { store.dialog = null; return toast('Gegevens nog niet geladen.') }
  draft.value = JSON.parse(JSON.stringify(store.gear.bikes)).map(({ photo_v, ...x }) => ({ ...x, garmin_uuid: x.garmin_uuid || '', look: lookOf(x) }))
  if (!draft.value.length) draft.value.push({ id: rid(), name: 'Mijn fiets', indoor: true, outdoor: true, garmin_uuid: '', look: lookOf(null), components: [] })
  original = JSON.stringify(draft.value)
  idx.value = Math.max(0, draft.value.findIndex(x => x.id === d.bike)); showRetired.value = false
  if (!dlg.value.open) dlg.value.showModal()
  if (d.comp) { await nextTick(); table.value?.querySelector(`[data-row="${d.comp}"] input`)?.focus() }
})
function closed () { if (store.dialog?.kind === 'gear') store.dialog = null }
// Escape of Sluiten: niet zomaar wijzigingen weggooien
function requestClose (e) {
  if (dirty() && !confirm('Je wijzigingen zijn nog niet bewaard. Toch sluiten?')) { e?.preventDefault(); return }
  store.dialog = null
}

function togglePart (v, on) { L.value.accent_parts = on ? [...new Set([...L.value.accent_parts, v])] : L.value.accent_parts.filter(x => x !== v) }
function setPart (c, v) { const t = gearType(store.gear, v); Object.assign(c, { part: v, counts: t.counts, limit_km: t.limit_km, limit_months: t.limit_months }) }
const num = v => v === '' || v == null ? null : Number(v)
function addBike () { draft.value.push({ id: rid(), name: `Fiets ${draft.value.length + 1}`, indoor: false, outdoor: true, garmin_uuid: '', look: lookOf(null), components: [] }); idx.value = draft.value.length - 1 }
function delBike () {
  const b = draft.value[idx.value], n = b.components.length
  if (!confirm(`${b.name || 'Deze fiets'} verwijderen${n ? `, met ${n} onderdelen en hun historiek` : ''}? Dit wordt definitief bij Opslaan.`)) return
  draft.value.splice(idx.value, 1); idx.value = 0
}
async function addComp () {
  const tp = gearType(store.gear, 'chain')
  b.value.components.push({ id: rid(), part: 'chain', name: '', installed: new Date().toISOString().slice(0, 10), retired: null, counts: tp.counts, limit_km: tp.limit_km, limit_months: tp.limit_months, start_km: 0 })
  await nextTick(); [...table.value.querySelectorAll('[data-row] select')].at(-1)?.focus()
}
function rmComp (id) { b.value.components = b.value.components.filter(c => c.id !== id) }
async function save () { busy.value = true; try { await saveGear(draft.value); store.dialog = null } catch (e) { toast(e.message) } finally { busy.value = false } }
</script>

<template>
  <dialog id="gear-dlg" ref="dlg" aria-labelledby="gear-h" @close="closed" @cancel="requestClose">
    <form v-if="b" method="dialog" class="dlg" @submit.prevent="save">
      <h2 id="gear-h">Fietsen en onderdelen</h2>
      <p>Kilometers komen uit je fietsritten in Garmin en uit MyWhoosh-ritten die nog niet in Garmin staan. Een rit binnen telt voor de fiets die je binnen gebruikt, een rit buiten voor de fiets die je buiten gebruikt. Per onderdeel kies je waar het meetelt.</p>
      <div class="gear-tabs">
        <span role="tablist" aria-label="Fietsen" style="display: contents">
          <button v-for="(x, i) in draft" :key="x.id" type="button" class="gtab" role="tab" :aria-selected="i === idx" @click="idx = i">{{ x.name || 'Fiets' }}</button>
        </span>
        <button type="button" class="gtab add" @click="addBike">+ Fiets</button>
      </div>
      <div class="gbike">
        <label class="field">Naam <input v-model="b.name" maxlength="60"></label>
        <label class="field">Fiets in Garmin <select v-model="b.garmin_uuid"><option value="">Niet gekoppeld</option><option v-for="g in store.gear.garmin_bikes || []" :key="g.uuid" :value="g.uuid">{{ g.name }}</option></select></label>
        <label class="chk"><input v-model="b.indoor" type="checkbox"> Gebruik ik binnen</label>
        <label class="chk"><input v-model="b.outdoor" type="checkbox"> Gebruik ik buiten</label>
        <button v-if="draft.length > 1" type="button" class="btn ghost-sm" @click="delBike">Fiets verwijderen</button>
      </div>
      <fieldset class="look"><legend>Uitzicht in de ritkaart</legend>
        <label v-for="[k, lbl, map] in SELECTS" :key="k" class="field">{{ lbl }} <select v-model="L[k]" @change="k === 'type' && (L.type_set = true)"><option v-for="(t, v) in map" :key="v" :value="v">{{ t }}</option></select></label>
        <label class="field col">Frame <input v-model="L.frame" type="color"></label>
        <label class="field col">Accent <input v-model="L.accent" type="color"></label>
        <label class="field col">{{ L.type === 'tt' ? 'Armkussens' : 'Stuurlint' }} <input v-model="L.tape" type="color"></label>
        <div class="field">Accent op <span class="chips">
          <label v-for="[v, t] in PARTS" :key="v" class="chk"><input type="checkbox" :checked="L.accent_parts.includes(v)" @change="togglePart(v, $event.target.checked)"> {{ t }}</label>
          <label class="chk"><input type="checkbox" :checked="!!L.rim_decal" @change="L.rim_decal = $event.target.checked ? '#FFFFFF' : ''"> lichte velgstrepen</label></span></div>
      </fieldset>
      <p class="hint">Welke fiets bij een rit hoort: zelf gekozen in de ritkaart, anders de fiets die je in Garmin aan de activiteit hangt, anders je binnen- of buitenfiets. Natte buitenritten tellen zwaarder voor ketting, cassette en remblokken.</p>
      <p v-if="!store.gear.garmin" class="hint">Garmin is niet gekoppeld: alleen ritten op deze computer tellen nu mee.</p>
      <p v-else-if="!(store.gear.garmin_bikes || []).length" class="hint">Geen fietsen gevonden in Garmin. Voeg ze toe in Garmin Connect bij Uitrusting, dan kun je ze hier koppelen.</p>
      <div ref="table" class="gtable">
        <div class="grow head" aria-hidden="true"><span>Onderdeel</span><span>Naam of model</span><span>Sinds</span><span>Telt mee</span><span>Grens km</span><span>Km bij montage</span><span></span></div>
        <div v-for="c in rows" :key="c.id" class="grow" :class="{ retired: c.retired }" role="group" :aria-label="gearType(store.gear, c.part)?.label || c.part" :data-row="c.id">
          <select :value="c.part" aria-label="Onderdeel" @change="setPart(c, $event.target.value)"><option v-for="t in store.gear.types" :key="t.id" :value="t.id">{{ t.label }}</option></select>
          <input v-model="c.name" data-f="name" maxlength="120" placeholder="bv. 25 mm tubeless" aria-label="Naam">
          <input v-model="c.installed" type="date" aria-label="Gemonteerd op">
          <select v-model="c.counts" aria-label="Telt mee"><option v-for="(v, k) in COUNT_LABEL" :key="k" :value="k">{{ v }}</option></select>
          <input :value="c.limit_km ?? ''" type="number" min="0" step="500" placeholder="geen" aria-label="Grens in km" @input="c.limit_km = num($event.target.value)">
          <input :value="c.start_km || ''" type="number" min="0" step="100" placeholder="0" aria-label="Km bij montage" @input="c.start_km = num($event.target.value)">
          <span class="gact"><em v-if="c.retired">tot {{ fmtDay(c.retired) }}</em><button type="button" aria-label="Verwijderen" @click="rmComp(c.id)">×</button></span>
        </div>
        <p v-if="!rows.length" class="hint">Nog geen onderdelen. Begin met banden, ketting en cassette.</p>
      </div>
      <div class="gfoot">
        <button type="button" class="btn" @click="addComp">+ Onderdeel</button>
        <label v-if="b.components.some(c => c.retired)" class="chk"><input v-model="showRetired" type="checkbox"> Vervangen onderdelen tonen</label>
      </div>
      <div class="row-btns">
        <button class="btn" type="button" @click="requestClose()">Sluiten</button>
        <button class="btn cobalt" type="submit" :disabled="busy">Opslaan</button>
      </div>
    </form>
  </dialog>
</template>

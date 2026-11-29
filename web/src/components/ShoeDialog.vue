<script setup>
// Loopschoenen beheren: naam, koppeling met Garmin, binnen of buiten, grens en km bij aankoop.
import { ref, watch, nextTick } from 'vue'
import { store, saveShoes, toast } from '../store.js'
import { shoeColors } from '../lib/shoeColors.js'

const dlg = ref(null), list = ref(null)
const draft = ref([]), busy = ref(false)
let original = ''
const dirty = () => JSON.stringify(draft.value) !== original
const rid = () => Math.random().toString(16).slice(2, 10)
const today = () => new Date().toISOString().slice(0, 10)
const num = v => v === '' || v == null ? null : Number(v)

watch(() => store.dialog, async d => {
  if (d?.kind !== 'shoes') { if (dlg.value?.open) dlg.value.close(); return }
  if (!store.gear) { store.dialog = null; return toast('Gegevens nog niet geladen.') }
  draft.value = JSON.parse(JSON.stringify(store.gear.shoes || [])).map(x => ({ ...x, garmin_uuid: x.garmin_uuid || '' }))
  if (!draft.value.length) add(false)
  original = JSON.stringify(draft.value)
  if (!dlg.value.open) dlg.value.showModal()
  await nextTick()
  list.value?.querySelector(`[data-shoe="${d.shoe || draft.value[0].id}"] input`)?.focus()
})
function closed () { if (store.dialog?.kind === 'shoes') store.dialog = null }
function requestClose (e) {
  if (dirty() && !confirm('Je wijzigingen zijn nog niet bewaard. Toch sluiten?')) { e?.preventDefault(); return }
  store.dialog = null
}
// nieuwe schoen; uit Garmin overgenomen krijgt meteen de naam, de koppeling en Garmins eigen grens
async function add (focus = true, g = null) {
  draft.value.push({ id: rid(), name: g?.name || `Schoen ${draft.value.length + 1}`, installed: today(), retired: null,
    indoor: true, outdoor: true, start_km: 0, limit_km: g?.max_km || 700, garmin_uuid: g?.uuid || '', brand: '', model: '' })
  if (!focus) return
  await nextTick(); list.value.querySelector('[data-shoe]:last-child input')?.select()
}
const unlinked = () => (store.gear?.garmin_shoes || []).filter(g => !draft.value.some(x => x.garmin_uuid === g.uuid))
function rm (x) {
  if (!confirm(`${x.name || 'Deze schoen'} verwijderen? De kilometers verdwijnen bij Opslaan. Kies liever "Uit gebruik" als je de historiek wilt houden.`)) return
  draft.value = draft.value.filter(y => y.id !== x.id)
}
// eigen kleuren: vertrek van wat de tekening nu toont, zodat één kleur wijzigen de rest niet verandert
const colorsOf = x => x.colors || shoeColors(x.id)[0]
function setColor (x, k, v) { x.colors = { ...colorsOf(x), [k]: v } }
async function save () { busy.value = true; try { await saveShoes(draft.value); store.dialog = null } catch (e) { toast(e.message) } finally { busy.value = false } }
</script>

<template>
  <dialog id="shoe-dlg" ref="dlg" aria-labelledby="shoe-h" @close="closed" @cancel="requestClose">
    <form method="dialog" class="dlg" @submit.prevent="save">
      <h2 id="shoe-h">Loopschoenen</h2>
      <p>Kilometers komen uit je loopsessies in Garmin. Een sessie op de loopband telt als binnen, de rest als buiten.</p>
      <div v-if="unlinked().length" class="shoe-import">
        <span>In Garmin:</span>
        <button v-for="g in unlinked()" :key="g.uuid" type="button" class="btn ghost-sm" @click="add(true, g)">+ {{ g.name }}</button>
      </div>
      <div ref="list" class="shoe-edit">
        <fieldset v-for="x in draft" :key="x.id" :data-shoe="x.id" :class="{ retired: x.retired }">
          <legend class="sr">{{ x.name || 'Schoen' }}</legend>
          <label class="field wide">Naam <input v-model="x.name" maxlength="60" required></label>
          <label class="field">Merk <input v-model="x.brand" maxlength="40" placeholder="optioneel"></label>
          <label class="field">Model <input v-model="x.model" maxlength="60" placeholder="optioneel"></label>
          <label class="field wide">Schoen in Garmin <select v-model="x.garmin_uuid"><option value="">Niet gekoppeld</option><option v-for="g in store.gear?.garmin_shoes || []" :key="g.uuid" :value="g.uuid">{{ g.name }}</option></select></label>
          <label class="field">In gebruik sinds <input v-model="x.installed" type="date"></label>
          <label class="field">Grens km <input :value="x.limit_km ?? ''" type="number" min="0" step="50" placeholder="geen" @input="x.limit_km = num($event.target.value)"></label>
          <label class="field">Km bij aankoop <input :value="x.start_km || ''" type="number" min="0" step="10" placeholder="0" @input="x.start_km = num($event.target.value) || 0"></label>
          <div class="field">Telt voor <span class="chips">
            <label class="chk"><input v-model="x.outdoor" type="checkbox"> buiten</label>
            <label class="chk"><input v-model="x.indoor" type="checkbox"> loopband</label></span></div>
          <div class="field wide shoe-cols">Kleuren in de tekening
            <span class="chips">
              <label class="col"><input type="color" :value="colorsOf(x).rim" @input="setColor(x, 'rim', $event.target.value)"> zool</label>
              <label class="col"><input type="color" :value="colorsOf(x).panel" @input="setColor(x, 'panel', $event.target.value)"> bovenkant</label>
              <label class="col"><input type="color" :value="colorsOf(x).accent" @input="setColor(x, 'accent', $event.target.value)"> veters en accent</label>
              <button v-if="x.colors" type="button" class="btn ghost-sm" @click="x.colors = null">Standaardkleuren</button>
            </span></div>
          <div class="shoe-act">
            <label class="chk"><input type="checkbox" :checked="!!x.retired" @change="x.retired = $event.target.checked ? today() : null"> Uit gebruik</label>
            <button type="button" class="btn ghost-sm" @click="rm(x)">Verwijderen</button>
          </div>
        </fieldset>
      </div>
      <p class="hint">Welke schoen bij een sessie hoort: zelf gekozen in de ritkaart, anders de schoen die je in Garmin aan de activiteit hangt, anders je schoen in gebruik voor buiten of de loopband. Vuistregel voor de grens: 500 à 800 km, afhankelijk van schoen en gewicht.</p>
      <p v-if="!store.gear?.garmin" class="hint">Garmin is niet gekoppeld: zonder Garmin zijn er geen loopsessies om te tellen.</p>
      <div class="gfoot"><button type="button" class="btn" @click="add()">+ Schoen</button></div>
      <div class="row-btns">
        <button class="btn" type="button" @click="requestClose()">Sluiten</button>
        <button class="btn cobalt" type="submit" :disabled="busy">Opslaan</button>
      </div>
    </form>
  </dialog>
</template>

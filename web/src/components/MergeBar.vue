<script setup>
import { ref, computed } from 'vue'
import { store, upload, setDevice } from '../store.js'
import { SELECTABLE, lineType } from '../lib/format.js'

const busy = ref(false), notifyAsk = ref('Notification' in window && Notification.permission === 'default')
const p = computed(() => store.plan)
const nAdd = computed(() => (p.value?.rows || []).filter(r => ['new', 'failed', 'exported'].includes(lineType(r))).length)
const n = computed(() => store.selected.size)

// meldingen: [soort, icoon, tekst, actie?]  actie = { label, run }
const checks = computed(() => {
  const pl = p.value; if (!pl) return []
  const c = [], st = pl.status || { read: {}, upload: {} }, conn = tab => () => { store.dialog = { kind: 'connect', tab } }
  if (!pl.garmin_connected) c.push(['no', '×', 'Garmin niet gekoppeld, dus er is niet gecontroleerd wat er al in staat.', { label: 'Koppelen', run: conn() }])
  else if (pl.garmin_error) c.push(['no', '×', `Garmin gaf een fout: ${pl.garmin_error}`, { label: 'Opnieuw koppelen', run: conn() }])
  else if (st.read.source === 'personal_api') c.push(['ok', '✓', 'Vergeleken via de officiële Garmin Personal API, geen duplicaten in de selectie'])
  else if (st.read.source === 'csv') c.push(['ok', '✓', 'Vergeleken met je Garmin-export, geen duplicaten in de selectie'])
  else c.push(['wn', '!', 'Vergeleken via de Garmin-login (onofficieel). Met een Personal API-key werkt de controle stabieler.', { label: 'Key instellen', run: conn('key') }])
  if (notifyAsk.value && pl.mywhoosh?.configured)
    c.push(['ok', '·', 'Elk uur wordt stil gekeken naar nieuwe ritten.', { label: 'Melding op dit toestel bij een nieuwe rit', run: async () => { try { await Notification.requestPermission() } catch {} notifyAsk.value = false } }])
  if (pl.mywhoosh?.last_failure) c.push(['no', '×', `${pl.mywhoosh.last_failure.message} Je kan FIT-bestanden nog altijd zelf toevoegen. Een nieuwe versie van de endpoints lost dit meestal op.`])
  const noLoad = pl.rows.filter(r => r.verify === 'no_load').length
  if (noLoad) c.push(['wn', '!', `${noLoad} geüploade ${noLoad === 1 ? 'rit telt' : 'ritten tellen'} niet mee voor je trainingsbelasting in Garmin`])
  const unver = pl.rows.filter(r => r.state === 'unverified').length
  if (unver) c.push(['wn', '!', `${unver} ${unver === 1 ? 'upload is' : 'uploads zijn'} nog niet bevestigd door Garmin`])
  if (pl.device?.startsWith('onbekend:')) c.push(['no', '×', `M2G_DEVICE ${pl.device.slice(9)} is geen gekend toestel. Gebruik bv. edge1040. Er wordt niets geüpload tot dit klopt.`])
  else if (pl.device) c.push(['ok', '✓', `Ritten worden geüpload als ${pl.device}, zodat Garmin trainingsbelasting kan berekenen.${pl.device_from_env ? ' Ingesteld in je .env.' : ''}`, pl.device_from_env ? null : { label: 'Uitzetten', run: () => setDevice('') }])
  else c.unshift(['wn', '!', 'Ritten gaan als MyWhoosh-bestand naar Garmin, en Garmin berekent dan meestal geen trainingsbelasting.', { label: 'Uploaden als Edge 1040', run: () => setDevice('edge1040'), device: true }])
  const miss = pl.rows.filter(r => r.avg_power_missing && SELECTABLE.includes(r.state)).length
  if (miss) c.push(['wn', '!', `Gemiddeld vermogen ontbreekt bij ${miss} ${miss === 1 ? 'rit' : 'ritten'} en wordt aangevuld voor het uploaden`])
  if (!pl.mywhoosh_dir && !pl.rows.length) c.push(['wn', '!', 'Nog geen ritten. Sleep FIT-bestanden uit MyWhoosh of je Strava-archief naar de lijst, of kies FIT-bestanden toevoegen'])
  if (!pl.can_upload && pl.garmin_connected) c.push(['wn', '!', `Uploaden is niet gekoppeld: ritten worden klaargezet in ${pl.home}/to_upload.`, { label: 'Inloggen voor uploads', run: conn('login') }])
  const prio = x => ({ no: 0, wn: 1, ok: 2 }[x[0]]) + (x[3]?.device ? -0.5 : 0)
  return c.sort((a, b) => prio(a) - prio(b))
})
const shown = computed(() => store.checksOpen ? checks.value : checks.value.slice(0, 2))
const goLabel = computed(() => busy.value ? (p.value.can_upload ? 'Uploaden en controleren…' : 'Bezig…')
  : !n.value ? (p.value?.can_upload ? 'Uploaden' : 'Klaarzetten') : `${n.value} ${n.value === 1 ? 'rit' : 'ritten'} ${p.value.can_upload ? 'uploaden' : 'klaarzetten'}`)
function selectNew () { p.value?.rows.filter(r => r.state === 'new').forEach(r => store.selected.add(r.key)) }
async function go () { busy.value = true; try { await upload() } finally { busy.value = false } }
</script>

<template>
  <section v-if="p" class="merge" aria-label="Uploaden">
    <ul class="checks">
      <li v-for="(c, i) in shown" :key="i" :class="c[0]"><span class="ic">{{ c[1] }}</span><span>{{ c[2] }} <button v-if="c[3]" class="btn ghost" @click="c[3].run">{{ c[3].label }}</button></span></li>
      <li v-if="checks.length > 2" class="more"><span class="ic"></span><button class="btn ghost" @click="store.checksOpen = !store.checksOpen">{{ store.checksOpen ? 'Minder tonen' : `Nog ${checks.length - 2} ${checks.length - 2 === 1 ? 'melding' : 'meldingen'}` }}</button></li>
    </ul>
    <div class="merge-act">
      <span class="sel-n mono">{{ n ? `${n}/${nAdd} geselecteerd` : '' }}</span>
      <button v-if="nAdd && n !== nAdd" id="select-new" class="btn" @click="selectNew">Alle nieuwe selecteren</button>
      <button class="btn go" :disabled="!n || busy" @click="go">{{ goLabel }}</button>
    </div>
  </section>
</template>

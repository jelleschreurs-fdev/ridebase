<script setup>
// Details onder de ritkaart, in dezelfde opbouw als Lichaam: links de gemiddelden van de sessie, dan het verloop
// (waar het zwaar was en waar het vanzelf ging), rechts het materiaal met vervangadvies. Eerst het antwoord, daarna de cijfers.
import { ref, computed, watch } from 'vue'
import { api, store, focusRows, focusRow, activityDetails } from '../store.js'
import { detailTiles, detailList, splitBars, sessionGear, story, detailChart } from '../lib/detail.js'
import DetailChart from './DetailChart.vue'
import { relSeries } from '../lib/overview.js'
import { isRun, plural } from '../lib/format.js'
import { insight } from '../lib/insight.js'
import InfoBtn from './InfoBtn.vue'
import MetricBoard from './MetricBoard.vue'
import CardHead from './CardHead.vue'
import StatusDot from './StatusDot.vue'

const r = computed(() => focusRow())
const run = computed(() => r.value && isRun(r.value))
const what = computed(() => run.value ? 'loopsessie' : 'rit')
const many = computed(() => run.value ? 'loopsessies' : 'ritten')
const T = computed(() => r.value ? detailTiles(r.value, focusRows()) : { tiles: [], n: 0, ok: false })
const list = computed(() => r.value ? detailList(r.value, T.value.tiles.map(t => t.k)) : [])
const hint = computed(() => T.value.hint)
// duiding per tegel; de ⓘ opent het cijfer met de grafiek van je vorige sessies
const tiles = computed(() => T.value.tiles.map(t => ({ ...t, ins: insight(t.id, { s: t.s, v: Number(String(t.v).replace(',', '.')) }) })))
const hintIns = computed(() => insight('efficiency', { text: hint.value }))
const mmss = v => `${Math.floor(v / 60)}:${String(Math.round(v % 60)).padStart(2, '0')}`
const dlabel = d => new Date(d).toLocaleDateString('nl-BE', { day: 'numeric', month: 'short' })
function metricOf (t) {
  const h = t.hist
  const prev = h ? h.values.slice(0, -1).filter(v => v != null) : []
  const avg = prev.length ? prev.reduce((x, y) => x + y, 0) / prev.length : null
  return { item: t.ins, value: t.v, unit: t.u, chart: h ? { kind: 'line', values: h.values, labels: h.dates.map(dlabel), nowLabel: `deze ${what.value}`, dataLabel: `vorige ${many.value}`,
    refs: avg != null ? [{ v: avg, label: 'gem.', legend: `gemiddelde van je vorige ${many.value}` }] : [], fmt: t.id === 'pace' ? mmss : (v => Math.round(t.id === 'speed' ? v * 10 : v) / (t.id === 'speed' ? 10 : 1)),
    caption: `Je vorige ${many.value} met ongeveer dezelfde afstand, de laatste is deze.${t.id === 'pace' ? ' Lager is sneller.' : ''}`, aria: `${t.k} over je vorige ${many.value}` } : null }
}
// MetricBoard: tegels met grafiek per cijfer; zones en de opmerking over afstand per hartslag zijn extra keuzes zonder tegel
const focus = ref(null), focusZones = ref(null)
const tog = id => { focus.value = focus.value === id ? null : id }
const boardTiles = computed(() => tiles.value.map(t => ({ ...t, chart: t.ins ? metricOf(t).chart : null })))
const extras = computed(() => {
  const out = []
  if (hintIns.value) out.push({ id: 'efficiency', k: 'Afstand per hartslag', ins: hintIns.value })
  const z = focusZones.value, zi = z && insight('zones', { zones: z })
  if (zi) out.push({ id: 'zones', k: 'Hartslagzones', ins: zi, chart: { kind: 'zones', caption: 'Zone 1–2 rustig, zone 3 stevig, zone 4–5 zwaar.', items: z.map(x => ({ label: `Zone ${x.i + 1}`, pct: x.pct, tone: x.i <= 1 ? 'good' : x.i === 2 ? 'mid' : 'hot' })) } })
  return out
})
// overzicht: tempo of snelheid en hartslag over je vorige sessies, tegenover hun gemiddelde; omhoog = beter
const overview = computed(() => {
  const ser = tiles.value.filter(t => t.hist).map(t => ({ id: t.id, label: t.k, values: relSeries(t.hist.values, { invert: t.id === 'pace' || t.id === 'hr' }), invert: t.id === 'pace' || t.id === 'hr' })).filter(x => x.values)
  if (ser.length < 1) return null
  const h = tiles.value.find(t => t.hist).hist
  return { kind: 'multi', series: ser, labels: h.dates.map(dlabel), zeroLabel: `gemiddelde van deze ${many.value}`,
    caption: `Je vorige ${many.value} met ongeveer dezelfde afstand; het laatste punt is deze ${what.value}.${ser.some(x => x.id === 'hr') ? ' Hartslag staat omgekeerd: lager bij hetzelfde tempo is beter.' : ''}`,
    aria: `Evolutie over je vorige ${many.value}` }
})
watch(() => r.value?.key, () => { focus.value = null })
// de ⓘ bij de zones op de ritkaart (vaste hoogte) maakt de uitleg hier groot
watch(() => store.zonesFocus, z => { if (!z) return; focusZones.value = z; focus.value = 'zones'; store.zonesFocus = null })


// rondes: alleen voor activiteiten in Garmin; per activiteit één keer opgehaald
const laps = ref(null), lapsState = ref('')
const cache = new Map()
watch(() => r.value?.garmin?.id, async id => {
  laps.value = null
  if (!id) { lapsState.value = 'none'; return }
  if (cache.has(id)) { laps.value = cache.get(id); lapsState.value = laps.value?.length ? 'ok' : 'none'; return }
  lapsState.value = 'loading'
  try {
    const res = await api(`/api/activity/splits?id=${encodeURIComponent(id)}`)
    cache.set(id, res.splits)
    if (r.value?.garmin?.id === id) { laps.value = res.splits; lapsState.value = res.splits?.length ? 'ok' : 'none' }
  } catch { lapsState.value = 'none' }
}, { immediate: true })
// verloop: de tijdreeks uit Garmin, ook één keer per activiteit
const det = ref(null), detState = ref('')
watch(() => r.value?.garmin?.id, async id => {
  det.value = null
  if (!id) { detState.value = 'none'; return }
  detState.value = 'loading'
  const d = await activityDetails(id)
  if (r.value?.garmin?.id === id) { det.value = d; detState.value = d ? 'ok' : 'none' }
}, { immediate: true })
const chart = computed(() => det.value && detailChart(det.value, run.value))
const st = computed(() => det.value && story(det.value, run.value))
const bands = computed(() => (st.value?.points || []).filter(p => (p.kind === 'hard' || p.kind === 'easy') && p.range)
  .map(p => ({ kind: p.kind, range: p.range, label: p.kind === 'hard' ? 'zwaarst' : 'makkelijkst' })))
const lit = ref('')

const bars = computed(() => splitBars(laps.value, run.value))
const best = computed(() => bars.value?.find(b => b.tag === 'best'))
const showVals = computed(() => bars.value && bars.value.length <= 14)
const short = v => v.replace(' /km', '').replace(' km/u', '')

const sg = computed(() => r.value ? sessionGear(r.value, store.gear) : null)
const openGear = () => { store.dialog = sg.value?.kind === 'shoe' ? { kind: 'shoes', shoe: sg.value.items[0]?.id } : { kind: 'gear' } }
const dotOf = a => a === 'due' ? 'w due' : a === 'soon' ? 'w' : 'ok'
</script>

<template>
  <section v-if="r && (T.tiles.length || bars || chart || sg)" class="stage det" aria-label="Details van de gekozen sessie">
    <div class="side-col one">
      <section v-if="T.tiles.length" class="card" aria-labelledby="det-h">
        <CardHead :title="`Deze ${what}`" hid="det-h" :sub="T.ok ? `gemiddeld, tegenover je vorige ${plural(T.n, what, many)}` : 'gemiddeld'" />
        <MetricBoard v-model:selected="focus" :tiles="boardTiles" :extras="extras" :overview="overview"
          overview-title="Tegenover je vorige sessies" overview-sub="hoger in de grafiek is beter" />
        <p v-if="hint" class="det-note">{{ hint }}
          <InfoBtn label="Afstand per hartslag" :open="focus === 'efficiency'" @toggle="tog('efficiency')" /></p>
        <p v-else-if="!T.ok" class="det-note">Nog geen eerdere {{ many }} met ongeveer dezelfde afstand in deze periode. Vanaf twee zie je hier of je sneller of zuiniger werd; kies bovenaan een langere periode om verder terug te kijken.</p>
        <dl v-if="list.length" class="kv">
          <template v-for="[k, v] in list" :key="k"><dt>{{ k }}</dt><dd>{{ v }}</dd></template>
        </dl>
      </section>

      <section v-if="chart" class="card" aria-labelledby="vl-h">
        <CardHead title="Verloop" hid="vl-h" sub="zwaarste en makkelijkste stuk" />
        <DetailChart :chart="chart" :bands="bands" :active="lit" />
        <ul v-if="st" class="story">
          <li v-for="p in st.points" :key="p.title" @pointerenter="lit = p.kind" @pointerleave="lit = ''">
            <StatusDot :tone="p.kind" /><b>{{ p.title }}</b><span class="sv">{{ p.value }}</span>
            <span class="st">{{ p.text }}</span>
          </li>
        </ul>
      </section>
      <section v-else-if="detState === 'loading'" class="card">
        <CardHead title="Verloop" />
        <p class="body-empty">Verloop wordt gelezen…</p>
      </section>

      <section v-if="bars && !chart" class="card" aria-labelledby="km-h">
        <CardHead :title="run ? 'Tempo per km' : 'Snelheid per ronde'" hid="km-h" :sub="best ? `snelste: ${best.label}, ${best.value}` : ''" />
        <div class="load-body">
          <div class="bars km" :class="{ vals: showVals }" aria-hidden="true">
            <div v-for="b in bars" :key="b.i" class="b" :class="{ wk: b.tag === 'best', part: b.partial }" :title="`${b.label}: ${b.value}${b.hr ? ', ' + Math.round(b.hr) + ' bpm' : ''}`">
              <i :style="{ height: b.w + '%' }"></i><span v-if="showVals" class="bv">{{ short(b.value) }}</span>
            </div>
          </div>
          <div class="bars-axis"><span>{{ bars[0].label }}</span><span>{{ bars.at(-1).label }}</span></div>
          <div class="legend"><span><i style="background:var(--cobalt)"></i>snelste {{ run ? 'km' : 'ronde' }}</span>
            <span><i style="background:var(--ink);opacity:.8"></i>{{ run ? 'andere km' : 'andere rondes' }}</span>
            <span>hoger is sneller</span></div>
          <table class="sr"><caption>{{ run ? 'Tempo per km' : 'Snelheid per ronde' }}</caption>
            <tbody>
              <tr><th>Ronde</th><th>{{ run ? 'Tempo' : 'Snelheid' }}</th><th>Hartslag</th></tr>
              <tr v-for="b in bars" :key="b.i"><td>{{ b.label }}</td><td>{{ b.value }}</td><td>{{ b.hr ? Math.round(b.hr) + ' bpm' : '–' }}</td></tr>
            </tbody>
          </table>
        </div>
      </section>
      <section v-else-if="!chart && detState !== 'loading' && (lapsState === 'loading' || (r.kind === 'local' && !r.garmin))" class="card">
        <CardHead :title="run ? 'Tempo per km' : 'Snelheid per ronde'" />
        <p class="body-empty">{{ lapsState === 'loading' ? 'Rondes worden gelezen…' : `De rondes komen uit Garmin. Deze ${what} staat er nog niet in.` }}</p>
      </section>
    </div>

    <div class="side-col">
      <section v-if="sg" class="card" aria-labelledby="sg-h">
        <CardHead title="Materiaal" hid="sg-h" :sub="sg.name || (run ? 'geen schoen gekoppeld' : 'geen fiets gekoppeld')" />
        <ul v-if="sg.items.length" class="todo sg">
          <li v-for="it in sg.items" :key="it.id">
            <button type="button" class="todo-row" @click="openGear">
              <StatusDot :tone="dotOf(it.advice[0])" />
              <span class="todo-t"><span class="sg-name"><b>{{ it.name }}</b><small v-if="it.sub"> · {{ it.sub }}</small></span>
                <span class="sg-line"><span class="sg-bar" aria-hidden="true"><i :class="it.advice[0]" :style="{ width: (it.pct ?? 0) + '%' }"></i></span>
                  <span class="sg-km">{{ it.km != null ? Math.round(it.km).toLocaleString('nl-BE') : '–' }}<template v-if="it.limit"> van {{ it.limit.toLocaleString('nl-BE') }}</template> km</span></span>
                <span class="sg-a" :class="it.advice[0]">{{ it.advice[1] }}</span></span>
              <span class="todo-a">Bekijken</span>
            </button>
          </li>
        </ul>
        <div v-else class="body-empty">Koppel een {{ run ? 'schoen' : 'fiets' }}, dan zie je hier hoe versleten die is en wanneer je ze best vervangt.
          <button class="btn ghost" type="button" @click="openGear">{{ run ? 'Schoen toevoegen' : 'Fiets toevoegen' }}</button></div>
      </section>
    </div>
  </section>
</template>

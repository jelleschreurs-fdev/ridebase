<script setup>
// Details onder de ritkaart, in dezelfde opbouw als Lichaam: links de gemiddelden van de sessie, dan het verloop
// (waar het zwaar was en waar het vanzelf ging), rechts het materiaal met vervangadvies. Eerst het antwoord, daarna de cijfers.
import { ref, computed, watch, nextTick } from 'vue'
import { api, store, focusRows, focusRow, activityDetails } from '../store.js'
import { detailTiles, detailList, splitBars, sessionGear, story, detailChart } from '../lib/detail.js'
import DetailChart from './DetailChart.vue'
import { isRun, plural } from '../lib/format.js'
import { insight } from '../lib/insight.js'
import ExplainPanel from './ExplainPanel.vue'
import InfoBtn from './InfoBtn.vue'

const r = computed(() => focusRow())
const run = computed(() => r.value && isRun(r.value))
const what = computed(() => run.value ? 'loopsessie' : 'rit')
const many = computed(() => run.value ? 'loopsessies' : 'ritten')
const T = computed(() => r.value ? detailTiles(r.value, focusRows()) : { tiles: [], n: 0, ok: false })
const list = computed(() => r.value ? detailList(r.value, T.value.tiles.map(t => t.k)) : [])
const hint = computed(() => T.value.hint)
// duiding per tegel; één uitlegpaneel per kaart
const shown = ref(null)
const tiles = computed(() => T.value.tiles.map(t => ({ ...t, ins: insight(t.id, { s: t.s, v: Number(String(t.v).replace(',', '.')) }) })))
const hintIns = computed(() => insight('efficiency', { text: hint.value }))
const zonesIns = computed(() => store.focusZones ? insight('zones', { zones: store.focusZones }) : null)
const openItem = computed(() => shown.value === 'efficiency' ? hintIns.value : shown.value === 'zones' ? zonesIns.value
  : tiles.value.find(t => t.id === shown.value)?.ins || null)
const tog = id => { shown.value = shown.value === id ? null : id }
// de ⓘ bij de zones op de ritkaart opent de uitleg hier
watch(shown, v => { store.explainOpen = v })
watch(() => store.explainReq, async req => {
  if (!req) return
  store.explainReq = null
  if (req === 'close') { shown.value = null; return }
  shown.value = req
  await nextTick()
  document.getElementById('det-explain')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
})
watch(() => r.value?.key ?? r.value?.id, () => { shown.value = null })

function spark (vals) {
  const v = (vals || []).filter(x => x != null)
  if (v.length < 3) return null
  const lo = Math.min(...v), hi = Math.max(...v), W = 100, H = 26
  const pts = v.map((x, i) => [(i / (v.length - 1) * W).toFixed(1), (H - 3 - (x - lo) / ((hi - lo) || 1) * (H - 6)).toFixed(1)])
  return 'M' + pts.map(p => p.join(' ')).join('L')
}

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
        <div class="card-head"><h2 id="det-h">Deze {{ what }}</h2>
          <span class="sub">{{ T.ok ? `gemiddeld, tegenover je vorige ${plural(T.n, what, many)}` : 'gemiddeld' }}</span></div>
        <div class="tiles">
          <div v-for="t in tiles" :key="t.k" class="tile">
            <div class="k">{{ t.k }}<span v-if="t.s" class="st"><span class="dot" :class="t.s[1]"></span>{{ t.s[0] }}</span>
              <InfoBtn v-if="t.ins" :label="t.k" :open="shown === t.id" controls="det-explain" @toggle="tog(t.id)" /></div>
            <div class="v">{{ t.v }}<small>{{ t.u }}</small></div>
            <svg v-if="spark(t.sp)" viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true">
              <path :d="spark(t.sp)" vector-effect="non-scaling-stroke" />
            </svg>
            <p v-if="t.ins?.kort" class="duid"><span class="dot" :class="t.ins.tone"></span>{{ t.ins.kort }}</p>
          </div>
        </div>
        <ExplainPanel v-if="openItem" id="det-explain" :item="openItem" @close="shown = null" />
        <p v-if="hint" class="det-note">{{ hint }}
          <InfoBtn label="Afstand per hartslag" :open="shown === 'efficiency'" controls="det-explain" @toggle="tog('efficiency')" /> De lijntjes tonen je vorige {{ many }} met ongeveer dezelfde afstand; hoger is beter.</p>
        <p v-else-if="T.ok" class="det-note">De lijntjes tonen je vorige {{ many }} met ongeveer dezelfde afstand; hoger is beter.</p>
        <p v-else-if="!T.ok" class="det-note">Nog geen eerdere {{ many }} met ongeveer dezelfde afstand in deze periode. Vanaf twee zie je hier of je sneller of zuiniger werd; kies bovenaan een langere periode om verder terug te kijken.</p>
        <dl v-if="list.length" class="kv">
          <template v-for="[k, v] in list" :key="k"><dt>{{ k }}</dt><dd>{{ v }}</dd></template>
        </dl>
      </section>

      <section v-if="chart" class="card" aria-labelledby="vl-h">
        <div class="card-head"><h2 id="vl-h">Verloop</h2><span class="sub">zwaarste en makkelijkste stuk</span></div>
        <DetailChart :chart="chart" :bands="bands" :active="lit" />
        <ul v-if="st" class="story">
          <li v-for="p in st.points" :key="p.title" @pointerenter="lit = p.kind" @pointerleave="lit = ''">
            <span class="dot" :class="p.kind"></span><b>{{ p.title }}</b><span class="sv">{{ p.value }}</span>
            <span class="st">{{ p.text }}</span>
          </li>
        </ul>
      </section>
      <section v-else-if="detState === 'loading'" class="card">
        <div class="card-head"><h2>Verloop</h2></div>
        <p class="body-empty">Verloop wordt gelezen…</p>
      </section>

      <section v-if="bars && !chart" class="card" aria-labelledby="km-h">
        <div class="card-head"><h2 id="km-h">{{ run ? 'Tempo per km' : 'Snelheid per ronde' }}</h2>
          <span v-if="best" class="sub">snelste: {{ best.label }}, {{ best.value }}</span></div>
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
        <div class="card-head"><h2>{{ run ? 'Tempo per km' : 'Snelheid per ronde' }}</h2></div>
        <p class="body-empty">{{ lapsState === 'loading' ? 'Rondes worden gelezen…' : `De rondes komen uit Garmin. Deze ${what} staat er nog niet in.` }}</p>
      </section>
    </div>

    <div class="side-col">
      <section v-if="sg" class="card" aria-labelledby="sg-h">
        <div class="card-head"><h2 id="sg-h">Materiaal</h2><span class="sub">{{ sg.name || (run ? 'geen schoen gekoppeld' : 'geen fiets gekoppeld') }}</span></div>
        <ul v-if="sg.items.length" class="todo sg">
          <li v-for="it in sg.items" :key="it.id">
            <button type="button" class="todo-row" @click="openGear">
              <span class="dot" :class="dotOf(it.advice[0])"></span>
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

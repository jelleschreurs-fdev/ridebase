// Eén gedeelde toestand voor de hele app: periode, ritten, lichaam, materiaal en selectie.
import { reactive } from 'vue'
import { SELECTABLE, iso, plural } from './lib/format.js'

export async function api (path, opts = {}) {
  const r = await fetch(path, { ...opts, headers: { 'X-M2G': '1', ...(opts.headers || {}) } })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) { const e = new Error(j.error || `Fout ${r.status}`); e.status = r.status; e.data = j; throw e }
  return j
}
const post = (path, body) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

const today = new Date()
const saved = k => { try { return localStorage.getItem(k) } catch { return null } }

export const store = reactive({
  from: iso(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 27, 12)),   // laatste 4 weken, zoals de belasting
  to: iso(today),
  plan: null, body: null, gear: null,
  metric: null,   // open uitleg van één cijfer: { item, value, unit, chart } (MetricDialog)
  loading: false, gearLoading: false,
  selected: new Set(), open: new Set(), fresh: new Set(),
  mwStuck: false,   // MyWhoosh bleef in gebruik ook toen je zelf op ophalen tikte
  filter: 'all', filterChosen: false, view: saved('m2g-view') || 'split',
  focusKey: null, viewBike: null,
  rideCache: new Map(),
  toasts: [],
  dialog: null,        // { kind: 'connect', tab }, { kind: 'gear', bike, comp } of { kind: 'shoes', shoe }
  checksOpen: false,
  lastEvent: null, nextCheck: null,
})

// tekenanimatie maar één keer; bewust niet reactief, anders tekent een update opnieuw
export const artState = { drawn: false }

let seq = 0
export function toast (msg, action = null) {
  const id = Math.random()
  store.toasts.push({ id, msg, action })
  setTimeout(() => dismissToast(id), action ? 10000 : 5000)
}
export function dismissToast (id) { store.toasts = store.toasts.filter(t => t.id !== id) }

export async function load () {
  const my = ++seq
  store.loading = true
  try {
    loadGear()
    const [p, b] = await Promise.all([
      api(`/api/plan?from=${store.from}&to=${store.to}`),
      api(`/api/body?to=${iso(new Date())}`).catch(() => null),   // belasting en herstel gaan altijd over nu
    ])
    if (my !== seq) return
    store.plan = p; store.body = b
    const valid = new Set(p.rows.filter(r => SELECTABLE.includes(r.state)).map(r => r.key))
    for (const k of [...store.selected]) if (!valid.has(k)) store.selected.delete(k)
  } catch (e) { toast(e.message) } finally { if (my === seq) store.loading = false }
}

let gearSeq = 0
async function loadGear () {
  const my = ++gearSeq
  store.gearLoading = true
  try {
    const g = await api('/api/gear')
    if (my === gearSeq) store.gear = g
  } catch { /* materiaal is optioneel; de rest werkt zonder */ } finally { if (my === gearSeq) store.gearLoading = false }
}

export const focusRows = () => (store.plan?.rows || []).filter(r => r.kind === 'local' || r.garmin)
export function focusRow () {
  const rows = focusRows()
  if (!rows.length) return null
  if (!store.focusKey || !rows.some(r => r.key === store.focusKey)) {
    const n = [...rows].reverse().find(r => SELECTABLE.includes(r.state))
    store.focusKey = (n || rows.at(-1)).key
  }
  return rows.find(r => r.key === store.focusKey)
}
export function setFocus (key) { if (key && key !== store.focusKey) { store.focusKey = key; store.viewBike = null } }
export function toggleSelect (k) { store.selected.has(k) ? store.selected.delete(k) : store.selected.add(k) }

export function rideStreams (r) {
  if (r?.kind !== 'local') return Promise.resolve(null)
  if (!store.rideCache.has(r.key)) store.rideCache.set(r.key, api(`/api/ride?key=${encodeURIComponent(r.key)}`).catch(() => null))
  return store.rideCache.get(r.key)
}

/** Verloop van een Garmin-activiteit ({t, dist, hr, speed, alt, cad, power}), één keer per activiteit opgehaald. */
const detailCache = new Map()
export function activityDetails (id) {
  if (!id) return Promise.resolve(null)
  if (!detailCache.has(id)) detailCache.set(id, api(`/api/activity/details?id=${encodeURIComponent(id)}`).then(x => x.details).catch(() => { detailCache.delete(id); return null }))
  return detailCache.get(id)
}
/** Zelfde vorm als de stromen van een lokale rit, zodat de ritkaart er haar verloop uit kan tekenen. */
export function detailStreams (d, bars = 90) {
  if (!d?.t?.length) return null
  // hooguit `bars` balken, zoals de stromen van een lokale rit
  const n = d.t.length, k = Math.max(1, Math.ceil(n / bars)), pick = (a, f) => {
    if (!a) return null
    const out = []
    for (let i = 0; i < n; i += k) { const c = a.slice(i, i + k).filter(v => v != null); out.push(c.length ? f(c) : null) }
    return out
  }
  const avg = c => Math.round(c.reduce((x, y) => x + y, 0) / c.length)
  return { t: pick(d.t, c => c.at(-1)), hr: pick(d.hr, avg) || [], alt: pick(d.alt, avg), power: pick(d.power, avg) || [], cadence: null }
}

/* sync-acties */
export async function upload () {
  const n = store.selected.size, p = store.plan
  const verb = p.can_upload ? 'uploaden naar Garmin Connect' : 'klaarzetten voor import'
  if (!confirm(`${n} ${n === 1 ? 'rit' : 'ritten'} ${verb}? Vlak voor het uploaden wordt Garmin nog eens gecontroleerd op duplicaten.`)) return
  try {
    const { results } = await post('/api/execute', { keys: [...store.selected], from: store.from, to: store.to })
    const c = s => results.filter(r => r.status === s).length, v = s => results.filter(r => r.verify === s).length
    const parts = []
    if (c('uploaded')) parts.push(`${c('uploaded')} geüpload`)
    if (c('exported')) parts.push(`${c('exported')} klaargezet in ${p.home}/to_upload`)
    if (c('duplicate') + c('in_garmin')) parts.push(`${c('duplicate') + c('in_garmin')} stonden al in Garmin`)
    if (c('failed')) parts.push(`${c('failed')} mislukt`)
    if (v('verified')) parts.push(`${v('verified')} bevestigd door Garmin`)
    if (v('no_load')) parts.push(`${v('no_load')} zonder trainingsbelasting`)
    if (v('pending')) parts.push(`${v('pending')} nog niet bevestigd`)
    toast(parts.join(', ') || 'Niets gedaan.')
    store.selected.clear()
  } catch (e) { toast(e.message) }
  await load()
}
export async function mark (key, action) {
  try { await post('/api/mark', { key, action }) } catch (e) { toast(e.message) }
  store.selected.delete(key); await load()
}
export async function setDevice (name) {
  try { await post('/api/device', { name }); toast(name ? 'Ritten worden voortaan geüpload als Edge 1040.' : 'Ritten gaan weer als MyWhoosh-bestand naar Garmin.') } catch (e) { toast(e.message) }
  await load()
}
export async function addFiles (files) {
  const list = [...files].filter(f => /\.fit(\.gz)?$/i.test(f.name))
  if (!list.length) { toast('Kies .fit-bestanden, bijvoorbeeld uit MyWhoosh of je Strava-archief.'); return }
  let ok = 0, earliest = null; const errs = [], keys = []
  for (const f of list) {
    try {
      const r = await api('/api/inbox', { method: 'POST', body: await f.arrayBuffer(), headers: { 'X-Filename': f.name } })
      ok++; keys.push(r.key); if (!earliest || r.start < earliest) earliest = r.start
    } catch (e) { errs.push(e.message) }
  }
  if (earliest && earliest < store.from) store.from = earliest
  toast([ok ? `${plural(ok, 'bestand', 'bestanden')} toegevoegd` : null, ...errs].filter(Boolean).join('. '))
  await load()
  const fresh = store.plan?.rows.filter(r => keys.includes(r.key) && SELECTABLE.includes(r.state)) || []
  fresh.forEach(r => store.selected.add(r.key)); if (fresh.length) store.focusKey = fresh.at(-1).key
}
export async function fetchMyWhoosh () {
  if (!store.plan?.mywhoosh?.configured) { store.dialog = { kind: 'connect', tab: 'mw' }; return }
  try {
    const r = await post('/api/mywhoosh/fetch', { from: store.from })
    store.mwStuck = false
    toast(r.new ? `${plural(r.new, 'nieuwe rit', 'nieuwe ritten')} opgehaald uit MyWhoosh` : 'Geen nieuwe ritten in MyWhoosh.')
    await load()
    store.plan.rows.filter(x => x.state === 'new' && x.source === 'cloud').forEach(x => store.selected.add(x.key))
  } catch (e) {
    // MyWhoosh nog open op een ander toestel: geen fout, wel de volgende stap tonen (zie lib/sync.js)
    if (e.data?.busy) { store.mwStuck = true; store.checksOpen = true; toast('MyWhoosh is nog open op een ander toestel. Sluit de app daar en probeer opnieuw.') } else toast(e.message)
    await load()
  }
}
// Terug in Ridebase na het sluiten van MyWhoosh of een bezoek aan mywhoosh.com: dan meteen opnieuw proberen.
let lastAutoRetry = 0
export function retryWhenBack () {
  if (!store.mwStuck || Date.now() - lastAutoRetry < 30_000) return
  lastAutoRetry = Date.now()
  fetchMyWhoosh()
}

/* materiaal-acties */
export async function saveGear (bikes) { store.gear = await post('/api/gear', { bikes }); artState.drawn = true; toast('Fietsen en onderdelen bewaard.') }
export async function assignRide (keys, bike) {
  store.gear = await post('/api/gear/assign', { rides: keys, bike: bike || null })
  toast(bike ? 'Rit gekoppeld. Kilometers zijn herrekend.' : 'Rit volgt weer Garmin of de regel.')
}
export async function saveShoes (shoes) { store.gear = await post('/api/gear', { shoes }); toast('Schoenen bewaard.') }
export async function assignRun (keys, shoe) {
  store.gear = await post('/api/gear/assign', { rides: keys, shoe: shoe || null })
  toast(shoe ? 'Sessie gekoppeld. Kilometers zijn herrekend.' : 'Sessie volgt weer Garmin of de regel.')
}
export async function replacePart (bike, component) {
  const before = JSON.parse(JSON.stringify(store.gear.bikes))
  const g = await post('/api/gear/replace', { bike, component })
  store.gear = g
  toast('Vervangen. Het nieuwe onderdeel telt vanaf vandaag.', { label: 'Ongedaan maken', run: async () => {
    store.gear = await post('/api/gear', { bikes: before }); toast('Vervangen ongedaan gemaakt.')
  } })
  return g.new_id
}
export { post }

/* achtergrond: alleen iets tonen als er iets nieuws is */
const BASE_TITLE = document.title
let unseen = 0
function notify (text) {
  toast(text)
  if (document.hidden) {
    unseen++; document.title = `(${unseen}) ${BASE_TITLE}`
    try { if ('Notification' in window && Notification.permission === 'granted') new Notification('Ridebase', { body: text, tag: 'ridebase' }) } catch {}
  }
}
export async function pollEvents () {
  let r
  try { r = await api(`/api/events?since=${store.lastEvent ?? 0}`) } catch { return }
  store.nextCheck = r.next_check
  if (store.lastEvent === null) { store.lastEvent = r.last; return }
  if (!r.events.length) return
  store.lastEvent = r.last
  let reload = false
  for (const e of r.events) {
    if (e.kind === 'found') { e.keys.forEach(k => { store.fresh.add(k); store.selected.add(k) }); notify(`${plural(e.count, 'nieuwe rit', 'nieuwe ritten')} gevonden in MyWhoosh`); reload = true }
    else if (e.kind === 'uploaded') { e.keys.forEach(k => store.fresh.add(k)); notify(`${plural(e.count, 'rit', 'ritten')} automatisch naar Garmin geüpload`); reload = true }
    else if (e.kind === 'error') { toast(e.message); reload = true }
  }
  if (reload) {
    const keys = r.events.flatMap(e => e.keys || [])
    const earliest = keys.length ? keys.slice().sort()[0].slice(0, 10) : null
    if (earliest && earliest < store.from) store.from = earliest
    await load()
    const first = keys.find(k => store.plan?.rows.some(x => x.key === k))
    if (first) store.focusKey = first
  }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { unseen = 0; document.title = BASE_TITLE; pollEvents(); retryWhenBack() } })

/** Opent de uitleg van één cijfer met zijn grote grafiek (components/MetricDialog.vue). */
export function openMetric (item, extra = {}) {
  if (item) store.metric = { item, ...extra }
}

/** Datumlabels voor n dagen die eindigen op `to` (ISO-datum), bv. '8 dec'. */
export function dayLabels (n, to) {
  const end = to ? new Date(to + 'T12:00:00') : new Date()
  return Array.from({ length: n }, (_, i) => new Date(end.getTime() - (n - 1 - i) * 864e5)
    .toLocaleDateString('nl-BE', { day: 'numeric', month: 'short' }))
}

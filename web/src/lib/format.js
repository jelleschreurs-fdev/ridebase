// Opmaak en domeinhulpjes, gedeeld door alle onderdelen.
export const SELECTABLE = ['new', 'failed', 'exported']
export const SPORT = { 1: 'Loopsessie', 2: 'Fietsrit', 5: 'Zwemsessie', 11: 'Wandeling',
  running: 'Loopsessie', cycling: 'Fietsrit', swimming: 'Zwemsessie', walking: 'Wandeling' }
export const SOURCE = { mywhoosh: 'MyWhoosh', archive: 'archief', inbox: 'inbox', cloud: 'MyWhoosh-cloud' }
export const MARK = { new: '+', failed: '!', exported: '+', ctx: ' ', overlap: '≈', done: '✓', unverified: '?', ignored: '', garmin_only: ' ' }

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
export const iso = d => d.toISOString().slice(0, 10)
export const fmtDur = s => { if (!s) return null; s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h}u${String(m).padStart(2, '0')}` : `${m} min` }
export const fmtClock = s => { s = Math.round(s || 0); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${m}:${String(s % 60).padStart(2, '0')}` }
export const fmtKm = m => m ? `${(m / 1000).toLocaleString('nl-BE', { maximumFractionDigits: 1 })} km` : null
export const fmtW = w => w ? `${Math.round(w)} W` : null
export const fmtHr = h => h ? `${Math.round(h)} bpm` : null
export const fmtLoad = l => l ? `load ${Math.round(l)}` : null
export const fmtTime = s => new Date(s).toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' })
export const fmtDate = s => new Date(s).toLocaleDateString('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' })
export const metrics = o => [fmtDur(o.duration_s), fmtKm(o.distance_m), fmtW(o.avg_power), fmtHr(o.avg_hr)].filter(Boolean)
export const metricsG = g => [fmtDur(g.duration_s), fmtKm(g.distance_m), fmtW(g.avg_power), fmtHr(g.avg_hr), fmtLoad(g.training_load)].filter(Boolean)
export const sportName = r => r.kind === 'local' && r.virtual ? 'Virtuele rit' : (SPORT[r.sport] || 'Activiteit')
export const isRun = r => r.kind === 'local' ? r.sport === 1 || r.sport === 'running' : /run/i.test(r.garmin?.type || '')
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`

export function weekStart (d) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x }
export function isoWeek (d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7))
  return Math.ceil(((t - new Date(Date.UTC(t.getUTCFullYear(), 0, 1))) / 864e5 + 1) / 7)
}
export function lineType (r) {
  if (r.state === 'in_garmin') return r.match === 'overlap' ? 'overlap' : 'ctx'
  if (r.state === 'garmin_device') return 'ctx'
  return r.state
}
export function shiftText (a, b) {
  const d = Math.round((new Date(b) - new Date(a)) / 60000)
  return d === 0 ? 'Zelfde start' : `Start ${Math.abs(d)} min ${d > 0 ? 'later' : 'vroeger'}`
}
export const estimateFor = (body, key) => body?.missing?.find(m => m.key === key)?.estimate ?? null

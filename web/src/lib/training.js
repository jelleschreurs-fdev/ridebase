// Training: totalen en één regel per activiteit. Puur, zonder Vue of store.
import { fmtDur, fmtKm, fmtW, fmtHr, sportName, isRun, estimateFor, weekStart, isoWeek } from './format.js'
import { rideBike, rideGear } from './gear.js'
import { lookOf } from './bikeArt.js'

/** Totalen over de periode. Belasting: Garmin waar die er is, anders de schatting. */
export function periodTotals (rows, body) {
  const sum = f => rows.reduce((a, r) => a + (f(r) || 0), 0)
  return {
    n: rows.length,
    dur: sum(r => r.duration_s || r.garmin?.duration_s),
    km: sum(r => r.distance_m || r.garmin?.distance_m),
    load: Math.round(sum(r => r.garmin?.training_load || estimateFor(body, r.key))),
  }
}

/** Eén tabelregel. Lopen en zwemmen krijgen geen fiets. */
export function activityRow (r, body, gear) {
  const g = r.garmin || {}, bike = isRun(r) ? null : rideBike(r, gear), w = rideGear(r, gear)?.weather
  const est = estimateFor(body, r.key)
  return {
    key: r.key,
    name: r.kind === 'local' ? sportName(r) : (g.name || g.type || 'Activiteit'),
    date: new Date(r.start).toLocaleDateString('nl-BE', { weekday: 'short', day: 'numeric', month: 'short' }),
    dur: fmtDur(r.duration_s || g.duration_s) || '–', km: fmtKm(r.distance_m || g.distance_m) || '–',
    w: fmtW(r.avg_power || g.avg_power) || '–', hr: fmtHr(r.avg_hr || g.avg_hr) || '–',
    load: g.training_load ? Math.round(g.training_load) : est ? `±${est}` : '–',
    bike, color: bike ? lookOf(bike).frame : null,
    wx: w ? [w.temp_c != null ? `${Math.round(w.temp_c)}°` : null, w.wet ? 'nat' : null].filter(Boolean).join(' ') : '',
  }
}

const DAYS = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo']
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/**
 * Ritten per week (maandag–zondag), nieuwste week eerst. Per week: 7 dagen met belasting
 * (Garmin of schatting apart), de ritten van die week en totalen. Lege weken in het bereik tellen mee,
 * zodat een week zonder training zichtbaar blijft.
 */
export function weekGroups (rows, body, gear, { from = null, to = null } = {}) {
  const weeks = new Map()
  const ensure = start => {
    const k = iso(start)
    if (!weeks.has(k)) {
      const days = DAYS.map((label, i) => {
        const d = new Date(start); d.setDate(d.getDate() + i)
        return { date: iso(d), label, num: d.getDate(), load: 0, est: 0, keys: [] }
      })
      const end = new Date(start); end.setDate(end.getDate() + 6)
      const mo = x => x.toLocaleDateString('nl-BE', { month: 'short' })
      weeks.set(k, { key: k, week: isoWeek(start), range: `${start.getDate()} ${mo(start)} – ${end.getDate()} ${mo(end)}`,
        days, lines: [], n: 0, dur: 0, km: 0, load: 0, est: 0 })
    }
    return weeks.get(k)
  }
  if (from && to) for (let d = weekStart(new Date(from)); d <= new Date(to); d.setDate(d.getDate() + 7)) ensure(new Date(d))
  for (const r of rows) {
    const t = new Date(r.start), w = ensure(weekStart(t)), day = w.days[(t.getDay() + 6) % 7]
    const g = r.garmin || {}, est = g.training_load ? 0 : (estimateFor(body, r.key) || 0)
    day.load += g.training_load || 0; day.est += est; day.keys.push(r.key)
    w.n++; w.dur += r.duration_s || g.duration_s || 0; w.km += r.distance_m || g.distance_m || 0
    w.load += g.training_load || 0; w.est += est
    w.lines.push({ ...activityRow(r, body, gear), day: day.label, time: t.toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' }) })
  }
  return [...weeks.values()].sort((a, b) => b.key.localeCompare(a.key)).map(w => ({
    ...w, load: Math.round(w.load), est: Math.round(w.est),
    lines: w.lines.sort((a, b) => b.key.localeCompare(a.key)),
    days: w.days.map(d => ({ ...d, load: Math.round(d.load), est: Math.round(d.est) })),
  }))
}

/** Korte zin over een week, voor schermlezers en de kop van de week. */
export function weekSummary (w) {
  if (!w.n) return 'Geen activiteiten'
  const parts = [`${w.n} ${w.n === 1 ? 'activiteit' : 'activiteiten'}`, fmtDur(w.dur), w.km ? fmtKm(w.km) : null]
  return parts.filter(Boolean).join(' · ')
}

/** Valt vandaag in deze week? Lokale datum, niet UTC. */
export const isThisWeek = (w, now = new Date()) => w.days.some(d => d.date === iso(now))

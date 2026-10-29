// Training: totalen en één regel per activiteit. Puur, zonder Vue of store.
import { fmtDur, fmtKm, fmtW, fmtHr, sportName, isRun, estimateFor } from './format.js'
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

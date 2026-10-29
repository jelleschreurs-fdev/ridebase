// Ritkaart: wat er over één rit getoond wordt. Puur, zonder Vue of store.
import { fmtDur, fmtKm, fmtHr, fmtW, fmtClock, lineType, estimateFor } from './format.js'
import { rideGear, rideIndoor } from './gear.js'

/** Groot getal op de kaart: Garmin-belasting, anders de schatting, anders de duur. */
export function rideHeadline (r, body) {
  const g = r?.garmin, est = estimateFor(body, r?.key)
  if (g?.training_load) return { value: Math.round(g.training_load), label: 'trainingsbelasting in Garmin' }
  if (est) return { value: '±' + est, label: 'geschatte belasting, nog niet in Garmin' }
  return { value: fmtDur(r?.duration_s || g?.duration_s) || '–', label: 'duur' }
}

/**
 * Kerncijfers naast de fiets: [waarde, label, alleenGsm]. Weer alleen als Garmin het kent.
 * Vermogen en cadans staan op een computer als callout in de tekening; op gsm is die te klein, dus komen ze hier.
 */
export function rideSpec (r, gear, streams = null) {
  const g = r.garmin || {}, out = []
  const dk = [fmtDur(r.duration_s || g.duration_s), fmtKm(r.distance_m || g.distance_m)].filter(Boolean).join(' · ')
  if (dk) out.push([dk, 'duur · afstand'])
  const hr = fmtHr(r.avg_hr || g.avg_hr)
  if (hr) out.push([hr, 'gem. hartslag'])
  const w = rideGear(r, gear)?.weather
  if (w && (w.temp_c != null || w.desc)) {
    const v = [w.temp_c != null ? `${Math.round(w.temp_c)} °C` : null, w.wet ? 'nat' : null].filter(Boolean).join(' · ') || '–'
    out.push([v, w.wet ? 'natte rit, telt zwaarder' : (w.desc || 'weer')])
  }
  const pw = fmtW(r.avg_power || g.avg_power)
  if (pw) out.push([[pw, r.np ? `NP ${Math.round(r.np)}` : null].filter(Boolean).join(' · '), 'gem. vermogen', true])
  const cad = streams?.cadence?.filter(Boolean)
  if (cad?.length) out.push([`${Math.round(cad.reduce((a, b) => a + b, 0) / cad.length)} rpm`, 'cadans', true])
  return out
}

/** Uploadstatus van een rit als [toon, tekst]. */
export function stateTag (r, selected = false) {
  return {
    new: ['add', selected ? 'Wordt toegevoegd aan Garmin' : 'Nog niet in Garmin'],
    failed: ['warn', 'Upload mislukt'], exported: ['warn', 'Klaargezet, nog importeren'],
    unverified: ['warn', 'Geüpload, nog niet bevestigd'], overlap: ['', 'Waarschijnlijk al in Garmin'],
    ctx: ['', 'Staat al in Garmin'], ignored: ['', 'Genegeerd'], garmin_only: ['', 'Alleen in Garmin'],
    done: r.verify === 'no_load' ? ['warn', 'In Garmin, telt niet mee'] : ['add', 'Staat in Garmin'],
  }[lineType(r)] || ['', '']
}

/**
 * Tijd per hartslagzone. Eigen hartslagstalen met je zonegrenzen gaan voor,
 * anders de zones die Garmin al berekende. `dots` is het aantal van 28 bolletjes.
 */
export function zoneShares (r, streams, floors) {
  let cnt = null
  if (floors && streams?.hr_samples?.length) {
    cnt = [0, 0, 0, 0, 0]
    for (const h of streams.hr_samples) {
      let i = -1
      floors.forEach((f, k) => { if (h >= f) i = k })
      if (i >= 0) cnt[i]++
    }
  } else if (r?.garmin?.hr_zones_s) cnt = r.garmin.hr_zones_s.map(x => x || 0)
  if (!cnt) return null
  const tot = cnt.reduce((a, b) => a + b, 0) || 1
  return cnt.map((c, i) => ({ i, pct: Math.round(c / tot * 100), dots: Math.round(c / tot * 28) }))
}

/** Verloop over de rit: vermogen als dat er is, anders hartslag. Zwaarste 5% krijgt 'peak'. */
export function stripBars (streams) {
  const usePower = streams?.power?.some(Boolean), p = usePower ? streams.power : streams?.hr
  if (!p?.length) return null
  const vals = p.map(v => v || 0), max = Math.max(...vals) || 1
  const p95 = [...vals].sort((a, b) => a - b)[Math.floor(vals.length * 0.95)]
  return {
    what: usePower ? 'vermogen' : 'hartslag',
    end: fmtClock(streams.t.at(-1)),
    bars: vals.map(v => ({ cls: v >= p95 && v > 0 ? 'peak' : v < max * 0.35 ? 'lo' : '', h: Math.max(8, v / max * 100).toFixed(1) })),
  }
}

/** Waarom deze fiets bij de rit hoort. */
export function bikeSource (r, gear) {
  const g = rideGear(r, gear)
  return g?.by === 'garmin' ? 'uit Garmin' : g?.by === 'zelf' ? 'zelf gekozen' : rideIndoor(r) ? 'binnenfiets' : 'buitenfiets'
}

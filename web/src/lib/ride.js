// Ritkaart: wat er over één rit getoond wordt. Puur, zonder Vue of store.
import { fmtDur, fmtKm, fmtHr, fmtW, fmtClock, lineType, estimateFor } from './format.js'
import { rideGear, rideIndoor } from './gear.js'

/** Groot getal op de kaart: Garmin-belasting, anders de schatting, anders de duur. */
export function rideHeadline (r, body) {
  const g = r?.garmin, est = estimateFor(body, r?.key)
  if (g?.training_load) return { value: Math.round(g.training_load), label: 'belasting' }
  if (est) return { value: '±' + est, label: 'geschatte belasting' }
  return { value: fmtDur(r?.duration_s || g?.duration_s) || '–', label: 'duur' }
}

/**
 * Kerncijfers naast de fiets: [waarde, label, alleenGsm]. Weer alleen als Garmin het kent.
 * Vermogen en cadans staan op een computer als callout in de tekening; op gsm is die te klein, dus komen ze hier.
 */
export function rideSpec (r, gear, streams = null, run = false) {
  const g = r.garmin || {}, out = []
  const dur = r.duration_s || g.duration_s, dist = r.distance_m || g.distance_m
  const dk = [fmtDur(dur), fmtKm(dist)].filter(Boolean).join(' · ')
  if (dk) out.push([dk, 'duur · afstand'])
  // hetzelfde drietal bij lopen en fietsen: duur en afstand, tempo of snelheid, hartslag
  if (dur && dist > 100) {
    const s = (g.moving_s || dur) / (dist / 1000)
    out.push(run ? [`${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')} /km`, 'gem. tempo']
      : [`${(3600 / s).toLocaleString('nl-BE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km/u`, 'gem. snelheid'])
  }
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

/**
 * Verloop over de rit: vermogen als dat er is, anders hartslag. Zwaarste 5% krijgt 'peak'.
 * De hoogte loopt van het rustigste tot het zwaarste stuk (niet van 0), zodat verschillen zichtbaar zijn.
 * Per balk ook tijd, hartslag en hoogte voor de tooltip; `alt` is het hoogteprofiel (0–100) als de rit heuvels had.
 */
export function stripBars (streams) {
  const usePower = streams?.power?.some(Boolean), p = usePower ? streams.power : streams?.hr
  if (!p?.length) return null
  const vals = p.map(v => v || 0), pos = vals.filter(v => v > 0).sort((a, b) => a - b)
  const max = pos.at(-1) || 1
  const p95 = [...vals].sort((a, b) => a - b)[Math.floor(vals.length * 0.95)]
  const floor = Math.min(pos[Math.floor(pos.length * 0.05)] || 0, max) * 0.85
  const y = v => v > 0 ? 12 + 88 * Math.max(0, (v - floor) / Math.max(max - floor, 1)) : 4
  const avg = pos.length ? Math.round(pos.reduce((a, b) => a + b, 0) / pos.length) : 0
  const alt = streams.alt?.length === vals.length ? streams.alt : null
  let profile = null, climb = null
  if (alt) {
    const a = alt.map((v, i) => v ?? alt.slice(0, i).reverse().find(x => x != null) ?? alt.find(x => x != null))
    const lo = Math.min(...a), hi = Math.max(...a)
    profile = a.map(v => Math.round((v - lo) / Math.max(hi - lo, 1) * 100))
    climb = { lo, hi, gain: a.reduce((g, v, i) => g + (i && v > a[i - 1] ? v - a[i - 1] : 0), 0) }
    // vlak (loopband, piste): geen hoogteprofiel en geen "0 hm"
    if (hi - lo < 3) { profile = null; climb = null }
  }
  const unit = usePower ? 'W' : 'bpm'
  return {
    what: usePower ? 'vermogen' : 'hartslag', unit,
    end: fmtClock(streams.t.at(-1)),
    avg: { v: avg, y: Math.round(y(avg)) },
    max,
    profile, climb,
    bars: vals.map((v, i) => ({
      cls: v >= p95 && v > 0 ? 'peak' : v < max * 0.35 ? 'lo' : '', h: y(v).toFixed(1),
      v, t: fmtClock(streams.t[i]), hr: usePower ? streams.hr?.[i] || null : null, alt: alt?.[i] ?? null,
    })),
  }
}

/** Tekst voor één punt in het verloop (tooltip en schermlezer). */
export function stripPoint (s, i) {
  const b = s.bars[i]
  if (!b) return ''
  return [b.t, b.v ? `${b.v} ${s.unit}` : null, b.hr ? `${b.hr} bpm` : null, b.alt != null ? `${b.alt} m` : null].filter(Boolean).join(' · ')
}

/** Waarom deze fiets bij de rit hoort. */
export function bikeSource (r, gear) {
  const g = rideGear(r, gear)
  return g?.by === 'garmin' ? 'uit Garmin' : g?.by === 'zelf' ? 'zelf gekozen' : rideIndoor(r) ? 'binnenfiets' : 'buitenfiets'
}

/**
 * Staat de rit in Garmin? Eén teken volstaat: vinkje, kruisje of uitroepteken.
 * send: alleen dan mag de knop om naar Garmin te sturen verschijnen.
 */
export function garminMark (r, selected = false) {
  const t = lineType(r)
  const no = (text, send = true) => ({ mark: '×', tone: 'no', text, send })
  const ok = text => ({ mark: '✓', tone: 'ok', text, send: false })
  if (t === 'new') return selected ? { mark: '+', tone: 'add', text: 'Wordt toegevoegd', send: true } : no('Niet in Garmin')
  if (t === 'failed') return no('Upload mislukt')
  if (t === 'exported') return no('Nog te importeren')
  if (t === 'unverified') return { mark: '?', tone: 'warn', text: 'Nog niet bevestigd', send: false }
  if (t === 'done' && r.verify === 'no_load') return { mark: '!', tone: 'warn', text: 'In Garmin, zonder belasting', send: false }
  if (t === 'overlap') return ok('Waarschijnlijk in Garmin')
  if (t === 'ignored') return { mark: '–', tone: '', text: 'Genegeerd', send: false }
  if (['done', 'ctx', 'garmin_only'].includes(t)) return ok('In Garmin')
  return { mark: '', tone: '', text: '', send: false }
}

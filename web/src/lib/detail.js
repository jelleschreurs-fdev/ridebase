// Details van één sessie: tempo of snelheid, rondes en de vergelijking met eerdere, gelijkaardige sessies.
// Puur rekenwerk, zonder Vue of store.
import { fmtDur, fmtClock, isRun } from './format.js'
import { rideIndoor, runShoe, rideBike, wearRank } from './gear.js'

const num = v => (typeof v === 'number' && isFinite(v) && v > 0 ? v : null)
const nl = (v, d = 1) => v.toLocaleString('nl-BE', { maximumFractionDigits: d, minimumFractionDigits: d })

/** Gemeten waarden van een rij, ook voor lokale ritten zonder Garmin. */
export function measures (r) {
  const g = r.garmin || {}
  const dist = num(g.distance_m) ?? num(r.distance_m), dur = num(g.duration_s) ?? num(r.duration_s)
  const moving = num(g.moving_s) ?? dur
  const speed = num(g.avg_speed) ?? (dist && moving ? dist / moving : null)   // m/s
  return { dist, dur, moving, speed, hr: num(g.avg_hr) ?? num(r.avg_hr), maxHr: num(g.max_hr), elev: num(g.elev_gain),
    cadence: num(g.cadence), kcal: num(g.calories), stride: num(g.stride_m), power: num(g.avg_power) ?? num(r.avg_power),
    start: new Date(r.start), run: isRun(r) }
}

export const paceOf = speed => (speed ? 1000 / speed : null)                    // s per km
export const fmtPace = s => (s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')} /km` : null)
export const fmtSpeed = v => (v ? `${nl(v * 3.6)} km/u` : null)

/** Kerncijfers die niet al op de ritkaart staan: [waarde, label]. Wat het toestel niet meet, valt weg. */
export function detailStats (r) {
  const m = measures(r), out = []
  if (m.speed) out.push(m.run ? [fmtPace(paceOf(m.speed)), 'gem. tempo'] : [fmtSpeed(m.speed), 'gem. snelheid'])
  if (m.run && m.speed) out.push([fmtSpeed(m.speed), 'gem. snelheid'])
  if (!m.run && m.speed && m.dist) out.push([fmtClock(m.moving / (m.dist / 1000)), 'tijd per km'])
  if (m.moving && m.dur && m.dur - m.moving > 30) out.push([fmtDur(m.moving), 'in beweging'])
  if (m.elev) out.push([`${Math.round(m.elev)} m`, 'hoogtemeters'])
  if (m.maxHr) out.push([`${Math.round(m.maxHr)} bpm`, 'max. hartslag'])
  if (m.cadence) out.push([`${Math.round(m.cadence)} ${m.run ? 'spm' : 'rpm'}`, m.run ? 'pasfrequentie' : 'cadans'])
  if (m.stride) out.push([`${nl(m.stride, 2)} m`, 'paslengte'])
  if (m.kcal) out.push([`${Math.round(m.kcal)} kcal`, 'energie'])
  return out
}

/**
 * Eerdere sessies om mee te vergelijken: zelfde sport, zelfde binnen of buiten, afstand (of duur) binnen ±35%.
 * Nieuwste eerst, hooguit n.
 */
export function similar (r, rows, n = 6) {
  const m = measures(r), indoor = rideIndoor(r)
  const near = (a, b) => a && b && Math.abs(a - b) / b <= 0.35
  return rows.filter(x => x.key !== r.key).map(x => [x, measures(x)])
    .filter(([x, o]) => o.start < m.start && o.run === m.run && rideIndoor(x) === indoor && o.speed &&
      (m.dist && o.dist ? near(o.dist, m.dist) : near(o.dur, m.dur)))
    .sort((a, b) => b[1].start - a[1].start).slice(0, n)
}

/**
 * Vergelijking met het gemiddelde van de gelijkaardige sessies.
 * Efficiëntie = meter per hartslag (snelheid / hartslag): hoger is fitter bij hetzelfde tempo.
 */
export function compare (r, rows) {
  const m = measures(r), sims = similar(r, rows)
  if (!m.speed || sims.length < 2) return { n: sims.length, lines: [], series: [] }
  const avg = f => { const v = sims.map(([, o]) => f(o)).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null }
  const lines = []
  if (m.run) {
    const d = paceOf(m.speed) - paceOf(avg(o => o.speed))
    if (Math.abs(d) >= 3) lines.push({ tone: d < 0 ? 'up' : 'down', text: `${Math.round(Math.abs(d))} s/km ${d < 0 ? 'sneller' : 'trager'}` })
    else lines.push({ tone: '', text: 'zelfde tempo' })
  } else {
    const d = (m.speed - avg(o => o.speed)) * 3.6
    if (Math.abs(d) >= .3) lines.push({ tone: d > 0 ? 'up' : 'down', text: `${nl(Math.abs(d))} km/u ${d > 0 ? 'sneller' : 'trager'}` })
    else lines.push({ tone: '', text: 'zelfde snelheid' })
  }
  const hrAvg = avg(o => o.hr)
  if (m.hr && hrAvg) {
    const d = m.hr - hrAvg
    if (Math.abs(d) >= 2) lines.push({ tone: d < 0 ? 'up' : 'down', text: `${Math.round(Math.abs(d))} slagen ${d < 0 ? 'lagere' : 'hogere'} hartslag` })
    const eff = m.speed * 60 / m.hr, effAvg = avg(o => (o.hr ? o.speed * 60 / o.hr : null))
    if (effAvg) {
      const p = (eff / effAvg - 1) * 100
      if (Math.abs(p) >= 2) lines.push({ tone: p > 0 ? 'up' : 'down', text: `${Math.round(Math.abs(p))}% ${p > 0 ? 'meer' : 'minder'} afstand per hartslag`, key: 'eff' })
    }
  }
  // verloop: oudste eerst, de huidige sessie als laatste punt
  const series = [...sims].reverse().map(([x, o]) => ({ key: x.key, start: o.start, v: m.run ? paceOf(o.speed) : o.speed * 3.6 }))
    .concat({ key: r.key, start: m.start, v: m.run ? paceOf(m.speed) : m.speed * 3.6, now: true })
  return { n: sims.length, lines, series, lowerIsBetter: m.run }
}

/** Rondes als balken: tempo of snelheid, met de snelste en traagste aangeduid. Een korte laatste ronde telt niet mee voor de schaal. */
export function splitBars (laps, run) {
  const rows = (laps || []).map((l, i) => {
    const speed = num(l.avg_speed) ?? (num(l.distance_m) && num(l.duration_s) ? l.distance_m / l.duration_s : null)
    return { i: i + 1, dist: num(l.distance_m), dur: num(l.duration_s), speed, hr: num(l.avg_hr), elev: num(l.elev_gain), partial: false }
  }).filter(l => l.speed && l.dist)
  if (!rows.length) return null
  const full = Math.max(...rows.map(l => l.dist))
  rows.forEach(l => { l.partial = l.dist < full * 0.9 })
  const scale = rows.filter(l => !l.partial)
  const lo = Math.min(...scale.map(l => l.speed)), hi = Math.max(...scale.map(l => l.speed))
  const best = scale.reduce((a, b) => (b.speed > a.speed ? b : a)), worst = scale.reduce((a, b) => (b.speed < a.speed ? b : a))
  return rows.map(l => ({
    ...l,
    label: l.partial ? `${(l.dist / 1000).toLocaleString('nl-BE', { maximumFractionDigits: 2 })} km` : `${run ? 'km' : 'ronde'} ${l.i}`,
    value: run ? fmtPace(paceOf(l.speed)) : fmtSpeed(l.speed),
    // breedte 35–100%: ook de traagste ronde blijft leesbaar
    w: hi > lo ? 35 + 65 * (l.speed - lo) / (hi - lo) : 100,
    tag: scale.length > 2 && !l.partial ? (l === best ? 'best' : l === worst ? 'slow' : '') : '',
  }))
}

/**
 * Materiaal van deze sessie met vervangadvies: de schoen bij een loopsessie, bij een rit de fiets met haar
 * meest versleten onderdelen (eerst wat nu of binnenkort vervangen moet). Alleen wat Ridebase kent.
 */
export function sessionGear (r, gear, gearType = (g, p) => g?.types?.find(t => t.id === p)) {
  if (!gear) return null
  const pct = s => (s?.pct != null ? Math.min(100, Math.round(s.pct * 100)) : null)
  const advice = s => (s?.status === 'due' ? ['due', 'nu vervangen'] : s?.status === 'soon' ? ['soon', s.eta ? `vervangen rond ${fmtDayShort(s.eta)}` : 'bijna op'] : ['', s?.eta ? `versleten rond ${fmtDayShort(s.eta)}` : s?.pct == null ? 'geen grens ingesteld' : 'in orde'])
  if (isRun(r)) {
    const shoe = runShoe(r, gear)
    if (!shoe) return { kind: 'shoe', name: null, items: [] }
    const s = gear.shoe_stats?.[shoe.id]
    return { kind: 'shoe', name: [shoe.brand, shoe.model].filter(Boolean).join(' ') || shoe.name, items: [{ id: shoe.id, name: 'Schoen', km: s?.km, limit: shoe.limit_km, pct: pct(s), advice: advice(s) }] }
  }
  const b = rideBike(r, gear)
  if (!b) return { kind: 'bike', name: null, items: [] }
  const items = b.components.filter(c => !c.retired).map(c => [c, gear.stats?.[c.id]])
    .sort((x, y) => wearRank(y[0], y[1]) - wearRank(x[0], x[1])).slice(0, 4)
    .map(([c, s]) => ({ id: c.id, name: gearType(gear, c.part)?.label || c.name || c.part, sub: gearType(gear, c.part)?.label ? c.name : null, km: s?.km, limit: c.limit_km, pct: pct(s), advice: advice(s) }))
  return { kind: 'bike', name: b.name, bikeId: b.id, items }
}
const fmtDayShort = d => new Date(String(d).slice(0, 10) + 'T12:00').toLocaleDateString('nl-BE', { day: 'numeric', month: 'short' })

/**
 * Vier tegels in de stijl van Herstel: waarde, eenheid, een status in woorden tegenover je vorige
 * gelijkaardige sessies, en het verloop over die sessies (hoger = beter). Zonder vergelijking: geen status.
 */
export function detailTiles (r, rows) {
  const m = measures(r), sims = similar(r, rows), ok = sims.length >= 2
  const old = sims.map(([, o]) => o).reverse()
  const avg = f => { const v = old.map(f).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null }
  const series = f => (ok ? [...old.map(f), f(m)] : null)
  // voor de grote grafiek in de uitleg: echte waarden en datums van de vorige sessies plus deze
  const dates = ok ? [...old.map(o => o.start), m.start] : null
  const hist = f => (ok ? { values: [...old.map(f), f(m)], dates } : null)
  const eff = o => (o.speed && o.hr ? o.speed * 60 / o.hr : null)
  const tiles = []
  if (m.speed) {
    const pace = paceOf(m.speed)
    let s = null
    if (ok && m.run) { const d = pace - paceOf(avg(o => o.speed)); s = Math.abs(d) < 3 ? ['Zoals gewoonlijk', 'b'] : [`${Math.round(Math.abs(d))} s ${d < 0 ? 'sneller' : 'trager'}`, d < 0 ? 'ok' : 'w'] }
    if (ok && !m.run) { const d = (m.speed - avg(o => o.speed)) * 3.6; s = Math.abs(d) < .3 ? ['Zoals gewoonlijk', 'b'] : [`${nl(Math.abs(d))} km/u ${d > 0 ? 'sneller' : 'trager'}`, d > 0 ? 'ok' : 'w'] }
    tiles.push(m.run
      ? { id: 'pace', k: 'Tempo', v: fmtPace(pace).replace(' /km', ''), u: '/km gem.', s, sp: series(o => -paceOf(o.speed)), hist: hist(o => paceOf(o.speed)) }
      : { id: 'speed', k: 'Snelheid', v: nl(m.speed * 3.6), u: 'km/u gem.', s, sp: series(o => o.speed), hist: hist(o => o.speed * 3.6) })
  }
  if (m.hr) {
    let s = null
    if (ok) { const d = m.hr - avg(o => o.hr); s = Math.abs(d) < 2 ? ['Zoals gewoonlijk', 'b'] : [`${Math.round(Math.abs(d))} ${d < 0 ? 'lager' : 'hoger'}`, d < 0 ? 'ok' : 'w'] }
    tiles.push({ id: 'hr', k: 'Hartslag', v: Math.round(m.hr), u: 'bpm gem.', s, sp: series(o => (o.hr ? -o.hr : null)), hist: hist(o => o.hr || null) })
  }
  if (m.cadence) tiles.push({ id: m.run ? 'cad_run' : 'cad_bike', k: m.run ? 'Pasfrequentie' : 'Trapfrequentie', v: Math.round(m.cadence), u: m.run ? 'stappen/min gem.' : 'omw./min gem.', s: null, sp: null })
  if (m.run && m.stride) tiles.push({ id: 'stride', k: 'Paslengte', v: nl(m.stride, 2), u: 'm gem.', s: null, sp: null })
  else if (!m.run && m.power) tiles.push({ id: 'power', k: 'Vermogen', v: Math.round(m.power), u: 'W gem.', s: null, sp: null })
  if (tiles.length < 4 && m.elev) tiles.push({ id: 'elev', k: 'Hoogtemeters', v: Math.round(m.elev), u: 'm', s: null, sp: null })
  // efficiëntie (afstand per hartslag) als zin onder de tegels, alleen als er een vergelijking is
  let hint = null
  if (ok && eff(m) && avg(eff)) {
    const p = (eff(m) / avg(eff) - 1) * 100
    hint = Math.abs(p) < 2 ? 'Even zuinig als anders: dezelfde afstand per hartslag.'
      : p > 0 ? `${Math.round(p)}% meer afstand per hartslag dan gewoonlijk: bij hetzelfde tempo kost het je minder moeite.`
        : `${Math.round(-p)}% minder afstand per hartslag dan gewoonlijk: vermoeid, warm of een zwaarder parcours.`
  }
  return { tiles: tiles.slice(0, 4), n: sims.length, ok, hint }
}

/** Totalen en uitschieters als lijst [label, waarde]; de gemiddelden staan in de tegels. */
export function detailList (r, shown) {
  const m = measures(r), out = []
  if (m.dist) out.push(['Afstand', `${(m.dist / 1000).toLocaleString('nl-BE', { maximumFractionDigits: 2 })} km`])
  if (m.dur) out.push(['Tijd', fmtDur(m.dur) + (m.moving && m.dur - m.moving > 30 ? ` (${fmtDur(m.moving)} in beweging)` : '')])
  if (m.run && m.speed) out.push(['Snelheid gem.', fmtSpeed(m.speed)])
  if (!m.run && m.speed && m.dist) out.push(['Tijd per km', fmtClock(m.moving / (m.dist / 1000))])
  if (m.elev && !shown.includes('Hoogtemeters')) out.push(['Hoogtemeters', `${Math.round(m.elev)} m`])
  if (m.maxHr) out.push(['Max. hartslag', `${Math.round(m.maxHr)} bpm`])
  if (m.stride && !shown.includes('Paslengte')) out.push(['Paslengte', `${nl(m.stride, 2)} m`])
  if (m.kcal) out.push(['Energie', `${Math.round(m.kcal)} kcal`])
  return out
}

/* ---------- verloop: waar was het zwaar, waar ging het vanzelf ---------- */

const mean = a => { const v = a.filter(x => x != null && isFinite(x)); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null }
const fmtKm = m => `${(m / 1000).toLocaleString('nl-BE', { maximumFractionDigits: m < 10000 ? 1 : 0 })}`

/**
 * Verloop van één sessie uit de tijdreeks ({t, dist, hr, speed, alt, cad, power}): `slices` gelijke stukken
 * over de afstand (of de tijd) met hun gemiddelden, en per stuk de positie 0–1 in de sessie.
 */
export function sliceSeries (det, slices = 60) {
  const t = det?.t
  if (!t?.length || t.length < 8) return null
  const byDist = det.dist?.filter(v => v != null).length > t.length * 0.8
  const x = byDist ? det.dist.map((v, i) => v ?? det.dist.slice(0, i).reverse().find(y => y != null) ?? 0) : t
  const x0 = x[0] ?? 0, x1 = x.at(-1)
  if (!(x1 > x0)) return null
  const n = Math.min(slices, t.length), out = []
  for (let s = 0; s < n; s++) {
    const a = x0 + (x1 - x0) * s / n, b = x0 + (x1 - x0) * (s + 1) / n
    const idx = []; x.forEach((v, i) => { if (v >= a && (v < b || (s === n - 1 && v <= b))) idx.push(i) })
    if (!idx.length) { out.push(out.at(-1) ? { ...out.at(-1), f0: s / n, f1: (s + 1) / n } : null); continue }
    const pick = k => (det[k] ? mean(idx.map(i => det[k][i])) : null)
    out.push({ f0: s / n, f1: (s + 1) / n, x: b, t: t[idx.at(-1)], speed: pick('speed'), hr: pick('hr'), alt: pick('alt'), cad: pick('cad'), power: pick('power') })
  }
  const filled = out.map((o, i) => o ?? out.slice(i).find(Boolean))
  return filled.every(Boolean) ? { byDist, total: x1 - x0, rows: filled } : null
}

/**
 * Stukken om te vergelijken: per km bij lopen (vanaf 3 km), anders tien gelijke delen. Per stuk de gemiddelden
 * en het stijgen of dalen. `cost` = hartslag per meter per seconde: hoger betekent dat het meer moeite kostte.
 */
export function stretches (det, run) {
  const S = sliceSeries(det, 120)
  if (!S) return null
  const km = run && S.byDist && S.total >= 3000
  const parts = km ? Math.round(S.total / 1000) : 10
  const seg = []
  for (let p = 0; p < parts; p++) {
    const rows = S.rows.filter(r => r.f0 >= p / parts - 1e-9 && r.f1 <= (p + 1) / parts + 1e-9)
    if (!rows.length) continue
    const speed = mean(rows.map(r => r.speed)), hr = mean(rows.map(r => r.hr))
    const al = rows.map(r => r.alt).filter(v => v != null)
    const up = al.reduce((g, v, i) => g + (i && v > al[i - 1] ? v - al[i - 1] : 0), 0)
    const down = al.reduce((g, v, i) => g + (i && v < al[i - 1] ? al[i - 1] - v : 0), 0)
    const len = S.total / parts
    seg.push({ i: p, f0: p / parts, f1: (p + 1) / parts, label: km ? `km ${p + 1}` : `${S.byDist ? fmtKm(S.total * p / parts) + '–' + fmtKm(S.total * (p + 1) / parts) + ' km' : `deel ${p + 1}`}`,
      speed, hr, up: al.length ? up : null, down: al.length ? down : null, len: S.byDist ? len : null,
      cost: speed && hr ? hr / speed : null })
  }
  return seg.length >= 4 ? { seg, km, S } : null
}

/**
 * Wat het verloop zegt, in een paar zinnen met de gemiddelden erbij: het zwaarste en het makkelijkste stuk,
 * of de hartslag opliep bij hetzelfde tempo, en hoe gelijkmatig het tempo was.
 * Elk punt: { kind: 'hard'|'easy'|'drift'|'even', title, text, range: [f0, f1] | null }.
 */
export function story (det, run) {
  const X = stretches(det, run)
  if (!X) return null
  const { seg } = X, body = seg.filter(s => s.speed)
  const avgSpeed = mean(body.map(s => s.speed)), avgHr = mean(body.map(s => s.hr))
  const tempo = s => (run ? fmtPace(paceOf(s)) : fmtSpeed(s))
  const vsAvg = s => {
    if (!avgSpeed || !s.speed) return null
    if (run) { const d = paceOf(s.speed) - paceOf(avgSpeed); return Math.abs(d) < 3 ? 'tempo zoals gemiddeld' : `${Math.round(Math.abs(d))} s/km ${d < 0 ? 'sneller' : 'trager'} dan gemiddeld` }
    const d = (s.speed - avgSpeed) * 3.6; return Math.abs(d) < .3 ? 'snelheid zoals gemiddeld' : `${nl(Math.abs(d))} km/u ${d > 0 ? 'sneller' : 'trager'} dan gemiddeld`
  }
  const why = (s, kind) => {
    const out = []
    // een heuvel telt vanaf 5 m of 1,5% van het stuk; wat het meest woog komt eerst
    const big = v => v != null && v >= Math.max(5, (s.len || 0) * 0.015)
    // zwaar: een klim, of net na een klim (de hartslag loopt achter); makkelijk: bergaf
    const prev = seg[seg.indexOf(s) - 1]
    if (kind === 'hard' && big(s.up)) out.push(`bergop, ${Math.round(s.up)} m stijgen`)
    else if (kind === 'hard' && prev && big(prev.up)) out.push(`net na een klim van ${Math.round(prev.up)} m`)
    else if (kind === 'easy' && big(s.down)) out.push(`bergaf, ${Math.round(s.down)} m dalen`)
    const v = vsAvg(s); if (v) out.push(v)
    if (s.hr && avgHr && Math.abs(s.hr - avgHr) >= 2) out.push(`${Math.round(Math.abs(s.hr - avgHr))} bpm ${s.hr > avgHr ? 'boven' : 'onder'} je gemiddelde`)
    return out.join(' · ')
  }
  const hasHr = body.filter(s => s.cost).length >= 4
  // de eerste stukken zijn opwarmen: niet meetellen voor het makkelijkste stuk op hartslag
  const pool = hasHr ? body.filter(s => s.cost && s.f0 >= 0.1) : body
  const score = s => (hasHr ? s.cost : -s.speed)
  const hard = pool.reduce((a, b) => (score(b) > score(a) ? b : a))
  const easy = pool.reduce((a, b) => (score(b) < score(a) ? b : a))
  const out = []
  const line = s => [tempo(s.speed), s.hr ? `${Math.round(s.hr)} bpm` : null].filter(Boolean).join(' bij ')
  out.push({ kind: 'hard', title: `Zwaarst: ${hard.label}`, value: line(hard), text: why(hard, 'hard'), range: [hard.f0, hard.f1] })
  if (easy !== hard) out.push({ kind: 'easy', title: `Makkelijkst: ${easy.label}`, value: line(easy), text: why(easy, 'easy'), range: [easy.f0, easy.f1] })

  // hartslagdrift: hartslag per tempo, tweede helft tegenover de eerste (zonder de eerste 10%)
  if (hasHr) {
    const c = body.filter(s => s.f0 >= 0.1 && s.cost), mid = Math.floor(c.length / 2)
    const a = mean(c.slice(0, mid).map(s => s.cost)), b = mean(c.slice(mid).map(s => s.cost))
    if (a && b && c.length >= 4) {
      const p = (b / a - 1) * 100
      out.push(p >= 5 ? { kind: 'drift', title: 'Hartslag liep op', value: `+${Math.round(p)}%`, text: 'In de tweede helft kostte hetzelfde tempo duidelijk meer hartslag: vermoeidheid, warmte of te weinig drinken.', range: [0.5, 1] }
        : p >= 2 ? { kind: 'drift', title: 'Hartslag liep licht op', value: `+${Math.round(p)}%`, text: 'Normaal bij een langere inspanning.', range: null }
          : { kind: 'even', title: 'Hartslag bleef stabiel', value: `${p > 0 ? '+' : ''}${Math.round(p)}%`, text: 'Hetzelfde tempo kostte op het einde niet meer moeite dan in het begin: goed volgehouden.', range: null })
    }
  }
  // gelijkmatig tempo en negatieve split
  const sp = body.map(s => s.speed), m = mean(sp)
  if (m && sp.length >= 4) {
    const cv = Math.sqrt(mean(sp.map(v => (v - m) ** 2))) / m * 100
    const half = Math.floor(sp.length / 2), h1 = mean(sp.slice(0, half)), h2 = mean(sp.slice(half))
    const neg = run ? paceOf(h1) - paceOf(h2) : (h2 - h1) * 3.6
    const negTxt = run ? `${Math.round(Math.abs(neg))} s/km` : `${nl(Math.abs(neg))} km/u`
    const sig = run ? Math.abs(neg) >= 4 : Math.abs(neg) >= .4
    out.push({ kind: 'even', title: cv < 4 ? 'Gelijkmatig tempo' : cv < 8 ? 'Wisselend tempo' : 'Sterk wisselend tempo', value: `±${Math.round(cv)}%`,
      text: sig ? `Tweede helft ${negTxt} ${neg > 0 ? 'sneller' : 'trager'} dan de eerste${neg > 0 ? ' (negatieve split)' : ''}.` : 'Beide helften even snel.', range: null })
  }
  return { points: out, avgSpeed, avgHr, km: X.km, seg }
}

/**
 * Grafiek zoals op de ritkaart: balken voor tempo of snelheid (hoger is sneller), hartslag als lijn, hoogte als
 * vlak erachter, het gemiddelde als stippellijn. Waarden 0–100 voor de tekening; tekst per balk voor de tooltip.
 */
export function detailChart (det, run, slices = 60) {
  const S = sliceSeries(det, slices)
  if (!S) return null
  const rows = S.rows
  const sp = rows.map(r => r.speed), hasSpeed = sp.filter(Boolean).length > rows.length * 0.6
  const main = hasSpeed ? sp : rows.map(r => r.power)
  if (!main.filter(Boolean).length) return null
  const pos = main.filter(v => v > 0).sort((a, b) => a - b)
  const lo = pos[Math.floor(pos.length * 0.03)] * 0.85, hi = pos.at(-1)
  const y = v => (v > 0 ? Math.round(14 + 84 * Math.max(0, (v - lo) / Math.max(hi - lo, 1e-6))) : 3)
  const avg = mean(main.filter(v => v > 0))
  const scale = (vals, top = 92, bot = 8) => {
    const v = vals.filter(x => x != null); if (v.length < rows.length * 0.6) return null
    const a = Math.min(...v), b = Math.max(...v)
    return vals.map(x => (x == null ? null : +(bot + (top - bot) * (x - a) / Math.max(b - a, 1)).toFixed(1)))
  }
  const alts = rows.map(r => r.alt), altV = alts.filter(x => x != null)
  const gain = altV.reduce((g, v, i) => g + (i && v > altV[i - 1] ? v - altV[i - 1] : 0), 0)
  const hrs = rows.map(r => r.hr)
  const what = hasSpeed ? (run ? 'tempo' : 'snelheid') : 'vermogen'
  const val = v => (!v ? '–' : hasSpeed ? (run ? fmtPace(paceOf(v)) : fmtSpeed(v)) : `${Math.round(v)} W`)
  return {
    what, byDist: S.byDist,
    avg: { y: y(avg), text: val(avg) },
    hr: scale(hrs, 94, 30), hrAvg: mean(hrs) ? Math.round(mean(hrs)) : null,
    profile: altV.length && Math.max(...altV) - Math.min(...altV) >= 4 ? scale(alts, 70, 4) : null, gain: Math.round(gain),
    end: S.byDist ? `${fmtKm(S.total)} km` : fmtClock(rows.at(-1).t),
    bars: rows.map(r => ({ h: y(hasSpeed ? r.speed : r.power), f: (r.f0 + r.f1) / 2,
      tip: [S.byDist ? `${fmtKm(r.x)} km` : fmtClock(r.t), val(hasSpeed ? r.speed : r.power), r.hr ? `${Math.round(r.hr)} bpm` : null, r.alt != null ? `${Math.round(r.alt)} m` : null].filter(Boolean).join(' · ') })),
  }
}

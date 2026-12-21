// Vandaag: samenvattingen en aandachtspunten. Puur, zonder Vue of store.
import { SELECTABLE, plural } from './format.js'
import { gearType, fmtDay } from './gear.js'
import { insight } from './insight.js'

/** Grenzen voor de verhouding deze week / gemiddelde van 4 weken. */
export const RATIO = { low: 0.8, high: 1.3, danger: 1.5 }

export function formSummary (body) {
  const r = body?.ratio
  if (r == null) return { value: body?.acute ?? '–', text: 'Koppel de Personal API voor je belasting', short: 'niet gekoppeld', tone: '' }
  // de zin zegt meteen wat je ermee doet (lib/insight.js)
  const txt = insight('load_ratio', { v: r }).kort.toLowerCase()
  return { value: body.acute, text: `Verhouding ${r.toFixed(2).replace('.', ',')}: ${txt}`,
    short: r < RATIO.low ? 'lager dan gewoonlijk' : r > RATIO.high ? 'hoger dan gewoonlijk' : 'in balans',
    tone: r > RATIO.danger ? 'bad' : r > RATIO.high || r < RATIO.low ? 'warn' : '' }
}

export function recoverySummary (body) {
  const r = body?.recovery
  if (!r) return { value: '–', unit: '', text: 'Geen herstelgegevens', short: 'geen gegevens', tone: '' }
  const low = r.hrv != null && r.hrv_low && r.hrv < r.hrv_low
  const high = r.rhr != null && r.rhr_avg != null && r.rhr >= r.rhr_avg + 3
  return {
    value: r.hrv ?? '–', unit: r.hrv != null ? 'ms HRV' : '', tone: low || high ? 'warn' : '',
    short: low ? 'HRV onder bereik' : high ? 'rusthartslag hoger' : 'in je bereik',
    text: [low ? 'HRV onder je bereik' : r.hrv != null ? 'HRV in je bereik' : null, high ? 'rusthartslag hoger' : null,
      advice(r), r.sleep_score != null ? `slaap ${r.sleep_score}` : null].filter(Boolean).join(' · '),
  }
}

/** Wat je vandaag doet, uit de duiding van HRV en rusthartslag (de zwaarste telt). */
function advice (r) {
  const h = insight('hrv', { v: r.hrv, lo: r.hrv_low, hi: r.hrv_high, series: r.hrv_series })
  const p = insight('rhr', { v: r.rhr, avg: r.rhr_avg, series: r.rhr_series })
  const pick = [h, p].find(x => x?.tone === 'w') || (h?.tone === 'ok' ? h : null)
  return pick?.kort ? pick.kort.charAt(0).toLowerCase() + pick.kort.slice(1) : null
}

/** Onderdelen die aandacht vragen, dringendste eerst. */
export function partsNeedingAttention (gear) {
  if (!gear) return []
  return gear.bikes.flatMap(bike => bike.components
    .filter(c => !c.retired && ['due', 'soon'].includes(gear.stats?.[c.id]?.status))
    .map(c => ({ bike, c, st: gear.stats[c.id], label: gearType(gear, c.part)?.label || c.part })))
    .sort((x, y) => (x.st.status === 'due' ? 0 : 1) - (y.st.status === 'due' ? 0 : 1))
}

export function gearSummary (gear) {
  if (!gear?.bikes.length) return { value: '–', text: 'Nog geen fietsen ingesteld', short: 'geen fietsen', tone: '' }
  const parts = partsNeedingAttention(gear)
  const due = parts.filter(p => p.st.status === 'due').length, soon = parts.length - due
  return {
    value: due || soon || '✓', tone: due ? 'bad' : soon ? 'warn' : 'add',
    text: due ? `${plural(due, 'onderdeel', 'onderdelen')} te vervangen` : soon ? `${plural(soon, 'onderdeel', 'onderdelen')} bijna op` : `${plural(gear.bikes.length, 'fiets', 'fietsen')} in orde`,
    short: due ? 'te vervangen' : soon ? 'bijna op' : 'in orde',
  }
}

export const newRideCount = plan => (plan?.rows || []).filter(r => SELECTABLE.includes(r.state)).length

/**
 * Aandachtspunten: nieuwe ritten, onderdelen (max. 4), notities over belasting, koppeling.
 * Elk punt: { dot, text, to?, act, bike?, dialog? }.
 */
export function attentionItems (plan, body, gear) {
  const t = [], n = newRideCount(plan)
  if (n) t.push({ dot: 'b', text: `${plural(n, 'rit', 'ritten')} nog niet in Garmin`, to: '/sync', act: 'Naar sync' })
  for (const p of partsNeedingAttention(gear).slice(0, 4)) {
    t.push({ dot: p.st.status === 'due' ? 'bad' : 'w', text: `${p.label} op ${p.bike.name}: ${p.st.status === 'due' ? 'nu vervangen' : `rond ${fmtDay(p.st.eta)}`}`,
      to: '/materiaal', act: 'Bekijken', bike: p.bike.id })
  }
  for (const note of body?.notes || []) t.push({ dot: note.level === 'warn' ? 'w' : 'b', text: note.text, to: '/training', act: 'Training' })
  if (plan && !plan.garmin_connected) t.push({ dot: 'w', text: 'Garmin is niet gekoppeld', act: 'Koppelen', dialog: true })
  return t
}

// Fietsen en onderdelen: welke fiets bij een rit hoort, en opmaak voor slijtage.
export const COUNT_LABEL = { outdoor: 'buiten', indoor: 'binnen', all: 'binnen en buiten' }
export const gearType = (gear, part) => gear?.types?.find(t => t.id === part)
export const fmtDay = d => d ? new Date(String(d).slice(0, 10) + 'T12:00').toLocaleDateString('nl-BE', { day: 'numeric', month: 'short', year: 'numeric' }) : '–'
export const fmtAge = days => { const m = Math.floor(days / 30.4); return m < 1 ? `${days} d` : m < 12 ? `${m} mnd` : `${Math.floor(m / 12)} j ${m % 12 ? (m % 12) + ' mnd' : ''}`.trim() }
export const fmtNum = n => Number(n || 0).toLocaleString('nl-BE')

export function rideIndoor (r) {
  if (r.kind === 'local') return !!r.virtual || ['mywhoosh', 'cloud'].includes(r.source)
  return /indoor|virtual|trainer|treadmill/.test(r.garmin?.type || '')
}
export const rideKeys = r => [r.key, r.garmin?.id ? `g:${r.garmin.id}` : null].filter(Boolean)
export const rideGear = (r, gear) => rideKeys(r).map(k => gear?.rides?.[k]).find(Boolean) || null
export function rideBike (r, gear) {
  const bikes = gear?.bikes || [], g = rideGear(r, gear)
  return (g && bikes.find(b => b.id === g.bike)) || bikes.find(b => rideIndoor(r) ? b.indoor : b.outdoor) || null
}
export function compInfo (gear, id) {
  for (const b of gear?.bikes || []) {
    const c = b.components.find(x => x.id === id)
    if (c) return { b, c, t: gearType(gear, c.part), st: gear.stats?.[id] || {} }
  }
  return null
}
export function wearInfo (st, c) {
  if (st.pct == null) return null
  const lim = [c.limit_km ? `${fmtNum(c.limit_km)} km` : null, c.limit_months ? `${c.limit_months} mnd` : null].filter(Boolean).join(' of ')
  const far = st.eta && (new Date(st.eta) - Date.now()) > 3 * 365 * 864e5
  const when = st.status === 'due' ? 'Nu vervangen' : far ? 'Nog ruim op tijd'
    : st.eta ? `Vervangen rond ${fmtDay(st.eta)}${st.eta_by === 'leeftijd' ? ' (leeftijd)' : ''}` : 'Nog geen tempo om te schatten'
  return { pct: Math.min(1, st.pct), label: `${Math.round(st.pct * 100)}% van ${lim}`, when, status: st.status }
}
export function bikeAlerts (b, gear) {
  const live = b.components.filter(c => !c.retired), st = gear?.stats || {}
  return { live, due: live.filter(c => st[c.id]?.status === 'due'), soon: live.filter(c => st[c.id]?.status === 'soon') }
}

/** Kort vervangadvies voor de onderdelentabel als [toon, tekst]. */
export function partState (c, s = {}) {
  if (c.retired) return ['', `vervangen ${fmtDay(c.retired)}`]
  if (s.status === 'due') return ['due', 'nu vervangen']
  if (s.status === 'soon') return ['soon', `rond ${fmtDay(s.eta)}`]
  return ['', s.pct == null ? 'geen grens' : s.eta ? `rond ${fmtDay(s.eta)}` : 'in orde']
}

/** Volgorde: te vervangen, bijna op, dan meest versleten; vervangen onderdelen achteraan. */
export function wearRank (c, s = {}) {
  if (c.retired) return -9
  return s.status === 'due' ? 3 : s.status === 'soon' ? 2 : (s.pct ?? -1)
}

/* loopschoenen */
export const runIndoor = r => /indoor|virtual|treadmill/.test(r.garmin?.type || '')
export const runGear = (r, gear) => rideKeys(r).map(k => gear?.runs?.[k]).find(Boolean) || null
export function runShoe (r, gear) {
  const id = runGear(r, gear)?.shoe
  return id ? (gear?.shoes || []).find(x => x.id === id) || null : null
}
/** Binnen- en buitenaandeel als breuk, voor de verdeelbalk. */
export function shoeSplit (s = {}) {
  const tot = (s.km_indoor || 0) + (s.km_outdoor || 0)
  return tot ? { indoor: s.km_indoor / tot, outdoor: s.km_outdoor / tot } : { indoor: 0, outdoor: 0 }
}
/** Vervangadvies voor een schoen als [toon, tekst]; zelfde taal als bij onderdelen. */
export function shoeState (x, s = {}) {
  if (x.retired) return ['', `uit gebruik sinds ${fmtDay(x.retired)}`]
  return partState(x, s)
}
/** Schoenen in gebruik eerst, dan de meest versleten. */
export const shoeOrder = (gear) => [...(gear?.shoes || [])].sort((a, b) => wearRank(b, gear.shoe_stats?.[b.id]) - wearRank(a, gear.shoe_stats?.[a.id]))

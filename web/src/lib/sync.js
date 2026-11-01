// Sync-scherm: lijnen, details, weekgroepen en meldingen. Puur, zonder Vue of store.
import { SELECTABLE, lineType, shiftText, weekStart, isoWeek, estimateFor } from './format.js'

export const ADD_TYPES = ['new', 'failed', 'exported']
export const MYWHOOSH_WEB = 'https://service20.mywhoosh.com/user/activities#activities'
const CHANGE_TYPES = ['new', 'failed', 'exported', 'overlap', 'unverified']

/** Telling voor de statusbalk. */
export function diffCounts (rows) {
  const count = t => rows.filter(r => lineType(r) === t).length
  return {
    add: count('new') + count('failed') + count('exported'),
    inGarmin: count('ctx') + count('overlap') + count('done') + count('unverified'),
    garminOnly: count('garmin_only'),
  }
}

/** Kleur van het blokje per rit in de statusbalk. */
export function blockClass (r) {
  const t = lineType(r)
  if (t === 'new') return 'a'
  if (['exported', 'overlap', 'unverified'].includes(t) || r.verify === 'no_load') return 'w'
  return t === 'failed' ? 'b' : ''
}

/** 'all' toont alles, 'changes' alleen wat aandacht vraagt. */
export function filterRows (rows, filter) {
  return rows.filter(r => filter === 'all' || CHANGE_TYPES.includes(lineType(r)) || r.verify === 'no_load')
}

/** Groepeert per ISO-week, nieuwste week en nieuwste rit eerst. */
export function groupByWeek (rows) {
  const m = new Map()
  for (const r of rows) {
    const k = weekStart(new Date(r.start)).getTime()
    if (!m.has(k)) m.set(k, [])
    m.get(k).push(r)
  }
  const mo = x => x.toLocaleDateString('nl-BE', { month: 'short' })
  return [...m].sort((a, b) => b[0] - a[0]).map(([k, list]) => {
    const s = new Date(k), e = new Date(k + 6 * 864e5)
    const span = `${s.getDate()} ${mo(s)} – ${e.getDate()} ${mo(e)}`
    return { k, week: isoWeek(s), label: `@@ week ${isoWeek(s)}, ${span} @@`, short: `Week ${isoWeek(s)} · ${span}`,
      adds: list.filter(r => SELECTABLE.includes(r.state)).length, list: [...list].reverse() }
  })
}

/** Badge rechts op een lijn als [toon, tekst] of null. */
export function lineBadge (r, { selected = false, unified = false } = {}) {
  const t = lineType(r)
  if (t === 'done') return r.verify === 'no_load' ? ['warn', 'Geen trainingsbelasting'] : ['add', r.verify === 'verified' ? 'Staat in Garmin' : 'Geüpload']
  const common = { new: selected ? ['add', 'Wordt toegevoegd'] : ['', 'Niet geselecteerd'], failed: ['bad', 'Mislukt'], exported: ['warn', 'Nog importeren'], unverified: ['warn', 'Niet bevestigd'] }
  if (unified) return { ...common, overlap: ['warn', 'Overlapt'], ctx: ['', 'Al in Garmin'], ignored: ['', 'Genegeerd'] }[t] || null
  return { ...common, overlap: r.garmin ? ['warn', shiftText(r.start, r.garmin.start)] : null }[t] || null
}

/** Uitleg onder een lijn in de weergave onder elkaar. */
export function lineVia (r) {
  const t = lineType(r), g = r.garmin
  if (r.kind !== 'local') return 'Alleen in Garmin'
  if (t === 'unverified') return 'Geüpload, nog niet teruggevonden in Garmin'
  if (r.state === 'garmin_device') return 'Opgenomen door je Garmin-toestel'
  if (g && t !== 'new') {
    const shift = t === 'overlap' ? `, ${shiftText(r.start, g.start).toLowerCase()}` : ''
    const load = g.training_load ? `, load ${Math.round(g.training_load)}` : r.verify === 'no_load' ? ', zonder trainingsbelasting' : ''
    return `In Garmin als ${g.name || g.type}${shift}${load}`
  }
  return ''
}

/** Waarom een rit in deze toestand staat. */
export function detailWhy (r, body) {
  const g = r.garmin, det = r.ledger?.detail, est = estimateFor(body, r.key)
  return {
    new: 'Geen activiteit in Garmin Connect met dezelfde starttijd of overlappende duur. Selecteer de rit om hem te uploaden.' + (est ? ' De geschatte belasting komt uit je eigen ritten in Garmin, per minuut gerekend.' : ''),
    failed: `De vorige upload mislukte${det ? `: ${det}` : '.'} Selecteer om opnieuw te proberen.`,
    exported: `Klaargezet als bestand${det ? `: ${det}` : '.'} Importeer het in Garmin Connect en markeer het daarna hier.`,
    ctx: r.state === 'garmin_device' ? 'Dit bestand komt van een Garmin-toestel en staat dus al in Garmin Connect.' : 'Zelfde starttijd (binnen 2 minuten). Wordt niet opnieuw geüpload.',
    overlap: 'De starttijd verschilt, maar de ritten overlappen minstens voor de helft in tijd. Waarschijnlijk dezelfde rit, opgenomen door een ander toestel. Wordt niet geüpload.',
    done: `Geüpload${r.ledger?.updated ? ` op ${new Date(r.ledger.updated).toLocaleString('nl-BE', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}. ` + ({
      verified: 'Garmin bevestigt dat de rit er staat' + (g?.training_load ? `, met een trainingsbelasting van ${Math.round(g.training_load)}.` : '.'),
      no_load: 'De rit staat in Garmin, maar Garmin berekende geen trainingsbelasting. Hij telt dus niet mee in je trainingsstatus. Garmin doet dat meestal alleen voor bestanden van een Garmin-toestel of een erkende partner.',
    }[r.verify] || ''),
    unverified: 'De upload slaagde, maar de rit staat nog niet in je Garmin-activiteiten. Garmin verwerkt imports soms met vertraging. Vergelijk straks opnieuw. Blijft hij weg, zet hem dan terug en probeer opnieuw.',
    ignored: 'Je koos om deze rit niet te uploaden.',
    garmin_only: 'Staat in Garmin Connect zonder lokaal bestand, bijvoorbeeld een loop- of zwemsessie van je horloge.',
  }[lineType(r)]
}

/** Acties in het detail: [actie voor /api/mark, label]. */
export function detailActions (r) {
  const a = []
  if (r.kind !== 'local') return a
  if (SELECTABLE.includes(r.state)) a.push(['ignore', 'Negeren'])
  if (r.state === 'exported') a.push(['uploaded', 'Ik heb hem geïmporteerd'])
  if (['ignored', 'done', 'failed', 'exported', 'unverified'].includes(r.state) && r.ledger) a.push(['reset', 'Terugzetten'])
  return a
}

/**
 * Meldingen boven de uploadknop, belangrijkste eerst.
 * Elke melding: { level: 'no'|'wn'|'ok', icon, text, action? }.
 * action: { label, kind: 'connect'|'device'|'notify'|'fetch'|'link', tab?, device?, href? }.
 */
export function syncChecks (plan, { canAskNotify = false, mwStuck = false } = {}) {
  if (!plan) return []
  const c = [], st = plan.status || { read: {}, upload: {} }
  const push = (level, icon, text, action) => c.push({ level, icon, text, action: action || null })
  const connect = (label, tab) => ({ label, kind: 'connect', tab })
  if (!plan.garmin_connected) push('no', '×', 'Garmin niet gekoppeld, dus er is niet gecontroleerd wat er al in staat.', connect('Koppelen'))
  else if (plan.garmin_error) push('no', '×', `Garmin gaf een fout: ${plan.garmin_error}`, connect('Opnieuw koppelen'))
  else if (st.read.source === 'personal_api') push('ok', '✓', 'Vergeleken via de officiële Garmin Personal API, geen duplicaten in de selectie')
  else if (st.read.source === 'csv') push('ok', '✓', 'Vergeleken met je Garmin-export, geen duplicaten in de selectie')
  else push('wn', '!', 'Vergeleken via de Garmin-login (onofficieel). Met een Personal API-key werkt de controle stabieler.', connect('Key instellen', 'key'))
  if (canAskNotify && plan.mywhoosh?.configured) push('ok', '·', 'Elk uur wordt stil gekeken naar nieuwe ritten.', { label: 'Melding op dit toestel bij een nieuwe rit', kind: 'notify' })
  if (plan.mywhoosh?.last_failure) push('no', '×', `${plan.mywhoosh.last_failure.message} Je kan FIT-bestanden nog altijd zelf toevoegen. Een nieuwe versie van de endpoints lost dit meestal op.`)
  else if (plan.mywhoosh?.busy && mwStuck) {
    // stap 2: zelf geprobeerd en nog steeds bezet. Ridebase kan je andere toestel niet uitloggen; jij wel.
    push('wn', '!', 'MyWhoosh is nog open op een ander toestel. Sluit de app daar (of log uit) en kom terug: dan wordt meteen opnieuw geprobeerd.',
      { label: 'Opnieuw proberen', kind: 'fetch' })
    // stap 3: wat altijd werkt, ook als de app open moet blijven
    push('wn', '!', 'Of open je activiteiten op mywhoosh.com, download de rit als FIT-bestand en sleep hem hierheen.',
      { label: 'Mijn MyWhoosh-activiteiten', kind: 'link', href: MYWHOOSH_WEB })
  } else if (plan.mywhoosh?.busy) push('ok', '·', 'MyWhoosh is in gebruik op een ander toestel, waarschijnlijk omdat je rijdt. Je rit wordt opgehaald zodra je klaar bent; tot dan wordt het elke 20 minuten opnieuw geprobeerd.',
    { label: 'Klaar met rijden? Nu ophalen', kind: 'fetch' })
  const noLoad = plan.rows.filter(r => r.verify === 'no_load').length
  if (noLoad) push('wn', '!', `${noLoad} geüploade ${noLoad === 1 ? 'rit telt' : 'ritten tellen'} niet mee voor je trainingsbelasting in Garmin`)
  const unver = plan.rows.filter(r => r.state === 'unverified').length
  if (unver) push('wn', '!', `${unver} ${unver === 1 ? 'upload is' : 'uploads zijn'} nog niet bevestigd door Garmin`)
  if (plan.device?.startsWith('onbekend:')) push('no', '×', `M2G_DEVICE ${plan.device.slice(9)} is geen gekend toestel. Gebruik bv. edge1040. Er wordt niets geüpload tot dit klopt.`)
  else if (plan.device) push('ok', '✓', `Ritten worden geüpload als ${plan.device}, zodat Garmin trainingsbelasting kan berekenen.${plan.device_from_env ? ' Ingesteld in je .env.' : ''}`,
    plan.device_from_env ? null : { label: 'Uitzetten', kind: 'device', device: '' })
  else c.unshift({ level: 'wn', icon: '!', text: 'Ritten gaan als MyWhoosh-bestand naar Garmin, en Garmin berekent dan meestal geen trainingsbelasting.',
    action: { label: 'Uploaden als Edge 1040', kind: 'device', device: 'edge1040' } })
  const miss = plan.rows.filter(r => r.avg_power_missing && SELECTABLE.includes(r.state)).length
  if (miss) push('wn', '!', `Gemiddeld vermogen ontbreekt bij ${miss} ${miss === 1 ? 'rit' : 'ritten'} en wordt aangevuld voor het uploaden`)
  if (!plan.mywhoosh_dir && !plan.rows.length) push('wn', '!', 'Nog geen ritten. Sleep FIT-bestanden uit MyWhoosh of je Strava-archief naar de lijst, of kies FIT-bestanden toevoegen')
  if (!plan.can_upload && plan.garmin_connected) push('wn', '!', `Uploaden is niet gekoppeld: ritten worden klaargezet in ${plan.home}/to_upload.`, connect('Inloggen voor uploads', 'login'))
  // fouten eerst, dan waarschuwingen; de toestelkeuze bovenaan zijn groep omdat ze de trainingsbelasting bepaalt
  const prio = x => ({ no: 0, wn: 1, ok: 2 }[x.level]) + (x.action?.kind === 'device' && x.action.device ? -0.5 : 0)
  return c.sort((a, b) => prio(a) - prio(b))
}

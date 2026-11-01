import { describe, it, expect } from 'vitest'
import { diffCounts, filterRows, groupByWeek, lineBadge, lineVia, detailActions, detailWhy, syncChecks } from '../src/lib/sync.js'

const rows = [
  { key: 'a', kind: 'local', state: 'new', start: '2026-10-28T17:00:00Z' },
  { key: 'b', kind: 'local', state: 'in_garmin', match: 'exact', start: '2026-10-26T17:00:00Z', garmin: { name: 'Fietsrit', start: '2026-10-26T17:01:00Z', training_load: 63 } },
  { key: 'c', kind: 'garmin', state: 'garmin_only', start: '2026-10-21T08:00:00Z', garmin: { name: 'Lopen', start: '2026-10-21T08:00:00Z' } },
  { key: 'd', kind: 'local', state: 'done', verify: 'no_load', start: '2026-10-14T17:00:00Z', ledger: { updated: '2026-10-14T19:00:00Z' }, garmin: { name: 'Fietsrit', start: '2026-10-14T17:00:00Z' } },
]

describe('diff', () => {
  it('telt wat toe te voegen is en wat al in Garmin staat', () => {
    expect(diffCounts(rows)).toEqual({ add: 1, inGarmin: 2, garminOnly: 1 })
  })
  it("'Wijzigingen' toont alleen wat aandacht vraagt, ook ritten zonder belasting", () => {
    expect(filterRows(rows, 'changes').map(r => r.key)).toEqual(['a', 'd'])
    expect(filterRows(rows, 'all')).toHaveLength(4)
  })
  it('groepeert per week, nieuwste eerst', () => {
    const g = groupByWeek(rows)
    expect(g.map(x => x.week)).toEqual([44, 43, 42])
    expect(g[0].adds).toBe(1)
  })
  it('badges', () => {
    expect(lineBadge(rows[0], { selected: true })).toEqual(['add', 'Wordt toegevoegd'])
    expect(lineBadge(rows[3])).toEqual(['warn', 'Geen trainingsbelasting'])
    expect(lineBadge(rows[1])).toBeNull()
    expect(lineBadge(rows[1], { unified: true })).toEqual(['', 'Al in Garmin'])
  })
  it('uitleg onder elkaar', () => {
    expect(lineVia(rows[1])).toBe('In Garmin als Fietsrit, load 63')
    expect(lineVia(rows[2])).toBe('Alleen in Garmin')
    expect(lineVia(rows[0])).toBe('')
  })
  it('acties: nieuwe rit negeren, geüploade terugzetten', () => {
    expect(detailActions(rows[0])).toEqual([['ignore', 'Negeren']])
    expect(detailActions(rows[3])).toEqual([['reset', 'Terugzetten']])
    expect(detailActions(rows[2])).toEqual([])
  })
  it('uitleg bij een upload zonder belasting', () => {
    expect(detailWhy(rows[3], null)).toMatch(/geen trainingsbelasting/)
  })
})

describe('meldingen voor de upload', () => {
  const base = { rows: [], mywhoosh_dir: 'C://MyWhoosh', garmin_connected: true, can_upload: true, status: { read: { source: 'personal_api' }, upload: {} }, device: 'edge1040', home: '~/.mywhoosh-sync' }
  it('alles in orde: alleen bevestigingen', () => {
    expect(syncChecks(base).every(c => c.level === 'ok')).toBe(true)
  })
  it('niet gekoppeld staat bovenaan met een koppelactie', () => {
    const c = syncChecks({ ...base, garmin_connected: false })
    expect(c[0].level).toBe('no')
    expect(c[0].action).toEqual({ label: 'Koppelen', kind: 'connect', tab: undefined })
  })
  it('zonder toestel: voorstel om als Edge 1040 te uploaden, boven andere waarschuwingen', () => {
    const c = syncChecks({ ...base, device: null, rows: [{ state: 'unverified' }] })
    expect(c[0].action).toEqual({ label: 'Uploaden als Edge 1040', kind: 'device', device: 'edge1040' })
    expect(c[1].text).toMatch(/nog niet bevestigd/)
  })
  it('onbekend toestel blokkeert', () => {
    expect(syncChecks({ ...base, device: 'onbekend:edge9' })[0].text).toMatch(/edge9 is geen gekend toestel/)
  })
  it('meldingen vragen alleen als MyWhoosh gekoppeld is', () => {
    expect(syncChecks({ ...base, mywhoosh: { configured: true } }, { canAskNotify: true }).some(c => c.action?.kind === 'notify')).toBe(true)
    expect(syncChecks(base, { canAskNotify: true }).some(c => c.action?.kind === 'notify')).toBe(false)
  })
  it('MyWhoosh in gebruik (je rijdt) is geen fout maar een geruststelling', () => {
    const c = syncChecks({ ...base, mywhoosh: { configured: true, busy: '2026-11-01T13:20:00' } })
    const m = c.find(x => /in gebruik/.test(x.text))
    expect(m.level).toBe('ok')
    expect(m.action).toMatchObject({ kind: 'fetch' })
    expect(c.some(x => x.level === 'no')).toBe(false)
  })
  it('zelf opnieuw geprobeerd en nog bezet: app sluiten, of de rit zelf downloaden', () => {
    const c = syncChecks({ ...base, mywhoosh: { configured: true, busy: '2026-11-01T13:20:00' } }, { mwStuck: true })
    const close = c.find(x => /Sluit de app/.test(x.text)), web = c.find(x => x.action?.kind === 'link')
    expect(close.action.kind).toBe('fetch')
    expect(web.action.href).toMatch(/^https:\/\/service20\.mywhoosh\.com\/user\/activities/)
    expect(c.some(x => x.level === 'no')).toBe(false)              // nog altijd geen fout
  })
  it('zonder plan geen meldingen', () => {
    expect(syncChecks(null)).toEqual([])
  })
})

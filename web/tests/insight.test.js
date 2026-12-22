import { describe, it, expect } from 'vitest'
import { insight, insightIds, ownNormal, streak } from '../src/lib/insight.js'

describe('eigen normaal', () => {
  it('pas vanaf 7 eerdere waarden, zonder de laatste', () => {
    expect(ownNormal([1, 2, 3, 4, 5, 6, 99])).toBeNull()
    const n = ownNormal([60, 60, 60, 60, 60, 60, 60, 40])
    expect(n.mean).toBe(60); expect(n.sd).toBe(0); expect(n.n).toBe(7)
  })
  it('telt dagen op rij vanaf het einde en slaat lege dagen over', () => {
    expect(streak([50, 40, null, 41, 42], x => x < 45)).toBe(3)
    expect(streak([40, 50], x => x < 45)).toBe(0)
  })
})

describe('herstel', () => {
  const base = { lo: 58, hi: 70 }
  it('HRV onder, binnen en boven je bereik', () => {
    expect(insight('hrv', { ...base, v: 52, series: [60, 62, 52] }).tone).toBe('w')
    expect(insight('hrv', { ...base, v: 52, series: [60, 62, 52] }).kort).toMatch(/rustiger/)
    expect(insight('hrv', { ...base, v: 64, series: [] }).kort).toBe('Train zoals gepland')
    expect(insight('hrv', { ...base, v: 75, series: [] }).tone).toBe('b')
  })
  it('HRV drie nachten op rij laag: eerst herstellen', () => {
    const i = insight('hrv', { ...base, v: 50, series: [60, 55, 52, 50] })
    expect(i.kort).toMatch(/3 nachten/); expect(i.doen).toMatch(/rustige dagen/)
  })
  it('HRV zonder Garmin-bereik gebruikt je eigen gemiddelde, of zegt dat het te vroeg is', () => {
    expect(insight('hrv', { v: 50, series: [50, 52] }).kort).toBe('Nog geen eigen normaal')
    const i = insight('hrv', { v: 40, series: [60, 62, 58, 61, 59, 60, 63, 40] })
    expect(i.tone).toBe('w'); expect(i.nu).toMatch(/gemiddelde van 7 nachten/)
  })
  it('rusthartslag: normaal, iets hoger, duidelijk hoger', () => {
    expect(insight('rhr', { v: 50, avg: 49 }).tone).toBe('ok')
    expect(insight('rhr', { v: 52, avg: 49 }).kort).toMatch(/Iets hoger/)
    expect(insight('rhr', { v: 55, avg: 49, series: [49, 55] }).kort).toMatch(/Duidelijk hoger/)
  })
  it('slaap en Body Battery', () => {
    expect(insight('sleep', { v: 55 }).tone).toBe('w')
    expect(insight('sleep', { v: 85 }).kort).toMatch(/zware training/)
    expect(insight('bb', { v: 40, series: [45, 42, 40] }).kort).toMatch(/3 dagen/)
    expect(insight('bb', { v: 80 }).tone).toBe('ok')
  })
  it('geen waarde: geen duiding', () => {
    for (const id of ['hrv', 'rhr', 'sleep', 'bb', 'load_ratio']) expect(insight(id, { v: null })).toBeNull()
  })
})

describe('belasting', () => {
  it('verhouding in vier banden', () => {
    expect(insight('load_ratio', { v: 0.6 }).kort).toMatch(/Lichter/)
    expect(insight('load_ratio', { v: 1.0 }).kort).toMatch(/Geleidelijke/)
    expect(insight('load_ratio', { v: 1.4 }).tone).toBe('w')
    expect(insight('load_ratio', { v: 1.7 }).kort).toMatch(/Te snel/)
    expect(insight('load_ratio', { v: 1.0 }).nu).toMatch(/1,00/)
  })
})

describe('rit, loop en materiaal', () => {
  it('vergelijking met vorige sessies wordt een zin met een advies', () => {
    expect(insight('hr', { s: ['4 hoger', 'w'] }).nu).toMatch(/4 slagen hoger dan/)
    expect(insight('pace', { s: ['Zoals gewoonlijk', 'b'] }).nu).toMatch(/^Zoals gewoonlijk, vergeleken/)
    expect(insight('speed', { s: null }).nu).toMatch(/Nog geen vergelijkbare/)
  })
  it('trapfrequentie en pasfrequentie', () => {
    expect(insight('cad_bike', { v: 65 }).kort).toMatch(/lichter/)
    expect(insight('cad_bike', { v: 88 }).tone).toBe('ok')
    expect(insight('cad_run', { v: 150 }).tone).toBe('b')
  })
  it('hartslagzones', () => {
    const z = p => p.map((pct, i) => ({ i, pct }))
    expect(insight('zones', { zones: z([20, 60, 15, 5, 0]) }).kort).toBe('Rustige duurtraining')
    expect(insight('zones', { zones: z([5, 20, 35, 30, 10]) }).kort).toMatch(/Intensief/)
    expect(insight('zones', { zones: z([10, 40, 35, 15, 0]) }).kort).toMatch(/Gemengde/)
  })
  it('slijtage', () => {
    expect(insight('wear', { info: { pct: 0.5 } }).tone).toBe('ok')
    expect(insight('wear', { info: { pct: 0.9 } }).kort).toMatch(/Bijna op/)
    expect(insight('wear', { info: { pct: 1.1 } }).kort).toBe('Vervangen')
    expect(insight('wear', { info: null })).toBeNull()
  })
  it('elk cijfer heeft een titel, uitleg en aandachtspunt', () => {
    for (const id of insightIds) {
      const i = insight(id, { v: 1, s: ['Zoals gewoonlijk', 'b'], text: 'x', zones: [{ i: 0, pct: 100 }], info: { pct: 0.1 } })
      expect(i, id).not.toBeNull(); expect(i.wat.length, id).toBeGreaterThan(40); expect(i.opletten.length, id).toBeGreaterThan(40)
    }
  })
})

import { statusWord } from '../src/lib/insight.js'
describe('statusWord', () => {
  it('geeft één woord per kleur, gelijk voor elk cijfer', () => {
    expect(statusWord('ok')).toBe('Goed')
    expect(statusWord('w')).toBe('Let op')
    expect(statusWord('bad')).toBe('Let op')
    expect(statusWord('b')).toBe('Normaal')
    expect(statusWord(undefined)).toBe('Normaal')
  })
})

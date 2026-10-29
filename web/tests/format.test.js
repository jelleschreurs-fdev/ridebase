import { describe, it, expect } from 'vitest'
import { fmtDur, fmtKm, lineType, shiftText, isoWeek, weekStart, sportName, isRun, estimateFor, plural } from '../src/lib/format.js'

describe('opmaak', () => {
  it('duur in minuten of uren', () => {
    expect(fmtDur(0)).toBeNull()
    expect(fmtDur(52 * 60)).toBe('52 min')
    expect(fmtDur(3600 + 5 * 60)).toBe('1u05')
  })
  it('afstand in km met Belgische komma', () => {
    expect(fmtKm(28800)).toBe('28,8 km')
    expect(fmtKm(null)).toBeNull()
  })
  it('meervoud', () => {
    expect(plural(1, 'rit', 'ritten')).toBe('1 rit')
    expect(plural(3, 'rit', 'ritten')).toBe('3 ritten')
  })
})

describe('lijntypes', () => {
  it('in Garmin: zelfde start is context, anders overlap', () => {
    expect(lineType({ state: 'in_garmin', match: 'exact' })).toBe('ctx')
    expect(lineType({ state: 'in_garmin', match: 'overlap' })).toBe('overlap')
    expect(lineType({ state: 'garmin_device' })).toBe('ctx')
    expect(lineType({ state: 'new' })).toBe('new')
  })
  it('verschuiving in starttijd', () => {
    expect(shiftText('2026-10-01T10:00:00Z', '2026-10-01T10:00:00Z')).toBe('Zelfde start')
    expect(shiftText('2026-10-01T10:00:00Z', '2026-10-01T10:07:00Z')).toBe('Start 7 min later')
    expect(shiftText('2026-10-01T10:07:00Z', '2026-10-01T10:00:00Z')).toBe('Start 7 min vroeger')
  })
})

describe('weken', () => {
  it('week start op maandag', () => {
    expect(weekStart(new Date('2026-10-29T12:00:00')).getDay()).toBe(1)
  })
  it('ISO-weeknummer', () => {
    expect(isoWeek(new Date('2026-10-29T12:00:00'))).toBe(44)
    expect(isoWeek(new Date('2026-01-01T12:00:00'))).toBe(1)
  })
})

describe('activiteiten', () => {
  it('virtuele rit en lopen herkennen', () => {
    expect(sportName({ kind: 'local', virtual: true, sport: 2 })).toBe('Virtuele rit')
    expect(sportName({ kind: 'local', sport: 99 })).toBe('Activiteit')
    expect(isRun({ kind: 'local', sport: 1 })).toBe(true)
    expect(isRun({ kind: 'garmin', garmin: { type: 'running' } })).toBe(true)
    expect(isRun({ kind: 'garmin', garmin: { type: 'road_biking' } })).toBe(false)
  })
  it('geschatte belasting per rit', () => {
    expect(estimateFor({ missing: [{ key: 'a', estimate: 49 }] }, 'a')).toBe(49)
    expect(estimateFor(null, 'a')).toBeNull()
  })
})

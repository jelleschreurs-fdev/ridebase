import { describe, it, expect } from 'vitest'
import { gear } from './fixtures/gear.js'
import { rideIndoor, rideBike, rideGear, compInfo, wearInfo, bikeAlerts, partState, wearRank, fmtAge } from '../src/lib/gear.js'

const indoorRide = { kind: 'local', key: 'k1', source: 'mywhoosh', virtual: true }
const outdoorRide = { kind: 'garmin', key: 'k2', garmin: { id: '99', type: 'road_biking' } }

describe('welke fiets bij een rit hoort', () => {
  it('binnen of buiten volgens de bron en het type', () => {
    expect(rideIndoor(indoorRide)).toBe(true)
    expect(rideIndoor(outdoorRide)).toBe(false)
    expect(rideIndoor({ kind: 'garmin', garmin: { type: 'indoor_cycling' } })).toBe(true)
  })
  it('zonder keuze: de regel binnen/buiten', () => {
    expect(rideBike(indoorRide, gear).id).toBe('tt')
    expect(rideBike(outdoorRide, gear).id).toBe('road')
  })
  it('wat de server per rit beslist (Garmin of zelf gekozen) gaat voor de regel', () => {
    const g = { ...gear, rides: { k1: { bike: 'aero', by: 'zelf' } } }
    expect(rideBike(indoorRide, g).id).toBe('aero')
    const viaGarmin = { kind: 'garmin', key: 'x', garmin: { id: '12', type: 'indoor_cycling' } }
    expect(rideGear(viaGarmin, gear).by).toBe('garmin')
    expect(rideBike(viaGarmin, gear).id).toBe('road')
  })
  it('zonder fietsen geen fiets', () => {
    expect(rideBike(indoorRide, null)).toBeNull()
  })
})

describe('slijtage', () => {
  it('onderdeel opzoeken met type en cijfers', () => {
    const i = compInfo(gear, 'road-chain')
    expect(i.b.id).toBe('road')
    expect(i.t.label).toBe('Ketting')
    expect(i.st.status).toBe('due')
  })
  it('slijtagebalk afgetopt op 100%, met grens en advies', () => {
    const w = wearInfo(gear.stats['road-chain'], compInfo(gear, 'road-chain').c)
    expect(w.pct).toBe(1)
    expect(w.label).toBe('187% van 150 km')
    expect(w.when).toBe('Nu vervangen')
  })
  it('zonder grens geen balk', () => {
    expect(wearInfo({ pct: null }, {})).toBeNull()
  })
  it('meldingen per fiets tellen vervangen onderdelen niet mee', () => {
    const a = bikeAlerts(gear.bikes[2], gear)
    expect(a.live).toHaveLength(2)
    expect(a.due.map(c => c.id)).toEqual(['road-chain'])
    expect(a.soon.map(c => c.id)).toEqual(['road-tire'])
  })
  it('volgorde in de lijst: te vervangen, bijna op, dan versleten, vervangen achteraan', () => {
    const cs = gear.bikes[2].components
    const sorted = [...cs].sort((x, y) => wearRank(y, gear.stats[y.id]) - wearRank(x, gear.stats[x.id])).map(c => c.id)
    expect(sorted).toEqual(['road-chain', 'road-tire', 'road-old'])
  })
  it('kort advies per onderdeel', () => {
    expect(partState({ retired: '2026-06-30' })[1]).toMatch(/^vervangen/)
    expect(partState({}, { status: 'due' })).toEqual(['due', 'nu vervangen'])
    expect(partState({}, { pct: null })[1]).toBe('geen grens')
  })
  it('leeftijd leesbaar', () => {
    expect(fmtAge(10)).toBe('10 d')
    expect(fmtAge(95)).toBe('3 mnd')
    expect(fmtAge(400)).toBe('1 j 1 mnd')
  })
})

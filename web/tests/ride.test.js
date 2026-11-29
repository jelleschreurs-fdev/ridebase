import { describe, it, expect } from 'vitest'
import { gear } from './fixtures/gear.js'
import { rideHeadline, rideSpec, stateTag, zoneShares, stripBars, bikeSource } from '../src/lib/ride.js'

describe('groot getal op de ritkaart', () => {
  it('Garmin-belasting gaat voor de schatting', () => {
    expect(rideHeadline({ key: 'a', garmin: { training_load: 63.4 } }, { missing: [{ key: 'a', estimate: 49 }] }).value).toBe(63)
  })
  it('schatting als Garmin niets heeft', () => {
    expect(rideHeadline({ key: 'a' }, { missing: [{ key: 'a', estimate: 49 }] })).toEqual({ value: '±49', label: 'geschatte belasting' })
  })
  it('anders de duur', () => {
    expect(rideHeadline({ key: 'a', duration_s: 3120 }, null).value).toBe('52 min')
  })
})

describe('kerncijfers', () => {
  it('natte rit krijgt het weer erbij', () => {
    const spec = rideSpec({ key: 'x', duration_s: 1650, distance_m: 10700, garmin: { id: '12' } }, gear)
    expect(spec.at(-1)).toEqual(['8 °C · nat', 'natte rit, telt zwaarder'])
  })
  it('fietsen krijgt de gemiddelde snelheid, zoals lopen het tempo', () => {
    expect(rideSpec({ key: 'z', duration_s: 2226, distance_m: 18300 }, gear)[1]).toEqual(['29,6 km/u', 'gem. snelheid'])
  })
  it('zonder weer geen weervak', () => {
    expect(rideSpec({ key: 'y', duration_s: 60 }, gear)).toHaveLength(1)
  })
})

describe('uploadstatus', () => {
  it('nieuw, geselecteerd of niet', () => {
    expect(stateTag({ state: 'new' }, true)[1]).toBe('Wordt toegevoegd aan Garmin')
    expect(stateTag({ state: 'new' }, false)[1]).toBe('Nog niet in Garmin')
  })
  it('geüpload zonder trainingsbelasting is een waarschuwing', () => {
    expect(stateTag({ state: 'done', verify: 'no_load' })).toEqual(['warn', 'In Garmin, telt niet mee'])
  })
})

describe('hartslagzones', () => {
  it('eigen stalen met zonegrenzen', () => {
    const z = zoneShares({}, { hr_samples: [90, 105, 125, 125, 160, 175] }, [100, 120, 138, 155, 170])
    expect(z.map(x => x.pct)).toEqual([20, 40, 0, 20, 20])   // 90 bpm valt onder zone 1 en telt niet
    expect(z.reduce((a, x) => a + x.dots, 0)).toBeLessThanOrEqual(30)
  })
  it('anders de zones uit Garmin', () => {
    expect(zoneShares({ garmin: { hr_zones_s: [60, 60, 0, 0, null] } }, null, null)[0].pct).toBe(50)
  })
  it('niets bekend: geen zones', () => {
    expect(zoneShares({}, null, null)).toBeNull()
  })
})

describe('verloop', () => {
  it('vermogen als dat er is, met de zwaarste 5% als piek', () => {
    const power = Array.from({ length: 100 }, (_, i) => i < 95 ? 200 : 400)
    const s = stripBars({ power, hr: [], t: [0, 3000] })
    expect(s.what).toBe('vermogen')
    expect(s.bars.filter(b => b.cls === 'peak')).toHaveLength(5)
    expect(s.end).toBe('50:00')
  })
  it('hartslag als er geen vermogen is', () => {
    expect(stripBars({ power: [0, 0], hr: [120, 130], t: [0, 60] }).what).toBe('hartslag')
  })
})

describe('herkomst van de fiets', () => {
  it('Garmin, zelf, of de regel', () => {
    expect(bikeSource({ key: 'x', garmin: { id: '12' } }, gear)).toBe('uit Garmin')
    expect(bikeSource({ kind: 'local', key: 'z', source: 'mywhoosh' }, gear)).toBe('binnenfiets')
  })
})

import { garminMark } from '../src/lib/ride.js'
describe('garmin-teken', () => {
  it('vinkje als hij erin staat, kruisje en knop als niet', () => {
    expect(garminMark({ state: 'new' })).toMatchObject({ mark: '×', tone: 'no', send: true })
    expect(garminMark({ state: 'new' }, true)).toMatchObject({ mark: '+', send: true })
    expect(garminMark({ state: 'in_garmin', match: 'exact' })).toMatchObject({ mark: '✓', send: false })
    expect(garminMark({ kind: 'garmin', state: 'garmin_only' })).toMatchObject({ mark: '✓', send: false })
    expect(garminMark({ state: 'done', verify: 'no_load' })).toMatchObject({ mark: '!', send: false })
    expect(garminMark({ state: 'failed' }).send).toBe(true)
  })
})

import { stripPoint } from '../src/lib/ride.js'
describe('verloop', () => {
  const t = Array.from({ length: 10 }, (_, i) => i * 60)
  it('schaal van rustig tot zwaar, met gemiddelde en tooltiptekst', () => {
    const s = stripBars({ power: [150, 160, 170, 180, 190, 200, 210, 220, 300, 0], hr: [120, 121, 122, 123, 124, 125, 126, 127, 160, 0], t })
    expect(Number(s.bars[0].h)).toBeLessThan(30)          // niet bijna even hoog als de rest
    expect(Number(s.bars[8].h)).toBe(100)
    expect(s.avg.v).toBe(198)
    expect(stripPoint(s, 8)).toBe('8:00 · 300 W · 160 bpm')
    expect(s.profile).toBeNull()
  })
  it('hoogteprofiel en klimmeters als de rit heuvels had', () => {
    const s = stripBars({ power: Array(10).fill(200), hr: [], t, alt: [10, 20, 30, null, 20, 10, 30, 40, 40, 20] })
    expect(s.profile[0]).toBe(0) && expect(s.profile[7]).toBe(100)
    expect(s.climb).toMatchObject({ lo: 10, hi: 40 })
    expect(s.climb.gain).toBe(50)
    expect(stripPoint(s, 2)).toContain('30 m')
  })
})

import { shoeSplit, shoeState, shoeOrder, runShoe, runIndoor } from '../src/lib/gear.js'
describe('loopschoenen', () => {
  const gear = {
    shoes: [{ id: 'a', name: 'Oud', retired: '2026-10-01' }, { id: 'b', name: 'Weg', retired: null }, { id: 'c', name: 'Band', retired: null }],
    shoe_stats: { a: { pct: 1.1, status: 'retired' }, b: { pct: 0.3, status: 'ok' }, c: { pct: 0.85, status: 'soon', eta: '2026-12-01' } },
    runs: { 'g:9': { shoe: 'c', by: 'garmin' } },
  }
  it('verdeelt km over buiten en loopband', () => {
    expect(shoeSplit({ km_indoor: 25, km_outdoor: 75 })).toEqual({ indoor: 0.25, outdoor: 0.75 })
    expect(shoeSplit({})).toEqual({ indoor: 0, outdoor: 0 })
  })
  it('zet bijna versleten schoenen eerst en uit gebruik achteraan', () => {
    expect(shoeOrder(gear).map(x => x.id)).toEqual(['c', 'b', 'a'])
    expect(shoeState(gear.shoes[0], gear.shoe_stats.a)[1]).toMatch(/uit gebruik/)
    expect(shoeState(gear.shoes[2], gear.shoe_stats.c)[0]).toBe('soon')
  })
  it('vindt de schoen en binnen of buiten van een sessie', () => {
    const r = { key: 'x', garmin: { id: 9, type: 'treadmill_running' } }
    expect(runShoe(r, gear).name).toBe('Band')
    expect(runIndoor(r)).toBe(true)
    expect(runIndoor({ garmin: { type: 'running' } })).toBe(false)
  })
})
